const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const Idea = require('../models/Idea');
    const ideas = await Idea.find({ 'collaboration.openToCollaboration': true, 'saleInfo.status': 'active' });
    res.json({ success: true, data: ideas });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching collaborations' });
  }
});

module.exports = router;
