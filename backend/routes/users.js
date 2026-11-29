const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');

router.get('/me', auth, (req, res) => res.json(req.user));

router.put('/me', auth, async (req, res) => {
  try {
    if (!req.body.name || !req.body.name.trim()) return res.status(400).json({ msg: 'name is required' });
    req.user.name = req.body.name.trim();
    await req.user.save();
    res.json(req.user);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/me', auth, async (req, res) => {
  try {
    req.user.isActive = false;
    await req.user.save();
    res.json({ msg: 'Account deactivated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/', auth, requireRole('admin'), async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json(users);
});

router.put('/:id', auth, requireRole('admin'), async (req, res) => {
  try {
    const { role, isActive } = req.body;
    const update = {};
    if (role !== undefined) {
      if (!['student', 'moderator', 'admin'].includes(role)) return res.status(400).json({ msg: 'Invalid role' });
      update.role = role;
    }
    if (isActive !== undefined) update.isActive = !!isActive;
    const user = await User.findByIdAndUpdate(req.params.id, update, { returnDocument: 'after' }).select('-password');
    if (!user) return res.status(404).json({ msg: 'User not found' });
    res.json(user);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;
