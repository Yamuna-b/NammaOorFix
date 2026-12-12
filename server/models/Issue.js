const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  category: { type: String, required: true },
  wardNumber: { type: String, required: true },
  zoneNumber: { type: String },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    address: { type: String, required: true }
  },
  streetName: { type: String },
  landmark: { type: String },
  fullAddress: { type: String },
  pincode: { type: String },
  priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
  severity: { type: String, enum: ['blue', 'orange', 'yellow', 'red'], default: 'orange' },
  urgencyScore: { type: Number, default: 0 },
  images: [String],
  videos: [String],
  status: { type: String, default: 'Reported', enum: ['Reported', 'Acknowledged', 'In Progress', 'Resolved'] },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  downvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  assignedDepartment: { type: String },
  assignedOfficial: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  acknowledged: { type: Boolean, default: false },
  acknowledgedAt: { type: Date },
  resolutionEta: { type: Date },
  resolvedAt: { type: Date },
  officialReplies: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

issueSchema.index({ createdAt: -1 });
issueSchema.index({ status: 1, createdAt: -1 });
issueSchema.index({ category: 1 });
issueSchema.index({ assignedDepartment: 1 });
issueSchema.index({ severity: 1 });
issueSchema.index({ wardNumber: 1 });
issueSchema.index({ reportedBy: 1, createdAt: -1 });

module.exports = mongoose.model('Issue', issueSchema);
