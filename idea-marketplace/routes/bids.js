const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const Bid = require('../models/Bid');
const Idea = require('../models/Idea');
const Notification = require('../models/Notification');
const { addEmailJob, addNotificationJob } = require('../config/queue');
const logger = require('../utils/logger');

// @route   POST /api/bids
// @desc    Place a bid on an idea
// @access  Private
router.post(
  '/',
  protect,
  [
    body('idea').isMongoId().withMessage('Valid idea ID required'),
    body('amount').isFloat({ min: 1 }).withMessage('Bid amount must be at least $1'),
    body('message').optional().trim()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { idea: ideaId, amount, message } = req.body;

    try {
      // Get idea
      const idea = await Idea.findById(ideaId).populate('creator');

      if (!idea) {
        return res.status(404).json({
          success: false,
          error: 'Idea not found'
        });
      }

      // Check if idea is available for bidding
      if (idea.saleInfo.status !== 'active') {
        return res.status(400).json({
          success: false,
          error: 'This idea is not available for bidding'
        });
      }

      // Can't bid on own idea
      if (idea.creator._id.toString() === req.user._id.toString()) {
        return res.status(400).json({
          success: false,
          error: 'Cannot bid on your own idea'
        });
      }

      // Check if bidding is enabled
      if (idea.pricing.model !== 'auction' && idea.pricing.model !== 'negotiable') {
        return res.status(400).json({
          success: false,
          error: 'Bidding not enabled for this idea'
        });
      }

      // Check if auction has ended
      if (idea.bidding.enabled && idea.bidding.endTime && idea.bidding.endTime < new Date()) {
        return res.status(400).json({
          success: false,
          error: 'Auction has ended'
        });
      }

      // Validate bid amount
      let minimumBid = idea.pricing.startingBid || idea.pricing.fixedPrice || 0;

      if (idea.pricing.currentBid > 0) {
        minimumBid = idea.pricing.currentBid + (idea.bidding.minimumIncrement || 1);
      }

      if (amount < minimumBid) {
        return res.status(400).json({
          success: false,
          error: `Minimum bid is $${minimumBid}`
        });
      }

      // Check if user already has an active bid
      const existingBid = await Bid.findOne({
        idea: ideaId,
        bidder: req.user._id,
        status: { $in: ['active', 'winning'] }
      });

      // Mark previous bids as outbid (from other users)
      await Bid.updateMany(
        {
          idea: ideaId,
          status: { $in: ['active', 'winning'] }
        },
        { status: 'outbid' }
      );

      // Create or update bid
      let bid;

      if (existingBid) {
        existingBid.metadata.previousBidAmount = existingBid.amount;
        existingBid.amount = amount;
        existingBid.message = message;
        existingBid.status = 'winning';
        existingBid.metadata.bidIncrement = amount - existingBid.metadata.previousBidAmount;
        bid = await existingBid.save();
      } else {
        bid = await Bid.create({
          idea: ideaId,
          bidder: req.user._id,
          amount: amount,
          message: message,
          status: 'winning',
          metadata: {
            ipAddress: req.ip,
            userAgent: req.get('user-agent')
          }
        });
      }

      // Update idea
      idea.pricing.currentBid = amount;
      idea.statistics.bidsCount = await Bid.countDocuments({
        idea: ideaId,
        status: { $ne: 'withdrawn' }
      });
      idea.bidding.highestBid = bid._id;
      await idea.save();

      // Create notification for seller
      await Notification.create({
        recipient: idea.creator._id,
        sender: req.user._id,
        type: 'new_bid',
        title: 'New Bid Received',
        message: `${req.user.username} placed a $${amount} bid on "${idea.title}"`,
        relatedEntities: {
          idea: ideaId,
          bid: bid._id
        },
        actionUrl: `/ideas/${idea.slug}`,
        channels: {
          inApp: { enabled: true },
          email: { enabled: true }
        }
      });

      // Send email notification to seller
      await addEmailJob('new_bid', {
        seller: idea.creator,
        idea: idea,
        bid: bid,
        bidder: req.user
      });

      // Notify outbid users
      const outbidUsers = await Bid.find({
        idea: ideaId,
        status: 'outbid',
        bidder: { $ne: req.user._id }
      }).distinct('bidder');

      for (const userId of outbidUsers) {
        await Notification.create({
          recipient: userId,
          type: 'outbid',
          title: 'You\'ve Been Outbid',
          message: `Your bid on "${idea.title}" has been outbid`,
          relatedEntities: {
            idea: ideaId
          },
          actionUrl: `/ideas/${idea.slug}`,
          channels: {
            inApp: { enabled: true }
          }
        });
      }

      // Broadcast via Socket.IO (if available)
      const io = req.app.get('io');
      if (io) {
        io.to(`auction:${ideaId}`).emit('new:bid', {
          ideaId,
          bid: await Bid.findById(bid._id).populate('bidder', 'username profile.avatar'),
          currentBid: amount,
          bidsCount: idea.statistics.bidsCount
        });
      }

      logger.info(`Bid placed: ${bid._id} by user ${req.user._id} on idea ${ideaId}`);

      res.status(201).json({
        success: true,
        data: bid
      });
    } catch (error) {
      logger.error('Place bid error:', error);
      res.status(500).json({
        success: false,
        error: 'Error placing bid'
      });
    }
  }
);

// @route   GET /api/bids/idea/:ideaId
// @desc    Get all bids for an idea
// @access  Public (seller sees all, others see limited info)
router.get('/idea/:ideaId', async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.ideaId);

    if (!idea) {
      return res.status(404).json({
        success: false,
        error: 'Idea not found'
      });
    }

    const bids = await Bid.find({
      idea: req.params.ideaId,
      status: { $ne: 'withdrawn' }
    })
      .sort({ amount: -1, createdAt: -1 })
      .populate('bidder', 'username profile.avatar reputation');

    res.json({
      success: true,
      data: bids
    });
  } catch (error) {
    logger.error('Get bids error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching bids'
    });
  }
});

// @route   GET /api/bids/my-bids
// @desc    Get current user's bids
// @access  Private
router.get('/my-bids', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const query = { bidder: req.user._id };

    if (req.query.status) {
      query.status = req.query.status;
    }

    const bids = await Bid.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('idea', 'title slug pricing saleInfo media')
      .populate({
        path: 'idea',
        populate: { path: 'creator', select: 'username profile.avatar' }
      });

    const total = await Bid.countDocuments(query);

    res.json({
      success: true,
      count: bids.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: bids
    });
  } catch (error) {
    logger.error('Get my bids error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching your bids'
    });
  }
});

// @route   DELETE /api/bids/:id
// @desc    Withdraw a bid
// @access  Private (bidder only)
router.delete('/:id', protect, async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.id);

    if (!bid) {
      return res.status(404).json({
        success: false,
        error: 'Bid not found'
      });
    }

    // Check ownership
    if (bid.bidder.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to withdraw this bid'
      });
    }

    // Can't withdraw winning bid close to auction end
    if (bid.status === 'winning') {
      const idea = await Idea.findById(bid.idea);
      if (idea.bidding.endTime) {
        const timeToEnd = idea.bidding.endTime - new Date();
        if (timeToEnd < 60 * 60 * 1000) { // 1 hour
          return res.status(400).json({
            success: false,
            error: 'Cannot withdraw winning bid within 1 hour of auction end'
          });
        }
      }
    }

    await bid.withdraw(req.body.reason);

    // Update idea if this was the highest bid
    const idea = await Idea.findById(bid.idea);
    if (idea.bidding.highestBid && idea.bidding.highestBid.toString() === bid._id.toString()) {
      const newHighestBid = await Bid.getHighestBid(idea._id);
      if (newHighestBid) {
        idea.pricing.currentBid = newHighestBid.amount;
        idea.bidding.highestBid = newHighestBid._id;
        await newHighestBid.markAsWinning();
      } else {
        idea.pricing.currentBid = idea.pricing.startingBid || 0;
        idea.bidding.highestBid = null;
      }
      await idea.save();
    }

    logger.info(`Bid withdrawn: ${bid._id}`);

    res.json({
      success: true,
      message: 'Bid withdrawn successfully'
    });
  } catch (error) {
    logger.error('Withdraw bid error:', error);
    res.status(500).json({
      success: false,
      error: 'Error withdrawing bid'
    });
  }
});

// @route   POST /api/bids/:id/accept
// @desc    Accept a bid (seller only)
// @access  Private
router.post('/:id/accept', protect, async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.id).populate('idea');

    if (!bid) {
      return res.status(404).json({
        success: false,
        error: 'Bid not found'
      });
    }

    const idea = await Idea.findById(bid.idea._id);

    // Check if user is the seller
    if (idea.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only the seller can accept bids'
      });
    }

    // Check if idea is still available
    if (idea.saleInfo.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: 'Idea is no longer available'
      });
    }

    // Update bid
    bid.sellerResponse = {
      responded: true,
      response: 'accepted',
      respondedAt: new Date()
    };
    await bid.save();

    // Create notification
    await Notification.create({
      recipient: bid.bidder,
      sender: req.user._id,
      type: 'bid_accepted',
      title: 'Your Bid Was Accepted!',
      message: `Your bid of $${bid.amount} on "${idea.title}" was accepted`,
      relatedEntities: {
        idea: idea._id,
        bid: bid._id
      },
      actionUrl: `/checkout/${bid._id}`,
      priority: 'high'
    });

    logger.info(`Bid accepted: ${bid._id}`);

    res.json({
      success: true,
      message: 'Bid accepted',
      data: bid
    });
  } catch (error) {
    logger.error('Accept bid error:', error);
    res.status(500).json({
      success: false,
      error: 'Error accepting bid'
    });
  }
});

// @route   POST /api/bids/:id/reject
// @desc    Reject a bid (seller only)
// @access  Private
router.post('/:id/reject', protect, async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.id).populate('idea');

    if (!bid) {
      return res.status(404).json({
        success: false,
        error: 'Bid not found'
      });
    }

    const idea = await Idea.findById(bid.idea._id);

    // Check if user is the seller
    if (idea.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Only the seller can reject bids'
      });
    }

    // Update bid
    bid.sellerResponse = {
      responded: true,
      response: 'rejected',
      message: req.body.message,
      respondedAt: new Date()
    };
    bid.status = 'rejected';
    await bid.save();

    // Create notification
    await Notification.create({
      recipient: bid.bidder,
      sender: req.user._id,
      type: 'bid_rejected',
      title: 'Bid Rejected',
      message: `Your bid on "${idea.title}" was rejected`,
      relatedEntities: {
        idea: idea._id,
        bid: bid._id
      }
    });

    logger.info(`Bid rejected: ${bid._id}`);

    res.json({
      success: true,
      message: 'Bid rejected',
      data: bid
    });
  } catch (error) {
    logger.error('Reject bid error:', error);
    res.status(500).json({
      success: false,
      error: 'Error rejecting bid'
    });
  }
});

// @route   POST /api/bids/:id/counter
// @desc    Counter a bid with different amount (seller only)
// @access  Private
router.post(
  '/:id/counter',
  protect,
  [body('amount').isFloat({ min: 1 }).withMessage('Counter amount required')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const bid = await Bid.findById(req.params.id).populate('idea');

      if (!bid) {
        return res.status(404).json({
          success: false,
          error: 'Bid not found'
        });
      }

      const idea = await Idea.findById(bid.idea._id);

      // Check if user is the seller
      if (idea.creator.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Only the seller can counter bids'
        });
      }

      // Update bid
      bid.sellerResponse = {
        responded: true,
        response: 'countered',
        counterOffer: req.body.amount,
        message: req.body.message,
        respondedAt: new Date()
      };
      await bid.save();

      // Create notification
      await Notification.create({
        recipient: bid.bidder,
        sender: req.user._id,
        type: 'bid_countered',
        title: 'Counter Offer Received',
        message: `Seller countered your bid with $${req.body.amount} for "${idea.title}"`,
        relatedEntities: {
          idea: idea._id,
          bid: bid._id
        },
        actionUrl: `/ideas/${idea.slug}`
      });

      logger.info(`Bid countered: ${bid._id}`);

      res.json({
        success: true,
        message: 'Counter offer sent',
        data: bid
      });
    } catch (error) {
      logger.error('Counter bid error:', error);
      res.status(500).json({
        success: false,
        error: 'Error sending counter offer'
      });
    }
  }
);

module.exports = router;
