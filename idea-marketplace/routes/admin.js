const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Idea = require('../models/Idea');
const User = require('../models/User');

router.get('/ideas/pending', protect, authorize('admin', 'moderator'), async (req, res) => {
  try {
    const ideas = await Idea.find({ 'verification.moderationStatus': 'pending' })
      .populate('creator', 'username profile.avatar')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: ideas });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching pending ideas' });
  }
});

router.post('/ideas/:id/approve', protect, authorize('admin', 'moderator'), async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    idea.verification.moderationStatus = 'approved';
    idea.verification.verifiedBy = req.user._id;
    idea.verification.verifiedAt = new Date();
    idea.saleInfo.status = 'active';
    await idea.save();
    res.json({ success: true, data: idea });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error approving idea' });
  }
});

router.get('/users', protect, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching users' });
  }
});

module.exports = router;
