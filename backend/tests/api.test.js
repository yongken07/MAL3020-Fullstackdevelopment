const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

process.env.JWT_SECRET = 'test_secret';
jest.setTimeout(30000);
const app = require('../server');
const User = require('../models/User');

let mongod;
const tokens = {};
const ids = {};
let roomId;

const as = (who) => ({ Authorization: `Bearer ${tokens[who]}` });

beforeAll(async () => {
  // TEST_MONGO_URI lets you point at any MongoDB; otherwise an in-memory server is started.
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri, { dbName: 'campuschat_test_' + Date.now(), serverSelectionTimeoutMS: 10000 });

  await User.create({
    studentId: 'admin1', password: await bcrypt.hash('pass1234', 10), name: 'Admin', role: 'admin'
  });
  for (const s of ['student1', 'student2', 'mod1']) {
    const r = await request(app).post('/api/auth/register').send({ studentId: s, password: 'pass1234', name: s });
    tokens[s] = r.body.token; ids[s] = r.body.user.id;
  }
  const a = await request(app).post('/api/auth/login').send({ studentId: 'admin1', password: 'pass1234' });
  tokens.admin1 = a.body.token; ids.admin1 = a.body.user.id;
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  if (mongod) await mongod.stop();
});

describe('Authentication', () => {
  test('registration always creates a student', async () => {
    const r = await request(app).post('/api/auth/register').send({ studentId: 'sneaky', password: 'x', role: 'admin' });
    expect(r.body.user.role).toBe('student');
  });
  test('duplicate student id rejected', async () => {
    const r = await request(app).post('/api/auth/register').send({ studentId: 'student1', password: 'x' });
    expect(r.status).toBe(400);
  });
  test('wrong password rejected', async () => {
    const r = await request(app).post('/api/auth/login').send({ studentId: 'student1', password: 'nope' });
    expect(r.status).toBe(400);
  });
  test('protected route needs a valid token', async () => {
    expect((await request(app).get('/api/rooms')).status).toBe(401);
    expect((await request(app).get('/api/rooms').set('Authorization', 'Bearer junk')).status).toBe(401);
  });
});

describe('Users', () => {
  test('read and update own profile', async () => {
    expect((await request(app).get('/api/users/me').set(as('student1'))).body.studentId).toBe('student1');
    const r = await request(app).put('/api/users/me').set(as('student1')).send({ name: 'New Name', role: 'admin' });
    expect(r.body.name).toBe('New Name');
    expect(r.body.role).toBe('student');
  });
  test('students cannot list users or change roles', async () => {
    expect((await request(app).get('/api/users').set(as('student1'))).status).toBe(403);
    expect((await request(app).put(`/api/users/${ids.student2}`).set(as('student1')).send({ role: 'admin' })).status).toBe(403);
  });
  test('admin can list users', async () => {
    const r = await request(app).get('/api/users').set(as('admin1'));
    expect(r.status).toBe(200);
    expect(r.body[0].password).toBeUndefined();
  });
  test('deactivated user cannot log in or use old token', async () => {
    const reg = await request(app).post('/api/auth/register').send({ studentId: 'leaver', password: 'pw' });
    const h = { Authorization: `Bearer ${reg.body.token}` };
    expect((await request(app).delete('/api/users/me').set(h)).status).toBe(200);
    expect((await request(app).get('/api/users/me').set(h)).status).toBe(401);
    expect((await request(app).post('/api/auth/login').send({ studentId: 'leaver', password: 'pw' })).status).toBe(400);
  });
});

describe('Rooms', () => {
  test('only admin can create rooms', async () => {
    expect((await request(app).post('/api/rooms').set(as('student1')).send({ name: 'Nope' })).status).toBe(403);
    const r = await request(app).post('/api/rooms').set(as('admin1')).send({ name: 'Gaming-Club', description: 'Games' });
    expect(r.status).toBe(201);
    roomId = r.body._id;
  });
  test('duplicate room name rejected', async () => {
    expect((await request(app).post('/api/rooms').set(as('admin1')).send({ name: 'Gaming-Club' })).status).toBe(400);
  });
  test('students can browse rooms', async () => {
    const r = await request(app).get('/api/rooms').set(as('student1'));
    expect(r.body.map((x) => x.name)).toContain('Gaming-Club');
  });
  test('admin updates description', async () => {
    const r = await request(app).put(`/api/rooms/${roomId}`).set(as('admin1')).send({ description: 'Updated' });
    expect(r.body.description).toBe('Updated');
  });
  test('invalid id returns 400, not a crash', async () => {
    expect((await request(app).get('/api/rooms/123').set(as('student1'))).status).toBe(400);
  });
});

describe('Messages & moderation', () => {
  let msgId;
  test('student posts, reads and edits own message', async () => {
    const p = await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student1')).send({ text: 'hello' });
    expect(p.status).toBe(201);
    msgId = p.body._id;
    const g = await request(app).get(`/api/rooms/${roomId}/messages`).set(as('student2'));
    expect(g.body).toHaveLength(1);
    expect(g.body[0].sender.studentId).toBe('student1');
    const e = await request(app).put(`/api/messages/${msgId}`).set(as('student1')).send({ text: 'hello!' });
    expect(e.body.edited).toBe(true);
  });
  test('replies are saved and returned with the original quote', async () => {
    const original = await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student1')).send({ text: 'Original reply target' });
    const reply = await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student2')).send({ text: 'Reply text', replyTo: original.body._id });
    expect(reply.status).toBe(201);
    expect(reply.body.replyTo.text).toBe('Original reply target');
    expect(reply.body.replyTo.sender.name).toBe('New Name');
    const messages = await request(app).get(`/api/rooms/${roomId}/messages`).set(as('student2'));
    expect(messages.body.find((message) => message._id === reply.body._id).replyTo.text).toBe('Original reply target');
  });
  test('reply to a message in another room is refused', async () => {
    const otherRoom = await request(app).post('/api/rooms').set(as('admin1')).send({ name: 'Reply-Other-Room' });
    const original = await request(app).post(`/api/rooms/${otherRoom.body._id}/messages`).set(as('student1')).send({ text: 'Other room original' });
    const reply = await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student2')).send({ text: 'Wrong room reply', replyTo: original.body._id });
    expect(reply.status).toBe(400);
    expect(reply.body.msg).toBe('Original message must be in the same room');
  });
  test('reply to a non-existent message is refused', async () => {
    const reply = await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student2')).send({ text: 'Missing original', replyTo: new mongoose.Types.ObjectId().toString() });
    expect(reply.status).toBe(404);
    expect(reply.body.msg).toBe('Original message not found');
  });
  test('a reply remains available after its original is deleted', async () => {
    const original = await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student1')).send({ text: 'Delete this original' });
    const reply = await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student2')).send({ text: 'Keep this reply', replyTo: original.body._id });
    expect((await request(app).delete(`/api/messages/${original.body._id}`).set(as('student1'))).status).toBe(200);
    const messages = await request(app).get(`/api/rooms/${roomId}/messages`).set(as('student2'));
    const storedReply = messages.body.find((message) => message._id === reply.body._id);
    expect(storedReply.replyTo).toBeNull();
    expect(storedReply.replyPreview.text).toBe('Delete this original');
  });  test('empty message rejected', async () => {
    expect((await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student1')).send({ text: '  ' })).status).toBe(400);
  });
  test('cannot edit or delete someone else\'s message as a plain student', async () => {
    expect((await request(app).put(`/api/messages/${msgId}`).set(as('student2')).send({ text: 'x' })).status).toBe(403);
    expect((await request(app).delete(`/api/messages/${msgId}`).set(as('student2'))).status).toBe(403);
  });
  test('admin appoints moderator; student cannot', async () => {
    expect((await request(app).post(`/api/rooms/${roomId}/moderators`).set(as('student1')).send({ userId: ids.mod1 })).status).toBe(403);
    const r = await request(app).post(`/api/rooms/${roomId}/moderators`).set(as('admin1')).send({ userId: ids.mod1 });
    expect(r.status).toBe(200);
    expect((await User.findById(ids.mod1)).role).toBe('moderator');
  });
  test('moderator deletes message and it is logged', async () => {
    expect((await request(app).delete(`/api/messages/${msgId}`).set(as('mod1'))).status).toBe(200);
    const logs = await request(app).get('/api/logs').set(as('admin1'));
    expect(logs.body.some((l) => l.action === 'DELETE_MESSAGE')).toBe(true);
  });
  test('moderator mutes a student; muted student cannot post', async () => {
    const m = await request(app).post(`/api/rooms/${roomId}/mute`).set(as('mod1')).send({ userId: ids.student2, minutes: 5 });
    expect(m.status).toBe(200);
    expect((await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student2')).send({ text: 'hi' })).status).toBe(403);
    expect((await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student1')).send({ text: 'still ok' })).status).toBe(201);
  });
  test('sending works again after a mute expires', async () => {
    await mongoose.model('Room').updateOne({ _id: roomId, 'mutedUsers.user': ids.student2 }, { $set: { 'mutedUsers.$[mute].until': new Date(Date.now() - 1000) } }, { arrayFilters: [{ 'mute.user': ids.student2 }] });
    expect((await request(app).post(`/api/rooms/${roomId}/messages`).set(as('student2')).send({ text: 'unmuted' })).status).toBe(201);
  });
  
  test('students cannot mute; moderators cannot mute admins or moderate other rooms', async () => {
    expect((await request(app).post(`/api/rooms/${roomId}/mute`).set(as('student1')).send({ userId: ids.student2 })).status).toBe(403);
    expect((await request(app).post(`/api/rooms/${roomId}/mute`).set(as('mod1')).send({ userId: ids.admin1 })).status).toBe(403);
    const other = await request(app).post('/api/rooms').set(as('admin1')).send({ name: 'Debate' });
    expect((await request(app).post(`/api/rooms/${other.body._id}/mute`).set(as('mod1')).send({ userId: ids.student1 })).status).toBe(403);
  });
  test('only admin reads logs', async () => {
    expect((await request(app).get('/api/logs').set(as('mod1'))).status).toBe(403);
    const logs = await request(app).get('/api/logs').set(as('admin1'));
    expect(logs.body.map((l) => l.action)).toEqual(expect.arrayContaining(['ASSIGN_MODERATOR', 'MUTE_USER']));
  });
  test('admin can view a moderation report calculated in a worker', async () => {
    expect((await request(app).get('/api/admin/reports/moderation').set(as('mod1'))).status).toBe(403);
    const report = await request(app).get('/api/admin/reports/moderation').set(as('admin1'));
    expect(report.status).toBe(200);
    expect(report.body.totalLogs).toBeGreaterThan(0);
    expect(report.body.actionsPerModerator).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: 'mod1' })
    ]));
    expect(report.body.actionsPerRoom).toEqual(expect.arrayContaining([
      expect.objectContaining({ label: 'Gaming-Club' })
    ]));
    expect(report.body.actionsPerDay[0]).toEqual(expect.objectContaining({ date: expect.any(String), count: expect.any(Number) }));
  });
  test('deleting a room removes its messages', async () => {
    expect((await request(app).delete(`/api/rooms/${roomId}`).set(as('admin1'))).status).toBe(200);
    expect((await request(app).get(`/api/rooms/${roomId}/messages`).set(as('student1'))).status).toBe(404);
    expect(await mongoose.model('Message').countDocuments({ room: roomId })).toBe(0);
  });
});
