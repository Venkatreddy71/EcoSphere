import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { protect, authorize } from '../src/middleware/auth.middleware.js';

function mockRes() {
  return {
    code: 200,
    payload: null,
    status(c) {
      this.code = c;
      return this;
    },
    json(data) {
      this.payload = data;
      return this;
    },
  };
}

describe('EcoSphere auth & RBAC middleware security checks', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const req = { headers: {} };
    const res = mockRes();
    let nextCalled = false;
    await protect(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(res.code, 401);
  });

  it('fails closed (500) when JWT_SECRET is unset', async () => {
    delete process.env.JWT_SECRET;
    const req = { headers: { authorization: 'Bearer invalid.jwt.token' } };
    const res = mockRes();
    let nextCalled = false;
    await protect(req, res, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(res.code, 500);
    assert.match(res.payload.message, /not configured/i);
  });

  it('enforces authorize(...roles) RBAC guard', () => {
    const guard = authorize('Admin', 'Manager');
    const resForbidden = mockRes();
    let called = false;
    guard({ user: { role: 'Employee' } }, resForbidden, () => {
      called = true;
    });
    assert.equal(called, false);
    assert.equal(resForbidden.code, 403);

    const resAllowed = mockRes();
    guard({ user: { role: 'Admin' } }, resAllowed, () => {
      called = true;
    });
    assert.equal(called, true);
  });
});
