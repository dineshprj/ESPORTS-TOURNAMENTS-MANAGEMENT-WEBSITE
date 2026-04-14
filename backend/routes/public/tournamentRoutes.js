const express = require('express');
const router = express.Router();
const Tournament = require('../../models/Tournament');
const Team = require('../../models/Team');
const Payment = require('../../models/Payment');
const { protect } = require('../../middleware/auth');

// Get all tournaments (for client)
router.get('/', async (req, res) => {
  try {
    const tournaments = await Tournament.find()
      .sort({ startDate: 1 })
      .limit(10);
    res.json(tournaments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get featured tournaments (for homepage)
router.get('/featured', async (req, res) => {
  try {
    const tournaments = await Tournament.find({ 
      status: { $in: ['upcoming', 'ongoing'] } 
    }).limit(3);
    res.json(tournaments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single tournament
router.get('/:id', async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id).select('-roomDetails');
    if (!tournament) return res.status(404).json({ message: 'Not found' });
    res.json(tournament);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// Get room credentials securely
router.post('/:id/room-access', protect, async (req, res) => {
  try {
    const { teamId } = req.body;
    if (!teamId) return res.status(400).json({ message: 'Team ID required' });

    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });

    // Validate registration
    if (!tournament.teams.includes(teamId)) {
      return res.status(403).json({ message: 'Your team is not registered for this tournament' });
    }

    res.json(tournament.roomDetails || { roomId: 'Not Set', password: 'Not Set' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Register a team for a tournament
router.post('/:id/register', protect, async (req, res) => {
  try {
    const { teamId } = req.body;
    if (!teamId) return res.status(400).json({ message: 'Team ID required' });
    
    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    
    if (team.captain.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only team captains can register for tournaments' });
    }

    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });

    // Validate Team Status
    if (team.status !== 'active') {
       return res.status(403).json({ message: `Your team's status is currently '${team.status}'. Only 'active' (Admin Approved) teams can register.` });
    }

    // Validate registration limits
    if (tournament.teams.includes(teamId)) {
      return res.status(400).json({ message: 'Team is already registered' });
    }

    // Ensure the user hasn't already registered with ANY of their teams
    const userTeams = await Team.find({ members: req.user._id });
    const userTeamIds = userTeams.map(t => t._id.toString());
    
    // Check intersection
    const isAlreadyParticipating = tournament.teams.some(tId => 
      userTeamIds.includes(tId.toString())
    );

    if (isAlreadyParticipating) {
      return res.status(400).json({ message: 'You are already registered for this tournament under another team' });
    }
    if (tournament.status !== 'upcoming') {
      return res.status(400).json({ message: 'Registration is closed' });
    }
    if (tournament.maxTeams && tournament.teams.length >= tournament.maxTeams) {
      return res.status(400).json({ message: 'Tournament is full' });
    }
    
    // Strict Payment Validation if entryFee > 0
    if (tournament.entryFee && tournament.entryFee > 0) {
      const strictPayment = await Payment.findOne({
        userId: req.user._id,
        tournamentId: tournament._id,
        teamId: team._id,
        status: 'paid'
      });
      
      if (!strictPayment) {
        return res.status(402).json({ message: 'A valid completed payment is required for this tournament.' });
      }
    }

    // ── Assign slot number ──────────────────────────────────────────────────
    const slotNumber = tournament.teams.length + 1; // next available slot

    tournament.teams.push(teamId);
    tournament.slotMap.push({ team: teamId, slotNumber });
    await tournament.save();

    res.json({ ...tournament.toObject(), assignedSlot: slotNumber });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Free Fire Leaderboard
router.get('/:id/leaderboard', async (req, res) => {
  try {
    const Match = require('../../models/Match');
    const matches = await Match.find({ tournament: req.params.id })
      .populate('results.team', 'name logo');

    const leaderboardMap = {};

    matches.forEach(match => {
      match.results.forEach(res => {
        if (!res.team) return; // Ignore if team deleted
        const tId = res.team._id.toString();
        if (!leaderboardMap[tId]) {
          leaderboardMap[tId] = {
            team: res.team,
            matchesPlayed: 0,
            booyahs: 0,
            totalKills: 0,
            totalPlacementPoints: 0,
            totalScore: 0,
            bestPlacement: 12
          };
        }

        const stats = leaderboardMap[tId];
        stats.matchesPlayed += 1;
        stats.totalKills += res.kills;
        stats.totalScore += res.score;
        stats.totalPlacementPoints += res.score - res.kills;
        
        if (res.placement === 1) stats.booyahs += 1;
        if (res.placement < stats.bestPlacement) stats.bestPlacement = res.placement;
      });
    });

    const leaderboard = Object.values(leaderboardMap);
    
    // Sort logic: Total Score -> Booyahs -> Total Kills -> Best Placement
    leaderboard.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.booyahs !== a.booyahs) return b.booyahs - a.booyahs;
      if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills;
      return a.bestPlacement - b.bestPlacement;
    });

    res.json(leaderboard);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;