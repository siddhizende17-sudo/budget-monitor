const request = require('supertest');
const app = require('../src/app');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Department = require('../src/models/Department');
const jwt = require('jsonwebtoken');

require('./setup');

const bcrypt = require('bcrypt');

describe('Auth API', () => {
  let adminDept, financeDept, headDept;
  let adminUser, financeUser, headUser;
  let adminToken, financeToken, headToken;

  beforeAll(async () => {
    [adminDept, financeDept, headDept] = await Department.insertMany([
      { name: 'Admin Dept', code: 'ADM' },
      { name: 'Finance Dept', code: 'FIN' },
      { name: 'Health Dept', code: 'HLT' },
    ]);

    const hashedPassword = await bcrypt.hash('Test@1234', 12);
    [adminUser, financeUser, headUser] = await User.insertMany([
      { name: 'Auth Admin', email: 'auth.admin@test.gov', password: hashedPassword, role: 'Admin' },
      { name: 'Auth Finance', email: 'auth.finance@test.gov', password: hashedPassword, role: 'Finance Officer', departmentId: financeDept._id },
      { name: 'Auth Head', email: 'auth.head@test.gov', password: hashedPassword, role: 'Department Head', departmentId: headDept._id },
    ]);
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login admin successfully', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'auth.admin@test.gov', password: 'Test@1234' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.user.role).toBe('Admin');
      adminToken = res.body.data.token;
    });

    it('should login finance officer successfully', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'auth.finance@test.gov', password: 'Test@1234' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('Finance Officer');
      expect(res.body.data.user.department._id).toBe(financeDept._id.toString());
      financeToken = res.body.data.token;
    });

    it('should login department head successfully', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'auth.head@test.gov', password: 'Test@1234' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('Department Head');
      headToken = res.body.data.token;
    });

    it('should reject invalid password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'auth.admin@test.gov', password: 'WrongPass' })
        .expect(401);

      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('AUTH_INVALID_CREDENTIALS');
    });

    it('should reject non-existent user', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nonexist@test.gov', password: 'Test@1234' })
        .expect(401);

      expect(res.body.success).toBe(false);
    });

    it('should reject missing credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'auth.admin@test.gov' })
        .expect(400);

      expect(res.body.code).toBe('AUTH_MISSING_CREDENTIALS');
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return current user with valid token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('auth.admin@test.gov');
    });

    it('should reject missing token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .expect(401);

      expect(res.body.code).toBe('AUTH_MISSING_TOKEN');
    });

    it('should reject invalid token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.token.here')
        .expect(401);

      expect(res.body.code).toBe('AUTH_INVALID_TOKEN');
    });
  });

  describe('POST /api/v1/auth/change-password', () => {
    it('should change password with valid current password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ currentPassword: 'Test@1234', newPassword: 'NewPass@1234' })
        .expect(200);

      expect(res.body.success).toBe(true);
    });

    it('should reject wrong current password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ currentPassword: 'WrongPass', newPassword: 'NewPass@1234' })
        .expect(401);

      expect(res.body.code).toBe('WRONG_PASSWORD');
    });

    it('should reject short new password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ currentPassword: 'Test@1234', newPassword: 'Short' })
        .expect(400);

      expect(res.body.code).toBe('PASSWORD_TOO_SHORT');
    });
  });
});