const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

// Protect routes - verify JWT token
exports.protect = async (req, res, next) => {
  let token;

  // Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  // Check for token in cookies
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // Make sure token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized to access this route'
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'User not found'
      });
    }

    // Check if user is active
    if (req.user.status !== 'active') {
      return res.status(403).json({
        success: false,
        error: `Account is ${req.user.status}. Please contact support.`
      });
    }

    // Update last active
    req.user.lastActive = new Date();
    await req.user.save();

    next();
  } catch (err) {
    logger.error('Auth middleware error:', err);
    return res.status(401).json({
      success: false,
      error: 'Not authorized to access this route'
    });
  }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `User role '${req.user.role}' is not authorized to access this route`
      });
    }
    next();
  };
};

// Check if user can perform specific action
exports.checkPermission = (permission) => {
  return (req, res, next) => {
    if (!req.user.canPerformAction(permission)) {
      return res.status(403).json({
        success: false,
        error: `You don't have permission to ${permission}`
      });
    }
    next();
  };
};

// Check if user is verified
exports.requireVerification = (verificationType = 'email') => {
  return (req, res, next) => {
    if (!req.user.verified[verificationType]) {
      return res.status(403).json({
        success: false,
        error: `Please verify your ${verificationType} to access this feature`
      });
    }
    next();
  };
};

// Check if user owns resource
exports.checkOwnership = (model, paramName = 'id', userField = 'creator') => {
  return async (req, res, next) => {
    try {
      const Model = require(`../models/${model}`);
      const resource = await Model.findById(req.params[paramName]);

      if (!resource) {
        return res.status(404).json({
          success: false,
          error: 'Resource not found'
        });
      }

      // Allow admins to access
      if (req.user.role === 'admin') {
        return next();
      }

      // Check ownership
      if (resource[userField].toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to access this resource'
        });
      }

      next();
    } catch (err) {
      logger.error('Ownership check error:', err);
      return res.status(500).json({
        success: false,
        error: 'Error checking resource ownership'
      });
    }
  };
};

// Rate limiting per user
exports.userRateLimit = (maxRequests, windowMs) => {
  const requests = new Map();

  return (req, res, next) => {
    const userId = req.user._id.toString();
    const now = Date.now();
    const windowStart = now - windowMs;

    // Get user's request history
    let userRequests = requests.get(userId) || [];

    // Filter out old requests
    userRequests = userRequests.filter(timestamp => timestamp > windowStart);

    // Check if limit exceeded
    if (userRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'Too many requests. Please try again later.'
      });
    }

    // Add current request
    userRequests.push(now);
    requests.set(userId, userRequests);

    next();
  };
};

// Optional authentication (for public routes that can benefit from auth)
exports.optionalAuth = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');

      if (req.user && req.user.status === 'active') {
        req.user.lastActive = new Date();
        await req.user.save();
      }
    } catch (err) {
      // Silent fail for optional auth
      logger.warn('Optional auth failed:', err.message);
    }
  }

  next();
};

module.exports = exports;
