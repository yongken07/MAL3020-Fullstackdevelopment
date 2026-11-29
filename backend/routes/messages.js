const express = require('express');
const router = express.Router();
const Room = require('../models/Room');
const Message = require('../models/Message');
const ModerationLog = require('../models/ModerationLog');
const { auth } = require('../middleware/auth');

const replyPopulate = {
  path: 'replyTo',
  populate: { path: 'sender', select: 'name studentId role' }
};
const populateMessage = (query) => query.populate('sender', 'name studentId role').populate(replyPopulate);
const populateDocument = async (message) => {
  await message.populate('sender', 'name studentId role');
  await message.populate(replyPopulate);
  return message;
};

router.get('/rooms/:roomId/messages', auth, async (req, res) => {
  try {
    if (!(await Room.exists({ _id: req.params.roomId }))) return res.status(404).json({ msg: 'Room not found' });
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const filter = { room: req.params.roomId };
    if (req.query.before) filter.createdAt = { $lt: new Date(req.query.before) };
    const messages = await populateMessage(Message.find(filter).sort({ createdAt: -1 }).limit(limit));
    res.json(messages.reverse());
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.post('/rooms/:roomId/messages', auth, async (req, res) => {
  try {
    const room = await Room.findById(req.params.roomId);
    if (!room) return res.status(404).json({ msg: 'Room not found' });
    if (!req.body.text || !req.body.text.trim()) return res.status(400).json({ msg: 'Message text is required' });
    const mute = room.mutedUsers.find((entry) => entry.user.equals(req.user._id) && entry.until > new Date());
    if (mute) return res.status(403).json({ msg: 'You are muted in this room', until: mute.until });

    let replyTo;
    if (req.body.replyTo) {
      replyTo = await Message.findById(req.body.replyTo).populate('sender', 'name');
      if (!replyTo) return res.status(404).json({ msg: 'Original message not found' });
      if (!replyTo.room.equals(room._id)) return res.status(400).json({ msg: 'Original message must be in the same room' });
    }

    const message = await Message.create({ room: room._id, sender: req.user._id, text: req.body.text, replyTo: replyTo?._id, replyPreview: replyTo ? { senderName: replyTo.sender.name, text: replyTo.text } : undefined });
    await populateDocument(message);
    req.app.locals.io?.to(`room:${room._id}`).emit('message:new', message.toObject());
    res.status(201).json(message);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.put('/messages/:id', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ msg: 'Message not found' });
    if (!message.sender.equals(req.user._id)) return res.status(403).json({ msg: 'You can only edit your own messages' });
    if (!req.body.text || !req.body.text.trim()) return res.status(400).json({ msg: 'Message text is required' });
    message.text = req.body.text;
    message.edited = true;
    await message.save();
    await populateDocument(message);
    req.app.locals.io?.to(`room:${message.room}`).emit('message:updated', message.toObject());
    res.json(message);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

router.delete('/messages/:id', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ msg: 'Message not found' });
    const isOwner = message.sender.equals(req.user._id);
    if (!isOwner) {
      const room = await Room.findById(message.room);
      const canModerate = req.user.role === 'admin' || (room && room.moderators.some((entry) => entry.equals(req.user._id)));
      if (!canModerate) return res.status(403).json({ msg: 'Not allowed to delete this message' });
      await ModerationLog.create({ action: 'DELETE_MESSAGE', performedBy: req.user._id, targetUser: message.sender, room: message.room, details: message.text.slice(0, 200) });
    }
    await message.deleteOne();
    req.app.locals.io?.to(`room:${message.room}`).emit('message:deleted', { roomId: String(message.room), messageId: String(message._id) });
    res.json({ msg: 'Message deleted' });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

module.exports = router;
