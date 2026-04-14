// backend/createAdmin.js
// Run this ONCE to create the admin user: node createAdmin.js
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 30000,
      family: 4
    });

    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existing = await User.findOne({ role: 'admin' });
    if (existing) {
      console.log('⚠️  Admin already exists:', existing.email);
      console.log('➡️  Use these credentials to log in to the admin panel.');
      process.exit(0);
    }

    // Create admin user
    const admin = await User.create({
      username: 'Admin',
      email: 'admin@fanclash.gg',
      password: 'Admin@1234',
      phone: '9999999999',
      role: 'admin',
      isVerified: true,
      isActive: true,
    });

    console.log('');
    console.log('✅ Admin created successfully!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  Admin Panel: http://localhost:5174/login');
    console.log('  Email:       admin@fanclash.gg');
    console.log('  Password:    Admin@1234');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createAdmin();
