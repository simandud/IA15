const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

router.get('/platform', protect, authorize('admin'), async (req, res) => {
  try {
    const Transaction = require('../models/Transaction');
    const User = require('../models/User');
    const Idea = require('../models/Idea');

    const totalUsers = await User.countDocuments();
    const totalIdeas = await Idea.countDocuments();
    const activeIdeas = await Idea.countDocuments({ 'saleInfo.status': 'active' });

    const revenue = await Transaction.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$commission.platformAmount' } } }
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalIdeas,
        activeIdeas,
        platformRevenue: revenue[0]?.total || 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching analytics' });
  }
});

module.exports = router;
