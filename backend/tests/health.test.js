const request = require('supertest');
const app = require('../server');

describe('health endpoint', () => {
  test('returns an ok status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});