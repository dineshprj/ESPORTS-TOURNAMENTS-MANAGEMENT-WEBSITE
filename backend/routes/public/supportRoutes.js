const express = require('express');
const router  = express.Router();
const SupportTicket = require('../../models/SupportTicket');

// Submit a support ticket (public — no auth required)
router.post('/', async (req, res) => {
  try {
    const { name, email, userId, category, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'Name, email, subject and message are required.' });
    }
    const ticket = await SupportTicket.create({ name, email, userId: userId || null, category, subject, message });
    res.status(201).json({ message: 'Ticket submitted successfully! We will respond within 24 hours.', ticketId: ticket._id });
  } catch (err) {
    console.error('Support ticket error:', err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
});

// Get all tickets (admin)
router.get('/admin', async (req, res) => {
  try {
    const tickets = await SupportTicket.find().sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Reply to ticket (admin)
router.put('/admin/:id/reply', async (req, res) => {
  try {
    const { reply, status } = req.body;
    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      { adminReply: reply, status: status || 'replied', repliedAt: new Date() },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Close ticket (admin)
router.patch('/admin/:id/close', async (req, res) => {
  try {
    const ticket = await SupportTicket.findByIdAndUpdate(req.params.id, { status: 'closed' }, { new: true });
    if (!ticket) return res.status(404).json({ message: 'Ticket not found' });
    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
