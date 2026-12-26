const request = require('supertest');
const app = require('../src/app');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Department = require('../src/models/Department');
const Budget = require('../src/models/Budget');
const Expenditure = require('../src/models/Expenditure');
const Alert = require('../src/models/Alert');

require('./setup');

const bcrypt = require('bcrypt');

describe('RBAC Middleware', () => {
  let adminDept, financeDept, healthDept;
  let adminUser, financeUser, headUser, otherHeadUser;
  let adminToken, financeToken, headToken, otherHeadToken;

  beforeAll(async () => {
    [adminDept, financeDept, healthDept] = await Department.insertMany([
      { name: 'Admin Dept', code: 'ADM' },
      { name: 'Finance Dept', code: 'FIN' },
      { name: 'Health Dept', code: 'HLT' },
    ]);

    const hashedPassword = await bcrypt.hash('Test@1234', 12);
    [adminUser, financeUser, headUser, otherHeadUser] = await User.insertMany([
      { name: 'RBAC Admin', email: 'rbac.admin@test.gov', password: hashedPassword, role: 'Admin' },
      { name: 'RBAC Finance', email: 'rbac.finance@test.gov', password: hashedPassword, role: 'Finance Officer', departmentId: financeDept._id },
      { name: 'RBAC Head', email: 'rbac.head@test.gov', password: hashedPassword, role: 'Department Head', departmentId: healthDept._id },
      { name: 'RBAC Other Head', email: 'rbac.other@test.gov', password: hashedPassword, role: 'Department Head', departmentId: financeDept._id },
    ]);

    const login = async (email) => {
      const res = await request(app).post('/api/v1/auth/login').send({ email, password: 'Test@1234' });
      return res.body.data.token;
    };

    adminToken = await login('rbac.admin@test.gov');
    financeToken = await login('rbac.finance@test.gov');
    headToken = await login('rbac.head@test.gov');
    otherHeadToken = await login('rbac.other@test.gov');
  });

  describe('Budget CRUD', () => {
    let testBudget;

    it('Admin can create budget for any department', async () => {
      const res = await request(app)
        .post('/api/v1/budgets')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Admin Budget',
          financialYear: '2024-25',
          departmentId: healthDept._id,
          allocatedAmount: 1000000,
          allocationDate: '2024-04-01',
          periodStartDate: '2024-04-01',
          periodEndDate: '2025-03-31',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      testBudget = res.body.data.budget;
    });

    it('Finance Officer can create budget for their department', async () => {
      const res = await request(app)
        .post('/api/v1/budgets')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          title: 'Finance Budget',
          financialYear: '2024-25',
          departmentId: financeDept._id,
          allocatedAmount: 500000,
          allocationDate: '2024-04-01',
          periodStartDate: '2024-04-01',
          periodEndDate: '2025-03-31',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
    });

    it('Finance Officer CANNOT create budget for other department', async () => {
      const res = await request(app)
        .post('/api/v1/budgets')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          title: 'Unauthorized Budget',
          financialYear: '2024-25',
          departmentId: healthDept._id,
          allocatedAmount: 500000,
          allocationDate: '2024-04-01',
          periodStartDate: '2024-04-01',
          periodEndDate: '2025-03-31',
        })
        .expect(403);

      expect(res.body.code).toBe('RBAC_DEPARTMENT_MISMATCH');
    });

    it('Department Head CANNOT create budget', async () => {
      const res = await request(app)
        .post('/api/v1/budgets')
        .set('Authorization', `Bearer ${headToken}`)
        .send({
          title: 'Head Budget',
          financialYear: '2024-25',
          departmentId: healthDept._id,
          allocatedAmount: 500000,
          allocationDate: '2024-04-01',
          periodStartDate: '2024-04-01',
          periodEndDate: '2025-03-31',
        })
        .expect(403);

      expect(res.body.code).toBe('RBAC_INSUFFICIENT_ROLE');
    });

    it('Admin can view all budgets', async () => {
      const res = await request(app)
        .get('/api/v1/budgets')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.budgets.length).toBeGreaterThan(0);
    });

    it('Department Head can only view their department budgets', async () => {
      const res = await request(app)
        .get('/api/v1/budgets')
        .set('Authorization', `Bearer ${headToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      res.body.data.budgets.forEach(b => {
        expect(b.departmentId._id).toBe(healthDept._id.toString());
      });
    });

    it('Only Admin can delete budget', async () => {
      await request(app)
        .delete(`/api/v1/budgets/${testBudget._id}`)
        .set('Authorization', `Bearer ${financeToken}`)
        .expect(403);

      const res = await request(app)
        .delete(`/api/v1/budgets/${testBudget._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
    });
  });

  describe('Expenditure CRUD', () => {
    let budgetForExpenditure;
    let budgetForFinanceDepartment;

    beforeAll(async () => {
      [budgetForExpenditure, budgetForFinanceDepartment] = await Budget.create([
        {
        title: 'Expenditure Test Budget',
        financialYear: '2024-25',
        departmentId: healthDept._id,
        allocatedAmount: 1000000,
        allocationDate: new Date('2024-04-01'),
        periodStartDate: new Date('2024-04-01'),
        periodEndDate: new Date('2025-03-31'),
        createdBy: adminUser._id,
        },
        {
          title: 'Finance Expenditure Test Budget',
          financialYear: '2024-25',
          departmentId: financeDept._id,
          allocatedAmount: 1000000,
          allocationDate: new Date('2024-04-01'),
          periodStartDate: new Date('2024-04-01'),
          periodEndDate: new Date('2025-03-31'),
          createdBy: adminUser._id,
        },
      ]);
    });

    it('Department Head can create expenditure for their department', async () => {
      const res = await request(app)
        .post('/api/v1/expenditures')
        .set('Authorization', `Bearer ${headToken}`)
        .send({
          budgetId: budgetForExpenditure._id,
          departmentId: healthDept._id,
          transactionDate: '2024-06-15',
          amountSpent: 50000,
          expenseCategory: 'Operations',
          description: 'Test expenditure',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
    });

    it('Department Head CANNOT create expenditure for other department', async () => {
      const res = await request(app)
        .post('/api/v1/expenditures')
        .set('Authorization', `Bearer ${headToken}`)
        .send({
          budgetId: budgetForFinanceDepartment._id,
          departmentId: financeDept._id,
          transactionDate: '2024-06-15',
          amountSpent: 50000,
          expenseCategory: 'Operations',
          description: 'Unauthorized expenditure',
        })
        .expect(403);

      expect(res.body.code).toBe('RBAC_DEPARTMENT_MISMATCH');
    });

    it('Finance Officer can create expenditure for their department', async () => {
      const res = await request(app)
        .post('/api/v1/expenditures')
        .set('Authorization', `Bearer ${financeToken}`)
        .send({
          budgetId: budgetForFinanceDepartment._id,
          departmentId: financeDept._id,
          transactionDate: '2024-06-15',
          amountSpent: 75000,
          expenseCategory: 'Personnel',
          description: 'Finance expenditure',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
    });

    it('Department Head can only view their department expenditures', async () => {
      const res = await request(app)
        .get('/api/v1/expenditures')
        .set('Authorization', `Bearer ${headToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      res.body.data.expenditures.forEach(e => {
        expect(e.departmentId._id).toBe(healthDept._id.toString());
      });
    });

    it('Only Admin and Finance Officer can delete expenditure', async () => {
      const exp = await Expenditure.create({
        budgetId: budgetForFinanceDepartment._id,
        departmentId: financeDept._id,
        transactionDate: new Date(),
        amountSpent: 10000,
        expenseCategory: 'Operations',
        description: 'To be deleted',
        recordedBy: financeUser._id,
      });

      await request(app)
        .delete(`/api/v1/expenditures/${exp._id}`)
        .set('Authorization', `Bearer ${headToken}`)
        .expect(403);

      const res = await request(app)
        .delete(`/api/v1/expenditures/${exp._id}`)
        .set('Authorization', `Bearer ${financeToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
    });
  });

  describe('Alert Access', () => {
    it('Department Head can only view their department alerts', async () => {
      const res = await request(app)
        .get('/api/v1/alerts')
        .set('Authorization', `Bearer ${headToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      res.body.data.alerts.forEach(a => {
        if (a.departmentId) {
          expect(a.departmentId._id).toBe(healthDept._id.toString());
        }
      });
    });

    it('Department Head cannot acknowledge another department alert', async () => {
      const budget = await Budget.create({
        title: 'Alert Access Test Budget',
        financialYear: '2024-25',
        departmentId: financeDept._id,
        allocatedAmount: 100000,
        allocationDate: new Date('2024-04-01'),
        periodStartDate: new Date('2024-04-01'),
        periodEndDate: new Date('2025-03-31'),
        createdBy: adminUser._id,
      });
      const alert = await Alert.create({
        departmentId: financeDept._id,
        budgetId: budget._id,
        alertType: 'Overspending',
        severityLevel: 'High',
        message: 'Test department alert',
      });

      const res = await request(app)
        .patch(`/api/v1/alerts/${alert._id}/acknowledge`)
        .set('Authorization', `Bearer ${headToken}`)
        .expect(403);

      expect(res.body.code).toBe('RBAC_DEPARTMENT_MISMATCH');
    });
  });

  describe('Admin-only endpoints', () => {
    it('Non-admin cannot access user management', async () => {
      await request(app)
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${financeToken}`)
        .expect(403);

      await request(app)
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${headToken}`)
        .expect(403);
    });

    it('Non-admin cannot access threshold config', async () => {
      await request(app)
        .get('/api/v1/admin/thresholds')
        .set('Authorization', `Bearer ${financeToken}`)
        .expect(403);
    });

    it('Non-admin cannot access audit logs', async () => {
      await request(app)
        .get('/api/v1/admin/audit-logs')
        .set('Authorization', `Bearer ${financeToken}`)
        .expect(403);
    });

    it('Admin can access all admin endpoints', async () => {
      await request(app)
        .get('/api/v1/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      await request(app)
        .get('/api/v1/admin/thresholds')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      await request(app)
        .get('/api/v1/admin/audit-logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });
});