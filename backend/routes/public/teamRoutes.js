const express = require('express');
const router = express.Router();
const Team = require('../../models/Team');
const crypto = require('crypto');
const { protect } = require('../../middleware/auth');

// Get all active teams (exclude temp enrollment teams)
router.get('/', async (req, res) => {
  try {
    const teams = await Team.find({ status: 'active', isTemp: { $ne: true } })
      .populate('captain', 'username')
      .limit(20);
    res.json(teams);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get ALL teams the current user belongs to (including temp enrollment teams)
// Used by TournamentDetails to detect if a user is already enrolled
router.get('/mine', protect, async (req, res) => {
  try {
    const teams = await Team.find({ members: req.user._id }).lean();
    res.json(teams);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get team by ID
router.get('/:id', async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('captain', 'username')
      .populate('members', 'username');
    if (!team) return res.status(404).json({ message: 'Not found' });
    res.json(team);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// Create a team
router.post('/', protect, async (req, res) => {
  try {
    const { name, game, description, members, logo } = req.body;
    
    const teamExists = await Team.findOne({ name });
    if (teamExists) {
      return res.status(400).json({ message: 'Team name already exists' });
    }

    const maxMembers = members || 5;

    const team = await Team.create({
      name,
      game,
      description,
      logo: logo || '🎮',
      maxMembers,
      captain: req.user._id,
      members: [req.user._id]
    });

    res.status(201).json(team);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// Quick Create a dynamic team for automated tournament enrollment
router.post('/quick', protect, async (req, res) => {
  try {
    const { game, inGameNames } = req.body;

    // Determine required players per team based on game mode
    const playersPerTeamMap = {
      'Full Map - Solo':   1,
      'Full Map - Duo':    2,
      'Full Map - Squad':  4,
      'Clash Squad 4v4':   4,
    };
    const requiredTeammates = (playersPerTeamMap[game] || 1) - 1; // minus the captain

    if (requiredTeammates > 0) {
      const provided = (inGameNames || []).filter(n => n && n.trim()).length;
      if (provided < requiredTeammates) {
        return res.status(400).json({
          message: `${game} requires ${requiredTeammates} teammate IGN(s). Got ${provided}.`
        });
      }
    }

    // Mode labels for team name
    const modeLabel = {
      'Full Map - Solo':  'Solo',
      'Full Map - Duo':   'Duo',
      'Full Map - Squad': 'Squad',
      'Clash Squad 4v4':  'CS',
    };
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const dynamicName = `${req.user.username} ${modeLabel[game] || ''} #${suffix}`;

    const team = await Team.create({
      name: dynamicName,
      game: game || 'Not set',
      description: `Auto-generated ${game} team for tournament enrollment`,
      captain: req.user._id,
      members: [req.user._id],
      inGameNames: (inGameNames || []).filter(n => n && n.trim()),
      status: 'active',
      isTemp: true   // Hidden from public listings and user dashboard
    });

    res.status(201).json(team);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// Join a team
router.post('/:id/join', protect, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    
    if (team.members.includes(req.user._id)) {
      return res.status(400).json({ message: 'You are already in this team' });
    }
    
    if (team.members.length >= (team.maxMembers || 5)) {
      return res.status(400).json({ message: 'Team is full' });
    }

    team.members.push(req.user._id);
    await team.save();

    res.json(team);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;