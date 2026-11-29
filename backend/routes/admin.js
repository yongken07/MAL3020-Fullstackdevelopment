const path = require('path');
const { Worker } = require('worker_threads');
const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const ModerationLog = require('../models/ModerationLog');

const router = express.Router();

function buildReport(logs) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, '../workers/moderationReport.worker.js'), {
      workerData: { logs }
    });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (code !== 0) reject(new Error(`Moderation report worker stopped with code ${code}`));
    });
  });
}

router.get('/reports/moderation', auth, requireRole('admin'), async (req, res) => {
  try {
    const [logs, totalLogs] = await Promise.all([
      ModerationLog.find()
        .select('action performedBy room createdAt')
        .populate('performedBy', 'name studentId')
        .populate('room', 'name')
        .lean(),
      ModerationLog.countDocuments()
    ]);
    const workerLogs = logs.map((log) => ({
      createdAt: log.createdAt,
      performedBy: log.performedBy && { id: String(log.performedBy._id), name: log.performedBy.name, studentId: log.performedBy.studentId },
      room: log.room && { id: String(log.room._id), name: log.room.name }
    }));
    const statistics = await buildReport(workerLogs);
    res.json({ totalLogs, ...statistics });
  } catch (err) {
    res.status(500).json({ msg: 'Could not create moderation report' });
  }
});

module.exports = router;
