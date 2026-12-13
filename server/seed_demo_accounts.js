const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');
const User = require('./models/User');

const useVercelProductionEnv = process.argv.includes('--use-vercel-production-env');
if (useVercelProductionEnv) {
  dotenv.config({ path: path.join(__dirname, '../.env.production.local'), override: true });
} else {
  dotenv.config({ path: path.join(__dirname, '.env') });
}

if (!process.argv.includes('--confirm-public-demo-accounts')) {
  console.error('This creates or resets public demo users, including an admin. Re-run with --confirm-public-demo-accounts only when you intend to enable public demo access.');
  process.exit(1);
}

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error('MONGODB_URI is required.');
  process.exit(1);
}

const citizenPassword = process.env.DEMO_CITIZEN_PASSWORD || 'Password123';
const officerPassword = process.env.DEMO_OFFICER_PASSWORD || 'Password123';
const adminPassword = process.env.DEMO_ADMIN_PASSWORD || 'Admin123';

const demoUsers = [
  { username: 'anya', email: 'anya@example.com', name: 'Anya B.', role: 'user', password: citizenPassword },
  { username: 'eb_official', email: 'eb@nammaoorfix.gov.in', name: 'EB Support Officer', role: 'official', department: 'EB', isVerified: true, password: officerPassword },
  { username: 'mc_official', email: 'corp@nammaoorfix.gov.in', name: 'Madurai Corp Commissioner', role: 'official', department: 'Madurai Corp', isVerified: true, password: officerPassword },
  { username: 'pwd_official', email: 'pwd@nammaoorfix.gov.in', name: 'PWD Roads Officer', role: 'official', department: 'PWD', isVerified: true, password: officerPassword },
  { username: 'water_official', email: 'water@nammaoorfix.gov.in', name: 'Metro Water Engineer', role: 'official', department: 'Water Supply', isVerified: true, password: officerPassword },
  { username: 'health_official', email: 'health@nammaoorfix.gov.in', name: 'Public Health Inspector', role: 'official', department: 'Health', isVerified: true, password: officerPassword },
  { username: 'admin', email: 'admin@nammaoorfix.gov.in', name: 'System Admin', role: 'admin', isVerified: true, password: adminPassword },
];

async function seedDemoUsers() {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 15000 });
  let created = 0;
  let updated = 0;

  try {
    for (const demoUser of demoUsers) {
      let user = await User.findOne({ email: demoUser.email });
      if (!user) {
        user = await User.findOne({ username: demoUser.username });
        if (user) {
          throw new Error(`Username ${demoUser.username} is already used by a different account; refusing to change it.`);
        }
        user = new User(demoUser);
        created += 1;
      } else {
        Object.assign(user, demoUser);
        updated += 1;
      }
      await user.save();
    }
    console.log(`Demo accounts ready: ${created} created, ${updated} updated.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoUsers().catch((error) => {
  console.error('Demo account seeding failed:', error.message);
  process.exitCode = 1;
});
