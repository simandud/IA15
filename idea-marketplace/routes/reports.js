const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Report = require('../models/Report');

router.post('/', protect, async (req, res) => {
  try {
    const report = await Report.create({
      ...req.body,
      reporter: req.user._id,
      metadata: { ipAddress: req.ip, userAgent: req.get('user-agent') }
    });
    res.status(201).json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error submitting report' });
  }
});

module.exports = router;
