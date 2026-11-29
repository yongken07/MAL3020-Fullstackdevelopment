const express = require('express');
const router = express.Router();
const ModerationLog = require('../models/ModerationLog');
const { auth, requireRole } = require('../middleware/auth');

router.get('/', auth, requireRole('admin'), async (req, res) => {
  const filter = {};
  if (req.query.room) filter.room = req.query.room;
  const logs = await ModerationLog.find(filter).sort({ createdAt: -1 }).limit(200)
    .populate('performedBy', 'name studentId').populate('targetUser', 'name studentId').populate('room', 'name');
  res.json(logs);
});

module.exports = router;
