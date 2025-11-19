const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Transaction = require('../models/Transaction');
const Idea = require('../models/Idea');

router.get('/my-transactions', protect, async (req, res) => {
  try {
    const transactions = await Transaction.find({
      $or: [{ buyer: req.user._id }, { seller: req.user._id }]
    })
      .sort({ createdAt: -1 })
      .populate('idea', 'title slug')
      .populate('buyer', 'username profile.avatar')
      .populate('seller', 'username profile.avatar');

    res.json({ success: true, data: transactions });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching transactions' });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('idea')
      .populate('buyer', 'username profile.avatar')
      .populate('seller', 'username profile.avatar');

    if (!transaction) {
      return res.status(404).json({ success: false, error: 'Transaction not found' });
    }

    // Check authorization
    if (
      transaction.buyer.toString() !== req.user._id.toString() &&
      transaction.seller.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }

    res.json({ success: true, data: transaction });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching transaction' });
  }
});

module.exports = router;
