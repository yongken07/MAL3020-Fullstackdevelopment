const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const roomRoutes = require('./routes/rooms');
const messageRoutes = require('./routes/messages');
const logRoutes = require('./routes/logs');
const adminRoutes = require('./routes/admin');

const app = express();
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';
app.use(cors({ origin: frontendOrigin, credentials: true }));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api', messageRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/admin', adminRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/', (req, res) => res.send('CampusChat API is up and running!'));
app.use((req, res) => res.status(404).json({ msg: 'Route not found' }));

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: frontendOrigin, credentials: true } });
  app.locals.roomMembers = new Map();
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Unauthorized'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user || !user.isActive) return next(new Error('Unauthorized'));
      socket.user = user;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });
  const joinRoom = (socket, roomId) => {
    if (typeof roomId !== 'string' || socket.data.roomIds?.has(roomId)) return;
    socket.data.roomIds.add(roomId);
    socket.join(`room:${roomId}`);
    const members = app.locals.roomMembers.get(roomId) || new Map();
    const userId = String(socket.user._id);
    members.set(userId, (members.get(userId) || 0) + 1);
    app.locals.roomMembers.set(roomId, members);
  };
  const leaveRoom = (socket, roomId) => {
    if (typeof roomId !== 'string' || !socket.data.roomIds?.has(roomId)) return;
    socket.data.roomIds.delete(roomId);
    socket.leave(`room:${roomId}`);
    const members = app.locals.roomMembers.get(roomId);
    const userId = String(socket.user._id);
    if (!members) return;
    const remaining = (members.get(userId) || 1) - 1;
    if (remaining > 0) members.set(userId, remaining); else members.delete(userId);
    if (!members.size) app.locals.roomMembers.delete(roomId);
  };
  io.on('connection', (socket) => {
    socket.data.roomIds = new Set();
    socket.join(`user:${socket.user._id}`);
    socket.on('room:join', (roomId) => joinRoom(socket, roomId));
    socket.on('room:leave', (roomId) => leaveRoom(socket, roomId));
    socket.on('disconnect', () => [...socket.data.roomIds].forEach((roomId) => leaveRoom(socket, roomId)));
    socket.on('typing:start', (roomId) => {
      if (typeof roomId === 'string') socket.to(`room:${roomId}`).emit('typing:start', { roomId, userId: String(socket.user._id), name: socket.user.name });
    });
    socket.on('typing:stop', (roomId) => {
      if (typeof roomId === 'string') socket.to(`room:${roomId}`).emit('typing:stop', { roomId, userId: String(socket.user._id) });
    });
  });
  app.locals.io = io;
  if (process.env.MONGO_URI && process.env.MONGO_URI !== 'your_mongodb_connection_string_here') {
    mongoose.connect(process.env.MONGO_URI).then(() => {
      console.log('MongoDB Connected');
      server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    }).catch((err) => console.error('MongoDB Connection Error:', err));
  } else {
    server.listen(PORT, () => console.log(`Server running on port ${PORT} (Standalone mode - No MongoDB URI set)`));
  }
}

module.exports = app;
