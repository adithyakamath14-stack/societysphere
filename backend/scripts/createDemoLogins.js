/**
 * Replaces the seeded dummy logins with a fresh set, one per role, in an existing society.
 *
 *   node scripts/createDemoLogins.js "<society name>" "<output file for the new passwords>"
 *
 *  1. Creates a super admin, a society admin, two residents, a guard and a maintenance staff member.
 *  2. Deactivates every OTHER account. A deactivated account cannot sign in and its saved sign-in stops working at once.
 *     Nothing is deleted, so old records stay consistent. To bring an account back, set isActive to true in MongoDB.
 *  3. Writes the new passwords to the output file (keep it outside the project) and prints the emails.
 *
 * Passwords are generated at random each run and never stored in the code.
 */
require('dotenv').config();
const fs = require('fs');
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Society = require('../models/Society');

const DOMAIN = 'societysphere.example'; // a reserved name, so no real mailbox is ever involved
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
const password = () => Array.from(crypto.randomBytes(12), (b) => ALPHABET[b % ALPHABET.length]).join('');

const PEOPLE = [
  { key: 'superadmin', role: 'super_admin', name: 'Platform Admin', phone: '9000000001' },
  { key: 'admin', role: 'society_admin', name: 'Priya Menon', phone: '9000000002' },
  { key: 'resident', role: 'resident', name: 'Arjun Rao', phone: '9000000003', flatNo: '1001', block: 'A Block' },
  { key: 'resident2', role: 'resident', name: 'Kavya Shetty', phone: '9000000004', flatNo: '1002', block: 'A Block' },
  { key: 'security', role: 'security', name: 'Ravi Kulkarni', phone: '9000000005' },
  { key: 'staff', role: 'staff', name: 'Suresh Patil', phone: '9000000006' },
];

(async () => {
  const [societyName, outFile] = process.argv.slice(2);
  if (!societyName || !outFile) {
    console.error('Usage: node scripts/createDemoLogins.js "<society name>" "<file to write passwords to>"');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mygate');
  const society = await Society.findOne({ name: societyName });
  if (!society) throw new Error(`No society called "${societyName}".`);

  const lines = [`SocietySphere logins for ${society.name}`, `Created ${new Date().toISOString()}`, ''];
  const keep = [];
  for (const p of PEOPLE) {
    const email = `${p.key}@${DOMAIN}`;
    let user = await User.findOne({ email });
    const pw = password();
    if (user) {
      user.password = pw; // saving re-hashes it
      user.isActive = true;
      await user.save();
    } else {
      user = await User.create({
        name: p.name, email, password: pw, phone: p.phone, role: p.role,
        societyId: p.role === 'super_admin' ? undefined : society._id,
        flatNo: p.flatNo, block: p.block,
        isApproved: true, emailVerified: true, phoneVerified: true, isActive: true,
      });
    }
    keep.push(user._id);
    lines.push(`${p.role.padEnd(14)} ${p.name.padEnd(16)} ${email.padEnd(34)} ${pw}${p.flatNo ? `   (${p.block} ${p.flatNo})` : ''}`);
  }

  const retired = await User.updateMany(
    { _id: { $nin: keep }, isActive: { $ne: false } },
    { $set: { isActive: false } }
  );
  lines.push('', `${retired.modifiedCount} older accounts deactivated (not deleted).`);
  fs.writeFileSync(outFile, lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  console.log(`\nPasswords written to ${outFile}`);
  await mongoose.disconnect();
})().catch((e) => {
  console.error('Failed:', e.message);
  process.exit(1);
});
