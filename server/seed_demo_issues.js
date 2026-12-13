const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');
const User = require('./models/User');
const Issue = require('./models/Issue');

const useVercelProductionEnv = process.argv.includes('--use-vercel-production-env');
if (useVercelProductionEnv) {
  dotenv.config({ path: path.join(__dirname, '../.env.production.local'), override: true });
} else {
  dotenv.config({ path: path.join(__dirname, '.env') });
}

if (!process.argv.includes('--confirm-demo-issues')) {
  console.error('This adds the interview sample reports and aligns their department assignments without deleting reports. Re-run with --confirm-demo-issues to proceed.');
  process.exit(1);
}

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error('MONGODB_URI is required.');
  process.exit(1);
}

const demoTitles = [
  'Potholes on Arapalayam Main Road',
  'Streetlights out near K. Pudur bus stop',
  'Low water pressure in Anna Nagar',
  'Garbage buildup near Meenakshi temple',
  'Open drain cover missing at Goripalayam junction',
  'Sewage overflow on Tallakulam 2nd Street',
  'Broken traffic signal near Palanganatham',
  'Waste dumped beside Vandiyur lake',
  'Damaged pavement outside a school in Sellur',
  'Cracked road surface on Madurai bypass',
  'Water leak near Simmakkal market',
  'Leaning street light pole on East Veli Street',
  'Power outage affecting homes in K. K. Nagar',
];

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function issue(data, reporter, officer, voters = [], comments = [], replies = []) {
  const createdAt = daysAgo(data.daysAgo);
  const acknowledgedAt = data.status === 'Reported' ? undefined : daysAgo(Math.max(1, data.daysAgo - 1));
  const resolvedAt = data.status === 'Resolved' ? daysAgo(Math.max(0, data.daysAgo - 3)) : undefined;
  return {
    title: data.title,
    description: data.description,
    category: data.category,
    wardNumber: String(data.ward),
    zoneNumber: String(Math.ceil(data.ward / 25)),
    location: { lat: data.lat, lng: data.lng, address: data.address },
    streetName: data.street,
    landmark: data.landmark,
    pincode: data.pincode,
    priority: data.priority,
    severity: data.severity,
    urgencyScore: data.urgencyScore,
    images: [],
    status: data.status,
    reportedBy: reporter._id,
    upvotes: voters.map((user) => user._id),
    downvotes: [],
    comments: comments.map((comment) => ({
      user: comment.user._id,
      text: comment.text,
      createdAt: daysAgo(Math.max(0, data.daysAgo - 1)),
    })),
    assignedDepartment: data.department,
    ...(officer ? { assignedOfficial: officer._id } : {}),
    acknowledged: data.status !== 'Reported',
    ...(acknowledgedAt ? { acknowledgedAt } : {}),
    ...(resolvedAt ? { resolvedAt } : {}),
    officialReplies: replies.map((reply) => ({
      user: reply.user._id,
      text: reply.text,
      createdAt: daysAgo(Math.max(0, data.daysAgo - 1)),
    })),
    createdAt,
    updatedAt: resolvedAt || acknowledgedAt || createdAt,
  };
}

async function seedDemoIssues() {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 15000 });
  try {
    const [citizen, eb, corp, pwd, water, health, admin] = await Promise.all([
      User.findOne({ email: 'anya@example.com' }),
      User.findOne({ email: 'eb@nammaoorfix.gov.in' }),
      User.findOne({ email: 'corp@nammaoorfix.gov.in' }),
      User.findOne({ email: 'pwd@nammaoorfix.gov.in' }),
      User.findOne({ email: 'water@nammaoorfix.gov.in' }),
      User.findOne({ email: 'health@nammaoorfix.gov.in' }),
      User.findOne({ email: 'admin@nammaoorfix.gov.in' }),
    ]);
    if ([citizen, eb, corp, pwd, water, health, admin].some((user) => !user)) {
      throw new Error('Run seed_demo_accounts.js first; one or more demo users are missing.');
    }

    const existingDemoIssues = await Issue.find({ title: { $in: demoTitles } }).select('title').lean();
    const existingTitles = new Set(existingDemoIssues.map((item) => item.title));
    const sampleIssues = [
      issue({ title: demoTitles[0], description: 'Several deep potholes are holding rainwater near the bus stand and forcing two-wheelers into traffic.', category: 'Road Damage', ward: 29, lat: 9.9285, lng: 78.1065, address: 'Arapalayam Main Road, Madurai', street: 'Arapalayam Main Road', landmark: 'Arapalayam Bus Stand', pincode: '625016', priority: 'Urgent', severity: 'red', urgencyScore: 92, status: 'In Progress', department: 'Madurai Corp', daysAgo: 8 }, citizen, corp, [eb, water], [{ user: citizen, text: 'The largest pothole is difficult to see after dark.' }], [{ user: corp, text: 'The Corporation road team has inspected the stretch and scheduled patchwork.' }]),
      issue({ title: demoTitles[1], description: 'Three consecutive street lights are not working along the path used by evening commuters.', category: 'Street Light', ward: 16, lat: 9.9430, lng: 78.1415, address: 'Pudur Vandipathai, K. Pudur, Madurai', street: 'Pudur Vandipathai', landmark: 'Industrial Estate Gate', pincode: '625007', priority: 'High', severity: 'yellow', urgencyScore: 78, status: 'Reported', department: 'Madurai Corp', daysAgo: 2 }, citizen, corp, [water], [], []),
      issue({ title: demoTitles[2], description: 'Residents report low water pressure on upper floors every morning this week.', category: 'Water Supply', ward: 12, lat: 9.9365, lng: 78.1472, address: 'Anna Nagar Main Road, Madurai', street: 'Anna Nagar Main Road', landmark: 'Anna Nagar Park', pincode: '625020', priority: 'Medium', severity: 'orange', urgencyScore: 52, status: 'Acknowledged', department: 'Water Supply', daysAgo: 5 }, citizen, water, [eb, health], [{ user: citizen, text: 'Pressure drops between 6 and 9 AM.' }], [{ user: water, text: 'A field team is checking the distribution valve.' }]),
      issue({ title: demoTitles[3], description: 'Mixed household waste has accumulated beside the market entrance and is blocking part of the footpath.', category: 'Garbage Collection', ward: 20, lat: 9.9199, lng: 78.1194, address: 'North Tower Street, Madurai', street: 'North Tower Street', landmark: 'Meenakshi Temple North Gate', pincode: '625001', priority: 'Urgent', severity: 'red', urgencyScore: 85, status: 'Resolved', department: 'Health', daysAgo: 12 }, citizen, health, [eb, water], [{ user: citizen, text: 'The market entrance was difficult to pass this morning.' }], [{ user: health, text: 'The waste was cleared and collection frequency increased for this block.' }]),
      issue({ title: demoTitles[4], description: 'A drain cover is missing near the junction, leaving an opening beside the pedestrian crossing.', category: 'Drainage', ward: 16, lat: 9.9298, lng: 78.1278, address: 'Goripalayam Junction, Madurai', street: 'Goripalayam Junction Road', landmark: 'Goripalayam Mosque', pincode: '625002', priority: 'Urgent', severity: 'red', urgencyScore: 90, status: 'Reported', department: 'Madurai Corp', daysAgo: 1 }, citizen, corp, [water], [], []),
      issue({ title: demoTitles[5], description: 'Wastewater is flowing from a blocked side drain into the street after the evening supply.', category: 'Sewerage', ward: 34, lat: 9.9344, lng: 78.1287, address: 'Tallakulam 2nd Street, Madurai', street: 'Tallakulam 2nd Street', landmark: 'Tallakulam bus stop', pincode: '625002', priority: 'High', severity: 'yellow', urgencyScore: 81, status: 'In Progress', department: 'Water Supply', daysAgo: 6 }, citizen, water, [eb, health], [{ user: citizen, text: 'The affected stretch is about 20 metres long.' }], [{ user: water, text: 'Drain clearing is underway; the lane will be rinsed when the blockage is removed.' }]),
      issue({ title: demoTitles[6], description: 'The signal head is not cycling for traffic turning from the south approach, causing long queues.', category: 'Traffic Signal', ward: 9, lat: 9.9003, lng: 78.1191, address: 'Palanganatham Junction, Madurai', street: 'Palanganatham Main Road', landmark: 'Palanganatham Junction', pincode: '625003', priority: 'High', severity: 'yellow', urgencyScore: 73, status: 'Acknowledged', department: 'Madurai Corp', daysAgo: 4 }, citizen, corp, [water, health], [], [{ user: corp, text: 'The Corporation engineering team has assigned the signal controller for inspection.' }]),
      issue({ title: demoTitles[7], description: 'Construction debris and plastic waste have been dumped beside the lake approach road.', category: 'Illegal Dumping', ward: 55, lat: 9.9180, lng: 78.1620, address: 'Vandiyur Lake Road, Madurai', street: 'Vandiyur Lake Road', landmark: 'Lake walking path entrance', pincode: '625020', priority: 'High', severity: 'yellow', urgencyScore: 68, status: 'Reported', department: 'Health', daysAgo: 3 }, citizen, health, [water], [], []),
      issue({ title: demoTitles[8], description: 'Broken paving slabs outside the school gate make the footpath uneven for children and wheelchair users.', category: 'Footpath', ward: 47, lat: 9.9467, lng: 78.1158, address: 'Sellur Main Road, Madurai', street: 'Sellur Main Road', landmark: 'Municipal school gate', pincode: '625002', priority: 'Medium', severity: 'orange', urgencyScore: 48, status: 'Resolved', department: 'Madurai Corp', daysAgo: 14 }, citizen, corp, [eb], [], [{ user: corp, text: 'Paving slabs were reset and the path was inspected.' }]),
      issue({ title: demoTitles[9], description: 'The road surface has cracked near the service lane and loose gravel is spreading into the carriageway.', category: 'Road Damage', ward: 61, lat: 9.9018, lng: 78.0839, address: 'Madurai Bypass Road, Madurai', street: 'Madurai Bypass Road', landmark: 'Kalavasal service lane', pincode: '625016', priority: 'High', severity: 'yellow', urgencyScore: 70, status: 'Acknowledged', department: 'PWD', daysAgo: 7 }, citizen, pwd, [corp, health], [], [{ user: pwd, text: 'The PWD road division has added this stretch to its inspection list.' }]),
      issue({ title: demoTitles[10], description: 'A continuous leak is forming a puddle beside the market loading area and reducing nearby water pressure.', category: 'Water Leakage', ward: 27, lat: 9.9258, lng: 78.1164, address: 'Simmakkal Market Road, Madurai', street: 'Simmakkal Market Road', landmark: 'Market loading entrance', pincode: '625001', priority: 'Medium', severity: 'orange', urgencyScore: 55, status: 'Reported', department: 'Water Supply', daysAgo: 1 }, citizen, water, [eb], [], []),
      issue({ title: demoTitles[11], description: 'A street light pole is leaning toward the road after strong winds, and its lamp is no longer working.', category: 'Street Light', ward: 73, lat: 9.9162, lng: 78.1252, address: 'East Veli Street, Madurai', street: 'East Veli Street', landmark: 'Near the bus shelter', pincode: '625001', priority: 'Urgent', severity: 'red', urgencyScore: 88, status: 'In Progress', department: 'Madurai Corp', daysAgo: 5 }, citizen, corp, [water, health], [{ user: citizen, text: 'The pole is leaning further toward the street today.' }], [{ user: corp, text: 'The Corporation electrical team has isolated the circuit and is replacing the damaged pole.' }]),
      issue({ title: demoTitles[12], description: 'Several homes have lost power after repeated breaker trips, and residents report a burning smell near the service box.', category: 'Power Outage', ward: 22, lat: 9.9290, lng: 78.1370, address: 'K. K. Nagar 3rd Street, Madurai', street: 'K. K. Nagar 3rd Street', landmark: 'K. K. Nagar bus stop', pincode: '625020', priority: 'Urgent', severity: 'red', urgencyScore: 94, status: 'Acknowledged', department: 'EB', daysAgo: 1 }, citizen, eb, [corp, water], [{ user: citizen, text: 'The outage is affecting several houses on this street.' }], [{ user: eb, text: 'A field crew has been assigned to inspect the service connection and restore supply safely.' }]),
    ];

    let inserted = 0;
    let aligned = 0;
    for (const sample of sampleIssues) {
      if (existingTitles.has(sample.title)) {
        const set = {
          assignedDepartment: sample.assignedDepartment,
          assignedOfficial: sample.assignedOfficial,
        };
        // Correct the sample reply authors when ownership moves to the city engineering team or PWD.
        if ([demoTitles[0], demoTitles[6], demoTitles[9], demoTitles[11]].includes(sample.title) && sample.officialReplies[0]) {
          set['officialReplies.0.user'] = sample.officialReplies[0].user;
          set['officialReplies.0.text'] = sample.officialReplies[0].text;
        }
        await Issue.updateOne({ title: sample.title }, { $set: set }, { timestamps: false });
        aligned += 1;
        continue;
      }
      await Issue.create(sample);
      inserted += 1;
    }
    console.log(`Demo issues ready: ${inserted} added, ${aligned} existing records aligned to their departments.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoIssues().catch((error) => {
  console.error('Demo issue seeding failed:', error.message);
  process.exitCode = 1;
});
