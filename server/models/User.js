const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  role: {
    type: String,
    enum: ['admin', 'official', 'user'],
    default: 'user'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  department: {
    type: String,
    enum: [
      'EB',
      'Madurai Corp',
      'PWD',
      'Water Supply',
      'Health',
      'Urban Planning',
      'Education',
      'Transport',
      null
    ],
    default: null
  },
  bio: {
    type: String,
    trim: true,
    maxlength: 300,
    default: ''
  },
  avatar: {
    type: String,
    default: ''
  },
}, {
  timestamps: true
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Add the correctPassword method (compare against stored hash)
userSchema.methods.correctPassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);