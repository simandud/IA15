const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Idea = require('../models/Idea');

router.get('/user/:userId', async (req, res) => {
  try {
    const ideas = await Idea.find({
      creator: req.params.userId,
      'saleInfo.status': { $in: ['active', 'sold'] }
    }).populate('category', 'name slug');
    res.json({ success: true, data: ideas });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching portfolio' });
  }
});

module.exports = router;
