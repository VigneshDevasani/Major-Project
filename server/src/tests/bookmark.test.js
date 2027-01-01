import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_for_vitest_only';

const mockUsers = [];
const mockInternships = [];

vi.mock('../models/Internship.js', () => {
  const Internship = {
    async findOne(query) {
      return mockInternships.find((i) => i.id === query.id) || null;
    },
    async findById(id) {
      return mockInternships.find((i) => i._id === id) || null;
    },
  };
  return { default: Internship };
});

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
        select() {
          return {
            populate() {
              if (!found) return Promise.resolve(null);
              const populatedBookmarks = found.bookmarks
                .map((bId) => mockInternships.find((i) => i._id === bId) || null)
                .filter(Boolean);
              return Promise.resolve({ ...found, bookmarks: populatedBookmarks });
            },
            then(resolve, reject) {
              if (!wrapped) return Promise.resolve(null).then(resolve, reject);
              const { password: _pw, ...safe } = wrapped;
              return Promise.resolve(safe).then(resolve, reject);
            },
          };
        },
      };
    },

    async findByIdAndUpdate(id, updateObj) {
      const user = mockUsers.find((u) => u._id === id);
      if (!user) return null;

      if (updateObj.$addToSet?.bookmarks) {
        const target = updateObj.$addToSet.bookmarks.toString();
        if (!user.bookmarks.some((b) => b.toString() === target)) {
          user.bookmarks.push(target);
        }
      }

      if (updateObj.$pull?.bookmarks) {
        const target = updateObj.$pull.bookmarks.toString();
        user.bookmarks = user.bookmarks.filter((b) => b.toString() !== target);
      }

      return wrapUser(user);
    },
  };

  return { default: User };
});

import app from '../app.js';

describe('Phase 5: User-Specific Bookmarks APIs', () => {
  let tokenUser1;
  let tokenUser2;

  beforeEach(() => {
    mockUsers.length = 0;
    mockInternships.length = 0;

    mockInternships.push(
      { _id: '650000000000000000000001', id: 'intern-1', title: 'React Intern', company: 'Razorpay' },
      { _id: '650000000000000000000002', id: 'intern-2', title: 'AI Intern', company: 'Swiggy' }
    );

    mockUsers.push(
      {
        _id: 'user-1',
        name: 'Student One',
        email: 'one@college.edu',
        role: 'student',
        bookmarks: [],
      },
      {
        _id: 'user-2',
        name: 'Student Two',
        email: 'two@college.edu',
        role: 'student',
        bookmarks: ['650000000000000000000002'],
      }
    );

    tokenUser1 = jwt.sign({ id: 'user-1', role: 'student' }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
    tokenUser2 = jwt.sign({ id: 'user-2', role: 'student' }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
  });

  it('1. Bookmarks an existing internship', async () => {
    const res = await request(app)
      .post('/api/users/bookmarks/intern-1')
      .set('Authorization', `Bearer ${tokenUser1}`);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.internshipId).toBe('intern-1');
    expect(mockUsers[0].bookmarks).toContain('650000000000000000000001');
  });

  it('2. Prevents duplicate bookmarks with 409', async () => {
    await request(app)
      .post('/api/users/bookmarks/intern-1')
      .set('Authorization', `Bearer ${tokenUser1}`);

    const res = await request(app)
      .post('/api/users/bookmarks/intern-1')
      .set('Authorization', `Bearer ${tokenUser1}`);

    expect(res.status).toBe(409);
    expect(mockUsers[0].bookmarks.length).toBe(1);
  });

  it('3. Returns only the logged-in user’s populated bookmarks', async () => {
    await request(app)
      .post('/api/users/bookmarks/intern-1')
      .set('Authorization', `Bearer ${tokenUser1}`);

    const res1 = await request(app)
      .get('/api/users/bookmarks')
      .set('Authorization', `Bearer ${tokenUser1}`);
    const res2 = await request(app)
      .get('/api/users/bookmarks')
      .set('Authorization', `Bearer ${tokenUser2}`);

    expect(res1.status).toBe(200);
    expect(res1.body.total).toBe(1);
    expect(res1.body.data[0].id).toBe('intern-1');

    expect(res2.status).toBe(200);
    expect(res2.body.total).toBe(1);
    expect(res2.body.data[0].id).toBe('intern-2');
  });

  it('4. Removes a bookmark', async () => {
    await request(app)
      .post('/api/users/bookmarks/intern-1')
      .set('Authorization', `Bearer ${tokenUser1}`);

    const res = await request(app)
      .delete('/api/users/bookmarks/intern-1')
      .set('Authorization', `Bearer ${tokenUser1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockUsers[0].bookmarks.length).toBe(0);
  });

  it('5. Checks bookmark status accurately', async () => {
    await request(app)
      .post('/api/users/bookmarks/intern-1')
      .set('Authorization', `Bearer ${tokenUser1}`);

    const checkTrue = await request(app)
      .get('/api/users/bookmarks/check/intern-1')
      .set('Authorization', `Bearer ${tokenUser1}`);
    const checkFalse = await request(app)
      .get('/api/users/bookmarks/check/intern-2')
      .set('Authorization', `Bearer ${tokenUser1}`);

    expect(checkTrue.status).toBe(200);
    expect(checkTrue.body.isBookmarked).toBe(true);
    expect(checkFalse.status).toBe(200);
    expect(checkFalse.body.isBookmarked).toBe(false);
  });

  it('6. Rejects bookmarking a non-existing internship with 404', async () => {
    const res = await request(app)
      .post('/api/users/bookmarks/intern-does-not-exist')
      .set('Authorization', `Bearer ${tokenUser1}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('7. Rejects unauthenticated bookmark requests with 401', async () => {
    const res = await request(app).get('/api/users/bookmarks');
    expect(res.status).toBe(401);
  });
});
