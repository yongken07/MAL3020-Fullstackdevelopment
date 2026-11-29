const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },       // e.g. Varsity-Basketball
  description: { type: String, default: '', trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  moderators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],     // Student Moderators for this room
  mutedUsers: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    until: { type: Date, required: true }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Room', roomSchema);
