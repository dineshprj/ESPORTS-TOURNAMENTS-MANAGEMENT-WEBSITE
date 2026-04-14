const mongoose = require('mongoose');

const FreeFireResultSchema = new mongoose.Schema({
  team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
  placement: { type: Number, default: 0 },
  kills: { type: Number, default: 0 },
  score: { type: Number, default: 0 }
});

const MatchSchema = new mongoose.Schema({
  tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
  matchNumber: { type: Number, default: 1 },
  map: { type: String, default: 'Bermuda' },
  status: { type: String, enum: ['upcoming', 'live', 'completed'], default: 'completed' },
  // 'full-map' = Solo/Duo/Squad (points-based), 'clash-squad' = 4v4 (winner-based)
  matchType: { type: String, enum: ['full-map', 'clash-squad'], default: 'full-map' },
  // For Clash Squad only — stores the winning team's ObjectId
  csWinner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
  results: [FreeFireResultSchema]
}, {
  timestamps: true
});

module.exports = mongoose.model('Match', MatchSchema);