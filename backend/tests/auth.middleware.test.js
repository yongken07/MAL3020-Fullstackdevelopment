jest.mock('jsonwebtoken', () => ({ verify: jest.fn() }));
jest.mock('../models/User', () => ({ findById: jest.fn() }));

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');

const response = () => {
  const res = { status: jest.fn() };
  res.status.mockReturnValue(res);
  res.json = jest.fn();
  return res;
};

beforeEach(() => jest.clearAllMocks());

describe('auth middleware', () => {
  test('rejects a request without an authorization header', async () => {
    const res = response();
    await auth({ headers: {} }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('rejects a request with a non-Bearer authorization header', async () => {
    const res = response();
    await auth({ headers: { authorization: 'Basic value' } }, res, jest.fn());
    expect(res.json).toHaveBeenCalledWith({ msg: 'No token, authorization denied' });
  });

  test('attaches an active user for a valid token', async () => {
    const user = { id: 'user-1', isActive: true };
    jwt.verify.mockReturnValue({ id: 'user-1' });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });
    const req = { headers: { authorization: 'Bearer valid-token' } };
    const next = jest.fn();
    await auth(req, response(), next);
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalled();
  });

  test('rejects an invalid token', async () => {
    jwt.verify.mockImplementation(() => { throw new Error('invalid'); });
    const res = response();
    await auth({ headers: { authorization: 'Bearer invalid-token' } }, res, jest.fn());
    expect(res.json).toHaveBeenCalledWith({ msg: 'Token is not valid' });
  });

  test('rejects a deactivated user', async () => {
    jwt.verify.mockReturnValue({ id: 'user-1' });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue({ isActive: false }) });
    const res = response();
    await auth({ headers: { authorization: 'Bearer valid-token' } }, res, jest.fn());
    expect(res.json).toHaveBeenCalledWith({ msg: 'User not found or deactivated' });
  });
});

describe('requireRole middleware', () => {
  test('rejects a missing user', () => {
    const res = response();
    requireRole('admin')({}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('rejects a user with a different role', () => {
    const res = response();
    requireRole('admin')({ user: { role: 'student' } }, res, jest.fn());
    expect(res.json).toHaveBeenCalledWith({ msg: 'Access denied: insufficient role' });
  });

  test('allows a user with an accepted role', () => {
    const next = jest.fn();
    requireRole('admin', 'moderator')({ user: { role: 'moderator' } }, response(), next);
    expect(next).toHaveBeenCalled();
  });
});
