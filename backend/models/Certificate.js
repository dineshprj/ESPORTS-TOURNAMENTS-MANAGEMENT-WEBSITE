// backend/models/Certificate.js
const mongoose = require('mongoose');

const CertificateSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tournament: {
    type: String,
    required: true
  },
  game: String,
  rank: {
    type: String,
    required: true
  },
  position: {
    type: Number,
    enum: [1, 2, 3]
  },
  date: {
    type: Date,
    default: Date.now
  },
  certificateId: {
    type: String,
    unique: true
  },
  verified: {
    type: Boolean,
    default: false
  }
});

// Generate certificate ID before saving
CertificateSchema.pre('save', async function(next) {
  if (!this.certificateId) {
    const count = await mongoose.model('Certificate').countDocuments();
    this.certificateId = `CERT-${Date.now()}-${count + 1}`;
  }
  next();
});

module.exports = mongoose.model('Certificate', CertificateSchema);