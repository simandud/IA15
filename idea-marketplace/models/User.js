const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const UserSchema = new mongoose.Schema({
  // Basic Information
  username: {
    type: String,
    required: [true, 'Please provide a username'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [30, 'Username cannot exceed 30 characters'],
    match: [/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores and hyphens']
  },
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },

  // Profile Information
  profile: {
    firstName: String,
    lastName: String,
    displayName: String,
    avatar: {
      url: {
        type: String,
        default: 'https://res.cloudinary.com/ideamarketplace/image/upload/v1/defaults/avatar.png'
      },
      publicId: String
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters']
    },
    tagline: {
      type: String,
      maxlength: [100, 'Tagline cannot exceed 100 characters']
    },
    location: {
      country: String,
      city: String,
      timezone: String
    },
    website: String,
    socialLinks: {
      twitter: String,
      linkedin: String,
      github: String,
      instagram: String,
      facebook: String
    },
    phone: {
      number: String,
      verified: {
        type: Boolean,
        default: false
      }
    },
    language: {
      type: String,
      default: 'en'
    }
  },

  // Role and Permissions
  role: {
    type: String,
    enum: ['user', 'creator', 'buyer', 'admin', 'moderator', 'premium'],
    default: 'user'
  },
  permissions: [{
    type: String,
    enum: ['create_ideas', 'bid', 'review', 'message', 'report', 'admin_panel', 'moderate']
  }],

  // Account Status
  status: {
    type: String,
    enum: ['active', 'suspended', 'banned', 'pending_verification', 'deactivated'],
    default: 'pending_verification'
  },
  verified: {
    email: {
      type: Boolean,
      default: false
    },
    phone: {
      type: Boolean,
      default: false
    },
    identity: {
      type: Boolean,
      default: false
    }
  },

  // Reputation and Statistics
  reputation: {
    score: {
      type: Number,
      default: 100,
      min: 0,
      max: 1000
    },
    level: {
      type: String,
      enum: ['novice', 'intermediate', 'advanced', 'expert', 'master'],
      default: 'novice'
    },
    badges: [{
      name: String,
      icon: String,
      description: String,
      earnedAt: Date
    }]
  },

  statistics: {
    ideasCreated: {
      type: Number,
      default: 0
    },
    ideasSold: {
      type: Number,
      default: 0
    },
    ideasBought: {
      type: Number,
      default: 0
    },
    totalRevenue: {
      type: Number,
      default: 0
    },
    totalSpent: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    totalReviews: {
      type: Number,
      default: 0
    },
    successfulTransactions: {
      type: Number,
      default: 0
    },
    cancelledTransactions: {
      type: Number,
      default: 0
    },
    responseTime: {
      type: Number,
      default: 0
    },
    responseRate: {
      type: Number,
      default: 0
    }
  },

  // Financial Information
  wallet: {
    balance: {
      type: Number,
      default: 0,
      min: 0
    },
    escrowBalance: {
      type: Number,
      default: 0,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    stripeCustomerId: String,
    stripeAccountId: String,
    paypalEmail: String,
    bankAccount: {
      accountNumber: String,
      routingNumber: String,
      accountHolderName: String,
      verified: Boolean
    }
  },

  // Subscription
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'pro', 'enterprise'],
      default: 'free'
    },
    status: {
      type: String,
      enum: ['active', 'cancelled', 'expired', 'trial'],
      default: 'active'
    },
    startDate: Date,
    endDate: Date,
    autoRenew: {
      type: Boolean,
      default: false
    },
    features: [String]
  },

  // Preferences
  preferences: {
    notifications: {
      email: {
        newBid: { type: Boolean, default: true },
        ideaSold: { type: Boolean, default: true },
        newMessage: { type: Boolean, default: true },
        priceChange: { type: Boolean, default: false },
        newsletter: { type: Boolean, default: true },
        marketing: { type: Boolean, default: false }
      },
      push: {
        newBid: { type: Boolean, default: true },
        ideaSold: { type: Boolean, default: true },
        newMessage: { type: Boolean, default: true },
        priceChange: { type: Boolean, default: false }
      },
      sms: {
        urgentUpdates: { type: Boolean, default: false }
      }
    },
    privacy: {
      showEmail: { type: Boolean, default: false },
      showPhone: { type: Boolean, default: false },
      showLocation: { type: Boolean, default: true },
      showStatistics: { type: Boolean, default: true },
      allowMessages: {
        type: String,
        enum: ['everyone', 'verified_only', 'none'],
        default: 'everyone'
      }
    },
    display: {
      theme: {
        type: String,
        enum: ['light', 'dark', 'auto'],
        default: 'light'
      },
      currency: {
        type: String,
        default: 'USD'
      },
      language: {
        type: String,
        default: 'en'
      }
    }
  },

  // Security
  security: {
    twoFactorAuth: {
      enabled: {
        type: Boolean,
        default: false
      },
      secret: String,
      backupCodes: [String]
    },
    loginAttempts: {
      count: {
        type: Number,
        default: 0
      },
      lastAttempt: Date,
      lockedUntil: Date
    },
    sessions: [{
      token: String,
      ipAddress: String,
      userAgent: String,
      createdAt: Date,
      lastActive: Date
    }],
    apiKeys: [{
      key: String,
      name: String,
      permissions: [String],
      createdAt: Date,
      lastUsed: Date,
      expiresAt: Date
    }]
  },

  // Favorites and Collections
  favorites: {
    ideas: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Idea'
    }],
    users: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    categories: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    }]
  },

  // Following/Followers
  following: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    followedAt: {
      type: Date,
      default: Date.now
    }
  }],
  followers: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    followedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Password Reset
  resetPasswordToken: String,
  resetPasswordExpire: Date,

  // Email Verification
  emailVerificationToken: String,
  emailVerificationExpire: Date,

  // Activity Tracking
  lastLogin: Date,
  lastActive: Date,
  loginHistory: [{
    timestamp: Date,
    ipAddress: String,
    userAgent: String,
    location: String,
    success: Boolean
  }],

  // Deletion and Archive
  deletedAt: Date,
  deleteReason: String,

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
UserSchema.index({ email: 1 });
UserSchema.index({ username: 1 });
UserSchema.index({ 'reputation.score': -1 });
UserSchema.index({ createdAt: -1 });
UserSchema.index({ 'statistics.ideasSold': -1 });
UserSchema.index({ 'statistics.averageRating': -1 });

// Virtual for full name
UserSchema.virtual('fullName').get(function() {
  if (this.profile.firstName && this.profile.lastName) {
    return `${this.profile.firstName} ${this.profile.lastName}`;
  }
  return this.profile.displayName || this.username;
});

// Virtual for total followers count
UserSchema.virtual('followersCount').get(function() {
  return this.followers ? this.followers.length : 0;
});

// Virtual for total following count
UserSchema.virtual('followingCount').get(function() {
  return this.following ? this.following.length : 0;
});

// Encrypt password using bcrypt
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Sign JWT and return
UserSchema.methods.getSignedJwtToken = function() {
  return jwt.sign(
    { id: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );
};

// Generate refresh token
UserSchema.methods.getRefreshToken = function() {
  return jwt.sign(
    { id: this._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE }
  );
};

// Match user entered password to hashed password in database
UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate and hash password token
UserSchema.methods.getResetPasswordToken = function() {
  // Generate token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash token and set to resetPasswordToken field
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set expire
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

  return resetToken;
};

// Generate email verification token
UserSchema.methods.getEmailVerificationToken = function() {
  const verificationToken = crypto.randomBytes(20).toString('hex');

  this.emailVerificationToken = crypto
    .createHash('sha256')
    .update(verificationToken)
    .digest('hex');

  this.emailVerificationExpire = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

  return verificationToken;
};

// Update reputation score
UserSchema.methods.updateReputation = async function(change) {
  this.reputation.score = Math.max(0, Math.min(1000, this.reputation.score + change));

  // Update level based on score
  if (this.reputation.score >= 800) {
    this.reputation.level = 'master';
  } else if (this.reputation.score >= 600) {
    this.reputation.level = 'expert';
  } else if (this.reputation.score >= 400) {
    this.reputation.level = 'advanced';
  } else if (this.reputation.score >= 200) {
    this.reputation.level = 'intermediate';
  } else {
    this.reputation.level = 'novice';
  }

  await this.save();
};

// Add badge to user
UserSchema.methods.addBadge = async function(badgeName, badgeIcon, badgeDescription) {
  const badgeExists = this.reputation.badges.some(badge => badge.name === badgeName);

  if (!badgeExists) {
    this.reputation.badges.push({
      name: badgeName,
      icon: badgeIcon,
      description: badgeDescription,
      earnedAt: new Date()
    });
    await this.save();
  }
};

// Check if user can perform action
UserSchema.methods.canPerformAction = function(action) {
  if (this.role === 'admin') return true;
  if (this.status !== 'active') return false;

  return this.permissions.includes(action);
};

module.exports = mongoose.model('User', UserSchema);
