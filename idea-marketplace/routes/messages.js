const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

// Get all conversations for current user
router.get('/conversations', protect, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      'participants.user': req.user._id,
      status: 'active'
    })
      .sort({ lastMessageAt: -1 })
      .populate('participants.user', 'username profile.avatar')
      .populate('lastMessage')
      .populate('idea', 'title slug');

    res.json({ success: true, data: conversations });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching conversations' });
  }
});

// Get messages in a conversation
router.get('/conversations/:id/messages', protect, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    // Check if user is participant
    const isParticipant = conversation.participants.some(
      p => p.user.toString() === req.user._id.toString()
    );

    if (!isParticipant) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }

    const messages = await Message.find({
      conversation: req.params.id
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'username profile.avatar')
      .populate('recipient', 'username profile.avatar');

    // Mark messages as read
    await Message.markConversationAsRead(req.params.id, req.user._id);

    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error fetching messages' });
  }
});

// Send message
router.post('/conversations/:id/messages', protect, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);

    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    const recipient = conversation.participants.find(
      p => p.user.toString() !== req.user._id.toString()
    ).user;

    const message = await Message.create({
      conversation: req.params.id,
      sender: req.user._id,
      recipient: recipient,
      content: req.body.content,
      type: req.body.type || 'text'
    });

    await conversation.updateLastMessage(message._id);

    res.status(201).json({ success: true, data: message });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Error sending message' });
  }
});

module.exports = router;
