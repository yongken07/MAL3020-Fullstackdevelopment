const { parentPort, workerData } = require('worker_threads');
const { calculateModerationStats } = require('./moderationReport');

parentPort.postMessage(calculateModerationStats(workerData.logs));