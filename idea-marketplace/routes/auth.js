const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const crypto = require('crypto');
const User = require('../models/User');
const { addEmailJob } = require('../config/queue');
const logger = require('../utils/logger');

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post(
  '/register',
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('Username must be between 3 and 30 characters')
      .matches(/^[a-zA-Z0-9_-]+$/)
      .withMessage('Username can only contain letters, numbers, underscores and hyphens'),
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { username, email, password } = req.body;

    try {
      // Check if user already exists
      let user = await User.findOne({ $or: [{ email }, { username }] });

      if (user) {
        if (user.email === email) {
          return res.status(400).json({
            success: false,
            error: 'Email already registered'
          });
        }
        if (user.username === username) {
          return res.status(400).json({
            success: false,
            error: 'Username already taken'
          });
        }
      }

      // Create user
      user = await User.create({
        username,
        email,
        password,
        permissions: ['create_ideas', 'bid', 'review', 'message']
      });

      // Generate email verification token
      const verificationToken = user.getEmailVerificationToken();
      await user.save();

      // Send verification email
      await addEmailJob('welcome', { user, verificationToken });

      // Generate JWT token
      const token = user.getSignedJwtToken();

      logger.info(`User registered: ${user._id}`);

      res.status(201).json({
        success: true,
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          verified: user.verified
        }
      });
    } catch (error) {
      logger.error('Registration error:', error);
      res.status(500).json({
        success: false,
        error: 'Error creating user account'
      });
    }
  }
);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').exists().withMessage('Password is required')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      // Find user with password field
      const user = await User.findOne({ email }).select('+password');

      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials'
        });
      }

      // Check if account is locked
      if (
        user.security.loginAttempts.lockedUntil &&
        user.security.loginAttempts.lockedUntil > new Date()
      ) {
        const remainingTime = Math.ceil(
          (user.security.loginAttempts.lockedUntil - new Date()) / 1000 / 60
        );
        return res.status(423).json({
          success: false,
          error: `Account locked. Try again in ${remainingTime} minutes`
        });
      }

      // Check password
      const isMatch = await user.matchPassword(password);

      if (!isMatch) {
        // Increment failed attempts
        user.security.loginAttempts.count += 1;
        user.security.loginAttempts.lastAttempt = new Date();

        if (user.security.loginAttempts.count >= 5) {
          user.security.loginAttempts.lockedUntil = new Date(
            Date.now() + 15 * 60 * 1000
          );
        }

        await user.save();

        return res.status(401).json({
          success: false,
          error: 'Invalid credentials'
        });
      }

      // Check account status
      if (user.status !== 'active' && user.status !== 'pending_verification') {
        return res.status(403).json({
          success: false,
          error: `Account is ${user.status}. Please contact support.`
        });
      }

      // Reset failed attempts
      user.security.loginAttempts.count = 0;
      user.security.loginAttempts.lockedUntil = null;

      // Update login info
      user.lastLogin = new Date();
      user.loginHistory.push({
        timestamp: new Date(),
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        success: true
      });

      // Keep only last 10 login history entries
      if (user.loginHistory.length > 10) {
        user.loginHistory = user.loginHistory.slice(-10);
      }

      await user.save();

      // Generate token
      const token = user.getSignedJwtToken();

      logger.info(`User logged in: ${user._id}`);

      res.json({
        success: true,
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          verified: user.verified,
          profile: user.profile
        }
      });
    } catch (error) {
      logger.error('Login error:', error);
      res.status(500).json({
        success: false,
        error: 'Error logging in'
      });
    }
  }
);

// @route   GET /api/auth/verify-email/:token
// @desc    Verify email address
// @access  Public
router.get('/verify-email/:token', async (req, res) => {
  try {
    // Hash token
    const emailVerificationToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      emailVerificationToken,
      emailVerificationExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired verification token'
      });
    }

    // Verify email
    user.verified.email = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpire = undefined;

    if (user.status === 'pending_verification') {
      user.status = 'active';
    }

    await user.save();

    logger.info(`Email verified for user: ${user._id}`);

    res.json({
      success: true,
      message: 'Email verified successfully'
    });
  } catch (error) {
    logger.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Error verifying email'
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Send password reset email
// @access  Public
router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Please provide a valid email')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email } = req.body;

    try {
      const user = await User.findOne({ email });

      if (!user) {
        // Don't reveal that user doesn't exist
        return res.json({
          success: true,
          message: 'If an account exists, a password reset email has been sent'
        });
      }

      // Generate reset token
      const resetToken = user.getResetPasswordToken();
      await user.save();

      // Send email
      await addEmailJob('password_reset', { user, resetToken });

      logger.info(`Password reset requested for user: ${user._id}`);

      res.json({
        success: true,
        message: 'Password reset email sent'
      });
    } catch (error) {
      logger.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        error: 'Error processing password reset request'
      });
    }
  }
);

// @route   PUT /api/auth/reset-password/:token
// @desc    Reset password
// @access  Public
router.put(
  '/reset-password/:token',
  [
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      // Hash token
      const resetPasswordToken = crypto
        .createHash('sha256')
        .update(req.params.token)
        .digest('hex');

      const user = await User.findOne({
        resetPasswordToken,
        resetPasswordExpire: { $gt: Date.now() }
      }).select('+password');

      if (!user) {
        return res.status(400).json({
          success: false,
          error: 'Invalid or expired reset token'
        });
      }

      // Set new password
      user.password = req.body.password;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;

      await user.save();

      // Generate token
      const token = user.getSignedJwtToken();

      logger.info(`Password reset for user: ${user._id}`);

      res.json({
        success: true,
        token,
        message: 'Password reset successful'
      });
    } catch (error) {
      logger.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        error: 'Error resetting password'
      });
    }
  }
);

// @route   POST /api/auth/resend-verification
// @desc    Resend email verification
// @access  Public
router.post(
  '/resend-verification',
  [body('email').isEmail().withMessage('Please provide a valid email')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    try {
      const user = await User.findOne({ email: req.body.email });

      if (!user) {
        return res.json({
          success: true,
          message: 'If an account exists, a verification email has been sent'
        });
      }

      if (user.verified.email) {
        return res.status(400).json({
          success: false,
          error: 'Email already verified'
        });
      }

      // Generate new verification token
      const verificationToken = user.getEmailVerificationToken();
      await user.save();

      // Send email
      await addEmailJob('welcome', { user, verificationToken });

      res.json({
        success: true,
        message: 'Verification email sent'
      });
    } catch (error) {
      logger.error('Resend verification error:', error);
      res.status(500).json({
        success: false,
        error: 'Error sending verification email'
      });
    }
  }
);

// @route   POST /api/auth/refresh-token
// @desc    Refresh JWT token
// @access  Public
router.post('/refresh-token', async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      error: 'Refresh token required'
    });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid refresh token'
      });
    }

    const newToken = user.getSignedJwtToken();
    const newRefreshToken = user.getRefreshToken();

    res.json({
      success: true,
      token: newToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    logger.error('Refresh token error:', error);
    res.status(401).json({
      success: false,
      error: 'Invalid refresh token'
    });
  }
});

module.exports = router;
