import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_for_vitest_only';

const mockUsers = [];

vi.mock('../models/User.js', () => {
  const wrapUser = (record) => ({
    ...record,
    toObject() {
      return { ...record };
    },
  });

  const User = {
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

    findByIdAndUpdate(id, updateObj) {
      const idx = mockUsers.findIndex((u) => u._id === id);
      const updated = idx === -1 ? null : Object.assign(mockUsers[idx], updateObj.$set || {});
      if (updated) updated.updatedAt = new Date().toISOString();
      const wrapped = updated ? wrapUser(updated) : null;
      return {
        select() {
          if (!wrapped) return Promise.resolve(null);
          const { password: _pw, ...safe } = wrapped;
          return Promise.resolve(safe);
        },
      };
    },
  };

  return { default: User };
});

import app from '../app.js';

describe('Phase 5: Student Profile & Skills APIs', () => {
  let studentToken;

  beforeEach(() => {
    mockUsers.length = 0;
    const now = new Date().toISOString();
    mockUsers.push({
      _id: 'student-1',
      name: 'Rahul Sharma',
      email: 'rahul@college.edu',
      password: '$2a$10$hashedpassword',
      role: 'student',
      skills: ['React', 'JavaScript'],
      bio: 'CSE student',
      location: 'Bengaluru',
      avatar: 'https://example.com/avatar.png',
      college: 'NIT',
      educationLevel: 'B.Tech CSE',
      bookmarks: [],
      createdAt: now,
      updatedAt: now,
    });

    studentToken = jwt.sign(
      { id: 'student-1', role: 'student' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  it('1. Gets authenticated user profile without password', async () => {
    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('rahul@college.edu');
    expect(res.body.user.password).toBeUndefined();
  });

  it('2. Updates student profile successfully', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        name: 'Rahul K. Sharma',
        bio: 'Updated bio',
        location: 'Hyderabad',
        college: 'IIIT Hyderabad',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.name).toBe('Rahul K. Sharma');
    expect(res.body.user.location).toBe('Hyderabad');
    expect(res.body.user.college).toBe('IIIT Hyderabad');
  });

  it('3. Rejects unauthenticated profile requests with 401', async () => {
    const res = await request(app).get('/api/users/profile');
    expect(res.status).toBe(401);
  });

  it('4. Rejects attempts to change role via profile update', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ role: 'admin', name: 'Hacker' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(mockUsers[0].role).toBe('student');
  });

  it('5. Rejects invalid profile data (short name / invalid avatar URL)', async () => {
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'A', avatar: 'not-a-valid-url' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('6. Replaces skills array with trimmed and deduplicated values', async () => {
    const res = await request(app)
      .put('/api/users/skills')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ skills: ['  Python  ', 'Node.js', 'python', '', 'Docker'] });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.skills).toEqual(['Python', 'Node.js', 'Docker']);
  });

  it('7. Adds skills without creating case-insensitive duplicates', async () => {
    const res = await request(app)
      .post('/api/users/skills')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ skills: ['react', 'MongoDB', 'TypeScript', 'mongodb'] });

    expect(res.status).toBe(200);
    expect(res.body.skills).toEqual(['React', 'JavaScript', 'MongoDB', 'TypeScript']);
  });

  it('8. Removes a skill from profile', async () => {
    const res = await request(app)
      .delete('/api/users/skills/JavaScript')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.skills).toEqual(['React']);
  });
});
