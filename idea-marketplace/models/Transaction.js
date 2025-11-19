const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  // Transaction ID (unique identifier)
  transactionId: {
    type: String,
    unique: true,
    required: true
  },

  // Transaction type
  type: {
    type: String,
    enum: [
      'idea_sale',
      'idea_purchase',
      'license_purchase',
      'commission',
      'refund',
      'deposit',
      'withdrawal',
      'subscription',
      'fee'
    ],
    required: true
  },

  // Parties involved
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Related entities
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea'
  },

  bid: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bid'
  },

  // Amount details
  amount: {
    subtotal: {
      type: Number,
      required: true
    },
    platformFee: {
      type: Number,
      default: 0
    },
    processingFee: {
      type: Number,
      default: 0
    },
    tax: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },

  // Commission breakdown
  commission: {
    platformRate: {
      type: Number,
      default: 0.15 // 15% default
    },
    platformAmount: Number,
    sellerReceives: Number,
    affiliateRate: Number,
    affiliateAmount: Number,
    affiliate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },

  // Payment information
  payment: {
    method: {
      type: String,
      enum: ['credit_card', 'debit_card', 'paypal', 'stripe', 'bank_transfer', 'wallet', 'crypto'],
      required: true
    },
    processor: {
      type: String,
      enum: ['stripe', 'paypal', 'manual', 'internal']
    },
    processorTransactionId: String,
    processorCustomerId: String,
    last4: String,
    brand: String,
    receipt: {
      url: String,
      number: String
    }
  },

  // Status tracking
  status: {
    type: String,
    enum: [
      'pending',
      'processing',
      'authorized',
      'captured',
      'completed',
      'failed',
      'cancelled',
      'refunded',
      'partially_refunded',
      'disputed',
      'on_hold'
    ],
    default: 'pending'
  },

  // Timeline
  timeline: {
    initiated: {
      type: Date,
      default: Date.now
    },
    authorized: Date,
    captured: Date,
    completed: Date,
    failed: Date,
    cancelled: Date,
    refunded: Date
  },

  // Escrow information
  escrow: {
    enabled: {
      type: Boolean,
      default: true
    },
    status: {
      type: String,
      enum: ['pending', 'held', 'released', 'returned']
    },
    heldAt: Date,
    releaseScheduled: Date,
    releasedAt: Date,
    releaseConditions: [String],
    releasedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },

  // Transfer of rights
  rightsTransfer: {
    transferred: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      enum: ['full', 'limited', 'exclusive_license', 'non_exclusive_license']
    },
    transferredAt: Date,
    documentUrl: String,
    digitalSignature: {
      buyer: String,
      seller: String,
      timestamp: Date
    }
  },

  // Delivery information
  delivery: {
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'failed'],
      default: 'pending'
    },
    method: {
      type: String,
      enum: ['digital', 'email', 'platform', 'manual']
    },
    deliveredAt: Date,
    assets: [{
      name: String,
      url: String,
      type: String,
      size: Number
    }],
    confirmationRequired: {
      type: Boolean,
      default: true
    },
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    confirmedAt: Date
  },

  // Invoice
  invoice: {
    number: String,
    issued: Date,
    due: Date,
    url: String,
    paid: {
      type: Boolean,
      default: false
    },
    paidAt: Date
  },

  // Refund information
  refund: {
    requested: {
      type: Boolean,
      default: false
    },
    requestedAt: Date,
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    approved: Boolean,
    approvedAt: Date,
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    amount: Number,
    processedAt: Date,
    refundId: String
  },

  // Dispute information
  dispute: {
    exists: {
      type: Boolean,
      default: false
    },
    disputeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dispute'
    },
    status: {
      type: String,
      enum: ['open', 'in_review', 'resolved', 'escalated']
    },
    openedAt: Date,
    resolvedAt: Date
  },

  // Metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    location: {
      country: String,
      city: String,
      zipCode: String
    },
    deviceType: String,
    browserInfo: String
  },

  // Notes and messages
  notes: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    content: String,
    createdAt: {
      type: Date,
      default: Date.now
    },
    private: {
      type: Boolean,
      default: true
    }
  }],

  internalNotes: String,

  // Risk assessment
  riskAssessment: {
    score: {
      type: Number,
      min: 0,
      max: 100
    },
    level: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical']
    },
    flags: [String],
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: Date
  },

  // Compliance
  compliance: {
    amlChecked: {
      type: Boolean,
      default: false
    },
    kycVerified: {
      type: Boolean,
      default: false
    },
    taxReported: {
      type: Boolean,
      default: false
    },
    region: String,
    regulations: [String]
  },

  // Notifications sent
  notifications: {
    buyerConfirmation: {
      sent: Boolean,
      sentAt: Date
    },
    sellerNotification: {
      sent: Boolean,
      sentAt: Date
    },
    paymentSuccess: {
      sent: Boolean,
      sentAt: Date
    },
    deliveryConfirmation: {
      sent: Boolean,
      sentAt: Date
    }
  },

  // Cancellation
  cancellation: {
    cancelled: {
      type: Boolean,
      default: false
    },
    cancelledAt: Date,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    refundIssued: Boolean
  },

  // Error tracking
  errors: [{
    code: String,
    message: String,
    timestamp: Date,
    resolved: Boolean
  }]

}, {
  timestamps: true
});

// Indexes
TransactionSchema.index({ transactionId: 1 });
TransactionSchema.index({ buyer: 1, createdAt: -1 });
TransactionSchema.index({ seller: 1, createdAt: -1 });
TransactionSchema.index({ idea: 1 });
TransactionSchema.index({ status: 1 });
TransactionSchema.index({ 'payment.processor': 1, 'payment.processorTransactionId': 1 });
TransactionSchema.index({ createdAt: -1 });

// Generate transaction ID before saving
TransactionSchema.pre('save', function(next) {
  if (this.isNew && !this.transactionId) {
    this.transactionId = 'TXN-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9).toUpperCase();
  }
  next();
});

// Method to mark as completed
TransactionSchema.methods.markAsCompleted = async function() {
  this.status = 'completed';
  this.timeline.completed = new Date();
  await this.save();
};

// Method to mark as failed
TransactionSchema.methods.markAsFailed = async function(errorMessage) {
  this.status = 'failed';
  this.timeline.failed = new Date();
  this.errors.push({
    code: 'TRANSACTION_FAILED',
    message: errorMessage,
    timestamp: new Date(),
    resolved: false
  });
  await this.save();
};

// Method to process refund
TransactionSchema.methods.processRefund = async function(amount, reason) {
  this.refund.requested = true;
  this.refund.requestedAt = new Date();
  this.refund.reason = reason;
  this.refund.amount = amount || this.amount.total;

  if (amount === this.amount.total) {
    this.status = 'refunded';
  } else {
    this.status = 'partially_refunded';
  }

  await this.save();
};

// Method to release escrow
TransactionSchema.methods.releaseEscrow = async function(releasedBy) {
  this.escrow.status = 'released';
  this.escrow.releasedAt = new Date();
  this.escrow.releasedBy = releasedBy;
  await this.save();
};

// Static method to calculate platform revenue
TransactionSchema.statics.calculatePlatformRevenue = async function(startDate, endDate) {
  const result = await this.aggregate([
    {
      $match: {
        status: 'completed',
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$commission.platformAmount' },
        totalTransactions: { $sum: 1 },
        totalVolume: { $sum: '$amount.total' }
      }
    }
  ]);

  return result[0] || { totalRevenue: 0, totalTransactions: 0, totalVolume: 0 };
};

module.exports = mongoose.model('Transaction', TransactionSchema);
