const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const User = require('../models/User');

(async () => {
  const [studentId, password, name = 'Campus Admin'] = process.argv.slice(2);
  if (!studentId || !password) { console.log('Usage: node scripts/seedAdmin.js <studentId> <password> [name]'); process.exit(1); }
  await mongoose.connect(process.env.MONGO_URI);
  const hash = await bcrypt.hash(password, await bcrypt.genSalt(10));
  await User.findOneAndUpdate({ studentId }, { studentId, password: hash, name, role: 'admin', isActive: true }, { upsert: true, returnDocument: 'after' });
  console.log(`Admin ready: ${studentId}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
