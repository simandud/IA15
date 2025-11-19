const mongoose = require('mongoose');

const DisputeSchema = new mongoose.Schema({
  // Dispute ID
  disputeId: {
    type: String,
    unique: true,
    required: true
  },

  // Related transaction
  transaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction',
    required: true
  },

  // Related idea
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea'
  },

  // Parties involved
  claimant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  respondent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Dispute type
  type: {
    type: String,
    enum: [
      'non_delivery',
      'not_as_described',
      'quality_issue',
      'copyright_infringement',
      'fraud',
      'payment_issue',
      'breach_of_terms',
      'other'
    ],
    required: true
  },

  // Status
  status: {
    type: String,
    enum: [
      'open',
      'awaiting_response',
      'in_review',
      'investigating',
      'mediation',
      'arbitration',
      'resolved',
      'closed',
      'escalated'
    ],
    default: 'open'
  },

  // Claimant's case
  claim: {
    subject: {
      type: String,
      required: true,
      maxlength: [200, 'Subject cannot exceed 200 characters']
    },
    description: {
      type: String,
      required: true,
      minlength: [50, 'Description must be at least 50 characters']
    },
    requestedResolution: {
      type: String,
      enum: ['full_refund', 'partial_refund', 'replacement', 'compensation', 'other']
    },
    requestedAmount: Number,
    evidence: [{
      type: {
        type: String,
        enum: ['document', 'image', 'video', 'screenshot', 'email', 'message']
      },
      url: String,
      publicId: String,
      name: String,
      description: String,
      uploadedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },

  // Respondent's response
  response: {
    submitted: {
      type: Boolean,
      default: false
    },
    submittedAt: Date,
    description: String,
    evidence: [{
      type: {
        type: String,
        enum: ['document', 'image', 'video', 'screenshot', 'email', 'message']
      },
      url: String,
      publicId: String,
      name: String,
      description: String,
      uploadedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },

  // Timeline
  timeline: {
    opened: {
      type: Date,
      default: Date.now
    },
    responseDeadline: Date,
    lastActivity: {
      type: Date,
      default: Date.now
    },
    resolved: Date,
    closed: Date
  },

  // Assigned moderator/admin
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  assignedAt: Date,

  // Messages/Communication
  messages: [{
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    senderRole: {
      type: String,
      enum: ['claimant', 'respondent', 'moderator', 'system']
    },
    content: String,
    attachments: [{
      url: String,
      name: String,
      type: String
    }],
    sentAt: {
      type: Date,
      default: Date.now
    },
    readBy: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      readAt: Date
    }]
  }],

  // Resolution
  resolution: {
    type: {
      type: String,
      enum: [
        'favor_claimant',
        'favor_respondent',
        'compromise',
        'dismissed',
        'withdrawn'
      ]
    },
    description: String,
    refundAmount: Number,
    compensationAmount: Number,
    additionalTerms: String,
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    decidedAt: Date,
    implemented: {
      type: Boolean,
      default: false
    },
    implementedAt: Date
  },

  // Escalation
  escalation: {
    escalated: {
      type: Boolean,
      default: false
    },
    escalatedAt: Date,
    escalatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    level: {
      type: Number,
      default: 1
    }
  },

  // Satisfaction
  satisfaction: {
    claimant: {
      satisfied: Boolean,
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      feedback: String,
      submittedAt: Date
    },
    respondent: {
      satisfied: Boolean,
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      feedback: String,
      submittedAt: Date
    }
  },

  // Internal notes
  internalNotes: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    content: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Priority
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },

  // Tags
  tags: [String],

  // Metadata
  metadata: {
    amountDisputed: Number,
    currency: String,
    category: String,
    relatedDisputes: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dispute'
    }]
  }

}, {
  timestamps: true
});

// Indexes
DisputeSchema.index({ disputeId: 1 });
DisputeSchema.index({ transaction: 1 });
DisputeSchema.index({ claimant: 1, createdAt: -1 });
DisputeSchema.index({ respondent: 1, createdAt: -1 });
DisputeSchema.index({ status: 1, priority: 1 });
DisputeSchema.index({ assignedTo: 1, status: 1 });

// Generate dispute ID before saving
DisputeSchema.pre('save', function(next) {
  if (this.isNew && !this.disputeId) {
    this.disputeId = 'DSP-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9).toUpperCase();
  }
  next();
});

// Method to add message
DisputeSchema.methods.addMessage = async function(senderId, senderRole, content, attachments = []) {
  this.messages.push({
    sender: senderId,
    senderRole: senderRole,
    content: content,
    attachments: attachments,
    sentAt: new Date()
  });
  this.timeline.lastActivity = new Date();
  await this.save();
};

// Method to mark as resolved
DisputeSchema.methods.markAsResolved = async function(resolutionData, decidedBy) {
  this.status = 'resolved';
  this.resolution = {
    ...resolutionData,
    decidedBy: decidedBy,
    decidedAt: new Date()
  };
  this.timeline.resolved = new Date();
  await this.save();
};

// Method to escalate
DisputeSchema.methods.escalate = async function(escalatedBy, reason) {
  this.escalation.escalated = true;
  this.escalation.escalatedAt = new Date();
  this.escalation.escalatedBy = escalatedBy;
  this.escalation.reason = reason;
  this.escalation.level += 1;
  this.status = 'escalated';
  await this.save();
};

module.exports = mongoose.model('Dispute', DisputeSchema);
