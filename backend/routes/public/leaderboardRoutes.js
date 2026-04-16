const express = require('express');
const router = express.Router();
const User = require('../../models/User');

// Get top players
router.get('/', async (req, res) => {
  try {
    const players = await User.find({ role: { $ne: 'admin' } })
      .select('username wins losses level xp rank')
      .sort({ wins: -1, xp: -1 })
      .limit(50);
    res.json(players);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get top players by game
router.get('/game/:game', async (req, res) => {
  try {
    const players = await User.find({ game: req.params.game, role: { $ne: 'admin' } })
      .select('username wins losses level xp rank')
      .sort({ wins: -1 })
      .limit(20);
    res.json(players);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;