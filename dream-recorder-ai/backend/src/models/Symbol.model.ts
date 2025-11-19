import mongoose, { Document, Schema } from 'mongoose';

export interface ISymbol extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description: string;
  category: string;
  subcategory?: string;
  commonInterpretations: Array<{
    interpretation: string;
    context?: string;
    tradition?: string;
    source?: string;
  }>;
  psychologicalMeaning?: {
    jungian?: string;
    freudian?: string;
    modern?: string;
  };
  culturalMeanings: Array<{
    culture: string;
    meaning: string;
    significance?: string;
  }>;
  emotionalAssociations: string[];
  relatedSymbols: mongoose.Types.ObjectId[];
  oppositeSymbols: mongoose.Types.ObjectId[];
  frequency: number;
  averageEmotionalIntensity?: number;
  tags: string[];
  images: string[];
  colorAssociations?: string[];
  soundAssociations?: string[];
  archetypes?: string[];
  dreamContexts: Array<{
    context: string;
    interpretation: string;
  }>;
  statistics: {
    totalOccurrences: number;
    totalDreams: number;
    averagePerDream: number;
    mostCommonWith: Array<{
      symbolId: mongoose.Types.ObjectId;
      count: number;
    }>;
  };
  isVerified: boolean;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const SymbolSchema = new Schema<ISymbol>(
  {
    name: {
      type: String,
      required: [true, 'Symbol name is required'],
      unique: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Symbol description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      index: true,
    },
    subcategory: String,
    commonInterpretations: [
      {
        interpretation: {
          type: String,
          required: true,
        },
        context: String,
        tradition: String,
        source: String,
      },
    ],
    psychologicalMeaning: {
      jungian: String,
      freudian: String,
      modern: String,
    },
    culturalMeanings: [
      {
        culture: String,
        meaning: String,
        significance: String,
      },
    ],
    emotionalAssociations: [String],
    relatedSymbols: [{ type: Schema.Types.ObjectId, ref: 'Symbol' }],
    oppositeSymbols: [{ type: Schema.Types.ObjectId, ref: 'Symbol' }],
    frequency: {
      type: Number,
      default: 0,
    },
    averageEmotionalIntensity: Number,
    tags: [String],
    images: [String],
    colorAssociations: [String],
    soundAssociations: [String],
    archetypes: [String],
    dreamContexts: [
      {
        context: String,
        interpretation: String,
      },
    ],
    statistics: {
      totalOccurrences: { type: Number, default: 0 },
      totalDreams: { type: Number, default: 0 },
      averagePerDream: { type: Number, default: 0 },
      mostCommonWith: [
        {
          symbolId: { type: Schema.Types.ObjectId, ref: 'Symbol' },
          count: Number,
        },
      ],
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
  }
);

// Indexes
SymbolSchema.index({ name: 'text', description: 'text', tags: 'text' });
SymbolSchema.index({ category: 1, subcategory: 1 });
SymbolSchema.index({ frequency: -1 });

export default mongoose.model<ISymbol>('Symbol', SymbolSchema);
