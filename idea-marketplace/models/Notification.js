const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  // Recipient
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Sender (optional, for user-generated notifications)
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Notification type
  type: {
    type: String,
    enum: [
      'new_bid',
      'outbid',
      'bid_accepted',
      'bid_rejected',
      'idea_sold',
      'idea_purchased',
      'new_message',
      'new_review',
      'review_response',
      'payment_received',
      'payment_sent',
      'idea_approved',
      'idea_rejected',
      'new_follower',
      'idea_favorited',
      'mention',
      'system',
      'promotion',
      'dispute_opened',
      'dispute_resolved',
      'refund_processed',
      'subscription_expiring',
      'subscription_renewed',
      'account_verified',
      'security_alert',
      'milestone_achieved'
    ],
    required: true
  },

  // Content
  title: {
    type: String,
    required: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },

  message: {
    type: String,
    required: true,
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },

  // Related entities
  relatedEntities: {
    idea: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Idea'
    },
    bid: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bid'
    },
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction'
    },
    message: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message'
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review'
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },

  // Action link
  actionUrl: String,

  actionText: String,

  // Status
  read: {
    type: Boolean,
    default: false
  },

  readAt: Date,

  // Delivery channels
  channels: {
    inApp: {
      enabled: {
        type: Boolean,
        default: true
      },
      delivered: {
        type: Boolean,
        default: false
      },
      deliveredAt: Date
    },
    email: {
      enabled: {
        type: Boolean,
        default: false
      },
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: Date,
      opened: {
        type: Boolean,
        default: false
      },
      openedAt: Date
    },
    push: {
      enabled: {
        type: Boolean,
        default: false
      },
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: Date,
      clicked: {
        type: Boolean,
        default: false
      },
      clickedAt: Date
    },
    sms: {
      enabled: {
        type: Boolean,
        default: false
      },
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: Date
    }
  },

  // Priority
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },

  // Category
  category: {
    type: String,
    enum: ['transactional', 'promotional', 'social', 'system', 'security'],
    default: 'transactional'
  },

  // Icon and styling
  icon: String,

  color: String,

  // Metadata
  metadata: {
    deviceType: String,
    clickedAt: Date,
    dismissedAt: Date
  },

  // Expiration
  expiresAt: Date,

  // Archived
  archived: {
    type: Boolean,
    default: false
  },

  archivedAt: Date

}, {
  timestamps: true
});

// Indexes
NotificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
NotificationSchema.index({ recipient: 1, type: 1, createdAt: -1 });
NotificationSchema.index({ createdAt: -1 });
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Method to mark as read
NotificationSchema.methods.markAsRead = async function() {
  if (!this.read) {
    this.read = true;
    this.readAt = new Date();
    await this.save();
  }
};

// Method to archive
NotificationSchema.methods.archive = async function() {
  this.archived = true;
  this.archivedAt = new Date();
  await this.save();
};

// Static method to get unread count for user
NotificationSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({
    recipient: userId,
    read: false,
    archived: false
  });
};

// Static method to mark all as read for user
NotificationSchema.statics.markAllAsRead = async function(userId) {
  await this.updateMany(
    {
      recipient: userId,
      read: false
    },
    {
      $set: {
        read: true,
        readAt: new Date()
      }
    }
  );
};

// Static method to create and send notification
NotificationSchema.statics.createAndSend = async function(notificationData) {
  const notification = await this.create(notificationData);

  // Here you would trigger actual sending logic
  // (email, push, SMS) based on enabled channels

  return notification;
};

module.exports = mongoose.model('Notification', NotificationSchema);
