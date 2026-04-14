// backend/models/Settings.js
const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema({
  siteName: {
    type: String,
    default: 'Esports Management'
  },
  siteUrl: {
    type: String,
    default: 'http://localhost:5173'
  },
  email: {
    type: String,
    default: 'admin@esports.com'
  },
  maintenanceMode: {
    type: Boolean,
    default: false
  },
  registrationOpen: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Settings', SettingsSchema);
