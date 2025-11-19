import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: 'dream_like' | 'dream_comment' | 'new_follower' | 'therapy_reminder' | 'dream_analyzed' |
        'video_ready' | 'achievement_unlocked' | 'system' | 'subscription' | 'message';
  title: string;
  message: string;
  data?: {
    dreamId?: mongoose.Types.ObjectId;
    commentId?: mongoose.Types.ObjectId;
    userId?: mongoose.Types.ObjectId;
    therapySessionId?: mongoose.Types.ObjectId;
    achievementId?: string;
    url?: string;
  };
  read: boolean;
  readAt?: Date;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  actionUrl?: string;
  actionText?: string;
  icon?: string;
  image?: string;
  expiresAt?: Date;
  channels: Array<'in-app' | 'email' | 'push' | 'sms'>;
  sent: {
    inApp: boolean;
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    type: {
      type: String,
      enum: [
        'dream_like',
        'dream_comment',
        'new_follower',
        'therapy_reminder',
        'dream_analyzed',
        'video_ready',
        'achievement_unlocked',
        'system',
        'subscription',
        'message',
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
    },
    data: {
      dreamId: { type: Schema.Types.ObjectId, ref: 'Dream' },
      commentId: { type: Schema.Types.ObjectId, ref: 'Comment' },
      userId: { type: Schema.Types.ObjectId, ref: 'User' },
      therapySessionId: { type: Schema.Types.ObjectId, ref: 'TherapySession' },
      achievementId: String,
      url: String,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: Date,
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    actionUrl: String,
    actionText: String,
    icon: String,
    image: String,
    expiresAt: Date,
    channels: [
      {
        type: String,
        enum: ['in-app', 'email', 'push', 'sms'],
      },
    ],
    sent: {
      inApp: { type: Boolean, default: false },
      email: { type: Boolean, default: false },
      push: { type: Boolean, default: false },
      sms: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, type: 1 });
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<INotification>('Notification', NotificationSchema);
