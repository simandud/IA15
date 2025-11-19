const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Dispute = require('../models/Dispute');

router.post('/', protect, async (req, res) => {
  try {
    const dispute = await Dispute.create({
      ...req.body,
      claimant: req.user._id,
      timeline: { responseDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
    });
    res.status(201).json({ success: true, data: dispute });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error creating dispute' });
  }
});

router.get('/my-disputes', protect, async (req, res) => {
  try {
    const disputes = await Dispute.find({
      $or: [{ claimant: req.user._id }, { respondent: req.user._id }]
    })
      .populate('transaction')
      .populate('idea', 'title slug')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: disputes });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching disputes' });
  }
});

module.exports = router;
