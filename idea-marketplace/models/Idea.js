const mongoose = require('mongoose');

const IdeaSchema = new mongoose.Schema({
  // Basic Information
  title: {
    type: String,
    required: [true, 'Please provide a title for your idea'],
    trim: true,
    minlength: [10, 'Title must be at least 10 characters'],
    maxlength: [200, 'Title cannot exceed 200 characters']
  },

  slug: {
    type: String,
    unique: true,
    lowercase: true
  },

  description: {
    short: {
      type: String,
      required: [true, 'Please provide a short description'],
      maxlength: [500, 'Short description cannot exceed 500 characters']
    },
    detailed: {
      type: String,
      required: [true, 'Please provide a detailed description'],
      minlength: [100, 'Detailed description must be at least 100 characters']
    }
  },

  // Creator Information
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Category and Tags
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Please select a category']
  },

  subcategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  },

  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],

  // Idea Type
  type: {
    type: String,
    required: true,
    enum: [
      'slogan',
      'business_concept',
      'character',
      'story_plot',
      'invention',
      'app_idea',
      'product_design',
      'marketing_campaign',
      'book_concept',
      'movie_script',
      'game_concept',
      'brand_name',
      'logo_concept',
      'other'
    ]
  },

  // Pricing
  pricing: {
    model: {
      type: String,
      enum: ['fixed', 'auction', 'negotiable', 'licensing'],
      default: 'fixed'
    },
    fixedPrice: {
      type: Number,
      min: [5, 'Price must be at least $5']
    },
    startingBid: {
      type: Number,
      min: [5, 'Starting bid must be at least $5']
    },
    reservePrice: {
      type: Number
    },
    currentBid: {
      type: Number,
      default: 0
    },
    buyNowPrice: {
      type: Number
    },
    currency: {
      type: String,
      default: 'USD'
    },
    licensing: {
      exclusive: {
        price: Number,
        available: Boolean
      },
      nonExclusive: {
        price: Number,
        available: Boolean
      },
      royalty: {
        percentage: Number,
        minimumSales: Number
      }
    }
  },

  // Sale Information
  saleInfo: {
    status: {
      type: String,
      enum: ['draft', 'pending_review', 'active', 'sold', 'expired', 'removed', 'suspended'],
      default: 'draft'
    },
    listedAt: Date,
    expiresAt: Date,
    soldAt: Date,
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    finalPrice: Number,
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction'
    }
  },

  // Media and Assets
  media: {
    images: [{
      url: String,
      publicId: String,
      caption: String,
      isPrimary: Boolean,
      order: Number
    }],
    videos: [{
      url: String,
      publicId: String,
      thumbnail: String,
      duration: Number
    }],
    documents: [{
      url: String,
      publicId: String,
      name: String,
      size: Number,
      type: String,
      description: String
    }],
    attachments: [{
      url: String,
      publicId: String,
      name: String,
      type: String
    }]
  },

  // AI Evaluation
  aiEvaluation: {
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date,
    originality: {
      score: {
        type: Number,
        min: 0,
        max: 100
      },
      analysis: String,
      similarIdeas: [{
        ideaId: mongoose.Schema.Types.ObjectId,
        similarity: Number,
        explanation: String
      }]
    },
    value: {
      estimatedPrice: {
        min: Number,
        max: Number,
        recommended: Number
      },
      marketDemand: {
        type: String,
        enum: ['very_low', 'low', 'moderate', 'high', 'very_high']
      },
      analysis: String,
      factors: [{
        name: String,
        impact: String,
        description: String
      }]
    },
    feasibility: {
      score: {
        type: Number,
        min: 0,
        max: 100
      },
      technical: String,
      market: String,
      legal: String
    },
    pitch: {
      generated: String,
      elevator: String,
      keyPoints: [String],
      targetAudience: [String],
      uniqueSellingPoints: [String]
    },
    sentiment: {
      score: {
        type: Number,
        min: -1,
        max: 1
      },
      label: {
        type: String,
        enum: ['very_negative', 'negative', 'neutral', 'positive', 'very_positive']
      }
    },
    keywords: [String],
    marketTrends: [String]
  },

  // Statistics and Metrics
  statistics: {
    views: {
      type: Number,
      default: 0
    },
    uniqueViews: {
      type: Number,
      default: 0
    },
    favorites: {
      type: Number,
      default: 0
    },
    shares: {
      type: Number,
      default: 0
    },
    bidsCount: {
      type: Number,
      default: 0
    },
    messagesCount: {
      type: Number,
      default: 0
    },
    conversionRate: {
      type: Number,
      default: 0
    },
    averageTimeOnPage: {
      type: Number,
      default: 0
    }
  },

  // Engagement
  engagement: {
    viewedBy: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      viewedAt: Date,
      viewCount: {
        type: Number,
        default: 1
      }
    }],
    favoritedBy: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      favoritedAt: {
        type: Date,
        default: Date.now
      }
    }],
    sharedBy: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      platform: String,
      sharedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },

  // Bidding Information (for auction-style ideas)
  bidding: {
    enabled: {
      type: Boolean,
      default: false
    },
    startTime: Date,
    endTime: Date,
    bids: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bid'
    }],
    highestBid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bid'
    },
    autobidEnabled: {
      type: Boolean,
      default: false
    },
    minimumIncrement: {
      type: Number,
      default: 1
    }
  },

  // Negotiation
  negotiation: {
    allowed: {
      type: Boolean,
      default: true
    },
    minimumOffer: Number,
    activeNegotiations: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Negotiation'
    }]
  },

  // Protection and Rights
  protection: {
    intellectualProperty: {
      type: {
        type: String,
        enum: ['none', 'copyright', 'trademark', 'patent_pending', 'patent']
      },
      registrationNumber: String,
      registrationDate: Date,
      jurisdiction: String
    },
    nda: {
      required: {
        type: Boolean,
        default: false
      },
      documentUrl: String
    },
    transferOfRights: {
      type: String,
      enum: ['full', 'limited', 'licensing'],
      description: String
    }
  },

  // Verification and Quality
  verification: {
    verified: {
      type: Boolean,
      default: false
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: Date,
    qualityScore: {
      type: Number,
      min: 0,
      max: 100
    },
    moderationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'flagged'],
      default: 'pending'
    },
    moderationNotes: String
  },

  // Reviews and Ratings (after sale)
  reviews: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Review'
  }],

  averageRating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },

  // Features and Highlights
  features: [{
    name: String,
    description: String,
    icon: String
  }],

  highlights: [String],

  // Target Audience
  targetAudience: {
    demographics: [String],
    industries: [String],
    expertise: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert']
    }
  },

  // Competition and Market Analysis
  marketAnalysis: {
    competitors: [String],
    marketSize: String,
    growthPotential: {
      type: String,
      enum: ['low', 'moderate', 'high', 'very_high']
    },
    barriers: [String],
    opportunities: [String]
  },

  // Implementation Details
  implementation: {
    difficulty: {
      type: String,
      enum: ['easy', 'moderate', 'hard', 'expert']
    },
    estimatedTime: String,
    requiredResources: [String],
    requiredSkills: [String],
    estimatedCost: {
      min: Number,
      max: Number,
      currency: String
    }
  },

  // Collaboration
  collaboration: {
    openToCollaboration: {
      type: Boolean,
      default: false
    },
    lookingFor: [String],
    equitySplit: String,
    collaborators: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      role: String,
      percentage: Number
    }]
  },

  // SEO and Discovery
  seo: {
    metaTitle: String,
    metaDescription: String,
    keywords: [String],
    canonicalUrl: String
  },

  // Visibility and Privacy
  visibility: {
    type: String,
    enum: ['public', 'private', 'unlisted', 'premium_only'],
    default: 'public'
  },

  featured: {
    type: Boolean,
    default: false
  },

  sponsored: {
    type: Boolean,
    default: false
  },

  // Reporting and Moderation
  reports: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Report'
  }],

  flagged: {
    type: Boolean,
    default: false
  },

  flagReason: String,

  // Analytics
  analytics: {
    clickThroughRate: Number,
    bounceRate: Number,
    averageEngagementTime: Number,
    conversionValue: Number,
    roi: Number
  },

  // Metadata
  metadata: {
    version: {
      type: Number,
      default: 1
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    revisionHistory: [{
      version: Number,
      changes: String,
      modifiedBy: mongoose.Schema.Types.ObjectId,
      modifiedAt: Date
    }]
  },

  // Soft delete
  deletedAt: Date,
  deleteReason: String

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
IdeaSchema.index({ title: 'text', 'description.short': 'text', 'description.detailed': 'text', tags: 'text' });
IdeaSchema.index({ creator: 1, createdAt: -1 });
IdeaSchema.index({ category: 1, 'saleInfo.status': 1 });
IdeaSchema.index({ 'saleInfo.status': 1, createdAt: -1 });
IdeaSchema.index({ 'pricing.currentBid': -1 });
IdeaSchema.index({ 'statistics.views': -1 });
IdeaSchema.index({ featured: 1, 'saleInfo.status': 1 });
IdeaSchema.index({ tags: 1 });
IdeaSchema.index({ slug: 1 });

// Generate slug before saving
IdeaSchema.pre('save', function(next) {
  if (this.isModified('title')) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      + '-' + Date.now();
  }
  next();
});

// Virtual for time remaining in auction
IdeaSchema.virtual('timeRemaining').get(function() {
  if (this.bidding.enabled && this.bidding.endTime) {
    const remaining = this.bidding.endTime - Date.now();
    return remaining > 0 ? remaining : 0;
  }
  return null;
});

// Virtual for is active
IdeaSchema.virtual('isActive').get(function() {
  return this.saleInfo.status === 'active' &&
         (!this.saleInfo.expiresAt || this.saleInfo.expiresAt > Date.now());
});

// Method to increment views
IdeaSchema.methods.incrementViews = async function(userId = null) {
  this.statistics.views += 1;

  if (userId) {
    const existingView = this.engagement.viewedBy.find(
      v => v.user.toString() === userId.toString()
    );

    if (existingView) {
      existingView.viewCount += 1;
      existingView.viewedAt = new Date();
    } else {
      this.statistics.uniqueViews += 1;
      this.engagement.viewedBy.push({
        user: userId,
        viewedAt: new Date()
      });
    }
  }

  await this.save();
};

// Method to add to favorites
IdeaSchema.methods.addToFavorites = async function(userId) {
  const alreadyFavorited = this.engagement.favoritedBy.some(
    f => f.user.toString() === userId.toString()
  );

  if (!alreadyFavorited) {
    this.engagement.favoritedBy.push({ user: userId });
    this.statistics.favorites += 1;
    await this.save();
  }
};

// Method to remove from favorites
IdeaSchema.methods.removeFromFavorites = async function(userId) {
  this.engagement.favoritedBy = this.engagement.favoritedBy.filter(
    f => f.user.toString() !== userId.toString()
  );
  this.statistics.favorites = Math.max(0, this.statistics.favorites - 1);
  await this.save();
};

// Method to check if idea is expired
IdeaSchema.methods.checkExpiration = async function() {
  if (this.saleInfo.expiresAt && this.saleInfo.expiresAt < Date.now() &&
      this.saleInfo.status === 'active') {
    this.saleInfo.status = 'expired';
    await this.save();
    return true;
  }
  return false;
};

// Method to mark as sold
IdeaSchema.methods.markAsSold = async function(buyerId, finalPrice, transactionId) {
  this.saleInfo.status = 'sold';
  this.saleInfo.soldAt = new Date();
  this.saleInfo.buyer = buyerId;
  this.saleInfo.finalPrice = finalPrice;
  this.saleInfo.transactionId = transactionId;
  await this.save();
};

module.exports = mongoose.model('Idea', IdeaSchema);
