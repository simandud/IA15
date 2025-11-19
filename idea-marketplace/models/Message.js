const mongoose = require('mongoose');
const crypto = require('crypto');

const MessageSchema = new mongoose.Schema({
  // Conversation/Room reference
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true
  },

  // Sender and recipient
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Message content
  content: {
    type: String,
    required: [true, 'Message content is required'],
    maxlength: [5000, 'Message cannot exceed 5000 characters']
  },

  // Encrypted content (for private negotiations)
  encrypted: {
    enabled: {
      type: Boolean,
      default: false
    },
    content: String,
    algorithm: {
      type: String,
      default: 'aes-256-gcm'
    },
    iv: String,
    tag: String
  },

  // Message type
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'offer', 'counter_offer', 'system', 'voice', 'video'],
    default: 'text'
  },

  // Related idea (if discussing an idea)
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea'
  },

  // Attachments
  attachments: [{
    type: {
      type: String,
      enum: ['image', 'document', 'video', 'audio', 'other']
    },
    url: String,
    publicId: String,
    name: String,
    size: Number,
    mimeType: String,
    thumbnail: String
  }],

  // Offer details (for negotiation messages)
  offer: {
    amount: Number,
    currency: {
      type: String,
      default: 'USD'
    },
    terms: String,
    expiresAt: Date,
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'countered', 'expired']
    },
    respondedAt: Date
  },

  // Status
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read', 'failed', 'deleted'],
    default: 'sent'
  },

  // Read status
  read: {
    type: Boolean,
    default: false
  },

  readAt: Date,

  // Delivery status
  delivered: {
    type: Boolean,
    default: false
  },

  deliveredAt: Date,

  // Reply to another message
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },

  // Forward information
  forwarded: {
    type: Boolean,
    default: false
  },

  originalMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },

  // Reactions
  reactions: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    emoji: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Mentions
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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

  // Deletion
  deleted: {
    type: Boolean,
    default: false
  },

  deletedAt: Date,

  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Flagging and moderation
  flagged: {
    type: Boolean,
    default: false
  },

  flagReason: String,

  moderationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'flagged'],
    default: 'approved'
  },

  // Priority
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },

  // Metadata
  metadata: {
    ipAddress: String,
    userAgent: String,
    deviceType: String,
    location: {
      country: String,
      city: String
    }
  },

  // Scheduled message
  scheduled: {
    type: Boolean,
    default: false
  },

  scheduledFor: Date,

  sent: {
    type: Boolean,
    default: true
  }

}, {
  timestamps: true
});

// Indexes
MessageSchema.index({ conversation: 1, createdAt: -1 });
MessageSchema.index({ sender: 1, createdAt: -1 });
MessageSchema.index({ recipient: 1, read: 1 });
MessageSchema.index({ idea: 1, createdAt: -1 });
MessageSchema.index({ createdAt: -1 });

// Method to mark as read
MessageSchema.methods.markAsRead = async function() {
  if (!this.read) {
    this.read = true;
    this.readAt = new Date();
    this.status = 'read';
    await this.save();
  }
};

// Method to mark as delivered
MessageSchema.methods.markAsDelivered = async function() {
  if (!this.delivered) {
    this.delivered = true;
    this.deliveredAt = new Date();
    if (this.status === 'sent') {
      this.status = 'delivered';
    }
    await this.save();
  }
};

// Method to encrypt message
MessageSchema.methods.encryptContent = function(key) {
  const algorithm = 'aes-256-gcm';
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, Buffer.from(key, 'hex'), iv);

  let encrypted = cipher.update(this.content, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const tag = cipher.getAuthTag();

  this.encrypted = {
    enabled: true,
    content: encrypted,
    algorithm: algorithm,
    iv: iv.toString('hex'),
    tag: tag.toString('hex')
  };

  // Clear plaintext content for security
  this.content = '[Encrypted Message]';
};

// Method to decrypt message
MessageSchema.methods.decryptContent = function(key) {
  if (!this.encrypted.enabled) {
    return this.content;
  }

  const algorithm = this.encrypted.algorithm;
  const decipher = crypto.createDecipheriv(
    algorithm,
    Buffer.from(key, 'hex'),
    Buffer.from(this.encrypted.iv, 'hex')
  );

  decipher.setAuthTag(Buffer.from(this.encrypted.tag, 'hex'));

  let decrypted = decipher.update(this.encrypted.content, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
};

// Method to edit message
MessageSchema.methods.editMessage = async function(newContent) {
  if (!this.edited) {
    this.edited = true;
  }

  this.editHistory.push({
    content: this.content,
    editedAt: new Date()
  });

  this.content = newContent;
  await this.save();
};

// Method to add reaction
MessageSchema.methods.addReaction = async function(userId, emoji) {
  const existingReaction = this.reactions.find(
    r => r.user.toString() === userId.toString() && r.emoji === emoji
  );

  if (!existingReaction) {
    this.reactions.push({ user: userId, emoji });
    await this.save();
  }
};

// Method to remove reaction
MessageSchema.methods.removeReaction = async function(userId, emoji) {
  this.reactions = this.reactions.filter(
    r => !(r.user.toString() === userId.toString() && r.emoji === emoji)
  );
  await this.save();
};

// Static method to get unread count for user
MessageSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({
    recipient: userId,
    read: false,
    deleted: false
  });
};

// Static method to mark all messages in conversation as read
MessageSchema.statics.markConversationAsRead = async function(conversationId, userId) {
  await this.updateMany(
    {
      conversation: conversationId,
      recipient: userId,
      read: false
    },
    {
      $set: {
        read: true,
        readAt: new Date(),
        status: 'read'
      }
    }
  );
};

module.exports = mongoose.model('Message', MessageSchema);
