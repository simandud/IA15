const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Review = require('../models/Review');

router.post('/', protect, async (req, res) => {
  try {
    const review = await Review.create({
      ...req.body,
      reviewer: req.user._id
    });
    res.status(201).json({ success: true, data: review });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error creating review' });
  }
});

router.get('/idea/:ideaId', async (req, res) => {
  try {
    const reviews = await Review.find({
      idea: req.params.ideaId,
      status: 'published'
    }).populate('reviewer', 'username profile.avatar');
    res.json({ success: true, data: reviews });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching reviews' });
  }
});

module.exports = router;
