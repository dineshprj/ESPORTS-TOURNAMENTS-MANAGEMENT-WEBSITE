const mongoose = require('mongoose');

const SupportTicketSchema = new mongoose.Schema({
  name:       { type: String, required: true },
  email:      { type: String, required: true },
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  category:   { type: String, enum: ['Tournament', 'Match Result', 'Payment', 'Account', 'Other'], default: 'Other' },
  subject:    { type: String, required: true },
  message:    { type: String, required: true },
  status:     { type: String, enum: ['open', 'replied', 'closed'], default: 'open' },
  adminReply: { type: String, default: '' },
  repliedAt:  { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('SupportTicket', SupportTicketSchema);
