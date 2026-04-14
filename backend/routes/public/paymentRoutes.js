// backend/routes/public/paymentRoutes.js
const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const Payment = require('../../models/Payment');
const Tournament = require('../../models/Tournament');
const Team = require('../../models/Team');
const { protect } = require('../../middleware/auth');

// Ensure Razorpay keys are configured
const isRazorpayConfigured = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET;

const razorpay = isRazorpayConfigured 
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  : null;

// Create payment order — requires authentication
router.post('/create-order', protect, async (req, res) => {
  try {
    if (!razorpay) {
      return res.status(500).json({ message: 'Payment gateway not configured on server.' });
    }

    const { tournamentId, teamId } = req.body;
    const userId = req.user._id; // ← always from verified JWT, never from body
    
    if (!tournamentId || !teamId) {
      return res.status(400).json({ message: 'Missing tournamentId or teamId' });
    }

    const tournament = await Tournament.findById(tournamentId);
    if (!tournament) return res.status(404).json({ message: 'Tournament not found' });

    // Validate registration limits before charging
    const userTeams = await Team.find({ members: userId });
    const userTeamIds = userTeams.map(t => t._id.toString());
    const isAlreadyParticipating = tournament.teams.some(tId => 
      userTeamIds.includes(tId.toString())
    );

    if (isAlreadyParticipating) {
      return res.status(400).json({ message: 'Error: You are already registered for this tournament under another team. Payment aborted.' });
    }
    
    const amount = tournament.entryFee || 0;
    
    // Create razorpay order
    const options = {
      amount: amount * 100, // amount in the smallest currency unit (paise)
      currency: "INR",
      receipt: `receipt_order_${Date.now()}`
    };
    
    const order = await razorpay.orders.create(options);
    
    if (!order) return res.status(500).json({ message: 'Error creating Razorpay order' });
    
    // Save payment locally
    const payment = new Payment({
      userId,
      tournamentId,
      teamId,
      amount,
      currency: 'INR',
      razorpayOrderId: order.id,
      status: 'created'
    });
    
    await payment.save();
    
    res.json(order);
  } catch (error) {
    console.error('Error in /create-order:', error);
    res.status(500).json({ message: 'Server error' });
  }
});


router.post('/verify', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId, teamId, tournamentId } = req.body;
    
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest("hex");
      
    if (razorpay_signature === expectedSign) {
      // Payment is verified
      await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        { 
          status: 'paid', 
          razorpayPaymentId: razorpay_payment_id, 
          razorpaySignature: razorpay_signature 
        }
      );
      
      return res.json({ message: "Payment verified successfully", success: true });
    } else {
      await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        { status: 'failed' }
      );
      return res.status(400).json({ message: "Invalid signature sent!", success: false });
    }
  } catch (error) {
    console.error('Error in /verify:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
