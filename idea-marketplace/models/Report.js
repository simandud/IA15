const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  // What is being reported
  targetType: {
    type: String,
    enum: ['idea', 'user', 'review', 'message'],
    required: true
  },

  // Target references
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'targetModel'
  },

  targetModel: {
    type: String,
    required: true,
    enum: ['Idea', 'User', 'Review', 'Message']
  },

  // Reporter
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Report reason
  reason: {
    type: String,
    enum: [
      'spam',
      'inappropriate_content',
      'copyright_infringement',
      'fraud',
      'harassment',
      'false_information',
      'duplicate',
      'offensive',
      'scam',
      'other'
    ],
    required: true
  },

  // Detailed description
  description: {
    type: String,
    required: [true, 'Please provide a description'],
    minlength: [20, 'Description must be at least 20 characters'],
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },

  // Evidence
  evidence: [{
    type: {
      type: String,
      enum: ['image', 'document', 'link', 'screenshot']
    },
    url: String,
    publicId: String,
    description: String
  }],

  // Status
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'resolved', 'dismissed', 'escalated'],
    default: 'pending'
  },

  // Priority
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },

  // Assigned moderator
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  assignedAt: Date,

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
    action: {
      type: String,
      enum: [
        'no_action',
        'warning_issued',
        'content_removed',
        'user_suspended',
        'user_banned',
        'idea_removed',
        'other'
      ]
    },
    actionDetails: String,
    notes: String
  },

  // Resolution
  resolution: {
    resolved: {
      type: Boolean,
      default: false
    },
    resolvedAt: Date,
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    outcome: String,
    notifyReporter: {
      type: Boolean,
      default: true
    }
  },

  // Related reports (duplicate or similar)
  relatedReports: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Report'
  }],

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

  // Metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    reportCount: {
      type: Number,
      default: 1
    }
  }

}, {
  timestamps: true
});

// Indexes
ReportSchema.index({ targetType: 1, targetId: 1 });
ReportSchema.index({ reporter: 1, createdAt: -1 });
ReportSchema.index({ status: 1, priority: 1 });
ReportSchema.index({ assignedTo: 1, status: 1 });

// Method to assign to moderator
ReportSchema.methods.assignToModerator = async function(moderatorId) {
  this.assignedTo = moderatorId;
  this.assignedAt = new Date();
  this.status = 'reviewing';
  await this.save();
};

// Method to resolve
ReportSchema.methods.resolve = async function(resolvedBy, outcome, action) {
  this.status = 'resolved';
  this.resolution.resolved = true;
  this.resolution.resolvedAt = new Date();
  this.resolution.resolvedBy = resolvedBy;
  this.resolution.outcome = outcome;
  this.moderation.action = action;
  this.moderation.reviewed = true;
  this.moderation.reviewedAt = new Date();
  this.moderation.reviewedBy = resolvedBy;
  await this.save();
};

module.exports = mongoose.model('Report', ReportSchema);
