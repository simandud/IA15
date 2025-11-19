import mongoose, { Document, Schema } from 'mongoose';

export interface IDreamPattern extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  patternType: 'recurring_theme' | 'recurring_symbol' | 'emotion_pattern' | 'time_pattern' | 'character_pattern';
  name: string;
  description: string;
  dreams: mongoose.Types.ObjectId[];
  frequency: number;
  firstOccurrence: Date;
  lastOccurrence: Date;
  averageInterval?: number;
  confidence: number;
  commonElements: Array<{
    element: string;
    type: 'symbol' | 'emotion' | 'character' | 'location' | 'action';
    frequency: number;
  }>;
  emotionalPattern?: {
    dominantEmotions: string[];
    emotionalProgression: string;
    intensityTrend: 'increasing' | 'decreasing' | 'stable' | 'fluctuating';
  };
  temporalPattern?: {
    timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night';
    dayOfWeek?: string[];
    seasonalTrend?: string;
    moonPhase?: string[];
  };
  insights: string[];
  possibleTriggers: string[];
  recommendations: string[];
  aiAnalysis?: {
    jungianInterpretation?: string;
    freudianInterpretation?: string;
    modernInterpretation?: string;
    culturalSignificance?: string;
  };
  relatedPatterns: mongoose.Types.ObjectId[];
  status: 'active' | 'resolved' | 'dormant';
  resolvedAt?: Date;
  resolutionNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DreamPatternSchema = new Schema<IDreamPattern>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    patternType: {
      type: String,
      enum: ['recurring_theme', 'recurring_symbol', 'emotion_pattern', 'time_pattern', 'character_pattern'],
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Pattern name is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
    },
    dreams: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Dream',
      },
    ],
    frequency: {
      type: Number,
      required: true,
      min: 2,
    },
    firstOccurrence: {
      type: Date,
      required: true,
    },
    lastOccurrence: {
      type: Date,
      required: true,
    },
    averageInterval: Number,
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      required: true,
    },
    commonElements: [
      {
        element: String,
        type: {
          type: String,
          enum: ['symbol', 'emotion', 'character', 'location', 'action'],
        },
        frequency: Number,
      },
    ],
    emotionalPattern: {
      dominantEmotions: [String],
      emotionalProgression: String,
      intensityTrend: {
        type: String,
        enum: ['increasing', 'decreasing', 'stable', 'fluctuating'],
      },
    },
    temporalPattern: {
      timeOfDay: {
        type: String,
        enum: ['morning', 'afternoon', 'evening', 'night'],
      },
      dayOfWeek: [String],
      seasonalTrend: String,
      moonPhase: [String],
    },
    insights: [String],
    possibleTriggers: [String],
    recommendations: [String],
    aiAnalysis: {
      jungianInterpretation: String,
      freudianInterpretation: String,
      modernInterpretation: String,
      culturalSignificance: String,
    },
    relatedPatterns: [{ type: Schema.Types.ObjectId, ref: 'DreamPattern' }],
    status: {
      type: String,
      enum: ['active', 'resolved', 'dormant'],
      default: 'active',
    },
    resolvedAt: Date,
    resolutionNotes: String,
  },
  {
    timestamps: true,
  }
);

// Indexes
DreamPatternSchema.index({ userId: 1, status: 1 });
DreamPatternSchema.index({ patternType: 1 });
DreamPatternSchema.index({ lastOccurrence: -1 });

export default mongoose.model<IDreamPattern>('DreamPattern', DreamPatternSchema);
