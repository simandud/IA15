const express = require('express');
const router = express.Router();
const Idea = require('../models/Idea');
const User = require('../models/User');

router.get('/', async (req, res) => {
  try {
    const { q, type = 'ideas' } = req.query;

    if (!q) {
      return res.status(400).json({ success: false, error: 'Search query required' });
    }

    let results = [];

    if (type === 'ideas') {
      results = await Idea.find({
        $text: { $search: q },
        'saleInfo.status': 'active'
      })
        .limit(20)
        .populate('creator', 'username profile.avatar')
        .populate('category', 'name slug');
    } else if (type === 'users') {
      results = await User.find({
        $or: [
          { username: new RegExp(q, 'i') },
          { 'profile.displayName': new RegExp(q, 'i') }
        ],
        status: 'active'
      })
        .limit(20)
        .select('username profile.avatar reputation');
    }

    res.json({ success: true, data: results });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error performing search' });
  }
});

module.exports = router;
