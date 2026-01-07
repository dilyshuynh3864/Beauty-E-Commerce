#!/usr/bin/env node
require('dotenv').config();
const { mongoose } = require('./mongoose');
const User = require('./user');

async function main() {
  const commit = process.argv.includes('--commit');
  const dryRun = !commit;

  try {
    const users = await User.find({}).select('userId username loginCount').sort({ userId: 1 }).lean();
    const n = users.length;

    if (n === 0) {
      console.log('No users found. Nothing to update.');
      return process.exit(0);
    }

    // Generate unique target counts: 11..(10+n) and shuffle for randomness
    const baseCounts = Array.from({ length: n }, (_, i) => 11 + i);
    for (let i = baseCounts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [baseCounts[i], baseCounts[j]] = [baseCounts[j], baseCounts[i]];
    }

    console.log(`Found ${n} users. ${dryRun ? 'Dry-run' : 'Committing'} unique loginCount assignments (>10).`);

    const preview = users.map((u, idx) => ({ userId: u.userId, username: u.username, from: u.loginCount || 0, to: baseCounts[idx] }));

    // Show a small preview (first 10)
    console.table(preview.slice(0, 10));
    if (preview.length > 10) {
      console.log(`... and ${preview.length - 10} more`);
    }

    if (dryRun) {
      console.log('Dry-run complete. Re-run with --commit to apply changes.');
      return process.exit(0);
    }

    // Build bulk updates
    const ops = users.map((u, idx) => ({
      updateOne: {
        filter: { userId: u.userId },
        update: { $set: { loginCount: baseCounts[idx] } }
      }
    }));

    const res = await User.bulkWrite(ops);
    console.log('Bulk update result:', JSON.stringify(res, null, 2));

    // Verify
    const verify = await User.find({}).select('userId loginCount').lean();
    const counts = new Set(verify.map(v => v.loginCount));
    const allOver10 = verify.every(v => typeof v.loginCount === 'number' && v.loginCount > 10);
    console.log(`Verification → unique: ${counts.size === verify.length}, all > 10: ${allOver10}`);
  } catch (err) {
    console.error('Error seeding loginCount:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close().catch(() => {});
  }
}

main();
