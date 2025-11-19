const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const { protect, authorize, checkPermission, optionalAuth } = require('../middleware/auth');
const Idea = require('../models/Idea');
const Category = require('../models/Category');
const { addAIEvaluationJob } = require('../config/queue');
const { cache } = require('../config/redis');
const logger = require('../utils/logger');

// @route   GET /api/ideas
// @desc    Get all ideas with filtering, sorting, pagination
// @access  Public
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('sort').optional().isIn(['newest', 'oldest', 'price_low', 'price_high', 'popular', 'rating']),
    query('category').optional().isMongoId(),
    query('type').optional(),
    query('minPrice').optional().isFloat({ min: 0 }),
    query('maxPrice').optional().isFloat({ min: 0 }),
    query('status').optional()
  ],
  optionalAuth,
  async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const skip = (page - 1) * limit;

      // Build query
      const query = {
        'saleInfo.status': 'active',
        deletedAt: { $exists: false }
      };

      // Apply filters
      if (req.query.category) {
        query.category = req.query.category;
      }

      if (req.query.type) {
        query.type = req.query.type;
      }

      if (req.query.minPrice || req.query.maxPrice) {
        query['pricing.fixedPrice'] = {};
        if (req.query.minPrice) {
          query['pricing.fixedPrice'].$gte = parseFloat(req.query.minPrice);
        }
        if (req.query.maxPrice) {
          query['pricing.fixedPrice'].$lte = parseFloat(req.query.maxPrice);
        }
      }

      if (req.query.search) {
        query.$text = { $search: req.query.search };
      }

      // Sorting
      let sort = { createdAt: -1 }; // default: newest

      switch (req.query.sort) {
        case 'oldest':
          sort = { createdAt: 1 };
          break;
        case 'price_low':
          sort = { 'pricing.fixedPrice': 1 };
          break;
        case 'price_high':
          sort = { 'pricing.fixedPrice': -1 };
          break;
        case 'popular':
          sort = { 'statistics.views': -1 };
          break;
        case 'rating':
          sort = { averageRating: -1 };
          break;
      }

      // Check cache
      const cacheKey = `ideas:${JSON.stringify(query)}:${JSON.stringify(sort)}:${page}:${limit}`;
      const cachedResult = await cache.get(cacheKey);

      if (cachedResult) {
        return res.json(cachedResult);
      }

      // Query database
      const ideas = await Idea.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('creator', 'username profile.avatar reputation')
        .populate('category', 'name slug icon')
        .select('-aiEvaluation.pitch -aiEvaluation.sentiment -aiEvaluation.keywords');

      const total = await Idea.countDocuments(query);

      const result = {
        success: true,
        count: ideas.length,
        total,
        page,
        pages: Math.ceil(total / limit),
        data: ideas
      };

      // Cache result for 5 minutes
      await cache.set(cacheKey, result, 300);

      res.json(result);
    } catch (error) {
      logger.error('Get ideas error:', error);
      res.status(500).json({
        success: false,
        error: 'Error fetching ideas'
      });
    }
  }
);

// @route   GET /api/ideas/featured
// @desc    Get featured ideas
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const cacheKey = 'ideas:featured';
    const cachedResult = await cache.get(cacheKey);

    if (cachedResult) {
      return res.json(cachedResult);
    }

    const ideas = await Idea.find({
      featured: true,
      'saleInfo.status': 'active'
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('creator', 'username profile.avatar reputation')
      .populate('category', 'name slug icon');

    const result = {
      success: true,
      data: ideas
    };

    await cache.set(cacheKey, result, 600); // 10 minutes

    res.json(result);
  } catch (error) {
    logger.error('Get featured ideas error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching featured ideas'
    });
  }
});

// @route   GET /api/ideas/:id
// @desc    Get idea by ID
// @access  Public (with optional auth for view tracking)
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id)
      .populate('creator', 'username profile.avatar reputation statistics')
      .populate('category', 'name slug icon description')
      .populate({
        path: 'reviews',
        options: { limit: 5, sort: { createdAt: -1 } },
        populate: { path: 'reviewer', select: 'username profile.avatar' }
      });

    if (!idea) {
      return res.status(404).json({
        success: false,
        error: 'Idea not found'
      });
    }

    // Track view
    if (req.user) {
      await idea.incrementViews(req.user._id);
    } else {
      await idea.incrementViews();
    }

    // Don't show AI evaluation details to non-owners
    if (!req.user || req.user._id.toString() !== idea.creator._id.toString()) {
      idea.aiEvaluation = {
        completed: idea.aiEvaluation?.completed || false,
        originality: {
          score: idea.aiEvaluation?.originality?.score || null
        },
        value: {
          estimatedPrice: idea.aiEvaluation?.value?.estimatedPrice || null,
          marketDemand: idea.aiEvaluation?.value?.marketDemand || null
        }
      };
    }

    res.json({
      success: true,
      data: idea
    });
  } catch (error) {
    logger.error('Get idea error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching idea'
    });
  }
});

// @route   POST /api/ideas
// @desc    Create a new idea
// @access  Private
router.post(
  '/',
  protect,
  checkPermission('create_ideas'),
  [
    body('title').trim().isLength({ min: 10, max: 200 }).withMessage('Title must be 10-200 characters'),
    body('description.short').trim().isLength({ max: 500 }).withMessage('Short description max 500 characters'),
    body('description.detailed').trim().isLength({ min: 100 }).withMessage('Detailed description min 100 characters'),
    body('category').isMongoId().withMessage('Valid category required'),
    body('type').isIn([
      'slogan', 'business_concept', 'character', 'story_plot', 'invention',
      'app_idea', 'product_design', 'marketing_campaign', 'book_concept',
      'movie_script', 'game_concept', 'brand_name', 'logo_concept', 'other'
    ]),
    body('pricing.model').isIn(['fixed', 'auction', 'negotiable', 'licensing']),
    body('pricing.fixedPrice').optional().isFloat({ min: 5 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      // Verify category exists
      const category = await Category.findById(req.body.category);
      if (!category) {
        return res.status(400).json({
          success: false,
          error: 'Invalid category'
        });
      }

      // Create idea
      const ideaData = {
        ...req.body,
        creator: req.user._id,
        'saleInfo.status': 'pending_review'
      };

      const idea = await Idea.create(ideaData);

      // Update category statistics
      await category.incrementIdeaCount();

      // Update user statistics
      req.user.statistics.ideasCreated += 1;
      await req.user.save();

      // Trigger AI evaluation (async)
      if (process.env.ENABLE_AI_EVALUATION === 'true') {
        await addAIEvaluationJob(idea._id);
      }

      // Clear cache
      await cache.delPattern('ideas:*');

      logger.info(`Idea created: ${idea._id} by user ${req.user._id}`);

      res.status(201).json({
        success: true,
        data: idea
      });
    } catch (error) {
      logger.error('Create idea error:', error);
      res.status(500).json({
        success: false,
        error: 'Error creating idea'
      });
    }
  }
);

// @route   PUT /api/ideas/:id
// @desc    Update idea
// @access  Private (owner only)
router.put('/:id', protect, async (req, res) => {
  try {
    let idea = await Idea.findById(req.params.id);

    if (!idea) {
      return res.status(404).json({
        success: false,
        error: 'Idea not found'
      });
    }

    // Check ownership (or admin)
    if (idea.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this idea'
      });
    }

    // Don't allow updates if sold
    if (idea.saleInfo.status === 'sold') {
      return res.status(400).json({
        success: false,
        error: 'Cannot update sold ideas'
      });
    }

    // Update allowed fields
    const allowedUpdates = [
      'title',
      'description',
      'tags',
      'pricing',
      'media',
      'features',
      'highlights',
      'targetAudience'
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field]) {
        idea[field] = req.body[field];
      }
    });

    // Track revision
    idea.metadata.revisionHistory.push({
      version: idea.metadata.version + 1,
      changes: 'Updated idea details',
      modifiedBy: req.user._id,
      modifiedAt: new Date()
    });

    idea.metadata.version += 1;
    idea.metadata.lastModifiedBy = req.user._id;

    await idea.save();

    // Clear cache
    await cache.delPattern('ideas:*');
    await cache.del(`idea:${idea._id}`);

    logger.info(`Idea updated: ${idea._id}`);

    res.json({
      success: true,
      data: idea
    });
  } catch (error) {
    logger.error('Update idea error:', error);
    res.status(500).json({
      success: false,
      error: 'Error updating idea'
    });
  }
});

// @route   DELETE /api/ideas/:id
// @desc    Delete idea (soft delete)
// @access  Private (owner only)
router.delete('/:id', protect, async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);

    if (!idea) {
      return res.status(404).json({
        success: false,
        error: 'Idea not found'
      });
    }

    // Check ownership (or admin)
    if (idea.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this idea'
      });
    }

    // Don't allow deletion if sold or has active bids
    if (idea.saleInfo.status === 'sold') {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete sold ideas'
      });
    }

    if (idea.statistics.bidsCount > 0 && idea.pricing.model === 'auction') {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete idea with active bids'
      });
    }

    // Soft delete
    idea.deletedAt = new Date();
    idea.deleteReason = req.body.reason || 'User deleted';
    idea.saleInfo.status = 'removed';

    await idea.save();

    // Update category stats
    const category = await Category.findById(idea.category);
    if (category) {
      await category.decrementIdeaCount();
    }

    // Clear cache
    await cache.delPattern('ideas:*');
    await cache.del(`idea:${idea._id}`);

    logger.info(`Idea deleted: ${idea._id}`);

    res.json({
      success: true,
      message: 'Idea deleted successfully'
    });
  } catch (error) {
    logger.error('Delete idea error:', error);
    res.status(500).json({
      success: false,
      error: 'Error deleting idea'
    });
  }
});

// @route   POST /api/ideas/:id/favorite
// @desc    Add idea to favorites
// @access  Private
router.post('/:id/favorite', protect, async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);

    if (!idea) {
      return res.status(404).json({
        success: false,
        error: 'Idea not found'
      });
    }

    await idea.addToFavorites(req.user._id);

    // Add to user's favorites
    if (!req.user.favorites.ideas.includes(idea._id)) {
      req.user.favorites.ideas.push(idea._id);
      await req.user.save();
    }

    res.json({
      success: true,
      message: 'Added to favorites'
    });
  } catch (error) {
    logger.error('Favorite idea error:', error);
    res.status(500).json({
      success: false,
      error: 'Error adding to favorites'
    });
  }
});

// @route   DELETE /api/ideas/:id/favorite
// @desc    Remove idea from favorites
// @access  Private
router.delete('/:id/favorite', protect, async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);

    if (!idea) {
      return res.status(404).json({
        success: false,
        error: 'Idea not found'
      });
    }

    await idea.removeFromFavorites(req.user._id);

    // Remove from user's favorites
    req.user.favorites.ideas = req.user.favorites.ideas.filter(
      id => id.toString() !== idea._id.toString()
    );
    await req.user.save();

    res.json({
      success: true,
      message: 'Removed from favorites'
    });
  } catch (error) {
    logger.error('Unfavorite idea error:', error);
    res.status(500).json({
      success: false,
      error: 'Error removing from favorites'
    });
  }
});

// @route   POST /api/ideas/:id/publish
// @desc    Publish idea (make it active)
// @access  Private (owner only)
router.post('/:id/publish', protect, async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);

    if (!idea) {
      return res.status(404).json({
        success: false,
        error: 'Idea not found'
      });
    }

    if (idea.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized'
      });
    }

    if (idea.saleInfo.status === 'sold') {
      return res.status(400).json({
        success: false,
        error: 'Cannot publish sold idea'
      });
    }

    idea.saleInfo.status = 'active';
    idea.saleInfo.listedAt = new Date();

    // Set expiration if specified
    if (req.body.expiresInDays) {
      idea.saleInfo.expiresAt = new Date(
        Date.now() + req.body.expiresInDays * 24 * 60 * 60 * 1000
      );
    }

    await idea.save();

    // Clear cache
    await cache.delPattern('ideas:*');

    logger.info(`Idea published: ${idea._id}`);

    res.json({
      success: true,
      data: idea
    });
  } catch (error) {
    logger.error('Publish idea error:', error);
    res.status(500).json({
      success: false,
      error: 'Error publishing idea'
    });
  }
});

// @route   GET /api/ideas/:id/similar
// @desc    Get similar ideas
// @access  Public
router.get('/:id/similar', async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);

    if (!idea) {
      return res.status(404).json({
        success: false,
        error: 'Idea not found'
      });
    }

    const similarIdeas = await Idea.find({
      _id: { $ne: idea._id },
      category: idea.category,
      'saleInfo.status': 'active',
      tags: { $in: idea.tags }
    })
      .limit(5)
      .populate('creator', 'username profile.avatar')
      .populate('category', 'name slug');

    res.json({
      success: true,
      data: similarIdeas
    });
  } catch (error) {
    logger.error('Get similar ideas error:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching similar ideas'
    });
  }
});

module.exports = router;
