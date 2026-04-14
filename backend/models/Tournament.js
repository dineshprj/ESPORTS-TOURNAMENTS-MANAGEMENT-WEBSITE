// backend/models/Tournament.js
const mongoose = require('mongoose');

// ── Prize distribution engine (single source of truth) ──────────────────────
// Mirrors the client-side calcPrizeBreakdown exactly so backend & frontend agree.

function calcPrizeBreakdown(game, entryFee, enrolledTeams, maxTeams) {
  const isCS   = game === 'Clash Squad 4v4';
  const isSolo = game === 'Full Map - Solo';
  const teams  = enrolledTeams || 0;

  const totalCollected = teams    * entryFee;
  const maxCollected   = maxTeams * entryFee;
  const winnersPool    = Math.round(totalCollected * 0.85);
  const maxWinnersPool = Math.round(maxCollected   * 0.85);
  const organizerFee   = Math.round(totalCollected * 0.15);

  // ── Clash Squad: winner takes everything ─────────────────────────────────
  if (isCS) {
    return {
      mode: 'Clash Squad',
      totalCollected, maxCollected, winnersPool, maxWinnersPool, organizerFee,
      placements: [{ label: '👑 Winner — Takes All', pct: 1.00,
                     amount: winnersPool, maxAmount: maxWinnersPool }],
      killBountyPool: 0, killBountyMax: 0, perKillValue: 0,
    };
  }

  // ── Solo: per-kill = entryFee−5, 1st place gets the rest of the 85% pool ──
  if (isSolo) {
    const perKillValue   = Math.max(1, entryFee - 5);          // e.g. ₹20 entry → ₹15/kill
    const totalKills     = Math.max(1, (teams    || maxTeams) - 1);
    const totalKillsMax  = Math.max(1, maxTeams - 1);
    const killBountyPool = totalKills    * perKillValue;
    const killBountyMax  = totalKillsMax * perKillValue;
    const firstPrize     = Math.max(0, winnersPool    - killBountyPool);
    const firstPrizeMax  = Math.max(0, maxWinnersPool - killBountyMax);
    return {
      mode: 'Solo',
      totalCollected, maxCollected, winnersPool, maxWinnersPool, organizerFee,
      placements: [{ label: '🥇 1st Place — Winner', amount: firstPrize, maxAmount: firstPrizeMax }],
      killBountyPool, killBountyMax, perKillValue, totalKills, totalKillsMax,
    };
  }

  // ── Duo / Squad: 50% / 30% / 20% — full 85% pool to top 3 (no kill bonus) ─
  const PLACEMENT = [
    { label: '🥇 1st Place', pct: 0.50 },
    { label: '🥈 2nd Place', pct: 0.30 },
    { label: '🥉 3rd Place', pct: 0.20 },
  ];
  const placements = PLACEMENT.map(p => ({
    ...p,
    amount:    Math.round(winnersPool    * p.pct),
    maxAmount: Math.round(maxWinnersPool * p.pct),
  }));
  return {
    mode: game.replace('Full Map - ', ''),
    totalCollected, maxCollected, winnersPool, maxWinnersPool, organizerFee,
    placements, killBountyPool: 0, killBountyMax: 0, perKillValue: 0,
  };
}

// ── Schema ───────────────────────────────────────────────────────────────────
const TournamentSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  game:        { type: String, required: true },
  entryFee:    { type: Number, default: 0 },
  description: String,
  // prize is now auto-generated; kept for free/sponsored tournament labels
  prize:       { type: String, default: '' },
  matchSeries: {
    type: String,
    enum: ['1 Match', '3 Matches', '5 Matches'],
    default: '1 Match'
  },
  roomDetails: {
    roomId:   { type: String, default: '' },
    password: { type: String, default: '' }
  },
  startDate:      { type: Date, required: true },
  endDate:        Date,
  teams:          [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
  maxTeams:       Number,
  playersPerTeam: { type: Number, default: 1 },
  // ── Slot allocation map — each entry = { team: ObjectId, slotNumber: Number } ──
  slotMap: [{
    team:       { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    slotNumber: { type: Number }
  }],
  format: {
    type: String,
    enum: ['single elimination', 'double elimination', 'round robin', 'group stage'],
    default: 'single elimination'
  },
  status: {
    type: String,
    enum: ['upcoming', 'ongoing', 'completed'],
    default: 'upcoming'
  },
  banner:    String,
  organizer: String,
}, {
  timestamps: true,
  toJSON:     { virtuals: true },
  toObject:   { virtuals: true },
});

// ── Virtual: live prize breakdown (computed every time, never stored) ─────────
TournamentSchema.virtual('livePrize').get(function () {
  if (!this.entryFee || this.entryFee === 0) {
    return { mode: 'Free', isFree: true, prize: this.prize || 'Free Entry' };
  }
  const enrolled = this.teams ? this.teams.length : 0;
  return calcPrizeBreakdown(this.game, this.entryFee, enrolled, this.maxTeams || 0);
});

// ── Virtual: current winners pool (convenient shortcut used in routes) ────────
TournamentSchema.virtual('currentWinnersPool').get(function () {
  if (!this.entryFee) return 0;
  return Math.round((this.teams?.length || 0) * this.entryFee * 0.85);
});

// ── Export both model and the shared engine (used in adminRoutes, paymentRoutes)
module.exports = mongoose.model('Tournament', TournamentSchema);
module.exports.calcPrizeBreakdown = calcPrizeBreakdown;