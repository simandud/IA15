import mongoose, { Document, Schema } from 'mongoose';

export interface IInterpretation extends Document {
  _id: mongoose.Types.ObjectId;
  dreamId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  interpreterId?: mongoose.Types.ObjectId;
  type: 'ai' | 'professional' | 'community' | 'self';
  title: string;
  content: string;
  approach?: 'jungian' | 'freudian' | 'cognitive' | 'spiritual' | 'cultural' | 'eclectic';
  insights: Array<{
    category: string;
    insight: string;
    relevance: number;
  }>;
  symbolAnalysis: Array<{
    symbolId?: mongoose.Types.ObjectId;
    symbolName: string;
    interpretation: string;
    personalRelevance?: string;
  }>;
  emotionalAnalysis?: {
    primaryEmotions: string[];
    emotionalJourney: string;
    underlyingFeelings?: string[];
    recommendations?: string[];
  };
  themes: string[];
  patterns?: string[];
  connections?: Array<{
    dreamId: mongoose.Types.ObjectId;
    relationship: string;
  }>;
  recommendations: string[];
  questions?: string[];
  confidenceScore?: number;
  helpfulCount: number;
  notHelpfulCount: number;
  votes: Array<{
    userId: mongoose.Types.ObjectId;
    vote: 'helpful' | 'not-helpful';
    votedAt: Date;
  }>;
  comments: mongoose.Types.ObjectId[];
  isPremium: boolean;
  cost?: number;
  status: 'draft' | 'published' | 'archived';
  metadata?: {
    aiModel?: string;
    processingTime?: number;
    wordCount?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const InterpretationSchema = new Schema<IInterpretation>(
  {
    dreamId: {
      type: Schema.Types.ObjectId,
      ref: 'Dream',
      required: [true, 'Dream ID is required'],
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    interpreterId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    type: {
      type: String,
      enum: ['ai', 'professional', 'community', 'self'],
      required: true,
      default: 'ai',
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
      minlength: [50, 'Content must be at least 50 characters'],
      maxlength: [10000, 'Content cannot exceed 10000 characters'],
    },
    approach: {
      type: String,
      enum: ['jungian', 'freudian', 'cognitive', 'spiritual', 'cultural', 'eclectic'],
    },
    insights: [
      {
        category: String,
        insight: String,
        relevance: {
          type: Number,
          min: 0,
          max: 10,
        },
      },
    ],
    symbolAnalysis: [
      {
        symbolId: { type: Schema.Types.ObjectId, ref: 'Symbol' },
        symbolName: String,
        interpretation: String,
        personalRelevance: String,
      },
    ],
    emotionalAnalysis: {
      primaryEmotions: [String],
      emotionalJourney: String,
      underlyingFeelings: [String],
      recommendations: [String],
    },
    themes: [String],
    patterns: [String],
    connections: [
      {
        dreamId: { type: Schema.Types.ObjectId, ref: 'Dream' },
        relationship: String,
      },
    ],
    recommendations: [String],
    questions: [String],
    confidenceScore: {
      type: Number,
      min: 0,
      max: 1,
    },
    helpfulCount: {
      type: Number,
      default: 0,
    },
    notHelpfulCount: {
      type: Number,
      default: 0,
    },
    votes: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User' },
        vote: {
          type: String,
          enum: ['helpful', 'not-helpful'],
        },
        votedAt: { type: Date, default: Date.now },
      },
    ],
    comments: [{ type: Schema.Types.ObjectId, ref: 'Comment' }],
    isPremium: {
      type: Boolean,
      default: false,
    },
    cost: Number,
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
    },
    metadata: {
      aiModel: String,
      processingTime: Number,
      wordCount: Number,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
InterpretationSchema.index({ dreamId: 1, type: 1 });
InterpretationSchema.index({ userId: 1, createdAt: -1 });
InterpretationSchema.index({ helpfulCount: -1 });

export default mongoose.model<IInterpretation>('Interpretation', InterpretationSchema);
