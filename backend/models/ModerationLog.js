const mongoose = require('mongoose');

const moderationLogSchema = new mongoose.Schema({
  action: { type: String, enum: ['DELETE_MESSAGE', 'MUTE_USER', 'ASSIGN_MODERATOR', 'REMOVE_MODERATOR'], required: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
  details: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('ModerationLog', moderationLogSchema);
