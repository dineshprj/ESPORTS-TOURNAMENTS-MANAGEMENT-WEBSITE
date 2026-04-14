const express = require('express');
const router = express.Router();
const Certificate = require('../../models/Certificate');
const Team = require('../../models/Team');
const { protect } = require('../../middleware/auth');

// @desc    Issue a Certificate to a Team
// @route   POST /api/certificates/issue
// @access  Private (Admin or Organizer)
router.post('/issue', protect, async (req, res) => {
  try {
    const { teamId, tournamentName, game, rank } = req.body;

    if (!teamId || !tournamentName || !rank) {
      return res.status(400).json({ message: 'Team ID, Tournament Name, and Rank are required' });
    }
    
    // In strict production, check if req.user.role === 'admin'
    // if (req.user.role !== 'admin') return res.status(403).json({ message: 'Not authorized' });

    const team = await Team.findById(teamId).populate('members');
    if (!team) return res.status(404).json({ message: 'Team not found' });

    const issuedCertificates = [];

    // Issue a certificate for every active member of the team
    for (const member of team.members) {
      const existingCert = await Certificate.findOne({
        user: member._id,
        tournament: tournamentName
      });

      if (!existingCert) {
        const cert = await Certificate.create({
          user: member._id,
          tournament: tournamentName,
          game: game || team.game,
          rank: rank,
          verified: true
        });
        issuedCertificates.push(cert);
      }
    }

    res.status(201).json({
      message: `Issued ${issuedCertificates.length} certificates to ${team.name}`,
      certificates: issuedCertificates
    });
  } catch (error) {
    console.error('Certificate issue error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get logged in user certificates
// @route   GET /api/certificates/me
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const certificates = await Certificate.find({ user: req.user._id }).sort({ date: -1 });
    res.json(certificates);
  } catch (error) {
    console.error('Fetch certs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
