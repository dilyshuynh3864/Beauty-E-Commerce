#!/usr/bin/env node
require('dotenv').config();
const mongoose = require('mongoose');
const MONGODB_URI = process.env.MONGODB_URI;

const userSchema = new mongoose.Schema({
  userId: String,
  username: String,
  createdAt: Date,
  lastLogin: Date
}, { collection: 'users' });

const User = mongoose.model('User', userSchema);

(async () => {
  await mongoose.connect(MONGODB_URI);
  const users = await User.find({}).select('userId username createdAt lastLogin').sort({ userId: 1 }).limit(15).lean();
  console.log('\nFirst 15 users from DB:');
  users.forEach(u => {
    const joined = u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US') : 'null';
    const lastLog = u.lastLogin ? new Date(u.lastLogin).toLocaleDateString('en-US') : 'null';
    console.log(`${u.userId} ${u.username.padEnd(15)} Joined: ${joined.padEnd(12)} LastLogin: ${lastLog}`);
  });
  await mongoose.connection.close();
})();
