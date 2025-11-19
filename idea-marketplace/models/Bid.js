const mongoose = require('mongoose');

const BidSchema = new mongoose.Schema({
  // Idea being bid on
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea',
    required: true
  },

  // Bidder information
  bidder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Bid details
  amount: {
    type: Number,
    required: [true, 'Please provide a bid amount'],
    min: [1, 'Bid amount must be at least $1']
  },

  currency: {
    type: String,
    default: 'USD'
  },

  // Bid type
  type: {
    type: String,
    enum: ['manual', 'automatic', 'proxy'],
    default: 'manual'
  },

  // Autobid settings (for proxy bidding)
  autobid: {
    enabled: {
      type: Boolean,
      default: false
    },
    maxAmount: Number,
    increment: {
      type: Number,
      default: 1
    }
  },

  // Status
  status: {
    type: String,
    enum: ['active', 'outbid', 'winning', 'won', 'lost', 'withdrawn', 'expired', 'rejected'],
    default: 'active'
  },

  // Validity
  expiresAt: Date,

  // Payment information
  payment: {
    authorized: {
      type: Boolean,
      default: false
    },
    authorizationId: String,
    captured: {
      type: Boolean,
      default: false
    },
    captureId: String,
    method: {
      type: String,
      enum: ['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'wallet']
    }
  },

  // Notes and messages
  message: {
    type: String,
    maxlength: [500, 'Bid message cannot exceed 500 characters']
  },

  bidderNotes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },

  // Metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    location: {
      country: String,
      city: String
    },
    previousBidAmount: Number,
    bidIncrement: Number
  },

  // Response from seller
  sellerResponse: {
    responded: {
      type: Boolean,
      default: false
    },
    response: {
      type: String,
      enum: ['accepted', 'rejected', 'countered']
    },
    counterOffer: Number,
    message: String,
    respondedAt: Date
  },

  // Notifications
  notifications: {
    bidPlaced: {
      sent: Boolean,
      sentAt: Date
    },
    outbid: {
      sent: Boolean,
      sentAt: Date
    },
    won: {
      sent: Boolean,
      sentAt: Date
    },
    lost: {
      sent: Boolean,
      sentAt: Date
    }
  },

  // Withdrawal
  withdrawnAt: Date,
  withdrawalReason: String,

  // Verification
  verified: {
    type: Boolean,
    default: false
  },

  verifiedAt: Date,

}, {
  timestamps: true
});

// Indexes
BidSchema.index({ idea: 1, createdAt: -1 });
BidSchema.index({ bidder: 1, createdAt: -1 });
BidSchema.index({ idea: 1, amount: -1 });
BidSchema.index({ idea: 1, status: 1, amount: -1 });
BidSchema.index({ status: 1 });

// Pre-save middleware
BidSchema.pre('save', function(next) {
  if (this.isNew) {
    this.verified = true;
    this.verifiedAt = new Date();
  }
  next();
});

// Method to withdraw bid
BidSchema.methods.withdraw = async function(reason) {
  this.status = 'withdrawn';
  this.withdrawnAt = new Date();
  this.withdrawalReason = reason;
  await this.save();
};

// Method to mark as outbid
BidSchema.methods.markAsOutbid = async function() {
  if (this.status === 'active' || this.status === 'winning') {
    this.status = 'outbid';
    await this.save();
  }
};

// Method to mark as winning
BidSchema.methods.markAsWinning = async function() {
  this.status = 'winning';
  await this.save();
};

// Method to mark as won
BidSchema.methods.markAsWon = async function() {
  this.status = 'won';
  await this.save();
};

// Method to mark as lost
BidSchema.methods.markAsLost = async function() {
  if (this.status !== 'won') {
    this.status = 'lost';
    await this.save();
  }
};

// Static method to get highest bid for an idea
BidSchema.statics.getHighestBid = async function(ideaId) {
  return await this.findOne({
    idea: ideaId,
    status: { $in: ['active', 'winning'] }
  })
  .sort({ amount: -1 })
  .populate('bidder', 'username profile.avatar reputation');
};

// Static method to get bid history for an idea
BidSchema.statics.getBidHistory = async function(ideaId, limit = 10) {
  return await this.find({
    idea: ideaId,
    status: { $ne: 'withdrawn' }
  })
  .sort({ amount: -1, createdAt: -1 })
  .limit(limit)
  .populate('bidder', 'username profile.avatar reputation');
};

// Static method to count active bids for an idea
BidSchema.statics.countActiveBids = async function(ideaId) {
  return await this.countDocuments({
    idea: ideaId,
    status: { $in: ['active', 'winning'] }
  });
};

module.exports = mongoose.model('Bid', BidSchema);
