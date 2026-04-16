// backend/routes/public/paymentRoutes.js
const express = require('express');
const router  = express.Router();
const crypto  = require('crypto');
const Payment    = require('../../models/Payment');
const Tournament = require('../../models/Tournament');
const Team       = require('../../models/Team');
const { protect } = require('../../middleware/auth');

// Razorpay (real) — only if keys are properly set
let razorpay = null;
try {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET &&
      !process.env.RAZORPAY_KEY_ID.includes('YOUR_KEY')) {
    const Razorpay = require('razorpay');
    razorpay = new Razorpay({
      key_id:     process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
} catch (e) { /* razorpay package not installed, simulated mode will be used */ }


// Helper: validate registration eligibility
const validateEnrollment = async (tournamentId, teamId, userId) => {
  const tournament = await Tournament.findById(tournamentId);
  if (!tournament) return { error: 'Tournament not found', code: 404 };
  if (tournament.status !== 'upcoming') return { error: 'Registration is closed for this tournament', code: 400 };
  if ((tournament.teams?.length || 0) >= (tournament.maxTeams || 0)) return { error: 'Tournament is full', code: 400 };

  // Check duplicate enrollment
  const userTeams   = await Team.find({ members: userId });
  const userTeamIds = userTeams.map(t => t._id.toString());
  const alreadyIn   = tournament.teams.some(tId => userTeamIds.includes(tId.toString()));
  if (alreadyIn) return { error: 'You are already registered for this tournament', code: 400 };

  return { tournament };
};


// @desc   Create real Razorpay order (only when keys configured)
// @route  POST /api/payment/create-order
router.post('/create-order', protect, async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(400).json({ message: 'Live payment gateway not configured. Use /simulate instead.' });
    }
    const { tournamentId, teamId } = req.body;
    const userId = req.user._id;
    if (!tournamentId || !teamId) return res.status(400).json({ message: 'Missing tournamentId or teamId' });

    const check = await validateEnrollment(tournamentId, teamId, userId);
    if (check.error) return res.status(check.code).json({ message: check.error });

    const amount  = check.tournament.entryFee || 0;
    const options = { amount: amount * 100, currency: 'INR', receipt: `rcpt_${Date.now()}` };
    const order   = await razorpay.orders.create(options);
    if (!order) return res.status(500).json({ message: 'Error creating Razorpay order' });

    await Payment.create({ userId, tournamentId, teamId, amount, currency: 'INR', razorpayOrderId: order.id, status: 'created' });
    // Include key_id so frontend can open Razorpay checkout without hardcoding
    res.json({ ...order, key_id: process.env.RAZORPAY_KEY_ID });
  } catch (error) {
    console.error('create-order error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});


// @desc   Verify real Razorpay payment signature
// @route  POST /api/payment/verify
router.post('/verify', protect, async (req, res) => {
  try {
    if (!razorpay) return res.status(400).json({ success: false, message: 'Gateway not configured' });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, teamId, tournamentId } = req.body;

    const sign     = razorpay_order_id + '|' + razorpay_payment_id;
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(sign).digest('hex');

    if (razorpay_signature !== expected) {
      await Payment.findOneAndUpdate({ razorpayOrderId: razorpay_order_id }, { status: 'failed' });
      return res.status(400).json({ success: false, message: 'Invalid payment signature' });
    }

    await Payment.findOneAndUpdate({ razorpayOrderId: razorpay_order_id }, {
      status: 'paid', razorpayPaymentId: razorpay_payment_id, razorpaySignature: razorpay_signature
    });
    res.json({ success: true, message: 'Payment verified' });
  } catch (error) {
    console.error('verify error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});


// @desc   SIMULATE payment success (demo / test mode — always succeeds)
// @route  POST /api/payment/simulate
router.post('/simulate', protect, async (req, res) => {
  try {
    const { tournamentId, teamId } = req.body;
    const userId = req.user._id;

    if (!tournamentId || !teamId) return res.status(400).json({ message: 'Missing tournamentId or teamId' });

    // If a payment already exists for this combination, treat as success (fallback case)
    const existing = await Payment.findOne({ userId, tournamentId, teamId, status: 'paid' });
    if (existing) {
      return res.json({ success: true, simulated: false, message: 'Payment already recorded', paymentId: existing.razorpayPaymentId });
    }

    const check = await validateEnrollment(tournamentId, teamId, userId);
    if (check.error) return res.status(check.code).json({ message: check.error });

    const { tournament } = check;
    const amount = tournament.entryFee || 0;

    // Generate realistic-looking fake IDs
    const fakeOrderId   = `order_sim_${crypto.randomBytes(6).toString('hex')}`;
    const fakePaymentId = `pay_sim_${crypto.randomBytes(6).toString('hex')}`;

    // Record the simulated payment as paid immediately
    await Payment.create({
      userId,
      tournamentId,
      teamId,
      amount,
      currency: 'INR',
      razorpayOrderId:   fakeOrderId,
      razorpayPaymentId: fakePaymentId,
      razorpaySignature: 'simulated_success',
      status: 'paid'
    });

    res.json({
      success:   true,
      simulated: true,
      paymentId: fakePaymentId,
      orderId:   fakeOrderId,
      amount,
      message:   'Simulated payment successful'
    });
  } catch (error) {
    console.error('simulate error:', error);
    res.status(500).json({ message: 'Server error during simulation' });
  }
});

module.exports = router;
