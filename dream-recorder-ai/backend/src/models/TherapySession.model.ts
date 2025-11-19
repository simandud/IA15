import mongoose, { Document, Schema } from 'mongoose';

export interface ITherapySession extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  therapistId: mongoose.Types.ObjectId;
  type: 'individual' | 'group' | 'workshop' | 'consultation';
  format: 'video' | 'audio' | 'chat' | 'in-person';
  status: 'scheduled' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled' | 'no-show';
  title: string;
  description?: string;
  scheduledDate: Date;
  duration: number;
  actualStartTime?: Date;
  actualEndTime?: Date;
  actualDuration?: number;
  focus?: 'dream-analysis' | 'recurring-dreams' | 'nightmares' | 'lucid-dreaming' | 'general';
  relatedDreams: mongoose.Types.ObjectId[];
  topics: string[];
  goals: string[];
  meetingLink?: string;
  meetingId?: string;
  meetingPassword?: string;
  location?: {
    type: 'online' | 'in-person';
    address?: string;
    room?: string;
    videoUrl?: string;
  };
  notes?: {
    therapistNotes?: string;
    clientNotes?: string;
    privateNotes?: string;
  };
  outcomes?: {
    goalsAchieved: string[];
    insights: string[];
    actionItems: string[];
    nextSteps: string[];
  };
  homework?: Array<{
    task: string;
    dueDate?: Date;
    completed: boolean;
    completedAt?: Date;
  }>;
  resources?: Array<{
    title: string;
    type: 'article' | 'video' | 'book' | 'exercise' | 'other';
    url?: string;
    description?: string;
  }>;
  recording?: {
    available: boolean;
    url?: string;
    duration?: number;
    transcript?: string;
  };
  rating?: {
    score: number;
    feedback?: string;
    ratedAt?: Date;
  };
  payment: {
    amount: number;
    currency: string;
    status: 'pending' | 'paid' | 'refunded' | 'cancelled';
    paymentMethod?: string;
    transactionId?: string;
    paidAt?: Date;
  };
  cancellation?: {
    cancelledBy: mongoose.Types.ObjectId;
    cancelledAt: Date;
    reason?: string;
    refundAmount?: number;
  };
  reminders: Array<{
    type: 'email' | 'sms' | 'push';
    sentAt: Date;
    status: 'sent' | 'delivered' | 'failed';
  }>;
  followUpRequired: boolean;
  followUpDate?: Date;
  isFirstSession: boolean;
  sessionNumber?: number;
  seriesId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const TherapySessionSchema = new Schema<ITherapySession>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    therapistId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Therapist ID is required'],
      index: true,
    },
    type: {
      type: String,
      enum: ['individual', 'group', 'workshop', 'consultation'],
      required: true,
      default: 'individual',
    },
    format: {
      type: String,
      enum: ['video', 'audio', 'chat', 'in-person'],
      required: true,
      default: 'video',
    },
    status: {
      type: String,
      enum: ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
      required: true,
      default: 'scheduled',
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: String,
    scheduledDate: {
      type: Date,
      required: [true, 'Scheduled date is required'],
      index: true,
    },
    duration: {
      type: Number,
      required: [true, 'Duration is required'],
      min: [15, 'Duration must be at least 15 minutes'],
      max: [240, 'Duration cannot exceed 240 minutes'],
    },
    actualStartTime: Date,
    actualEndTime: Date,
    actualDuration: Number,
    focus: {
      type: String,
      enum: ['dream-analysis', 'recurring-dreams', 'nightmares', 'lucid-dreaming', 'general'],
    },
    relatedDreams: [{ type: Schema.Types.ObjectId, ref: 'Dream' }],
    topics: [String],
    goals: [String],
    meetingLink: String,
    meetingId: String,
    meetingPassword: String,
    location: {
      type: {
        type: String,
        enum: ['online', 'in-person'],
      },
      address: String,
      room: String,
      videoUrl: String,
    },
    notes: {
      therapistNotes: String,
      clientNotes: String,
      privateNotes: String,
    },
    outcomes: {
      goalsAchieved: [String],
      insights: [String],
      actionItems: [String],
      nextSteps: [String],
    },
    homework: [
      {
        task: String,
        dueDate: Date,
        completed: { type: Boolean, default: false },
        completedAt: Date,
      },
    ],
    resources: [
      {
        title: String,
        type: {
          type: String,
          enum: ['article', 'video', 'book', 'exercise', 'other'],
        },
        url: String,
        description: String,
      },
    ],
    recording: {
      available: { type: Boolean, default: false },
      url: String,
      duration: Number,
      transcript: String,
    },
    rating: {
      score: {
        type: Number,
        min: 1,
        max: 5,
      },
      feedback: String,
      ratedAt: Date,
    },
    payment: {
      amount: {
        type: Number,
        required: true,
      },
      currency: {
        type: String,
        default: 'USD',
      },
      status: {
        type: String,
        enum: ['pending', 'paid', 'refunded', 'cancelled'],
        default: 'pending',
      },
      paymentMethod: String,
      transactionId: String,
      paidAt: Date,
    },
    cancellation: {
      cancelledBy: { type: Schema.Types.ObjectId, ref: 'User' },
      cancelledAt: Date,
      reason: String,
      refundAmount: Number,
    },
    reminders: [
      {
        type: {
          type: String,
          enum: ['email', 'sms', 'push'],
        },
        sentAt: Date,
        status: {
          type: String,
          enum: ['sent', 'delivered', 'failed'],
        },
      },
    ],
    followUpRequired: {
      type: Boolean,
      default: false,
    },
    followUpDate: Date,
    isFirstSession: {
      type: Boolean,
      default: false,
    },
    sessionNumber: Number,
    seriesId: { type: Schema.Types.ObjectId, ref: 'TherapySession' },
  },
  {
    timestamps: true,
  }
);

// Indexes
TherapySessionSchema.index({ userId: 1, scheduledDate: -1 });
TherapySessionSchema.index({ therapistId: 1, scheduledDate: -1 });
TherapySessionSchema.index({ status: 1, scheduledDate: 1 });

export default mongoose.model<ITherapySession>('TherapySession', TherapySessionSchema);
