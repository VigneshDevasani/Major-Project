import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Ensure test environment and JWT secret are set before importing app/routes
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_for_vitest_only';
process.env.JWT_EXPIRES_IN = '7d';

// In-memory store simulating the MongoDB User collection for isolated testing
const mockUsers = [];
let idCounter = 1;

vi.mock('../models/User.js', () => {
  const wrapUser = (record) => ({
    ...record,
    toObject() {
      return { ...record };
    },
    async comparePassword(candidatePassword) {
      return bcrypt.compare(candidatePassword, record.password);
    },
  });

  const User = {
    findOne(query) {
      const found = mockUsers.find((u) => u.email === query.email?.toLowerCase());
      const wrapped = found ? wrapUser(found) : null;
      return {
        select() {
          return Promise.resolve(wrapped);
        },
        then(resolve, reject) {
          return Promise.resolve(wrapped).then(resolve, reject);
        },
      };
    },

    findById(id) {
      const found = mockUsers.find((u) => u._id === id);
      const wrapped = found ? wrapUser(found) : null;
      return {
        select(fields) {
          if (!wrapped) return Promise.resolve(null);
          if (fields === '-password') {
            const { password: _pw, ...safe } = wrapped;
            return Promise.resolve(safe);
          }
          return Promise.resolve(wrapped);
        },
      };
    },

    async create(data) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(data.password, salt);
      const now = new Date().toISOString();
      const record = {
        _id: `mock-user-${idCounter++}`,
        name: data.name,
        email: data.email.toLowerCase().trim(),
        password: hashedPassword,
        role: data.role || 'student',
        skills: data.skills || [],
        bio: data.bio || '',
        location: data.location || '',
        avatar: data.avatar || '',
        college: data.college || '',
        educationLevel: data.educationLevel || '',
        createdAt: now,
        updatedAt: now,
      };
      mockUsers.push(record);
      return wrapUser(record);
    },
  };

  return { default: User };
});

import app from '../app.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

// Mount an isolated test app that includes all real app routes + an admin-protected test route
const testApp = express();
testApp.use(express.json());
testApp.get('/api/test-admin-only', protect, adminOnly, (req, res) => {
  res.status(200).json({ success: true, message: 'Admin access granted', role: req.user.role });
});
testApp.use(app);

describe('Phase 4: Authentication & Authorization APIs', () => {
  beforeEach(() => {
    mockUsers.length = 0;
    idCounter = 1;
  });

  const validStudent = {
    name: 'Test Student',
    email: 'student@example.com',
    password: 'StrongPassword123',
  };

  it('1. Registers a new student successfully and ignores any admin role in request body', async () => {
    const res = await request(testApp)
      .post('/api/auth/register')
      .send({ ...validStudent, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('student@example.com');
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.password).toBeUndefined();
  });

  it('2. Rejects duplicate email registration with 409', async () => {
    await request(testApp).post('/api/auth/register').send(validStudent);
    const res = await request(testApp).post('/api/auth/register').send(validStudent);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already exists/i);
  });

  it('3. Hashes passwords with bcryptjs and never stores plain-text passwords', async () => {
    await request(testApp).post('/api/auth/register').send(validStudent);

    const stored = mockUsers[0];
    expect(stored.password).not.toBe(validStudent.password);
    expect(stored.password.startsWith('$2')).toBe(true);
    const matches = await bcrypt.compare(validStudent.password, stored.password);
    expect(matches).toBe(true);
  });

  it('4. Logs in an existing user with valid credentials and returns JWT', async () => {
    await request(testApp).post('/api/auth/register').send(validStudent);

    const res = await request(testApp).post('/api/auth/login').send({
      email: validStudent.email,
      password: validStudent.password,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe(validStudent.email);
  });

  it('5. Rejects login with an incorrect password (401)', async () => {
    await request(testApp).post('/api/auth/register').send(validStudent);

    const res = await request(testApp).post('/api/auth/login').send({
      email: validStudent.email,
      password: 'WrongPassword999',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.token).toBeUndefined();
  });

  it('6. Rejects invalid registration data (missing name, invalid email, weak password)', async () => {
    const res = await request(testApp).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('7. Rejects /api/auth/me when JWT is missing (401)', async () => {
    const res = await request(testApp).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/no token/i);
  });

  it('8. Rejects /api/auth/me when JWT is invalid (401)', async () => {
    const res = await request(testApp)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/invalid token/i);
  });

  it('9. Rejects /api/auth/me when JWT is expired (401)', async () => {
    await request(testApp).post('/api/auth/register').send(validStudent);
    const expiredToken = jwt.sign(
      { id: mockUsers[0]._id, role: 'student' },
      process.env.JWT_SECRET,
      { expiresIn: '-1s' }
    );

    const res = await request(testApp)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/expired/i);
  });

  it('10. Returns authenticated user profile on /api/auth/me with valid JWT', async () => {
    const regRes = await request(testApp).post('/api/auth/register').send(validStudent);
    const token = regRes.body.token;

    const res = await request(testApp)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe(validStudent.email);
    expect(res.body.user.name).toBe(validStudent.name);
  });

  it('11. Blocks student user from admin-only route with 403', async () => {
    const regRes = await request(testApp).post('/api/auth/register').send(validStudent);
    const studentToken = regRes.body.token;

    const res = await request(testApp)
      .get('/api/test-admin-only')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/admin/i);
  });

  it('12. Allows provisioned admin user to access admin-only route (200)', async () => {
    const salt = await bcrypt.genSalt(10);
    const adminPasswordHash = await bcrypt.hash('AdminPass123', salt);
    mockUsers.push({
      _id: 'mock-admin-1',
      name: 'Admin User',
      email: 'admin@internhub.io',
      password: adminPasswordHash,
      role: 'admin',
      skills: [],
      bio: '',
      location: '',
      avatar: '',
      college: '',
      educationLevel: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const loginRes = await request(testApp).post('/api/auth/login').send({
      email: 'admin@internhub.io',
      password: 'AdminPass123',
    });

    const res = await request(testApp)
      .get('/api/test-admin-only')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.role).toBe('admin');
  });

  it('13. Never exposes password hash in register, login, or /api/auth/me responses', async () => {
    const regRes = await request(testApp).post('/api/auth/register').send(validStudent);
    const loginRes = await request(testApp).post('/api/auth/login').send({
      email: validStudent.email,
      password: validStudent.password,
    });
    const meRes = await request(testApp)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    for (const res of [regRes, loginRes, meRes]) {
      expect(res.body.user).toBeDefined();
      expect('password' in res.body.user).toBe(false);
      expect(JSON.stringify(res.body)).not.toContain('$2');
    }
  });
});
