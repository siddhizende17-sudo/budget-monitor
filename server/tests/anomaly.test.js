const request = require('supertest');
const app = require('../src/app');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../src/models/User');
const Department = require('../src/models/Department');
const Budget = require('../src/models/Budget');
const Expenditure = require('../src/models/Expenditure');
const Alert = require('../src/models/Alert');
const ThresholdConfig = require('../src/models/ThresholdConfig');
const { runAnomalyChecksForBudget } = require('../src/services/anomalyDetection.service');

require('./setup');

describe('Anomaly Detection Engine', () => {
  let adminDept, financeDept, healthDept;
  let adminUser, financeUser, headUser;
  let adminToken, financeToken, headToken;
  let defaultConfig;

  beforeAll(async () => {
    [adminDept, financeDept, healthDept] = await Department.insertMany([
      { name: 'Admin Dept', code: 'ADM' },
      { name: 'Finance Dept', code: 'FIN' },
      { name: 'Health Dept', code: 'HLT' },
    ]);

    const hashedPassword = await bcrypt.hash('Test@1234', 12);
    [adminUser, financeUser, headUser] = await User.insertMany([
      { name: 'Anomaly Admin', email: 'an.admin@test.gov', password: hashedPassword, role: 'Admin' },
      { name: 'Anomaly Finance', email: 'an.finance@test.gov', password: hashedPassword, role: 'Finance Officer', departmentId: financeDept._id },
      { name: 'Anomaly Head', email: 'an.head@test.gov', password: hashedPassword, role: 'Department Head', departmentId: healthDept._id },
    ]);

    defaultConfig = await ThresholdConfig.create({
      name: 'Default',
      underUtilizationThreshold: 40,
      periodElapsedThreshold: 70,
      overspendingThreshold: 100,
      spikeMultiplier: 3,
      spikeLookbackDays: 30,
    });

    adminToken = (await request(app).post('/api/v1/auth/login').send({ email: 'an.admin@test.gov', password: 'Test@1234' })).body.data.token;
    financeToken = (await request(app).post('/api/v1/auth/login').send({ email: 'an.finance@test.gov', password: 'Test@1234' })).body.data.token;
    headToken = (await request(app).post('/api/v1/auth/login').send({ email: 'an.head@test.gov', password: 'Test@1234' })).body.data.token;
  });

  beforeEach(async () => {
    await Budget.deleteMany({});
    await Expenditure.deleteMany({});
    await Alert.deleteMany({});
  });

  describe('Budget utilization & anomaly rules', () => {
    it('should calculate utilization percentage correctly', async () => {
      const budget = await Budget.create({
        title: 'Test Budget',
        financialYear: '2024-25',
        departmentId: healthDept._id,
        allocatedAmount: 1000000,
        allocationDate: new Date('2024-04-01'),
        periodStartDate: new Date('2024-04-01'),
        periodEndDate: new Date('2025-03-31'),
        createdBy: adminUser._id,
      });

      const expenditures = [
        { budgetId: budget._id, departmentId: healthDept._id, transactionDate: new Date('2024-06-15'), amountSpent: 300000, expenseCategory: 'Operations', description: 'Test 1', recordedBy: financeUser._id },
        { budgetId: budget._id, departmentId: healthDept._id, transactionDate: new Date('2024-07-20'), amountSpent: 400000, expenseCategory: 'Personnel', description: 'Test 2', recordedBy: financeUser._id },
      ];
      await Expenditure.insertMany(expenditures);

      const res = await request(app)
        .get(`/api/v1/budgets/${budget._id}/stats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.stats.utilizationPercentage).toBeCloseTo(70, 1);
    });

    it('should flag under-utilization after period threshold', async () => {
      const budget = await Budget.create({
        title: 'Under-utilized Budget',
        financialYear: '2024-25',
        departmentId: healthDept._id,
        allocatedAmount: 1000000,
        allocationDate: new Date('2024-04-01'),
        periodStartDate: new Date('2024-04-01'),
        periodEndDate: new Date('2025-03-31'),
        createdBy: adminUser._id,
      });

      // Only 20k spent out of 1M = 2% utilization, period is near end (>70%)
      await Expenditure.create({
        budgetId: budget._id,
        departmentId: healthDept._id,
        transactionDate: new Date('2025-02-15'),
        amountSpent: 20000,
        expenseCategory: 'Operations',
        description: 'Low spend',
        recordedBy: financeUser._id,
      });

      const res = await request(app)
        .get(`/api/v1/budgets/${budget._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      await runAnomalyChecksForBudget(budget);
      const alert = await Alert.findOne({ budgetId: budget._id, alertType: 'Under-utilization' });
      expect(alert).toBeTruthy();
    });
  });
});