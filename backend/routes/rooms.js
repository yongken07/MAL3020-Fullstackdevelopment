const express = require('express');
const router = express.Router();
const Room = require('../models/Room');
const User = require('../models/User');
const Message = require('../models/Message');
const ModerationLog = require('../models/ModerationLog');
const { auth, requireRole } = require('../middleware/auth');

const isRoomMod = (room, user) =>
  user.role === 'admin' || room.moderators.some((m) => m.equals(user._id));

router.get('/', auth, async (req, res) => {
  try {
    const rooms = await Room.find().select('-mutedUsers').populate('moderators', 'name studentId').sort({ name: 1 });
    const roomIds = rooms.map((room) => room._id);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const totals = await Message.aggregate([
      { $match: { room: { $in: roomIds } } },
      { $group: {
        _id: '$room',
        messageCount: { $sum: 1 },
        todayMessageCount: { $sum: { $cond: [{ $gte: ['$createdAt', today] }, 1, 0] } }
      } }
    ]);
    const counts = new Map(totals.map((total) => [String(total._id), total]));
    res.json(rooms.map((room) => {
      const result = room.toObject();
      const count = counts.get(String(room._id));
      result.messageCount = count?.messageCount || 0;
      result.todayMessageCount = count?.todayMessageCount || 0;
      result.activeUsers = req.app.locals.roomMembers?.get(String(room._id))?.size || 0;
      return result;
    }));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const room = await Room.findById(req.params.id).populate('moderators', 'name studentId');
    if (!room) return res.status(404).json({ msg: 'Room not found' });
    const result = room.toObject();
    const mute = room.mutedUsers.find((entry) => entry.user.equals(req.user._id) && entry.until > new Date());
    if (mute) result.myMuteUntil = mute.until;
    delete result.mutedUsers;
    res.json(result);
  } catch { res.status(400).json({ msg: 'Invalid room id' }); }
});

router.post('/', auth, requireRole('admin'), async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ msg: 'Room name is required' });
    if (await Room.findOne({ name })) return res.status(400).json({ msg: 'Room name already exists' });
    const room = await Room.create({ name, description, createdBy: req.user._id });
    res.status(201).json(room);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', auth, requireRole('admin'), async (req, res) => {
  try {
    const update = {};
    if (req.body.name !== undefined) update.name = req.body.name;
    if (req.body.description !== undefined) update.description = req.body.description;
    const room = await Room.findByIdAndUpdate(req.params.id, update, { returnDocument: 'after' });
    if (!room) return res.status(404).json({ msg: 'Room not found' });
    res.json(room);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.delete('/:id', auth, requireRole('admin'), async (req, res) => {
  try {
    const room = await Room.findByIdAndDelete(req.params.id);
    if (!room) return res.status(404).json({ msg: 'Room not found' });
    await Message.deleteMany({ room: room._id });
    res.json({ msg: 'Room and its messages deleted' });
  } catch { res.status(400).json({ msg: 'Invalid room id' }); }
});

router.post('/:id/moderators', auth, requireRole('admin'), async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    const user = await User.findById(req.body.userId);
    if (!room || !user) return res.status(404).json({ msg: 'Room or user not found' });
    if (user.role === 'admin') return res.status(400).json({ msg: 'Admins already have full access' });
    if (!room.moderators.some((m) => m.equals(user._id))) room.moderators.push(user._id);
    user.role = 'moderator';
    await Promise.all([room.save(), user.save()]);
    await ModerationLog.create({ action: 'ASSIGN_MODERATOR', performedBy: req.user._id, targetUser: user._id, room: room._id });
    res.json(room);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.delete('/:id/moderators/:userId', auth, requireRole('admin'), async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ msg: 'Room not found' });
    room.moderators = room.moderators.filter((m) => !m.equals(req.params.userId));
    await room.save();
    // Demote to student if they no longer moderate any room
    if (!(await Room.exists({ moderators: req.params.userId }))) {
      await User.updateOne({ _id: req.params.userId, role: 'moderator' }, { role: 'student' });
    }
    await ModerationLog.create({ action: 'REMOVE_MODERATOR', performedBy: req.user._id, targetUser: req.params.userId, room: room._id });
    res.json(room);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.post('/:id/mute', auth, requireRole('moderator', 'admin'), async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ msg: 'Room not found' });
    if (!isRoomMod(room, req.user)) return res.status(403).json({ msg: 'You do not moderate this room' });

    const { userId, minutes = 10 } = req.body;
    const target = await User.findById(userId);
    if (!target) return res.status(404).json({ msg: 'User not found' });
    if (target.role === 'admin' || target.role === 'moderator') {
      return res.status(403).json({ msg: 'Cannot mute an admin or moderator' });
    }
    const mins = Number(minutes);
    if (!(mins > 0 && mins <= 10080)) return res.status(400).json({ msg: 'minutes must be between 1 and 10080' });

    const until = new Date(Date.now() + mins * 60000);
    room.mutedUsers = room.mutedUsers.filter((m) => !m.user.equals(target._id) && m.until > new Date());
    room.mutedUsers.push({ user: target._id, until });
    await room.save();
    await ModerationLog.create({
      action: 'MUTE_USER', performedBy: req.user._id, targetUser: target._id, room: room._id,
      details: `Muted for ${mins} minute(s)`
    });
    req.app.locals.io?.to('room:' + room._id).emit('room:muted', { roomId: String(room._id), userId: String(target._id), until });

    req.app.locals.io?.to('user:' + target._id).emit('user:muted', { roomId: String(room._id), until });
    res.json({ msg: 'User muted', until });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;



