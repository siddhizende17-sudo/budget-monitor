const request = require('supertest');
const fs = require('fs');
const os = require('os');
const path = require('path');
const uploadDir = path.join(os.tmpdir(), 'budget-monitor-metrics-tests');
process.env.UPLOAD_DIR = uploadDir;
const app = require('../src/app');
const User = require('../src/models/User');
const Department = require('../src/models/Department');
const Budget = require('../src/models/Budget');
const Expenditure = require('../src/models/Expenditure');
const Alert = require('../src/models/Alert');

require('./setup');

describe('Dashboard metrics', () => {
  let department;
  let otherDepartment;
  let admin;
  let token;
  let financeToken;
  let currentBudget;
  let documentExpenditure;

  beforeAll(async () => {
    fs.mkdirSync(uploadDir, { recursive: true });
    const documentPath = path.join(uploadDir, 'metrics-test.pdf');
    fs.writeFileSync(documentPath, 'test document');
    department = await Department.create({ name: 'Metrics Department', code: 'MET' });
    otherDepartment = await Department.create({ name: 'Other Metrics Department', code: 'OMT' });
    admin = await User.create({
      name: 'Metrics Admin',
      email: 'metrics.admin@test.gov',
      password: 'Metrics@1234',
      role: 'Admin',
    });
    const finance = await User.create({
      name: 'Metrics Finance',
      email: 'metrics.finance@test.gov',
      password: 'Metrics@1234',
      role: 'Finance Officer',
      departmentId: otherDepartment._id,
    });

    currentBudget = await Budget.create({
      title: 'Current year budget',
      financialYear: '2025-26',
      departmentId: department._id,
      allocatedAmount: 1000,
      allocationDate: '2025-04-01',
      periodStartDate: '2025-04-01',
      periodEndDate: '2026-03-31',
      createdBy: admin._id,
      totalSpent: 12,
    });
    const previousBudget = await Budget.create({
      title: 'Previous year budget',
      financialYear: '2024-25',
      departmentId: department._id,
      allocatedAmount: 500,
      allocationDate: '2024-04-01',
      periodStartDate: '2024-04-01',
      periodEndDate: '2025-03-31',
      createdBy: admin._id,
      totalSpent: 0,
    });

    const expenditures = [
      { budgetId: currentBudget._id, amountSpent: 275, status: 'Approved' },
      { budgetId: currentBudget._id, amountSpent: 125, status: 'Pending' },
      { budgetId: currentBudget._id, amountSpent: 50, status: 'Rejected' },
      { budgetId: previousBudget._id, amountSpent: 100, status: 'Approved' },
    ];
    const createdExpenditures = await Expenditure.insertMany(expenditures.map((expenditure, index) => ({
      ...expenditure,
      departmentId: department._id,
      transactionDate: new Date('2025-06-15'),
      expenseCategory: 'Operations',
      description: 'Metrics test expenditure',
      recordedBy: admin._id,
      ...(index === 0 ? { supportingDocumentRef: documentPath, supportingDocumentName: 'metrics-test.pdf' } : {}),
    })));
    documentExpenditure = createdExpenditures[0];
    await Alert.create({
      departmentId: department._id,
      budgetId: currentBudget._id,
      alertType: 'Overspending',
      severityLevel: 'Medium',
      message: 'Current-year test alert',
    });
    await Alert.create({
      departmentId: department._id,
      budgetId: previousBudget._id,
      alertType: 'Under-utilization',
      severityLevel: 'Low',
      message: 'Previous-year test alert',
    });

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: admin.email, password: 'Metrics@1234' });
    token = login.body.data.token;
    const financeLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: finance.email, password: 'Metrics@1234' });
    financeToken = financeLogin.body.data.token;
  });

  it('calculates budget stats from expenditure records, excluding rejected transactions', async () => {
    const response = await request(app)
      .get('/api/v1/budgets/stats?financialYear=2025-26')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body.data.stats).toMatchObject({
      totalAllocated: 1000,
      totalSpent: 400,
      count: 1,
    });
  });

  it('returns current totals, department summaries, and year-filtered alerts', async () => {
    const [reportResponse, alertResponse, budgetsResponse] = await Promise.all([
      request(app)
        .get('/api/v1/reports/dashboard?financialYear=2025-26')
        .set('Authorization', `Bearer ${token}`),
      request(app)
        .get('/api/v1/alerts/summary?financialYear=2025-26')
        .set('Authorization', `Bearer ${token}`),
      request(app)
        .get('/api/v1/budgets?financialYear=2025-26')
        .set('Authorization', `Bearer ${token}`),
    ]);

    expect(reportResponse.status).toBe(200);
    expect(reportResponse.body.data.grandTotal).toMatchObject({
      totalAllocated: 1000,
      totalSpent: 400,
      balance: 600,
      utilizationPercentage: 40,
    });
    expect(reportResponse.body.data.departmentSummaries[0]).toMatchObject({
      deptName: department.name,
      totalAllocated: 1000,
      totalSpent: 400,
      budgetCount: 1,
    });
    expect(reportResponse.body.data.financialYears).toEqual(['2025-26', '2024-25']);
    expect(alertResponse.body.data.openCount).toBe(1);
    expect(budgetsResponse.body.data.budgets[0].totalSpent).toBe(400);
    expect(budgetsResponse.body.data.budgets[0].utilizationPercentage).toBe(40);
  });

  it('denies a non-admin user requesting another department dashboard report', async () => {
    const response = await request(app)
      .get(`/api/v1/reports/dashboard?departmentId=${department._id}`)
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(403);

    expect(response.body.code).toBe('RBAC_DEPARTMENT_MISMATCH');
  });

  it('serves supporting documents only to users with department access', async () => {
    await request(app)
      .get(`/api/v1/expenditures/${documentExpenditure._id}/document`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect('Content-Type', /application\/pdf/);

    await request(app)
      .get(`/api/v1/expenditures/${documentExpenditure._id}/document`)
      .set('Authorization', `Bearer ${financeToken}`)
      .expect(403);
  });
});

afterAll(() => {
  const documentPath = path.join(uploadDir, 'metrics-test.pdf');
  if (fs.existsSync(documentPath)) fs.unlinkSync(documentPath);
});
