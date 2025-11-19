const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Idea = require('../models/Idea');
const Review = require('../models/Review');
const Transaction = require('../models/Transaction');
const logger = require('../utils/logger');

// @route   GET /api/users/me
// @desc    Get current user profile
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('favorites.ideas', 'title slug pricing media')
      .populate('following.user', 'username profile.avatar reputation')
      .populate('followers.user', 'username profile.avatar reputation');

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching user profile'
    });
  }
});

// @route   PUT /api/users/me
// @desc    Update current user profile
// @access  Private
router.put(
  '/me',
  protect,
  [
    body('username').optional().trim().isLength({ min: 3, max: 30 }),
    body('profile.firstName').optional().trim(),
    body('profile.lastName').optional().trim(),
    body('profile.bio').optional().trim().isLength({ max: 500 }),
    body('profile.tagline').optional().trim().isLength({ max: 100 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const user = await User.findById(req.user._id);

      // Update allowed fields
      const allowedUpdates = ['username', 'profile', 'preferences'];

      allowedUpdates.forEach(field => {
        if (req.body[field]) {
          if (field === 'profile' || field === 'preferences') {
            user[field] = { ...user[field].toObject(), ...req.body[field] };
          } else {
            user[field] = req.body[field];
          }
        }
      });

      await user.save();

      logger.info(`User profile updated: ${user._id}`);

      res.json({
        success: true,
        data: user
      });
    } catch (error) {
      logger.error('Update user error:', error);
      res.status(500).json({
        success: false,
        error: 'Error updating profile'
      });
    }
  }
);

// @route   GET /api/users/:id
// @desc    Get user by ID (public profile)
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      '-security -wallet.stripeCustomerId -wallet.stripeAccountId -wallet.bankAccount -loginHistory'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Get user's active ideas
    const ideas = await Idea.find({
      creator: user._id,
      'saleInfo.status': 'active'
    })
      .limit(6)
      .populate('category', 'name slug');

    // Get reviews
    const reviews = await Review.find({
      user: user._id,
      status: 'published'
    })
      .limit(5)
      .populate('reviewer', 'username profile.avatar');

    res.json({
      success: true,
      data: {
        user,
        ideas,
        reviews
      }
    });
  } catch (error) {
    logger.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching user'
    });
  }
});

// @route   GET /api/users/:id/ideas
// @desc    Get user's ideas
// @access  Public
router.get('/:id/ideas', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const query = {
      creator: req.params.id,
      'saleInfo.status': { $in: ['active', 'sold'] }
    };

    const ideas = await Idea.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('category', 'name slug icon');

    const total = await Idea.countDocuments(query);

    res.json({
      success: true,
      count: ideas.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: ideas
    });
  } catch (error) {
    logger.error('Get user ideas error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching ideas'
    });
  }
});

// @route   POST /api/users/:id/follow
// @desc    Follow a user
// @access  Private
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Cannot follow yourself'
      });
    }

    const userToFollow = await User.findById(req.params.id);

    if (!userToFollow) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const currentUser = await User.findById(req.user._id);

    // Check if already following
    const alreadyFollowing = currentUser.following.some(
      f => f.user.toString() === req.params.id
    );

    if (alreadyFollowing) {
      return res.status(400).json({
        success: false,
        error: 'Already following this user'
      });
    }

    // Add to following
    currentUser.following.push({
      user: req.params.id,
      followedAt: new Date()
    });
    await currentUser.save();

    // Add to followers
    userToFollow.followers.push({
      user: req.user._id,
      followedAt: new Date()
    });
    await userToFollow.save();

    // Create notification
    const Notification = require('../models/Notification');
    await Notification.create({
      recipient: userToFollow._id,
      sender: req.user._id,
      type: 'new_follower',
      title: 'New Follower',
      message: `${req.user.username} started following you`,
      actionUrl: `/users/${req.user.username}`
    });

    logger.info(`User ${req.user._id} followed user ${req.params.id}`);

    res.json({
      success: true,
      message: 'Successfully followed user'
    });
  } catch (error) {
    logger.error('Follow user error:', error);
    res.status(500).json({
      success: false,
      error: 'Error following user'
    });
  }
});

// @route   DELETE /api/users/:id/follow
// @desc    Unfollow a user
// @access  Private
router.delete('/:id/follow', protect, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    const userToUnfollow = await User.findById(req.params.id);

    if (!userToUnfollow) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Remove from following
    currentUser.following = currentUser.following.filter(
      f => f.user.toString() !== req.params.id
    );
    await currentUser.save();

    // Remove from followers
    userToUnfollow.followers = userToUnfollow.followers.filter(
      f => f.user.toString() !== req.user._id.toString()
    );
    await userToUnfollow.save();

    logger.info(`User ${req.user._id} unfollowed user ${req.params.id}`);

    res.json({
      success: true,
      message: 'Successfully unfollowed user'
    });
  } catch (error) {
    logger.error('Unfollow user error:', error);
    res.status(500).json({
      success: false,
      error: 'Error unfollowing user'
    });
  }
});

// @route   GET /api/users/me/dashboard
// @desc    Get user dashboard data
// @access  Private
router.get('/me/dashboard', protect, async (req, res) => {
  try {
    // Get user's ideas statistics
    const ideasStats = await Idea.aggregate([
      { $match: { creator: req.user._id } },
      {
        $group: {
          _id: '$saleInfo.status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent transactions
    const recentTransactions = await Transaction.find({
      $or: [{ buyer: req.user._id }, { seller: req.user._id }]
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('idea', 'title slug');

    // Get revenue data
    const revenueData = await Transaction.aggregate([
      {
        $match: {
          seller: req.user._id,
          status: 'completed'
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$commission.sellerReceives' },
          totalSales: { $sum: 1 }
        }
      }
    ]);

    // Get spending data
    const spendingData = await Transaction.aggregate([
      {
        $match: {
          buyer: req.user._id,
          status: 'completed'
        }
      },
      {
        $group: {
          _id: null,
          totalSpent: { $sum: '$amount.total' },
          totalPurchases: { $sum: 1 }
        }
      }
    ]);

    // Get recent reviews
    const recentReviews = await Review.find({
      user: req.user._id,
      status: 'published'
    })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('reviewer', 'username profile.avatar');

    // Get active bids
    const Bid = require('../models/Bid');
    const activeBids = await Bid.find({
      bidder: req.user._id,
      status: { $in: ['active', 'winning'] }
    })
      .populate('idea', 'title slug pricing')
      .limit(5);

    res.json({
      success: true,
      data: {
        ideasStats,
        recentTransactions,
        revenue: revenueData[0] || { totalRevenue: 0, totalSales: 0 },
        spending: spendingData[0] || { totalSpent: 0, totalPurchases: 0 },
        recentReviews,
        activeBids
      }
    });
  } catch (error) {
    logger.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching dashboard data'
    });
  }
});

// @route   GET /api/users/leaderboard
// @desc    Get top users leaderboard
// @access  Public
router.get('/leaderboard', async (req, res) => {
  try {
    const type = req.query.type || 'reputation'; // reputation, sales, revenue

    let sortField;
    switch (type) {
      case 'sales':
        sortField = 'statistics.ideasSold';
        break;
      case 'revenue':
        sortField = 'statistics.totalRevenue';
        break;
      default:
        sortField = 'reputation.score';
    }

    const users = await User.find({
      status: 'active'
    })
      .sort({ [sortField]: -1 })
      .limit(10)
      .select('username profile.avatar reputation statistics');

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    logger.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching leaderboard'
    });
  }
});

module.exports = router;
