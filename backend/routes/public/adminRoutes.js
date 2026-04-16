// backend/routes/public/adminRoutes.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const Team = require('../../models/Team');
const Match = require('../../models/Match');
const Tournament = require('../../models/Tournament');
const Certificate = require('../../models/Certificate');
const Settings = require('../../models/Settings');

// ==================== HELPER FUNCTIONS ====================

// Authentication middleware
const protect = async (req, res, next) => {
  let token;
  
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
      req.user = await User.findById(decoded.id).select('-password');
      next();
    } catch (error) {
      console.error('Auth error:', error);
      return res.status(401).json({ message: 'Not authorized' });
    }
  }
  
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// Admin role check middleware
const adminMiddleware = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Admin access required' });
  }
};

// ==================== PUBLIC ADMIN LOGIN ====================

// Admin Login (no auth required)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    console.log('Admin login attempt:', email);
    
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      console.log('User not found:', email);
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    
    console.log('User found. Role:', user.role);
    
    if (user.role !== 'admin') {
      console.log('User is not admin. Role:', user.role);
      return res.status(403).json({ message: 'Unauthorized. Admin access required.' });
    }
    
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      console.log('Password incorrect');
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '30d' }
    );
    
    console.log('Admin login successful:', user.email);
    
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.username,
        email: user.email,
        role: user.role
      }
    });
    
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Server error: ' + error.message });
  }
});

// ==================== PROTECTED ROUTES ====================
router.use(protect, adminMiddleware);

// ==================== DASHBOARD STATS ====================
router.get('/dashboard', async (req, res) => {
  try {
    const Payment = require('../../models/Payment');

    const [
      totalUsers, activeUsers,
      totalTeams, pendingTeams,
      liveMatches, upcomingMatches, completedMatches,
      ongoingTournaments, upcomingTournaments,
      totalCertificates, totalTournaments
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ role: { $ne: 'admin' }, isActive: true }),
      Team.countDocuments({ status: 'active' }),
      Team.countDocuments({ status: 'pending' }),
      Match.countDocuments({ status: 'live' }),
      Match.countDocuments({ status: 'upcoming' }),
      Match.countDocuments({ status: 'completed' }),
      Tournament.countDocuments({ status: 'ongoing' }),
      Tournament.countDocuments({ status: 'upcoming' }),
      Certificate.countDocuments(),
      Tournament.countDocuments()
    ]);

    // Dynamic revenue: sum all successful payment amounts (in paise → convert to INR)
    const revenueResult = await Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalRevenue = revenueResult.length > 0 ? Math.round(revenueResult[0].total / 100) : 0;
    const totalPayments = await Payment.countDocuments({ status: 'paid' });

    // Recent users this month vs last month for growth (players only)
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const usersThisMonth = await User.countDocuments({ role: { $ne: 'admin' }, createdAt: { $gte: startOfMonth } });
    const usersLastMonth = await User.countDocuments({ role: { $ne: 'admin' }, createdAt: { $gte: startOfLastMonth, $lt: startOfMonth } });
    const userGrowth = usersLastMonth > 0 ? Math.round(((usersThisMonth - usersLastMonth) / usersLastMonth) * 100) : (usersThisMonth > 0 ? 100 : 0);

    const teamsThisMonth = await Team.countDocuments({ createdAt: { $gte: startOfMonth } });
    const teamsLastMonth = await Team.countDocuments({ createdAt: { $gte: startOfLastMonth, $lt: startOfMonth } });
    const teamGrowth = teamsLastMonth > 0 ? Math.round(((teamsThisMonth - teamsLastMonth) / teamsLastMonth) * 100) : (teamsThisMonth > 0 ? 100 : 0);

    res.json({
      totalUsers,
      activeUsers,
      totalTeams,
      pendingTeams,
      liveMatches,
      upcomingMatches,
      completedMatches,
      ongoingTournaments,
      upcomingTournaments,
      totalTournaments,
      totalCertificates,
      totalPayments,
      revenue: totalRevenue,
      userGrowth,
      teamGrowth,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ==================== USER MANAGEMENT ====================

// Get all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } }).select('-password').sort('-createdAt');
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Get user by ID
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new user
router.post('/users', async (req, res) => {
  try {
    const { username, email, password, role, game } = req.body;
    
    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }
    
    const user = await User.create({
      username,
      email,
      password,
      role: role || 'user',
      game: game || 'Not set',
      isActive: true
    });
    
    res.status(201).json({
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      game: user.game,
      isActive: user.isActive
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update user
router.put('/users/:id', async (req, res) => {
  try {
    const { username, email, role, game, isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { username, email, role, game, isActive },
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update user role
router.patch('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Toggle user status
router.patch('/users/:id/status', async (req, res) => {
  try {
    const { isActive } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete user
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==================== TEAM MANAGEMENT ====================

// Get all teams
router.get('/teams', async (req, res) => {
  try {
    const teams = await Team.find()
      .populate('captain', 'username email')
      .populate('members', 'username')
      .sort('-createdAt');
    res.json(teams);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get team by ID
router.get('/teams/:id', async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('captain', 'username email')
      .populate('members', 'username');
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }
    res.json(team);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Approve team
router.patch('/teams/:id/approve', async (req, res) => {
  try {
    const team = await Team.findByIdAndUpdate(
      req.params.id,
      { status: 'active' },
      { new: true }
    );
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }
    res.json(team);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Reject team
router.patch('/teams/:id/reject', async (req, res) => {
  try {
    const team = await Team.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected' },
      { new: true }
    );
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }
    res.json(team);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete team
router.delete('/teams/:id', async (req, res) => {
  try {
    const team = await Team.findByIdAndDelete(req.params.id);
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }
    res.json({ message: 'Team deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Remove a team from a specific tournament (kick/unenroll)
router.delete('/tournaments/:id/teams/:teamId', async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });

    const teamObjId = req.params.teamId;
    tournament.teams  = tournament.teams.filter(t => t.toString() !== teamObjId);
    tournament.slotMap = (tournament.slotMap || []).filter(s => s.team?.toString() !== teamObjId);
    await tournament.save();

    res.json({ message: 'Team removed from tournament', tournament });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==================== MATCH RESULTS MANAGEMENT ====================

// Get all matches
router.get('/matches', async (req, res) => {
  try {
    const matches = await Match.find()
      .populate('tournament', 'name')
      .populate('results.team', 'name logo')
      .populate('csWinner', 'name logo')
      .sort('-createdAt');
    res.json(matches);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get match by ID
router.get('/matches/:id', async (req, res) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('tournament', 'name')
      .populate('results.team', 'name logo')
      .populate('csWinner', 'name logo');
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }
    res.json(match);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create match result (only for COMPLETED tournaments)
router.post('/matches', async (req, res) => {
  try {
    // Validate the tournament exists and is completed
    if (req.body.tournament) {
      const tourn = await Tournament.findById(req.body.tournament);
      if (!tourn) return res.status(404).json({ message: 'Tournament not found' });
      if (tourn.status !== 'completed') {
        return res.status(400).json({ message: 'Match results can only be uploaded for completed tournaments. Please set the tournament status to "completed" first.' });
      }
    }
    const match = new Match(req.body);
    await match.save();
    res.status(201).json(match);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update match result
router.put('/matches/:id', async (req, res) => {
  try {
    const match = await Match.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }
    res.json(match);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete match
router.delete('/matches/:id', async (req, res) => {
  try {
    const match = await Match.findByIdAndDelete(req.params.id);
    if (!match) {
      return res.status(404).json({ message: 'Match not found' });
    }
    res.json({ message: 'Match deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==================== TOURNAMENT MANAGEMENT ====================

// Get all tournaments
router.get('/tournaments', async (req, res) => {
  try {
    const tournaments = await Tournament.find()
      .populate('teams', 'name')
      .sort('-startDate');
    res.json(tournaments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get tournament by ID
router.get('/tournaments/:id', async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('teams', 'name logo captain');
    if (!tournament) {
      return res.status(404).json({ message: 'Tournament not found' });
    }
    res.json(tournament);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create tournament
router.post('/tournaments', async (req, res) => {
  try {
    const data = { ...req.body };
    // Auto-generate prize label for paid tournaments
    if (data.entryFee && data.entryFee > 0) {
      const maxPool = Math.round((data.maxTeams || 0) * data.entryFee * 0.85);
      data.prize = data.prize || `₹${maxPool.toLocaleString('en-IN')} (Max)`;
    } else {
      data.prize = data.prize || 'Free Entry';
    }
    const tournament = new Tournament(data);
    await tournament.save();
    res.status(201).json(tournament);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update tournament
router.put('/tournaments/:id', async (req, res) => {
  try {
    const data = { ...req.body };
    // Re-compute prize label if entry fee changed
    if (data.entryFee && data.entryFee > 0) {
      const maxPool = Math.round((data.maxTeams || 0) * data.entryFee * 0.85);
      data.prize = `₹${maxPool.toLocaleString('en-IN')} (Max)`;
    } else if (data.entryFee === 0) {
      data.prize = data.prize || 'Free Entry';
    }
    const tournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      data,
      { new: true, runValidators: true }
    );
    if (!tournament) {
      return res.status(404).json({ message: 'Tournament not found' });
    }
    res.json(tournament);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update tournament status
router.patch('/tournaments/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const tournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!tournament) {
      return res.status(404).json({ message: 'Tournament not found' });
    }
    res.json(tournament);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete tournament
router.delete('/tournaments/:id', async (req, res) => {
  try {
    const tournament = await Tournament.findByIdAndDelete(req.params.id);
    if (!tournament) {
      return res.status(404).json({ message: 'Tournament not found' });
    }
    res.json({ message: 'Tournament deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==================== CERTIFICATE MANAGEMENT ====================

// Get all certificates
router.get('/certificates', async (req, res) => {
  try {
    const certificates = await Certificate.find()
      .populate('user', 'username email')
      .sort('-date');
    res.json(certificates);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create certificate
router.post('/certificates', async (req, res) => {
  try {
    const certificate = new Certificate({ ...req.body, verified: true });
    await certificate.save();
    res.status(201).json(certificate);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Issue Certificate to Player or Team
router.post('/certificates/issue', async (req, res) => {
  try {
    const { targetType, targetId, tournament, game, rank } = req.body;
    
    if (!targetType || !targetId || !tournament || !rank) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (targetType === 'player') {
      const existing = await Certificate.findOne({ user: targetId, tournament });
      if (existing) return res.status(400).json({ message: 'Player already certified for this tournament' });
      
      const cert = await Certificate.create({
         user: targetId,
         tournament,
         game,
         rank,
         verified: true
      });
      return res.status(201).json({ message: 'Success', certificates: [cert] });
    } else if (targetType === 'team') {
      const team = await Team.findById(targetId).populate('members');
      if (!team) return res.status(404).json({ message: 'Team not found' });
      
      const issued = [];
      for (const member of team.members) {
        const existing = await Certificate.findOne({ user: member._id, tournament });
        if (!existing) {
          const cert = await Certificate.create({
            user: member._id,
            tournament,
            game: game || team.game,
            rank,
            verified: true
          });
          issued.push(cert);
        }
      }
      return res.status(201).json({ message: `Issued ${issued.length} certificates`, certificates: issued });
    }
    
    res.status(400).json({ message: 'Invalid target type' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Verify certificate
router.patch('/certificates/:id/verify', async (req, res) => {
  try {
    const certificate = await Certificate.findByIdAndUpdate(
      req.params.id,
      { verified: true },
      { new: true }
    );
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }
    res.json(certificate);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete certificate
router.delete('/certificates/:id', async (req, res) => {
  try {
    const certificate = await Certificate.findByIdAndDelete(req.params.id);
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }
    res.json({ message: 'Certificate deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==================== NOTIFICATIONS ====================

// Get admin notification summary (pending teams, open tickets, live matches)
router.get('/notifications', async (req, res) => {
  try {
    const SupportTicket = require('../../models/SupportTicket');

    const [pendingTeams, openTickets, liveMatches, upcomingTournaments] = await Promise.all([
      Team.countDocuments({ status: 'pending' }),
      SupportTicket.countDocuments({ status: 'open' }),
      Match.countDocuments({ status: 'live' }),
      Tournament.countDocuments({
        status: 'upcoming',
        startDate: { $gte: new Date(), $lte: new Date(Date.now() + 24 * 60 * 60 * 1000) }
      })
    ]);

    // Fetch the actual items for the dropdown panel
    const [pendingTeamList, openTicketList] = await Promise.all([
      Team.find({ status: 'pending' }).select('name game createdAt').sort('-createdAt').limit(5),
      SupportTicket.find({ status: 'open' }).select('subject name category createdAt').sort('-createdAt').limit(5),
    ]);

    const totalCount = pendingTeams + openTickets + liveMatches;

    res.json({
      totalCount,
      pendingTeams,
      openTickets,
      liveMatches,
      upcomingTournaments,
      items: {
        teams: pendingTeamList,
        tickets: openTicketList,
      }
    });
  } catch (error) {
    console.error('Notifications error:', error);
    res.status(500).json({ message: error.message });
  }
});

// ==================== ACTIVITY LOGS ====================

// Get recent activities
router.get('/activities', async (req, res) => {
  try {
    const recentUsers = await User.find({ role: { $ne: 'admin' } }).sort('-createdAt').limit(5).select('username createdAt email');
    const recentMatches = await Match.find().sort('-createdAt').limit(5).select('tournament status createdAt');
    const recentTeams = await Team.find().sort('-createdAt').limit(5).select('name status createdAt');
    
    const activities = [
      ...recentUsers.map(u => ({
        action: `New user registered: ${u.username}`,
        time: u.createdAt,
        user: u.username
      })),
      ...recentMatches.map(m => ({
        action: `Match ${m.status}: ${m.tournament}`,
        time: m.createdAt,
        user: 'System'
      })),
      ...recentTeams.map(t => ({
        action: `Team created: ${t.name} (${t.status})`,
        time: t.createdAt,
        user: 'System'
      }))
    ];
    
    activities.sort((a, b) => new Date(b.time) - new Date(a.time));
    
    res.json(activities.slice(0, 20));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ==================== SETTINGS ====================
router.post('/settings', async (req, res) => {
  try {
    const settingsBody = req.body;
    let settings = await Settings.findOne();
    
    if (!settings) {
      settings = new Settings(settingsBody);
    } else {
      settings.siteName = settingsBody.siteName;
      settings.siteUrl = settingsBody.siteUrl;
      settings.email = settingsBody.email;
      settings.maintenanceMode = settingsBody.maintenanceMode;
      settings.registrationOpen = settingsBody.registrationOpen;
    }
    
    await settings.save();
    res.json({ message: 'Settings saved successfully', settings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/settings', async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
       // Create defaults if not found
       settings = await Settings.create({});
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;