import mongoose, { Document, Schema } from 'mongoose';

export interface ISubscription extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  plan: 'free' | 'premium' | 'pro' | 'enterprise';
  status: 'active' | 'cancelled' | 'expired' | 'past_due' | 'trial' | 'paused';
  billingCycle: 'monthly' | 'quarterly' | 'yearly' | 'lifetime';
  amount: number;
  currency: string;
  stripeSubscriptionId?: string;
  stripePriceId?: string;
  stripeCustomerId?: string;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  cancelledAt?: Date;
  cancellationReason?: string;
  trialStart?: Date;
  trialEnd?: Date;
  pausedAt?: Date;
  resumeAt?: Date;
  features: {
    maxDreams: number;
    maxVideoGenerations: number;
    maxTherapySessions: number;
    aiAnalysis: boolean;
    videoGeneration: boolean;
    premiumTherapy: boolean;
    advancedAnalytics: boolean;
    prioritySupport: boolean;
    adFree: boolean;
    customThemes: boolean;
    dataExport: boolean;
    apiAccess: boolean;
  };
  usage: {
    dreamsUsed: number;
    videoGenerationsUsed: number;
    therapySessionsUsed: number;
    lastResetDate: Date;
  };
  paymentHistory: Array<{
    amount: number;
    currency: string;
    status: 'succeeded' | 'failed' | 'pending' | 'refunded';
    description: string;
    invoiceId?: string;
    paymentDate: Date;
    failureReason?: string;
  }>;
  upgrades: Array<{
    fromPlan: string;
    toPlan: string;
    upgradedAt: Date;
    proratedAmount?: number;
  }>;
  discounts: Array<{
    code: string;
    type: 'percentage' | 'fixed';
    value: number;
    appliedAt: Date;
    expiresAt?: Date;
  }>;
  referralCode?: string;
  referredBy?: mongoose.Types.ObjectId;
  referralCredits?: number;
  autoRenew: boolean;
  nextBillingDate?: Date;
  paymentMethodLast4?: string;
  paymentMethodBrand?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionSchema = new Schema<ISubscription>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true,
      index: true,
    },
    plan: {
      type: String,
      enum: ['free', 'premium', 'pro', 'enterprise'],
      required: true,
      default: 'free',
    },
    status: {
      type: String,
      enum: ['active', 'cancelled', 'expired', 'past_due', 'trial', 'paused'],
      required: true,
      default: 'active',
      index: true,
    },
    billingCycle: {
      type: String,
      enum: ['monthly', 'quarterly', 'yearly', 'lifetime'],
      default: 'monthly',
    },
    amount: {
      type: Number,
      required: true,
      default: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    stripeSubscriptionId: String,
    stripePriceId: String,
    stripeCustomerId: String,
    currentPeriodStart: {
      type: Date,
      required: true,
      default: Date.now,
    },
    currentPeriodEnd: {
      type: Date,
      required: true,
    },
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },
    cancelledAt: Date,
    cancellationReason: String,
    trialStart: Date,
    trialEnd: Date,
    pausedAt: Date,
    resumeAt: Date,
    features: {
      maxDreams: {
        type: Number,
        default: -1, // -1 means unlimited
      },
      maxVideoGenerations: {
        type: Number,
        default: 0,
      },
      maxTherapySessions: {
        type: Number,
        default: 0,
      },
      aiAnalysis: {
        type: Boolean,
        default: true,
      },
      videoGeneration: {
        type: Boolean,
        default: false,
      },
      premiumTherapy: {
        type: Boolean,
        default: false,
      },
      advancedAnalytics: {
        type: Boolean,
        default: false,
      },
      prioritySupport: {
        type: Boolean,
        default: false,
      },
      adFree: {
        type: Boolean,
        default: false,
      },
      customThemes: {
        type: Boolean,
        default: false,
      },
      dataExport: {
        type: Boolean,
        default: false,
      },
      apiAccess: {
        type: Boolean,
        default: false,
      },
    },
    usage: {
      dreamsUsed: {
        type: Number,
        default: 0,
      },
      videoGenerationsUsed: {
        type: Number,
        default: 0,
      },
      therapySessionsUsed: {
        type: Number,
        default: 0,
      },
      lastResetDate: {
        type: Date,
        default: Date.now,
      },
    },
    paymentHistory: [
      {
        amount: Number,
        currency: String,
        status: {
          type: String,
          enum: ['succeeded', 'failed', 'pending', 'refunded'],
        },
        description: String,
        invoiceId: String,
        paymentDate: { type: Date, default: Date.now },
        failureReason: String,
      },
    ],
    upgrades: [
      {
        fromPlan: String,
        toPlan: String,
        upgradedAt: { type: Date, default: Date.now },
        proratedAmount: Number,
      },
    ],
    discounts: [
      {
        code: String,
        type: {
          type: String,
          enum: ['percentage', 'fixed'],
        },
        value: Number,
        appliedAt: { type: Date, default: Date.now },
        expiresAt: Date,
      },
    ],
    referralCode: String,
    referredBy: { type: Schema.Types.ObjectId, ref: 'User' },
    referralCredits: {
      type: Number,
      default: 0,
    },
    autoRenew: {
      type: Boolean,
      default: true,
    },
    nextBillingDate: Date,
    paymentMethodLast4: String,
    paymentMethodBrand: String,
  },
  {
    timestamps: true,
  }
);

// Indexes
SubscriptionSchema.index({ userId: 1 });
SubscriptionSchema.index({ status: 1, currentPeriodEnd: 1 });
SubscriptionSchema.index({ stripeSubscriptionId: 1 });

export default mongoose.model<ISubscription>('Subscription', SubscriptionSchema);
