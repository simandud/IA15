const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  // What is being reviewed
  targetType: {
    type: String,
    enum: ['idea', 'user', 'transaction'],
    required: true
  },

  // Target references
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea'
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  transaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction'
  },

  // Reviewer
  reviewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  reviewerRole: {
    type: String,
    enum: ['buyer', 'seller'],
    required: true
  },

  // Rating
  rating: {
    overall: {
      type: Number,
      required: [true, 'Please provide an overall rating'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5']
    },
    quality: {
      type: Number,
      min: 1,
      max: 5
    },
    communication: {
      type: Number,
      min: 1,
      max: 5
    },
    value: {
      type: Number,
      min: 1,
      max: 5
    },
    delivery: {
      type: Number,
      min: 1,
      max: 5
    },
    description: {
      type: Number,
      min: 1,
      max: 5
    }
  },

  // Review content
  title: {
    type: String,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },

  content: {
    type: String,
    required: [true, 'Please provide review content'],
    minlength: [10, 'Review must be at least 10 characters'],
    maxlength: [2000, 'Review cannot exceed 2000 characters']
  },

  // Pros and cons
  pros: [{
    type: String,
    maxlength: 200
  }],

  cons: [{
    type: String,
    maxlength: 200
  }],

  // Media
  media: {
    images: [{
      url: String,
      publicId: String,
      caption: String
    }],
    videos: [{
      url: String,
      publicId: String,
      thumbnail: String
    }]
  },

  // Verification
  verified: {
    purchaseVerified: {
      type: Boolean,
      default: false
    },
    identityVerified: {
      type: Boolean,
      default: false
    }
  },

  // Helpful votes
  helpful: {
    count: {
      type: Number,
      default: 0
    },
    users: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  },

  notHelpful: {
    count: {
      type: Number,
      default: 0
    },
    users: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }]
  },

  // Response from reviewed party
  response: {
    content: String,
    respondedAt: Date,
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },

  // Status
  status: {
    type: String,
    enum: ['pending', 'published', 'hidden', 'flagged', 'removed'],
    default: 'published'
  },

  // Moderation
  moderation: {
    reviewed: {
      type: Boolean,
      default: false
    },
    reviewedAt: Date,
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: String
  },

  // Flags
  flagged: {
    type: Boolean,
    default: false
  },

  flags: [{
    reason: String,
    flaggedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    flaggedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Edit history
  edited: {
    type: Boolean,
    default: false
  },

  editHistory: [{
    content: String,
    editedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    location: {
      country: String,
      city: String
    }
  }

}, {
  timestamps: true
});

// Indexes
ReviewSchema.index({ idea: 1, status: 1, createdAt: -1 });
ReviewSchema.index({ user: 1, status: 1, createdAt: -1 });
ReviewSchema.index({ reviewer: 1, createdAt: -1 });
ReviewSchema.index({ 'rating.overall': -1 });
ReviewSchema.index({ status: 1 });

// Method to mark as helpful
ReviewSchema.methods.markAsHelpful = async function(userId) {
  const alreadyMarked = this.helpful.users.some(
    u => u.toString() === userId.toString()
  );

  if (!alreadyMarked) {
    // Remove from not helpful if present
    this.notHelpful.users = this.notHelpful.users.filter(
      u => u.toString() !== userId.toString()
    );
    this.notHelpful.count = this.notHelpful.users.length;

    // Add to helpful
    this.helpful.users.push(userId);
    this.helpful.count = this.helpful.users.length;

    await this.save();
  }
};

// Method to mark as not helpful
ReviewSchema.methods.markAsNotHelpful = async function(userId) {
  const alreadyMarked = this.notHelpful.users.some(
    u => u.toString() === userId.toString()
  );

  if (!alreadyMarked) {
    // Remove from helpful if present
    this.helpful.users = this.helpful.users.filter(
      u => u.toString() !== userId.toString()
    );
    this.helpful.count = this.helpful.users.length;

    // Add to not helpful
    this.notHelpful.users.push(userId);
    this.notHelpful.count = this.notHelpful.users.length;

    await this.save();
  }
};

// Method to add response
ReviewSchema.methods.addResponse = async function(content, responderId) {
  this.response = {
    content: content,
    respondedAt: new Date(),
    respondedBy: responderId
  };
  await this.save();
};

// Method to flag review
ReviewSchema.methods.flagReview = async function(reason, flaggedBy) {
  this.flagged = true;
  this.flags.push({
    reason: reason,
    flaggedBy: flaggedBy,
    flaggedAt: new Date()
  });
  await this.save();
};

// Static method to calculate average rating for target
ReviewSchema.statics.calculateAverageRating = async function(targetType, targetId) {
  const query = { status: 'published' };
  query[targetType] = targetId;

  const result = await this.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating.overall' },
        totalReviews: { $sum: 1 },
        averageQuality: { $avg: '$rating.quality' },
        averageCommunication: { $avg: '$rating.communication' },
        averageValue: { $avg: '$rating.value' },
        averageDelivery: { $avg: '$rating.delivery' }
      }
    }
  ]);

  return result[0] || {
    averageRating: 0,
    totalReviews: 0,
    averageQuality: 0,
    averageCommunication: 0,
    averageValue: 0,
    averageDelivery: 0
  };
};

module.exports = mongoose.model('Review', ReviewSchema);
