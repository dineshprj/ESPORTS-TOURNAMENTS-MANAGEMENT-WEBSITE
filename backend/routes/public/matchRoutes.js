const express = require('express');
const router = express.Router();
const Match = require('../../models/Match');
const Team = require('../../models/Team');
const { protect } = require('../../middleware/auth');

// Get all matches
router.get('/', async (req, res) => {
  try {
    const matches = await Match.find()
      .populate('tournament', 'name game')
      .populate('results.team', 'name')
      .populate('csWinner', 'name')
      .sort({ createdAt: -1 });
    res.json(matches);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get live matches
router.get('/live', async (req, res) => {
  try {
    const matches = await Match.find({ status: 'live' })
      .populate('tournament', 'name game')
      .populate('results.team', 'name')
      .populate('csWinner', 'name')
      .sort({ createdAt: -1 });
    res.json(matches);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get upcoming matches
router.get('/upcoming', async (req, res) => {
  try {
    const matches = await Match.find({ status: 'upcoming' })
      .populate('tournament', 'name game')
      .populate('results.team', 'name')
      .populate('csWinner', 'name')
      .sort({ createdAt: 1 });
    res.json(matches);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get single match
router.get('/:id', async (req, res) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('tournament', 'name game')
      .populate('results.team', 'name')
      .populate('csWinner', 'name');
    if (!match) return res.status(404).json({ message: 'Not found' });
    res.json(match);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// Create a challenge (Scrim)
router.post('/challenge', protect, async (req, res) => {
  try {
    const { teamId, game, date } = req.body;
    if (!teamId || !game || !date) return res.status(400).json({ message: 'Team, game, and date are required' });

    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    if (team.captain.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only captains can issue challenges' });
    }

    const match = await Match.create({
      team1: teamId,
      game,
      date,
      status: 'upcoming',
      tournament: 'Open Scrim'
    });

    res.status(201).json(match);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Accept a challenge
router.post('/:id/accept', protect, async (req, res) => {
  try {
    const { teamId } = req.body;
    if (!teamId) return res.status(400).json({ message: 'Team ID is required' });

    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found' });
    
    if (match.team2) return res.status(400).json({ message: 'Match already has two teams' });
    if (match.team1.toString() === teamId) return res.status(400).json({ message: 'You cannot play against yourself' });

    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ message: 'Team not found' });
    if (team.captain.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only captains can accept challenges' });
    }

    match.team2 = teamId;
    await match.save();

    res.json(match);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;