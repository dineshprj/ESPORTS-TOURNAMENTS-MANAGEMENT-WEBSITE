// backend/models/User.js
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const crypto   = require('crypto');

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  // ── Mobile OTP ────────────────────────────────────────────────────────────
  phone: {
    type: String,
    default: null,
    sparse: true  // allows null without unique collision
  },
  otpCode:   { type: String,  select: false, default: null },
  otpExpire: { type: Date,    select: false, default: null },
  // ── Game profile ─────────────────────────────────────────────────────────
  inGameName: {
    type: String,
    default: ''
  },
  avatar: { type: String, default: null },
  game:   { type: String, default: 'Not set' },
  rank:   { type: String, default: 'Unranked' },
  level:  { type: Number, default: 1 },
  xp:     { type: Number, default: 0 },
  wins:   { type: Number, default: 0 },
  losses: { type: Number, default: 0 },
  kdRatio:{ type: Number, default: 1.0 },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  isActive:  { type: Boolean, default: true },
  lastLogin: { type: Date,    default: Date.now },
  resetPasswordToken: String,
  resetPasswordExpire: Date
}, {
  timestamps: true
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Win rate virtual
UserSchema.virtual('winRate').get(function () {
  if (this.wins + this.losses === 0) return 0;
  return Math.round((this.wins / (this.wins + this.losses)) * 100);
});

// Reset password token
UserSchema.methods.getResetPasswordToken = function () {
  const resetToken = crypto.randomBytes(20).toString('hex');
  this.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;
  return resetToken;
};

// Generate 6-digit OTP and store hashed
UserSchema.methods.generateOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.otpCode   = crypto.createHash('sha256').update(otp).digest('hex');
  this.otpExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
  return otp; // plain OTP returned once for sending
};

// Verify OTP
UserSchema.methods.verifyOTP = function (candidateOtp) {
  if (!this.otpCode || !this.otpExpire) return false;
  if (Date.now() > this.otpExpire) return false;
  const hashed = crypto.createHash('sha256').update(candidateOtp).digest('hex');
  return hashed === this.otpCode;
};

module.exports = mongoose.model('User', UserSchema);