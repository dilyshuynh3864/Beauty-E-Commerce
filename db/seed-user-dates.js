#!/usr/bin/env node
require('dotenv').config();
const { mongoose } = require('./mongoose');
const User = require('./user');

// Seeded random function for deterministic results
function seededRandom(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function randomDateBetween(start, end, seed = null) {
  const startMs = start.getTime();
  const endMs = end.getTime();
  const random = seed !== null ? seededRandom(seed) : Math.random();
  const ts = Math.floor(random * (endMs - startMs + 1)) + startMs;
  return new Date(ts);
}

// Hash userId to get consistent seed
function hashUserId(userId) {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    const char = userId.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

function parseArgs(argv) {
  const out = {};
  argv.forEach(arg => {
    const m = arg.match(/^--([^=]+)=(.+)$/);
    if (m) out[m[1]] = m[2];
    else if (arg === '--commit') out.commit = true;
  });
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const commit = !!args.commit;
  const dryRun = !commit;

  try {
    const users = await User.find({}).select('userId username createdAt lastLogin').sort({ userId: 1 }).lean();
    const n = users.length;
    if (n === 0) {
      console.log('No users found. Nothing to update.');
      return process.exit(0);
    }

    const now = new Date();
    // Determine range
    let fromDate;
    let toDate = now;
    if (args.from) {
      fromDate = new Date(args.from);
    }
    if (args.to) {
      toDate = new Date(args.to);
    }
    if (args.year) {
      const y = parseInt(args.year, 10);
      fromDate = new Date(y, 0, 1);
      toDate = new Date(y, 11, 31, 23, 59, 59, 999);
      if (toDate > now) toDate = now;
    }
    if (!fromDate) {
      // Default: last 365 days for better variety
      fromDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    }

    // Prepare target dates per user (createdAt and lastLogin, ensuring lastLogin >= createdAt)
    // Using deterministic seeding based on userId so dates remain fixed per user
    const planned = users.map(u => {
      const userSeed = hashUserId(u.userId);
      const joinDate = randomDateBetween(fromDate, toDate, userSeed);
      const lastLogin = randomDateBetween(joinDate, toDate, userSeed + 1000);
      return {
        userId: u.userId,
        username: u.username,
        from: { createdAt: u.createdAt, lastLogin: u.lastLogin },
        to: { createdAt: joinDate, lastLogin: lastLogin }
      };
    });

    console.log(`Found ${n} users. ${dryRun ? 'Dry-run' : 'Committing'} random joined/lastLogin dates.`);
    console.log(`Range: ${fromDate.toISOString().slice(0,10)} → ${toDate.toISOString().slice(0,10)}`);
    console.table(planned.slice(0, 10).map(p => ({
      userId: p.userId,
      username: p.username,
      createdAt_to: p.to.createdAt.toLocaleDateString('en-US'),
      lastLogin_to: p.to.lastLogin.toLocaleDateString('en-US')
    })));
    if (planned.length > 10) console.log(`... and ${planned.length - 10} more`);

    if (dryRun) {
      console.log('Dry-run complete. Re-run with --commit to apply changes.');
      return process.exit(0);
    }

    // Bulk update (createdAt and lastLogin) - bypass timestamps with direct collection access
    const ops = planned.map(p => ({
      updateOne: {
        filter: { userId: p.userId },
        update: { $set: { createdAt: p.to.createdAt, lastLogin: p.to.lastLogin } }
      }
    }));

    // Use collection directly to bypass Mongoose timestamps protection
    const res = await User.collection.bulkWrite(ops);
    console.log('Bulk update result:', JSON.stringify(res, null, 2));

    // Verify
    const verify = await User.find({}).select('userId createdAt lastLogin').lean();
    const allHaveDates = verify.every(v => v.createdAt instanceof Date && v.lastLogin instanceof Date);
    const allLogical = verify.every(v => v.lastLogin >= v.createdAt);
    console.log(`Verification → all have createdAt & lastLogin: ${allHaveDates}, all lastLogin >= createdAt: ${allLogical}`);
  } catch (err) {
    console.error('Error seeding user dates:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close().catch(() => {});
  }
}

main();
