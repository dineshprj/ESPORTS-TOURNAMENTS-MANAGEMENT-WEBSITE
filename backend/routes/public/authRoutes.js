const express = require('express');
const router = express.Router();
const User = require('../../models/User');
const Team = require('../../models/Team');
const Match = require('../../models/Match');
const Tournament = require('../../models/Tournament');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { protect } = require('../../middleware/auth');

// Nodemailer Transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  },
});

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', {
    expiresIn: '30d'
  });
};

// @desc    Register user
// @route   POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, game, phone, inGameName } = req.body;

    // Check if user exists
    const orQuery = [{ email }, { username }];
    if (phone) orQuery.push({ phone });
    const userExists = await User.findOne({ $or: orQuery });
    if (userExists) {
      if (userExists.email === email)   return res.status(400).json({ message: 'Email already registered' });
      if (userExists.username === username) return res.status(400).json({ message: 'Username already taken' });
      if (phone && userExists.phone === phone) return res.status(400).json({ message: 'Phone number already registered' });
    }

    // Create user
    const user = await User.create({
      username,
      email,
      password,
      phone:      phone      || null,
      inGameName: inGameName || '',
      game:       game       || 'Not set',
      role:       email.includes('admin') ? 'admin' : 'user',
      isActive:   true
    });

    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: {
        id:         user._id,
        username:   user.username,
        email:      user.email,
        phone:      user.phone,
        inGameName: user.inGameName,
        game:       user.game,
        role:       user.role
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Login user (email+password OR phone+password)
// @route   POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    if (!password || (!email && !phone)) {
      return res.status(400).json({ message: 'Please provide email or phone and password' });
    }

    // Find user by email or phone
    const query = email ? { email } : { phone };
    const user = await User.findOne(query).select('+password');
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    // Admins must use the admin panel — not the player login
    if (user.role === 'admin') {
      return res.status(403).json({
        message: 'Admin accounts cannot log in here. Please use the Admin Panel.'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    user.lastLogin = Date.now();
    await user.save();

    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        id:         user._id,
        username:   user.username,
        email:      user.email,
        phone:      user.phone,
        inGameName: user.inGameName,
        game:       user.game,
        role:       user.role,
        level:      user.level,
        xp:         user.xp,
        wins:       user.wins,
        losses:     user.losses
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// ────────────────────────────────────────────────────────────────────────────
// OTP SYSTEM (Email Verification via Nodemailer)
// ────────────────────────────────────────────────────────────────────────────

// @desc  Send OTP to email
// @route POST /api/auth/send-otp
router.post('/send-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email address is required' });

    let user = await User.findOne({ email: email.toLowerCase() }).select('+otpCode +otpExpire');

    if (!user) {
      return res.status(404).json({ message: 'No account found with this email. Please register first.' });
    }

    // Admins cannot log in via the player portal
    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts cannot log in here. Please use the Admin Panel.' });
    }

    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });

    // Send email
    if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD && !process.env.SMTP_EMAIL.includes('your_gmail_address')) {
      try {
        const info = await transporter.sendMail({
          from: `"Satyam Esports" <${process.env.SMTP_EMAIL}>`,
          to: user.email,
          subject: 'Your Login OTP — Satyam Esports',
          text: `Your One-Time Password for login is: ${otp}\nIt is valid for 10 minutes.`,
          html: `<div style="font-family:sans-serif;max-width:480px"><h2 style="color:#4f46e5">🎮 Satyam Esports</h2><p>Your One-Time Password for login is:</p><h1 style="letter-spacing:0.3em;color:#4f46e5">${otp}</h1><p style="color:#666">Valid for <strong>10 minutes</strong>. Do not share this code with anyone.</p></div>`,
        });
        console.log(`Email OTP sent to ${user.email}`);
      } catch (err) {
        console.error('Mail delivery failed:', err.message);
        console.log(`\n🔐 (DEV MODE FALLBACK) OTP for ${email}: ${otp}  (valid 10 minutes)\n`);
      }
    } else {
      console.log(`\n🔐 (DEV MODE) OTP for ${email}: ${otp}  (valid 10 minutes)\n`);
    }

    res.json({ message: `OTP processed for ${email}.` });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ message: 'Server error while sending ' });
  }
});

// @desc  Send OTP during registration (new user)
// @route POST /api/auth/send-otp-register
router.post('/send-otp-register', async (req, res) => {
  try {
    const Settings = require('../../models/Settings');
    const settings = await Settings.findOne();
    if (settings && !settings.registrationOpen) {
      return res.status(403).json({ message: 'Registration is temporarily closed by the administrator.' });
    }

    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email address is required' });

    const normalizedEmail = email.toLowerCase();
    
    // Check for existing account
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: 'Email is already registered. Please login.' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const crypto = require('crypto');
    const hashedOtp = crypto.createHash('sha256').update(otp).digest('hex');
    const expire    = Date.now() + 10 * 60 * 1000;

    // Store in process memory
    if (!global._otpStore) global._otpStore = {};
    global._otpStore[normalizedEmail] = { hashed: hashedOtp, expire };

    // Send email
    if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD && !process.env.SMTP_EMAIL.includes('your_gmail_address')) {
      try {
        const info = await transporter.sendMail({
          from: `"Satyam Esports" <${process.env.SMTP_EMAIL}>`,
          to: normalizedEmail,
          subject: 'Verify your Registration — Satyam Esports',
          text: `Your Registration OTP is: ${otp}\nIt is valid for 10 minutes.`,
          html: `<div style="font-family:sans-serif;max-width:480px"><h2 style="color:#4f46e5">🎮 Satyam Esports</h2><p>Your Registration OTP is:</p><h1 style="letter-spacing:0.3em;color:#4f46e5">${otp}</h1><p style="color:#666">Valid for <strong>10 minutes</strong>. Do not share this code with anyone.</p></div>`,
        });
        console.log(`Registration Email OTP sent to ${normalizedEmail}`);
      } catch (err) {
        console.error('Mail delivery failed:', err.message);
        console.log(`\n🔐 (DEV MODE FALLBACK) Registration OTP for ${normalizedEmail}: ${otp}  (valid 10 minutes)\n`);
      }
    } else {
      console.log(`\n🔐 (DEV MODE) Registration OTP for ${normalizedEmail}: ${otp}  (valid 10 minutes)\n`);
    }

    res.json({ message: `OTP processed for ${email}.` });
  } catch (error) {
    console.error('Send OTP register error:', error);
    res.status(500).json({ message: 'Server error while sending email' });
  }
});

// @desc  Verify OTP and login (for existing users)
// @route POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required' });

    const user = await User.findOne({ email: email.toLowerCase() }).select('+otpCode +otpExpire');
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Admins cannot log in via the player portal
    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts cannot log in here. Please use the Admin Panel.' });
    }

    // Master Dev OTP override
    const isDevMaster = otp === '123456' && process.env.NODE_ENV !== 'production';

    if (!isDevMaster && !user.verifyOTP(otp)) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Clear OTP after successful verification
    user.otpCode   = null;
    user.otpExpire = null;
    user.lastLogin = Date.now();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);

    res.json({
      token,
      user: {
        id:         user._id,
        username:   user.username,
        email:      user.email,
        phone:      user.phone,
        inGameName: user.inGameName,
        game:       user.game,
        role:       user.role,
        level:      user.level,
        xp:         user.xp,
        wins:       user.wins,
        losses:     user.losses
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc  Verify OTP and complete new user registration
// @route POST /api/auth/verify-otp-register
router.post('/verify-otp-register', async (req, res) => {
  try {
    const Settings = require('../../models/Settings');
    const settings = await Settings.findOne();
    if (settings && !settings.registrationOpen) {
      return res.status(403).json({ message: 'Registration is temporarily closed.' });
    }

    let { email, otp, username, phone, password, inGameName } = req.body;
    if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required' });

    email = email.toLowerCase();

    const store = global._otpStore || {};
    const entry = store[email];
    if (!entry) return res.status(400).json({ message: 'No OTP found for this email. Please request a new OTP.' });
    if (Date.now() > entry.expire) {
      delete store[email];
      return res.status(400).json({ message: 'OTP expired. Please request a new one.' });
    }
    const crypto = require('crypto');
    const hashed = crypto.createHash('sha256').update(otp).digest('hex');
    
    // Master Dev OTP override
    const isDevMaster = otp === '123456' && process.env.NODE_ENV !== 'production';

    if (!isDevMaster && hashed !== entry.hashed) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    // OTP verified — clear from store
    delete store[email];

    // Create the user
    const userExists = await User.findOne({ $or: [{ email }, { username }, { phone }] });
    if (userExists) {
      return res.status(400).json({ message: 'Account already exists with these credentials.' });
    }

    const user = await User.create({
      username,
      email,
      password,
      phone,
      inGameName: inGameName || '',
      game:       'Free Fire MAX',
      role:       'user',
      isActive:   true
    });

    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: {
        id:         user._id,
        username:   user.username,
        email:      user.email,
        phone:      user.phone,
        inGameName: user.inGameName,
        game:       user.game,
        role:       user.role
      }
    });
  } catch (error) {
    console.error('Verify OTP register error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get current user
// @route   GET /api/auth/me
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(401).json({ message: 'Not authorized' });
  }
});// @desc    Forgot Password
// @route   POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    // Since we don't have SMTP configured, we return the token in response
    // In production, you would send an email with a link: http://domain/reset-password/${resetToken}
    console.log('RESET LINK:', `http://localhost:5173/reset-password/${resetToken}`);

    res.status(200).json({
      message: 'Reset token generated successfully.',
      resetToken: resetToken // Only returning here for developmental purposes!
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Reset Password
// @route   POST /api/auth/reset-password/:token
router.post('/reset-password/:token', async (req, res) => {
  try {
    // Get hashed token
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired token' });
    }

    if (req.body.password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Set new password
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(200).json({ message: 'Password reset successful. You may now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get dashboard data
// @route   GET /api/auth/dashboard
router.get('/dashboard', protect, async (req, res) => {
  try {
    const stats = {
      xp: req.user.xp || 0,
      wins: req.user.wins || 0,
      losses: req.user.losses || 0
    };

    const userTeams = await Team.find({ members: req.user._id, isTemp: { $ne: true } }).lean();
    const teamIds   = userTeams.map(t => t._id);

    // For tournament lookup we need ALL teams (including temp) to find enrollments
    const allUserTeams = await Team.find({ members: req.user._id }).lean();
    const allTeamIds   = allUserTeams.map(t => t._id);
    const myTournaments = await Tournament.find({ teams: { $in: allTeamIds } }).lean();

    // Attach slot number for each tournament
    const enriched = myTournaments.map(t => {
      const slotEntry = (t.slotMap || []).find(s => allTeamIds.map(id => id.toString()).includes(s.team?.toString()));
      return { ...t, mySlot: slotEntry ? slotEntry.slotNumber : null };
    });

    const upcomingTournaments  = enriched.filter(t => t.status === 'upcoming').map(t => ({ id: t._id, name: t.name, game: t.game, date: new Date(t.startDate).toLocaleDateString(), type: 'Tournament', mySlot: t.mySlot }));
    const ongoingTournaments   = enriched.filter(t => t.status === 'ongoing').map(t  => ({ id: t._id, name: t.name, game: t.game, date: 'Live Now',  type: 'Tournament', mySlot: t.mySlot }));
    const completedTournaments = enriched.filter(t => t.status === 'completed').map(t => ({ id: t._id, name: t.name, game: t.game, date: 'Completed', type: 'Tournament', prize: t.prize, mySlot: t.mySlot }));

    res.json({
      user: {
        id:         req.user._id,
        username:   req.user.username,
        email:      req.user.email,
        phone:      req.user.phone,
        inGameName: req.user.inGameName
      },
      stats,
      upcomingTournaments,
      ongoingTournaments,
      completedTournaments,
      teams: userTeams
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc  Update user profile (in-game name, phone)
// @route PATCH /api/auth/update-profile
router.patch('/update-profile', protect, async (req, res) => {
  try {
    const { inGameName, phone } = req.body;
    const update = {};
    if (inGameName !== undefined) update.inGameName = inGameName.trim();
    if (phone !== undefined) {
      // Check phone not taken by another user
      if (phone) {
        const existing = await User.findOne({ phone, _id: { $ne: req.user._id } });
        if (existing) return res.status(400).json({ message: 'Phone number already in use' });
      }
      update.phone = phone || null;
    }
    const user = await User.findByIdAndUpdate(req.user._id, update, { new: true }).select('-password -otpCode -otpExpire');
    res.json({ message: 'Profile updated', user });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;