// backend/models/Team.js
const mongoose = require('mongoose');

const TeamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Team name is required'],
    unique: true,
    trim: true
  },
  game: {
    type: String,
    required: [true, 'Game is required']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  logo: {
    type: String,
    default: '🎮'
  },
  color: {
    type: String,
    default: 'bg-blue-600'
  },
  captain: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  inGameNames: [{
    type: String
  }],
  maxMembers: {
    type: Number,
    default: 4
  },
  rank: {
    type: String,
    default: 'Unranked'
  },
  wins: {
    type: Number,
    default: 0
  },
  losses: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'inactive', 'disbanded'],
    default: 'pending'
  },
  isTemp: {
    // Auto-generated temp team created during tournament enrollment.
    // These are hidden from public team listings and the user's dashboard.
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Virtual for member count
TeamSchema.virtual('memberCount').get(function() {
  return this.members.length;
});

// Virtual for win rate
TeamSchema.virtual('winRate').get(function() {
  if (this.wins + this.losses === 0) return 0;
  return Math.round((this.wins / (this.wins + this.losses)) * 100);
});

module.exports = mongoose.model('Team', TeamSchema);