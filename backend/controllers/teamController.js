// backend/controllers/teamController.js
const Team = require('../models/Team');
const User = require('../models/User');

// @desc    Get all teams
// @route   GET /api/teams
const getTeams = async (req, res) => {
  try {
    const teams = await Team.find({ status: 'active' })
      .populate('captain', 'username')
      .populate('members', 'username')
      .sort('-createdAt');
    
    res.json(teams);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get single team
// @route   GET /api/teams/:id
const getTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('captain', 'username avatar')
      .populate('members', 'username avatar rank');
    
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }
    
    res.json(team);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create team
// @route   POST /api/teams
const createTeam = async (req, res) => {
  try {
    const { name, game, description, logo, color, members } = req.body;

    // Check if team name exists
    const teamExists = await Team.findOne({ name });
    if (teamExists) {
      return res.status(400).json({ message: 'Team name already exists' });
    }

    const team = await Team.create({
      name,
      game,
      description,
      logo: logo || '🎮',
      color: color || 'bg-blue-600',
      captain: req.user.id,
      members: [req.user.id, ...(members || [])]
    });

    res.status(201).json(team);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update team
// @route   PUT /api/teams/:id
const updateTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Check if user is captain
    if (team.captain.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only captain can update team' });
    }

    const updatedTeam = await Team.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.json(updatedTeam);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete team
// @route   DELETE /api/teams/:id
const deleteTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    // Check if user is captain
    if (team.captain.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only captain can delete team' });
    }

    team.status = 'disbanded';
    await team.save();

    res.json({ message: 'Team disbanded' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Join team
// @route   POST /api/teams/:id/join
const joinTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    if (team.members.includes(req.user.id)) {
      return res.status(400).json({ message: 'Already in team' });
    }

    if (team.members.length >= team.maxMembers) {
      return res.status(400).json({ message: 'Team is full' });
    }

    team.members.push(req.user.id);
    await team.save();

    res.json({ message: 'Joined team successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Leave team
// @route   POST /api/teams/:id/leave
const leaveTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    if (team.captain.toString() === req.user.id) {
      return res.status(400).json({ message: 'Captain cannot leave, disband team instead' });
    }

    team.members = team.members.filter(m => m.toString() !== req.user.id);
    await team.save();

    res.json({ message: 'Left team successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getTeams,
  getTeam,
  createTeam,
  updateTeam,
  deleteTeam,
  joinTeam,
  leaveTeam
};