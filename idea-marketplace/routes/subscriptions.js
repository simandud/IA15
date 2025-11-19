const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

router.get('/plans', async (req, res) => {
  try {
    const plans = [
      { name: 'free', price: 0, features: ['5 ideas/month', 'Basic support'] },
      { name: 'basic', price: 9.99, features: ['20 ideas/month', 'Email support', 'Analytics'] },
      { name: 'pro', price: 29.99, features: ['Unlimited ideas', 'Priority support', 'Advanced analytics', 'Featured listings'] },
      { name: 'enterprise', price: 99.99, features: ['Everything in Pro', 'API access', 'Dedicated account manager'] }
    ];
    res.json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching plans' });
  }
});

router.post('/subscribe', protect, async (req, res) => {
  try {
    const { plan } = req.body;
    req.user.subscription.plan = plan;
    req.user.subscription.status = 'active';
    req.user.subscription.startDate = new Date();
    await req.user.save();
    res.json({ success: true, data: req.user.subscription });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error subscribing to plan' });
  }
});

module.exports = router;
