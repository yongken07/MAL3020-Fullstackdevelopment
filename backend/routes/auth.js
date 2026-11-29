const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();
const makeResponse = (user) => ({ id: user._id, studentId: user.studentId, name: user.name, role: user.role });
const makeToken = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  try {
    const { studentId, password, name } = req.body;
    if (!studentId || !password) return res.status(400).json({ msg: 'studentId and password are required' });
    if (await User.exists({ studentId })) return res.status(400).json({ msg: 'Student ID already registered' });
    const user = await User.create({
      studentId,
      password: await bcrypt.hash(password, 10),
      name: name || 'Student',
      role: 'student'
    });
    res.json({ token: makeToken(user), user: makeResponse(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { studentId, password } = req.body;
    const user = await User.findOne({ studentId });
    if (!user || !user.isActive || !password || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }
    res.json({ token: makeToken(user), user: makeResponse(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
