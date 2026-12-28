import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { app } from '../app.js';
import { prisma } from '../src/config/db.js';

describe('EcoSphere HTTP Auth, Document Access, Role & Registration Integration Tests', () => {
  let server;
  let baseUrl;
  const origUserFindUnique = prisma.user.findUnique;
  const origUserCreate = prisma.user.create;
  const origDeptFindFirst = prisma.department.findFirst;
  const origAuditLogCreate = prisma.auditLog.create;
  const origEmissionFactorCreate = prisma.emissionFactor.create;

  before(async () => {
    process.env.JWT_SECRET = 'ecosphere-isolated-test-jwt-secret';
    process.env.DATABASE_URL = 'postgresql://user:pass@127.0.0.1:5432/ecosphere_test?schema=public';
    prisma.auditLog.create = async () => ({});

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    prisma.user.findUnique = origUserFindUnique;
    prisma.user.create = origUserCreate;
    prisma.department.findFirst = origDeptFindFirst;
    prisma.auditLog.create = origAuditLogCreate;
    prisma.emissionFactor.create = origEmissionFactorCreate;
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('blocks unauthenticated document upload, dashboard, AI routes, and /uploads static paths', async () => {
    const uploadRes = await fetch(`${baseUrl}/api/documents/upload`, { method: 'POST' });
    assert.equal(uploadRes.status, 401);

    const dashRes = await fetch(`${baseUrl}/api/dashboard/summary`);
    assert.equal(dashRes.status, 401);

    const aiRes = await fetch(`${baseUrl}/api/ai/conversations`);
    assert.equal(aiRes.status, 401);

    const staticUploadsRes = await fetch(`${baseUrl}/uploads/test-invoice.pdf`);
    assert.equal(staticUploadsRes.status, 404);
  });

  it('gates document upload endpoint behind valid JWT authentication', async () => {
    const employeeUser = {
      id: 'user-emp-1',
      name: 'Employee User',
      email: 'emp@ecosphere.local',
      role: 'Employee',
      status: 'Active',
      isDeleted: false,
    };

    prisma.user.findUnique = async ({ where }) => (where?.id === employeeUser.id ? employeeUser : null);

    const badTokenRes = await fetch(`${baseUrl}/api/documents/upload`, {
      method: 'POST',
      headers: { Authorization: 'Bearer tampered.jwt.token' },
    });
    assert.equal(badTokenRes.status, 401);

    const empToken = jwt.sign({ id: employeeUser.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const authedNoFileRes = await fetch(`${baseUrl}/api/documents/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${empToken}` },
    });
    assert.equal(authedNoFileRes.status, 400);
  });

  it('enforces Admin/Manager RBAC on emission factor mutations and prevents role escalation on /register', async () => {
    const empUser = {
      id: 'user-emp-2',
      name: 'Standard Employee',
      email: 'std@ecosphere.local',
      role: 'Employee',
      status: 'Active',
      isDeleted: false,
    };
    const adminUser = {
      id: 'user-admin-1',
      name: 'Jane Admin',
      email: 'admin@ecosphere.local',
      role: 'Admin',
      status: 'Active',
      isDeleted: false,
    };

    prisma.user.findUnique = async ({ where }) => {
      if (where?.id === empUser.id) return empUser;
      if (where?.id === adminUser.id) return adminUser;
      return null;
    };
    prisma.department.findFirst = async () => ({
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Operations',
      isDeleted: false,
    });

    let createdRole = null;
    prisma.user.create = async ({ data }) => {
      createdRole = data.role;
      return {
        id: 'user-new-1',
        name: data.name,
        email: data.email,
        role: data.role,
        departmentId: data.departmentId,
      };
    };

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Self Register User',
        email: 'newuser@ecosphere.local',
        password: 'StrongPassword!123',
        departmentId: '00000000-0000-4000-8000-000000000001',
        role: 'Admin',
      }),
    });
    assert.equal(regRes.status, 201);
    assert.equal(createdRole, 'Employee');

    const empToken = jwt.sign({ id: empUser.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const forbiddenFactor = await fetch(`${baseUrl}/api/environmental/factors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${empToken}`,
      },
      body: JSON.stringify({ category: 'Diesel', factor: 2.68, unit: 'L', scope: 'Scope 1' }),
    });
    assert.equal(forbiddenFactor.status, 403);

    prisma.emissionFactor.create = async ({ data }) => ({ id: 'ef-1', ...data });
    const adminToken = jwt.sign({ id: adminUser.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const allowedFactor = await fetch(`${baseUrl}/api/environmental/factors`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ category: 'Diesel', factor: 2.68, unit: 'L', scope: 'Scope 1' }),
    });
    assert.equal(allowedFactor.status, 201);
  });
});
