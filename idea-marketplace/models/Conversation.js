const mongoose = require('mongoose');

const ConversationSchema = new mongoose.Schema({
  // Participants
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['buyer', 'seller', 'moderator', 'participant'],
      default: 'participant'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    leftAt: Date,
    isActive: {
      type: Boolean,
      default: true
    },
    lastReadAt: Date,
    unreadCount: {
      type: Number,
      default: 0
    }
  }],

  // Conversation type
  type: {
    type: String,
    enum: ['direct', 'negotiation', 'support', 'group', 'system'],
    default: 'direct'
  },

  // Related idea (for negotiation rooms)
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea'
  },

  // Related bid
  bid: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Bid'
  },

  // Conversation title
  title: {
    type: String,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },

  // Last message
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },

  lastMessageAt: {
    type: Date,
    default: Date.now
  },

  // Status
  status: {
    type: String,
    enum: ['active', 'archived', 'closed', 'blocked'],
    default: 'active'
  },

  // Privacy settings
  private: {
    type: Boolean,
    default: true
  },

  encrypted: {
    type: Boolean,
    default: false
  },

  encryptionKey: String,

  // Negotiation specific
  negotiation: {
    active: {
      type: Boolean,
      default: false
    },
    stage: {
      type: String,
      enum: ['initial', 'discussing', 'offer_made', 'counter_offer', 'agreement', 'completed', 'cancelled']
    },
    currentOffer: {
      amount: Number,
      offeredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      status: String
    },
    agreedPrice: Number,
    agreedTerms: String,
    completedAt: Date
  },

  // Moderation
  moderated: {
    type: Boolean,
    default: false
  },

  moderators: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  // Settings
  settings: {
    allowAttachments: {
      type: Boolean,
      default: true
    },
    allowVoice: {
      type: Boolean,
      default: false
    },
    allowVideo: {
      type: Boolean,
      default: false
    },
    notifications: {
      type: Boolean,
      default: true
    },
    autoArchiveAfterDays: Number
  },

  // Metadata
  metadata: {
    messageCount: {
      type: Number,
      default: 0
    },
    attachmentCount: {
      type: Number,
      default: 0
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },

  // Archive
  archivedAt: Date,
  archivedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Deletion
  deletedAt: Date,
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }

}, {
  timestamps: true
});

// Indexes
ConversationSchema.index({ participants: 1, status: 1 });
ConversationSchema.index({ idea: 1 });
ConversationSchema.index({ lastMessageAt: -1 });
ConversationSchema.index({ status: 1, lastMessageAt: -1 });

// Method to add participant
ConversationSchema.methods.addParticipant = async function(userId, role = 'participant') {
  const exists = this.participants.some(p => p.user.toString() === userId.toString());

  if (!exists) {
    this.participants.push({
      user: userId,
      role: role,
      joinedAt: new Date()
    });
    await this.save();
  }
};

// Method to remove participant
ConversationSchema.methods.removeParticipant = async function(userId) {
  const participant = this.participants.find(p => p.user.toString() === userId.toString());

  if (participant) {
    participant.isActive = false;
    participant.leftAt = new Date();
    await this.save();
  }
};

// Method to update last message
ConversationSchema.methods.updateLastMessage = async function(messageId) {
  this.lastMessage = messageId;
  this.lastMessageAt = new Date();
  this.metadata.messageCount += 1;
  await this.save();
};

// Method to increment unread count for user
ConversationSchema.methods.incrementUnreadCount = async function(userId) {
  const participant = this.participants.find(p => p.user.toString() === userId.toString());

  if (participant) {
    participant.unreadCount += 1;
    await this.save();
  }
};

// Method to mark as read for user
ConversationSchema.methods.markAsReadForUser = async function(userId) {
  const participant = this.participants.find(p => p.user.toString() === userId.toString());

  if (participant) {
    participant.unreadCount = 0;
    participant.lastReadAt = new Date();
    await this.save();
  }
};

// Static method to find or create conversation
ConversationSchema.statics.findOrCreate = async function(user1Id, user2Id, ideaId = null) {
  let conversation = await this.findOne({
    type: ideaId ? 'negotiation' : 'direct',
    idea: ideaId,
    'participants.user': { $all: [user1Id, user2Id] }
  });

  if (!conversation) {
    conversation = await this.create({
      participants: [
        { user: user1Id, role: 'participant' },
        { user: user2Id, role: 'participant' }
      ],
      type: ideaId ? 'negotiation' : 'direct',
      idea: ideaId,
      metadata: {
        createdBy: user1Id
      }
    });
  }

  return conversation;
};

module.exports = mongoose.model('Conversation', ConversationSchema);
