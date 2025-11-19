const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const aiEvaluationService = require('../services/aiEvaluationService');

router.post('/quick-eval', protect, async (req, res) => {
  try {
    const { title, description } = req.body;
    const result = await aiEvaluationService.quickEvaluation(title, description);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error performing AI evaluation' });
  }
});

router.post('/evaluate/:ideaId', protect, async (req, res) => {
  try {
    const Idea = require('../models/Idea');
    const idea = await Idea.findById(req.params.ideaId);
    if (!idea) {
      return res.status(404).json({ success: false, error: 'Idea not found' });
    }
    if (idea.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }
    const result = await aiEvaluationService.evaluateIdea(idea);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error evaluating idea' });
  }
});

module.exports = router;
