// backend/server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// CORS — supports both local dev and production domains
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, server-to-server)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json());

// Test route
app.get('/api/test', (req, res) => {
  res.json({ 
    message: '✅ Backend is working!', 
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// Public settings endpoint — no auth required (used by client to check maintenance mode)
app.get('/api/settings/public', async (req, res) => {
  try {
    const Settings = require('./models/Settings');
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});
    res.json({
      maintenanceMode: settings.maintenanceMode,
      registrationOpen: settings.registrationOpen,
      siteName: settings.siteName
    });
  } catch (err) {
    res.json({ maintenanceMode: false, registrationOpen: true, siteName: 'Satyam Esports' });
  }
});

// ========== PUBLIC API ==========
app.get('/api/settings', async (req, res) => {
  try {
    const Settings = require('./models/Settings');
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ========== ROUTES ==========
app.use('/api/auth', require('./routes/public/authRoutes'));
app.use('/api/matches', require('./routes/public/matchRoutes'));
app.use('/api/teams', require('./routes/public/teamRoutes'));
app.use('/api/leaderboard', require('./routes/public/leaderboardRoutes'));
app.use('/api/tournaments', require('./routes/public/tournamentRoutes'));
app.use('/api/admin', require('./routes/public/adminRoutes'));
app.use('/api/certificates', require('./routes/public/certificateRoutes'));
app.use('/api/payment', require('./routes/public/paymentRoutes'));
app.use('/api/support', require('./routes/public/supportRoutes'));

// ========== DATABASE CONNECTION ==========
const connectDB = async () => {
  try {
    // Clean connection string - remove appName parameter if causing issues
    const cleanUri = process.env.MONGO_URI.split('?')[0];
    
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 30000, // 30 seconds timeout
      socketTimeoutMS: 45000,
      family: 4, // Use IPv4
      retryWrites: true,
      w: 'majority'
    });
    
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📊 Database: ${conn.connection.name}`);
    console.log(`🔗 Connection: ${conn.connection.port ? 'Atlas' : 'Local'}`);

  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error.message);
    console.log('\n💡 FIX THIS:');
    console.log('1. Go to MongoDB Atlas → Network Access');
    console.log('2. Add IP: 0.0.0.0/0 (Allow from anywhere)');
    console.log('3. Wait 2 minutes');
    console.log('4. Run: npm run dev again');
    console.log('\n📌 Direct link: https://cloud.mongodb.com');
    
    process.exit(1);
  }
};

connectDB();

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📱 Client: http://localhost:5173`);
  console.log(`👑 Admin: http://localhost:5174`);
});