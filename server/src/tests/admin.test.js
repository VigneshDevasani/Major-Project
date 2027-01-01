import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_for_vitest_only';

const mockUsers = [];
const mockInternships = [];
let internshipSeq = 100;

vi.mock('../models/User.js', () => {
  const User = {
    findById(id) {
      const found = mockUsers.find((u) => u._id === id) || null;
      return {
        select() {
          if (!found) return Promise.resolve(null);
          const { password: _pw, ...safe } = found;
          return Promise.resolve(safe);
        },
      };
    },
    async countDocuments(query = {}) {
      if (query.role) {
        return mockUsers.filter((u) => u.role === query.role).length;
      }
      return mockUsers.length;
    },
    async updateMany(filter, update) {
      const pullId = update.$pull?.bookmarks?.toString();
      if (pullId) {
        for (const u of mockUsers) {
          u.bookmarks = (u.bookmarks || []).filter((b) => b.toString() !== pullId);
        }
      }
      return { modifiedCount: 1 };
    },
  };
  return { default: User };
});

vi.mock('../models/Internship.js', () => {
  const Internship = {
    async findOne(query) {
      return mockInternships.find((i) => i.id === query.id) || null;
    },
    async findById(id) {
      return mockInternships.find((i) => i._id === id) || null;
    },
    async create(data) {
      const doc = {
        _id: `650000000000000000000${internshipSeq++}`,
        status: 'Active',
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      mockInternships.push(doc);
      return doc;
    },
    async findByIdAndUpdate(id, updateObj) {
      const item = mockInternships.find((i) => i._id === id);
      if (!item) return null;
      Object.assign(item, updateObj.$set || {});
      item.updatedAt = new Date().toISOString();
      return item;
    },
    async findByIdAndDelete(id) {
      const idx = mockInternships.findIndex((i) => i._id === id);
      if (idx === -1) return null;
      const [removed] = mockInternships.splice(idx, 1);
      return removed;
    },
    async countDocuments(query = {}) {
      if (query.status) {
        return mockInternships.filter((i) => i.status === query.status).length;
      }
      return mockInternships.length;
    },
    async aggregate(pipeline) {
      const groupField = pipeline[0]?.$group?._id?.replace('$', '');
      const counts = {};
      for (const item of mockInternships) {
        const key = item[groupField];
        counts[key] = (counts[key] || 0) + 1;
      }
      return Object.entries(counts).map(([k, count]) => ({
        [groupField]: k,
        count,
      }));
    },
    find() {
      return {
        sort() {
          return this;
        },
        limit(n) {
          this._limit = n;
          return this;
        },
        select() {
          return this;
        },
        lean() {
          return Promise.resolve(mockInternships.slice(0, this._limit || 5));
        },
      };
    },
  };
  return { default: Internship };
});

import app from '../app.js';

describe('Phase 5: Protected Admin CRUD & Stats APIs', () => {
  let adminToken;
  let studentToken;

  const validInternshipPayload = {
    id: 'intern-new-1',
    title: 'Backend Node.js Intern',
    company: 'Postman',
    location: 'Bengaluru',
    workMode: 'Hybrid',
    stipend: '₹40,000 / month',
    stipendAmount: 40000,
    duration: '6 Months',
    durationMonths: 6,
    skills: ['Node.js', 'Express', 'MongoDB'],
    category: 'Web Development',
    description: 'Build scalable developer APIs.',
    source: 'LinkedIn',
    applicationUrl: 'https://linkedin.com/jobs/view/123',
    postedDate: '2026-12-30',
    deadline: '2027-01-30',
  };

  beforeEach(() => {
    mockUsers.length = 0;
    mockInternships.length = 0;
    internshipSeq = 100;

    mockUsers.push(
      { _id: 'admin-1', name: 'Admin', email: 'admin@internhub.io', role: 'admin', bookmarks: [] },
      {
        _id: 'student-1',
        name: 'Student',
        email: 'student@college.edu',
        role: 'student',
        bookmarks: ['650000000000000000000001'],
      }
    );

    mockInternships.push({
      _id: '650000000000000000000001',
      id: 'intern-1',
      title: 'Frontend Intern',
      company: 'Razorpay',
      location: 'Bengaluru',
      workMode: 'Hybrid',
      stipend: '₹35,000 / month',
      stipendAmount: 35000,
      duration: '6 Months',
      durationMonths: 6,
      category: 'Web Development',
      description: 'Frontend UI role',
      source: 'Company Career Page',
      applicationUrl: 'https://razorpay.com/jobs/1',
      postedDate: '2026-11-05',
      deadline: '2026-12-31',
      status: 'Active',
    });

    adminToken = jwt.sign({ id: 'admin-1', role: 'admin' }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
    studentToken = jwt.sign({ id: 'student-1', role: 'student' }, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });
  });

  it('1. Creates an internship as admin (201)', async () => {
    const res = await request(app)
      .post('/api/internships')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validInternshipPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe('intern-new-1');
    expect(mockInternships.length).toBe(2);
  });

  it('2. Rejects internship creation by student (403)', async () => {
    const res = await request(app)
      .post('/api/internships')
      .set('Authorization', `Bearer ${studentToken}`)
      .send(validInternshipPayload);

    expect(res.status).toBe(403);
  });

  it('3. Rejects internship creation without authentication (401)', async () => {
    const res = await request(app)
      .post('/api/internships')
      .send(validInternshipPayload);

    expect(res.status).toBe(401);
  });

  it('4. Updates an existing internship partially as admin (200)', async () => {
    const res = await request(app)
      .put('/api/internships/intern-1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stipend: '₹42,000 / month', stipendAmount: 42000 });

    expect(res.status).toBe(200);
    expect(res.body.data.stipendAmount).toBe(42000);
    expect(res.body.data.title).toBe('Frontend Intern');
  });

  it('5. Rejects internship update by student (403)', async () => {
    const res = await request(app)
      .put('/api/internships/intern-1')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ stipendAmount: 99999 });

    expect(res.status).toBe(403);
  });

  it('6. Deletes an internship as admin and cleans up user bookmarks (200)', async () => {
    const res = await request(app)
      .delete('/api/internships/intern-1')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockInternships.length).toBe(0);
    expect(mockUsers[1].bookmarks.length).toBe(0);
  });

  it('7. Rejects internship deletion by student (403)', async () => {
    const res = await request(app)
      .delete('/api/internships/intern-1')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
    expect(mockInternships.length).toBe(1);
  });

  it('8. Returns admin statistics as admin (200)', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.stats.totalInternships).toBe(1);
    expect(res.body.stats.totalStudents).toBe(1);
    expect(res.body.stats.totalAdmins).toBe(1);
    expect(res.body.stats.totalUsers).toBe(2);
    expect(Array.isArray(res.body.stats.byCategory)).toBe(true);
    expect(Array.isArray(res.body.stats.byWorkMode)).toBe(true);
  });

  it('9. Rejects admin statistics for student (403)', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
  });

  it('10. Rejects duplicate internship IDs (409) and invalid input (400)', async () => {
    const dupRes = await request(app)
      .post('/api/internships')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validInternshipPayload, id: 'intern-1' });

    expect(dupRes.status).toBe(409);

    const badRes = await request(app)
      .post('/api/internships')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'A' });

    expect(badRes.status).toBe(400);
  });
});
