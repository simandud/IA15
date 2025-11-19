const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

router.post('/create-payment-intent', protect, async (req, res) => {
  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const { amount, ideaId } = req.body;

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100,
      currency: 'usd',
      metadata: { ideaId, buyerId: req.user._id.toString() }
    });

    res.json({ success: true, data: { clientSecret: paymentIntent.client_secret } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error creating payment intent' });
  }
});

router.post('/process-purchase', protect, async (req, res) => {
  try {
    const Transaction = require('../models/Transaction');
    const Idea = require('../models/Idea');

    const { ideaId, amount, paymentMethodId } = req.body;

    const idea = await Idea.findById(ideaId);
    if (!idea) {
      return res.status(404).json({ success: false, error: 'Idea not found' });
    }

    const transaction = await Transaction.create({
      type: 'idea_purchase',
      buyer: req.user._id,
      seller: idea.creator,
      idea: ideaId,
      amount: {
        subtotal: amount,
        platformFee: amount * 0.15,
        total: amount
      },
      payment: {
        method: 'stripe',
        processorTransactionId: paymentMethodId
      }
    });

    await idea.markAsSold(req.user._id, amount, transaction._id);

    res.json({ success: true, data: transaction });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error processing purchase' });
  }
});

module.exports = router;
