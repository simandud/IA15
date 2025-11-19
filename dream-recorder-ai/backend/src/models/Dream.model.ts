import mongoose, { Document, Schema } from 'mongoose';

export interface IDream extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  fragments: Array<{
    content: string;
    order: number;
    timestamp?: string;
    emotions?: string[];
    intensity?: number;
  }>;
  dreamDate: Date;
  sleepTime?: Date;
  wakeTime?: Date;
  sleepDuration?: number;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  lucidDream: boolean;
  recurring: boolean;
  nightmare: boolean;
  emotions: Array<{
    emotion: string;
    intensity: number;
    color?: string;
  }>;
  symbols: mongoose.Types.ObjectId[];
  detectedSymbols: Array<{
    symbol: string;
    confidence: number;
    interpretation?: string;
    category?: string;
  }>;
  tags: string[];
  category?: 'adventure' | 'romantic' | 'nightmare' | 'lucid' | 'prophetic' | 'mundane' | 'surreal' | 'other';
  visibility: 'public' | 'private' | 'friends-only';
  aiAnalysis?: {
    summary: string;
    mainThemes: string[];
    emotionalTone: string;
    psychologicalInsights: string[];
    symbolInterpretations: Array<{
      symbol: string;
      interpretation: string;
      significance: string;
    }>;
    recurringPatterns?: string[];
    suggestedActions?: string[];
    confidenceScore: number;
    analyzedAt: Date;
    model: string;
  };
  videoGeneration?: {
    status: 'pending' | 'processing' | 'completed' | 'failed';
    videoUrl?: string;
    thumbnailUrl?: string;
    duration?: number;
    generatedAt?: Date;
    error?: string;
    prompt?: string;
    style?: string;
    model?: string;
  };
  audioRecording?: {
    url: string;
    duration: number;
    transcription?: string;
    uploadedAt: Date;
  };
  images: Array<{
    url: string;
    caption?: string;
    aiGenerated: boolean;
    uploadedAt: Date;
  }>;
  mood: {
    beforeSleep?: string;
    afterWaking?: string;
  };
  triggers?: string[];
  realLifeEvents?: string[];
  interpretations: mongoose.Types.ObjectId[];
  relatedDreams: mongoose.Types.ObjectId[];
  location?: {
    country?: string;
    city?: string;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };
  weather?: {
    condition?: string;
    temperature?: number;
    moonPhase?: string;
  };
  likes: mongoose.Types.ObjectId[];
  comments: mongoose.Types.ObjectId[];
  shares: number;
  views: number;
  saves: number;
  reports: Array<{
    userId: mongoose.Types.ObjectId;
    reason: string;
    reportedAt: Date;
    status: 'pending' | 'reviewed' | 'resolved';
  }>;
  featured: boolean;
  featuredAt?: Date;
  aiScore?: {
    vividness: number;
    coherence: number;
    emotionalDepth: number;
    symbolism: number;
    overall: number;
  };
  metadata: {
    deviceType?: string;
    appVersion?: string;
    recordingMethod?: 'text' | 'voice' | 'imported';
    language?: string;
  };
  archived: boolean;
  archivedAt?: Date;
  deleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const DreamSchema = new Schema<IDream>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Dream title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Dream description is required'],
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [10000, 'Description cannot exceed 10000 characters'],
    },
    fragments: [
      {
        content: {
          type: String,
          required: true,
        },
        order: {
          type: Number,
          required: true,
        },
        timestamp: String,
        emotions: [String],
        intensity: {
          type: Number,
          min: 1,
          max: 10,
        },
      },
    ],
    dreamDate: {
      type: Date,
      required: [true, 'Dream date is required'],
      index: true,
    },
    sleepTime: Date,
    wakeTime: Date,
    sleepDuration: Number,
    sleepQuality: {
      type: Number,
      min: 1,
      max: 5,
    },
    lucidDream: {
      type: Boolean,
      default: false,
    },
    recurring: {
      type: Boolean,
      default: false,
    },
    nightmare: {
      type: Boolean,
      default: false,
    },
    emotions: [
      {
        emotion: {
          type: String,
          required: true,
        },
        intensity: {
          type: Number,
          required: true,
          min: 1,
          max: 10,
        },
        color: String,
      },
    ],
    symbols: [{ type: Schema.Types.ObjectId, ref: 'Symbol' }],
    detectedSymbols: [
      {
        symbol: String,
        confidence: Number,
        interpretation: String,
        category: String,
      },
    ],
    tags: [String],
    category: {
      type: String,
      enum: ['adventure', 'romantic', 'nightmare', 'lucid', 'prophetic', 'mundane', 'surreal', 'other'],
    },
    visibility: {
      type: String,
      enum: ['public', 'private', 'friends-only'],
      default: 'private',
    },
    aiAnalysis: {
      summary: String,
      mainThemes: [String],
      emotionalTone: String,
      psychologicalInsights: [String],
      symbolInterpretations: [
        {
          symbol: String,
          interpretation: String,
          significance: String,
        },
      ],
      recurringPatterns: [String],
      suggestedActions: [String],
      confidenceScore: {
        type: Number,
        min: 0,
        max: 1,
      },
      analyzedAt: Date,
      model: String,
    },
    videoGeneration: {
      status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending',
      },
      videoUrl: String,
      thumbnailUrl: String,
      duration: Number,
      generatedAt: Date,
      error: String,
      prompt: String,
      style: String,
      model: String,
    },
    audioRecording: {
      url: String,
      duration: Number,
      transcription: String,
      uploadedAt: Date,
    },
    images: [
      {
        url: String,
        caption: String,
        aiGenerated: Boolean,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    mood: {
      beforeSleep: String,
      afterWaking: String,
    },
    triggers: [String],
    realLifeEvents: [String],
    interpretations: [{ type: Schema.Types.ObjectId, ref: 'Interpretation' }],
    relatedDreams: [{ type: Schema.Types.ObjectId, ref: 'Dream' }],
    location: {
      country: String,
      city: String,
      coordinates: {
        latitude: Number,
        longitude: Number,
      },
    },
    weather: {
      condition: String,
      temperature: Number,
      moonPhase: String,
    },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    comments: [{ type: Schema.Types.ObjectId, ref: 'Comment' }],
    shares: {
      type: Number,
      default: 0,
    },
    views: {
      type: Number,
      default: 0,
    },
    saves: {
      type: Number,
      default: 0,
    },
    reports: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User' },
        reason: String,
        reportedAt: { type: Date, default: Date.now },
        status: {
          type: String,
          enum: ['pending', 'reviewed', 'resolved'],
          default: 'pending',
        },
      },
    ],
    featured: {
      type: Boolean,
      default: false,
    },
    featuredAt: Date,
    aiScore: {
      vividness: {
        type: Number,
        min: 0,
        max: 100,
      },
      coherence: {
        type: Number,
        min: 0,
        max: 100,
      },
      emotionalDepth: {
        type: Number,
        min: 0,
        max: 100,
      },
      symbolism: {
        type: Number,
        min: 0,
        max: 100,
      },
      overall: {
        type: Number,
        min: 0,
        max: 100,
      },
    },
    metadata: {
      deviceType: String,
      appVersion: String,
      recordingMethod: {
        type: String,
        enum: ['text', 'voice', 'imported'],
      },
      language: String,
    },
    archived: {
      type: Boolean,
      default: false,
    },
    archivedAt: Date,
    deleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
DreamSchema.index({ userId: 1, dreamDate: -1 });
DreamSchema.index({ userId: 1, createdAt: -1 });
DreamSchema.index({ tags: 1 });
DreamSchema.index({ visibility: 1, featured: -1 });
DreamSchema.index({ 'aiAnalysis.mainThemes': 1 });
DreamSchema.index({ dreamDate: -1 });
DreamSchema.index({ views: -1 });
DreamSchema.index({ likes: 1 });

// Virtual for like count
DreamSchema.virtual('likeCount').get(function () {
  return this.likes?.length || 0;
});

// Virtual for comment count
DreamSchema.virtual('commentCount').get(function () {
  return this.comments?.length || 0;
});

// Update sleep duration before saving
DreamSchema.pre('save', function (next) {
  if (this.sleepTime && this.wakeTime) {
    this.sleepDuration = (this.wakeTime.getTime() - this.sleepTime.getTime()) / (1000 * 60 * 60);
  }
  next();
});

export default mongoose.model<IDream>('Dream', DreamSchema);
