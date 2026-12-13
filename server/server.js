const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const { kmeans } = require('ml-kmeans');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const User = require('./models/User');
const Issue = require('./models/Issue');
const Ward = require('./models/Ward');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || (isProduction ? '' : 'local-development-only-secret');
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured in production.');
}
const clientDir = isProduction
  ? path.join(__dirname, '../client/dist')
  : path.join(__dirname, '../client');

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Memory storage works both locally and on serverless platforms (Vercel)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

const MONGODB_URI = process.env.MONGODB_URI || (isProduction ? '' : 'mongodb://localhost:27017/nammaoorfix');
let cachedDbPromise = null;
let wardsSeeded = false;

async function ensureWardsSeeded() {
  if (wardsSeeded) return;
  wardsSeeded = true;
  try {
    const count = await Ward.countDocuments({ city: 'Madurai' });
    if (count > 0) return;

    const possiblePaths = [
      path.join(__dirname, '../Datasets/madurai_comprehensive_location_lookup_SAFE.csv'),
      path.join(process.cwd(), 'Datasets', 'madurai_comprehensive_location_lookup_SAFE.csv'),
    ];
    const seedPath = possiblePaths.find((p) => fs.existsSync(p));
    if (!seedPath) return;

    const raw = fs.readFileSync(seedPath, 'utf8');
    const lines = raw.split(/\r?\n/).filter(Boolean);
    if (lines.length <= 1) return;

    const header = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const idxWard = header.findIndex((h) => h.includes('ward'));
    const idxZone = header.findIndex((h) => h.includes('zone'));
    const idxName = header.findIndex((h) => h.includes('name'));
    const ops = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      const wardNumber = (cols[idxWard] || '').trim();
      const zoneNumber = (cols[idxZone] || '').trim();
      const name = idxName >= 0 ? (cols[idxName] || '').trim() : undefined;
      if (!wardNumber || !zoneNumber) continue;
      ops.push({
        updateOne: {
          filter: { city: 'Madurai', wardNumber, zoneNumber },
          update: { $set: { city: 'Madurai', wardNumber, zoneNumber, name } },
          upsert: true,
        },
      });
    }
    if (ops.length) {
      await Ward.bulkWrite(ops);
    }
  } catch (e) {
    wardsSeeded = false;
    console.warn('Ward auto-seed failed:', e.message);
  }
}

async function connectDB() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured in production.');
  }
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!cachedDbPromise) {
    cachedDbPromise = mongoose
      .connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .then(async (conn) => {
        await ensureWardsSeeded();
        return conn;
      })
      .catch((err) => {
        cachedDbPromise = null;
        console.error('MongoDB connection error:', err);
        throw err;
      });
  }
  return cachedDbPromise;
}

if (require.main === module) {
  connectDB().catch(() => {});
}

// Health check
const healthCheck = async (_req, res) => {
  try {
    await connectDB();
    res.status(200).json({ status: 'ok', service: 'nammaoorfix', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', service: 'nammaoorfix', database: 'unavailable' });
  }
};
app.get('/health', healthCheck);
app.get('/api/health', healthCheck);

// Ensure DB connection before API routes
app.use(async (req, res, next) => {
  if (req.path === '/health' || req.path === '/api/health') return next();
  try {
    await connectDB();
    next();
  } catch {
    res.status(500).json({ status: 'error', message: 'Database connection failed' });
  }
});

// --- Helpers ---
const PRIORITY_TO_SEVERITY = {
  Low: 'blue',
  Medium: 'orange',
  High: 'yellow',
  Urgent: 'red',
};

const SEVERITY_TO_PRIORITY = {
  blue: 'Low',
  orange: 'Medium',
  yellow: 'High',
  red: 'Urgent',
};

const SEVERITY_WEIGHT = { red: 4, yellow: 3, orange: 2, blue: 1 };

function inferDepartment(category = '') {
  const c = category.toLowerCase();
  if (c.includes('power') || c.includes('outage') || c.includes('electric')) return 'EB';
  if (c.includes('water') || c.includes('sewer')) return 'Water Supply';
  if (c.includes('garbage') || c.includes('dump') || c.includes('sanit') || c.includes('health')) return 'Health';
  if (c.includes('road') || c.includes('pothole') || c.includes('footpath') || c.includes('light') || c.includes('signal') || c.includes('drain')) return 'Madurai Corp';
  return 'Madurai Corp';
}

function buildIssueFilter(query = {}) {
  const { status, category, department, assignedDepartment, severity, priority, wardNumber, search } = query;
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  const dept = department || assignedDepartment;
  if (dept) filter.assignedDepartment = dept;
  if (severity) {
    filter.severity = severity;
  } else if (priority && PRIORITY_TO_SEVERITY[priority]) {
    filter.severity = PRIORITY_TO_SEVERITY[priority];
  }
  if (wardNumber) filter.wardNumber = wardNumber;
  if (search && typeof search === 'string' && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { 'location.address': regex }];
  }
  return filter;
}

function extractImages(req) {
  const images = [];
  if (Array.isArray(req.files) && req.files.length > 0) {
    for (const file of req.files) {
      images.push(`data:${file.mimetype};base64,${file.buffer.toString('base64')}`);
    }
  }
  if (Array.isArray(req.body.images)) {
    for (const img of req.body.images) {
      if (typeof img === 'string' && (img.startsWith('data:image/') || img.startsWith('http'))) {
        images.push(img);
      }
    }
  }
  return images;
}

function signToken(id) {
  return jwt.sign({ id }, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '90d',
  });
}

// --- Auth & Role Middleware ---
const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'You are not logged in. Please log in to get access.',
      });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        status: 'error',
        message: 'The user belonging to this token no longer exists.',
      });
    }
    req.user = currentUser;
    next();
  } catch {
    res.status(401).json({
      status: 'error',
      message: 'Invalid token. Please log in again.',
    });
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ status: 'error', message: 'Admin access required' });
  }
  next();
};

const requireOfficerOrAdmin = (req, res, next) => {
  const isOfficer = req.user?.role === 'official' && req.user?.isVerified;
  const isAdmin = req.user?.role === 'admin';
  if (!isOfficer && !isAdmin) {
    return res.status(403).json({ status: 'error', message: 'Verified official or admin access required' });
  }
  next();
};

// --- Auth Routes ---
app.post('/auth/register', async (req, res) => {
  try {
    const { username, email, password, name } = req.body;
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'User with this email or username already exists',
      });
    }
    const newUser = await User.create({
      username,
      email,
      password,
      name: name || username,
    });
    newUser.password = undefined;
    const token = signToken(newUser._id);
    res.status(201).json({ status: 'success', token, data: { user: newUser } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ status: 'error', message: 'Please provide email and password' });
    }
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.correctPassword(password))) {
      return res.status(401).json({ status: 'error', message: 'Incorrect email or password' });
    }
    user.password = undefined;
    const token = signToken(user._id);
    res.status(200).json({ status: 'success', token, data: { user } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.get('/auth/logout', (_req, res) => {
  res.status(200).json({ status: 'success', message: 'Logged out successfully' });
});

// --- User Profile Routes ---
app.get('/user/me', protect, async (req, res) => {
  try {
    const issuesList = await Issue.find({ reportedBy: req.user._id })
      .sort({ createdAt: -1 })
      .select('title description category status severity priority wardNumber createdAt')
      .lean();
    res.json({
      status: 'success',
      _id: req.user._id,
      name: req.user.name,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role,
      department: req.user.department,
      isVerified: req.user.isVerified,
      bio: req.user.bio || '',
      avatar: req.user.avatar || '',
      issues: issuesList.length,
      issuesList,
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.put('/user/update', protect, upload.single('avatar'), async (req, res) => {
  try {
    const updates = {};
    if (req.body.name) updates.name = req.body.name.trim();
    if (req.body.username) updates.username = req.body.username.trim();
    if (req.body.bio !== undefined) updates.bio = String(req.body.bio).trim();
    if (req.file) {
      updates.avatar = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    }
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    const issuesList = await Issue.find({ reportedBy: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({
      status: 'success',
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      department: user.department,
      bio: user.bio || '',
      avatar: user.avatar || '',
      issues: issuesList.length,
      issuesList,
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// --- Issue Creation Handler (used by POST /api/complaints and POST /issues) ---
async function handleCreateIssue(req, res) {
  try {
    let location = req.body.location;
    if (typeof location === 'string') {
      location = JSON.parse(location);
    }
    if (!location || location.lat === undefined || location.lng === undefined) {
      return res.status(400).json({ success: false, status: 'error', message: 'Valid map location is required' });
    }

    const wardNumber = (req.body.wardNumber || '1').toString().trim();
    let zoneNumber = req.body.zoneNumber ? req.body.zoneNumber.toString().trim() : '';
    if (!zoneNumber) {
      const wardDoc = await Ward.findOne({ city: 'Madurai', wardNumber }).lean();
      zoneNumber = wardDoc?.zoneNumber || '1';
    }

    const priority = PRIORITY_TO_SEVERITY[req.body.priority] ? req.body.priority : (SEVERITY_TO_PRIORITY[req.body.severity] || 'Medium');
    const severity = PRIORITY_TO_SEVERITY[priority] || req.body.severity || 'orange';
    const images = extractImages(req);

    const issue = await Issue.create({
      title: req.body.title,
      description: req.body.description,
      category: req.body.category,
      wardNumber,
      zoneNumber,
      location: {
        lat: Number(location.lat),
        lng: Number(location.lng),
        address: location.address || `${location.lat}, ${location.lng}`,
      },
      priority,
      severity,
      urgencyScore: (SEVERITY_WEIGHT[severity] || 2) * 20,
      assignedDepartment: req.body.assignedDepartment || inferDepartment(req.body.category),
      images,
      reportedBy: req.user._id,
    });

    await issue.populate('reportedBy', 'name username avatar role isVerified department');
    res.status(201).json({ success: true, status: 'success', data: { issue } });
  } catch (error) {
    res.status(400).json({ success: false, status: 'error', message: error.message });
  }
}

app.post('/api/complaints', protect, upload.array('images', 4), handleCreateIssue);
app.post('/issues', protect, upload.array('images', 4), handleCreateIssue);

// --- Issue Listing & Clustering ---
app.get('/issues', async (req, res) => {
  try {
    const filter = buildIssueFilter(req.query);
    const issues = await Issue.find(filter)
      .populate('reportedBy', 'name username avatar role isVerified department')
      .populate('assignedOfficial', 'name username department')
      .populate('comments.user', 'name username avatar role isVerified')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ status: 'success', results: issues.length, data: { issues } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// Geospatial Hotspot Clustering using K-Means (ml-kmeans)
app.get('/issues/clustered', async (req, res) => {
  try {
    const filter = buildIssueFilter(req.query);
    const issues = await Issue.find(filter)
      .populate('reportedBy', 'name username avatar role isVerified department')
      .populate('assignedOfficial', 'name username department')
      .sort({ createdAt: -1 })
      .lean();

    const geoIssues = issues.filter(
      (i) => i.location && typeof i.location.lat === 'number' && typeof i.location.lng === 'number'
    );

    if (geoIssues.length === 0) {
      return res.status(200).json({ status: 'success', data: { clusters: [] } });
    }

    if (geoIssues.length === 1) {
      const only = geoIssues[0];
      return res.status(200).json({
        status: 'success',
        data: {
          clusters: [
            {
              id: 0,
              centroid: { lat: only.location.lat, lng: only.location.lng },
              count: 1,
              dominantSeverity: only.severity || 'orange',
              urgencyScore: SEVERITY_WEIGHT[only.severity] || 2,
              categories: [only.category],
              issues: [only],
            },
          ],
        },
      });
    }

    const coords = geoIssues.map((i) => [i.location.lat, i.location.lng]);
    const k = Math.min(6, Math.max(2, Math.ceil(coords.length / 3)));
    const result = kmeans(coords, Math.min(k, coords.length), { initialization: 'kmeans++' });

    const clusterMap = new Map();
    result.clusters.forEach((clusterIdx, idx) => {
      if (!clusterMap.has(clusterIdx)) {
        const c = result.centroids[clusterIdx];
        clusterMap.set(clusterIdx, {
          id: clusterIdx,
          centroid: { lat: c[0], lng: c[1] },
          issues: [],
        });
      }
      clusterMap.get(clusterIdx).issues.push(geoIssues[idx]);
    });

    const clusters = Array.from(clusterMap.values()).map((cluster) => {
      const severityCounts = { red: 0, yellow: 0, orange: 0, blue: 0 };
      const categorySet = new Set();
      let totalWeight = 0;

      for (const item of cluster.issues) {
        const sev = item.severity || 'orange';
        severityCounts[sev] = (severityCounts[sev] || 0) + 1;
        totalWeight += SEVERITY_WEIGHT[sev] || 2;
        if (item.category) categorySet.add(item.category);
      }

      let dominantSeverity = 'blue';
      if (severityCounts.red > 0) dominantSeverity = 'red';
      else if (severityCounts.yellow > 0) dominantSeverity = 'yellow';
      else if (severityCounts.orange > 0) dominantSeverity = 'orange';

      return {
        ...cluster,
        count: cluster.issues.length,
        dominantSeverity,
        urgencyScore: Number((totalWeight / cluster.issues.length).toFixed(2)),
        categories: Array.from(categorySet),
      };
    });

    clusters.sort((a, b) => b.count - a.count || b.urgencyScore - a.urgencyScore);

    res.status(200).json({ status: 'success', data: { clusters } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.get('/feed/trending', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.max(1, Math.min(24, parseInt(req.query.limit || '12', 10)));
    const skip = (page - 1) * limit;

    const issues = await Issue.find()
      .populate('reportedBy', 'name username avatar role isVerified department')
      .lean();
    const scored = issues
      .map((i) => ({
        issue: i,
        score:
          (i.upvotes?.length || 0) -
          (i.downvotes?.length || 0) +
          Math.max(0, 10 - Math.floor((Date.now() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24))),
      }))
      .sort((a, b) => b.score - a.score)
      .map((s) => s.issue);
    const paged = scored.slice(skip, skip + limit);
    res.json({ status: 'success', data: { issues: paged, page, limit, total: scored.length } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.get('/feed/prioritized', protect, async (req, res) => {
  try {
    const all = await Issue.find()
      .populate('reportedBy', 'name username avatar role isVerified department')
      .lean();
    const department = req.user.department;
    const scored = all
      .map((i) => {
        const pop = (i.upvotes?.length || 0) - (i.downvotes?.length || 0);
        const sev = SEVERITY_WEIGHT[i.severity || 'blue'] || 1;
        const recency = Math.max(0, 30 - Math.floor((Date.now() - new Date(i.createdAt).getTime()) / (1000 * 60 * 60 * 24)));
        const relevant = department
          ? i.assignedDepartment === department || i.category?.toLowerCase().includes(department.toLowerCase())
          : false;
        return { issue: i, score: (relevant ? 10 : 0) + pop * 2 + sev * 3 + recency };
      })
      .sort((a, b) => b.score - a.score)
      .map((s) => s.issue);
    res.json({ status: 'success', data: { issues: scored } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// --- Voting & Commenting ---
app.post('/issues/:id/upvote', protect, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ status: 'error', message: 'Issue not found' });
    const userId = req.user.id.toString();
    const hasUpvoted = issue.upvotes.map((id) => id.toString()).includes(userId);
    if (hasUpvoted) {
      issue.upvotes = issue.upvotes.filter((id) => id.toString() !== userId);
    } else {
      issue.upvotes.push(req.user.id);
      issue.downvotes = issue.downvotes.filter((id) => id.toString() !== userId);
    }
    await issue.save();
    res.json({
      status: 'success',
      data: {
        upvotes: issue.upvotes.length,
        downvotes: issue.downvotes.length,
        userVote: hasUpvoted ? null : 'up',
      },
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.post('/issues/:id/downvote', protect, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ status: 'error', message: 'Issue not found' });
    const userId = req.user.id.toString();
    const hasDownvoted = issue.downvotes.map((id) => id.toString()).includes(userId);
    if (hasDownvoted) {
      issue.downvotes = issue.downvotes.filter((id) => id.toString() !== userId);
    } else {
      issue.downvotes.push(req.user.id);
      issue.upvotes = issue.upvotes.filter((id) => id.toString() !== userId);
    }
    await issue.save();
    res.json({
      status: 'success',
      data: {
        upvotes: issue.upvotes.length,
        downvotes: issue.downvotes.length,
        userVote: hasDownvoted ? null : 'down',
      },
    });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.post('/issues/:id/comment', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ status: 'error', message: 'Comment text is required' });
    }
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ status: 'error', message: 'Issue not found' });
    issue.comments.push({ user: req.user.id, text: text.trim() });
    await issue.save();
    await issue.populate('comments.user', 'name username avatar role isVerified');
    const newComment = issue.comments[issue.comments.length - 1];
    res.status(201).json({ status: 'success', data: { comment: newComment } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// --- Official Actions ---
app.post('/issues/:id/acknowledge', protect, requireOfficerOrAdmin, async (req, res) => {
  try {
    const { resolutionEta, assignedDepartment, assignedOfficial, severity } = req.body || {};
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ status: 'error', message: 'Issue not found' });
    issue.status = 'Acknowledged';
    issue.acknowledged = true;
    issue.acknowledgedAt = new Date();
    if (resolutionEta) issue.resolutionEta = new Date(resolutionEta);
    if (assignedDepartment) issue.assignedDepartment = assignedDepartment;
    if (assignedOfficial) issue.assignedOfficial = assignedOfficial;
    if (severity) issue.severity = severity;
    await issue.save();
    res.json({ status: 'success', data: { issue } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.post('/issues/:id/resolve', protect, requireOfficerOrAdmin, async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ status: 'error', message: 'Issue not found' });
    issue.status = 'Resolved';
    issue.resolvedAt = new Date();
    await issue.save();
    res.json({ status: 'success', data: { issue } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.post('/issues/:id/reply', protect, requireOfficerOrAdmin, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ status: 'error', message: 'Reply text is required' });
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ status: 'error', message: 'Issue not found' });
    issue.officialReplies.push({ user: req.user.id, text });
    await issue.save();
    await issue.populate('officialReplies.user', 'name username role isVerified department');
    const reply = issue.officialReplies[issue.officialReplies.length - 1];
    res.status(201).json({ status: 'success', data: { reply } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// --- Admin Routes ---
app.get('/admin/users', protect, requireAdmin, async (req, res) => {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    const users = await User.find(filter).select('name username email role isVerified department').lean();
    res.json({ status: 'success', data: { users } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.post('/admin/users/:id/verify', protect, requireAdmin, async (req, res) => {
  try {
    const { department, role } = req.body;
    const update = { isVerified: true };
    if (department !== undefined) update.department = department;
    update.role = role || 'official';
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!user) return res.status(404).json({ status: 'error', message: 'User not found' });
    res.json({ status: 'success', data: { user } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

app.post('/admin/users/:id/role', protect, requireAdmin, async (req, res) => {
  try {
    const { role, department, isVerified } = req.body;
    const update = {};
    if (role !== undefined) update.role = role;
    if (department !== undefined) update.department = department;
    if (isVerified !== undefined) update.isVerified = isVerified;
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!user) return res.status(404).json({ status: 'error', message: 'User not found' });
    res.json({ status: 'success', data: { user } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// --- Wards Route ---
app.get('/wards', async (_req, res) => {
  try {
    const wards = await Ward.find({ city: 'Madurai' }).select('wardNumber zoneNumber name').lean();
    wards.sort((a, b) => Number(a.wardNumber) - Number(b.wardNumber));
    res.json({ status: 'success', data: { wards } });
  } catch (error) {
    res.status(400).json({ status: 'error', message: error.message });
  }
});

// --- Complaints API (Used by Citizen & Officer/Admin Dashboards) ---
app.patch('/api/complaints/:id/status', protect, requireOfficerOrAdmin, async (req, res) => {
  try {
    const { status, note, assignedDepartment, assignedOfficial, severity, priority } = req.body;
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    if (status) issue.status = status;
    if (assignedDepartment) issue.assignedDepartment = assignedDepartment;
    if (assignedOfficial) issue.assignedOfficial = assignedOfficial;
    if (priority && PRIORITY_TO_SEVERITY[priority]) {
      issue.priority = priority;
      issue.severity = PRIORITY_TO_SEVERITY[priority];
    } else if (severity) {
      issue.severity = severity;
      issue.priority = SEVERITY_TO_PRIORITY[severity] || issue.priority;
    }

    if (status === 'Acknowledged') {
      issue.acknowledged = true;
      issue.acknowledgedAt = new Date();
    }
    if (status === 'Resolved') {
      issue.resolvedAt = new Date();
    }

    if (note && note.trim()) {
      issue.officialReplies.push({
        user: req.user.id,
        text: note.trim(),
        createdAt: new Date(),
      });
    }

    await issue.save();
    await issue.populate('assignedOfficial', 'name username department');
    await issue.populate('officialReplies.user', 'name username role isVerified department');

    res.json({ success: true, message: 'Issue updated successfully', data: { issue } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.get('/api/complaints', async (req, res) => {
  try {
    const { page = 1, limit = 12, sort = 'recent' } = req.query;
    const filter = buildIssueFilter(req.query);
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));

    let issues;
    const total = await Issue.countDocuments(filter);

    if (sort === 'popular' || sort === 'urgent') {
      const all = await Issue.find(filter)
        .populate('reportedBy', 'name username')
        .populate('assignedOfficial', 'name username department')
        .lean();
      all.sort((a, b) => {
        if (sort === 'urgent') {
          return (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0);
        }
        return (b.upvotes?.length || 0) - (a.upvotes?.length || 0);
      });
      issues = all.slice((pageNum - 1) * limitNum, pageNum * limitNum);
    } else {
      issues = await Issue.find(filter)
        .populate('reportedBy', 'name username')
        .populate('assignedOfficial', 'name username department')
        .sort({ createdAt: -1 })
        .limit(limitNum)
        .skip((pageNum - 1) * limitNum)
        .lean();
    }

    res.json({
      success: true,
      data: {
        issues,
        pagination: {
          current: pageNum,
          pages: Math.ceil(total / limitNum) || 1,
          total,
        },
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.get('/api/complaints/my', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10)));

    const filter = { reportedBy: req.user.id };
    if (status && status !== 'all') {
      filter.status = status;
    }

    const [issues, total] = await Promise.all([
      Issue.find(filter)
        .populate('reportedBy', 'name username')
        .populate('assignedOfficial', 'name username department')
        .sort({ createdAt: -1 })
        .limit(limitNum)
        .skip((pageNum - 1) * limitNum)
        .lean(),
      Issue.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        issues,
        pagination: {
          current: pageNum,
          pages: Math.ceil(total / limitNum) || 1,
          total,
        },
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.get('/api/complaints/:id', async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('reportedBy', 'name username avatar role isVerified department')
      .populate('assignedOfficial', 'name username department')
      .populate('comments.user', 'name username avatar role isVerified')
      .populate('officialReplies.user', 'name username role isVerified department')
      .lean();

    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }

    res.json({ success: true, data: { issue } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

app.post('/api/complaints/:id/comments', protect, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Comment text is required' });
    }
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Issue not found' });
    }
    issue.comments.push({
      user: req.user.id,
      text: text.trim(),
      createdAt: new Date(),
    });
    await issue.save();
    await issue.populate('comments.user', 'name username role');
    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: { comment: issue.comments[issue.comments.length - 1] },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

if (isProduction) {
  app.use(
    express.static(clientDir, {
      maxAge: '1y',
      immutable: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store');
        }
      },
    })
  );
  app.get('/{*splat}', (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }
    res.sendFile(path.join(clientDir, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
} else {
  app.use(express.static(clientDir));
}

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
