import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  username: string;
  password?: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  bio?: string;
  dateOfBirth?: Date;
  gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  location?: {
    country?: string;
    city?: string;
    timezone?: string;
  };
  role: 'user' | 'therapist' | 'admin' | 'moderator';
  subscriptionTier: 'free' | 'premium' | 'pro' | 'enterprise';
  subscriptionStatus: 'active' | 'cancelled' | 'expired' | 'trial';
  subscriptionStartDate?: Date;
  subscriptionEndDate?: Date;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  emailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
  socialAccounts?: {
    google?: {
      id: string;
      email: string;
    };
    facebook?: {
      id: string;
      email: string;
    };
  };
  preferences: {
    language: string;
    theme: 'light' | 'dark' | 'auto';
    notifications: {
      email: boolean;
      push: boolean;
      sms: boolean;
      dreamReminders: boolean;
      communityUpdates: boolean;
      therapyReminders: boolean;
    };
    privacy: {
      profileVisibility: 'public' | 'private' | 'friends-only';
      showDreamCount: boolean;
      allowMessaging: boolean;
      showOnlineStatus: boolean;
    };
    dreamSettings: {
      defaultVisibility: 'public' | 'private' | 'friends-only';
      autoAnalysis: boolean;
      videoGeneration: boolean;
      dailyReminder: boolean;
      reminderTime?: string;
    };
  };
  statistics: {
    totalDreams: number;
    totalSymbols: number;
    totalTherapySessions: number;
    streakDays: number;
    longestStreak: number;
    lastDreamDate?: Date;
    averageDreamsPerWeek: number;
    mostCommonEmotions: string[];
    mostCommonSymbols: string[];
  };
  achievements: Array<{
    achievementId: string;
    name: string;
    description: string;
    unlockedAt: Date;
    iconUrl?: string;
  }>;
  followers: mongoose.Types.ObjectId[];
  following: mongoose.Types.ObjectId[];
  blockedUsers: mongoose.Types.ObjectId[];
  savedDreams: mongoose.Types.ObjectId[];
  deviceTokens: Array<{
    token: string;
    platform: 'ios' | 'android' | 'web';
    addedAt: Date;
  }>;
  loginHistory: Array<{
    ip: string;
    userAgent: string;
    location?: string;
    timestamp: Date;
  }>;
  isActive: boolean;
  isBanned: boolean;
  banReason?: string;
  bannedUntil?: Date;
  lastActive: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  generatePasswordResetToken(): string;
  generateEmailVerificationToken(): string;
}

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
    },
    password: {
      type: String,
      select: false,
      minlength: [8, 'Password must be at least 8 characters'],
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
    },
    avatar: String,
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer-not-to-say'],
    },
    location: {
      country: String,
      city: String,
      timezone: String,
    },
    role: {
      type: String,
      enum: ['user', 'therapist', 'admin', 'moderator'],
      default: 'user',
    },
    subscriptionTier: {
      type: String,
      enum: ['free', 'premium', 'pro', 'enterprise'],
      default: 'free',
    },
    subscriptionStatus: {
      type: String,
      enum: ['active', 'cancelled', 'expired', 'trial'],
      default: 'active',
    },
    subscriptionStartDate: Date,
    subscriptionEndDate: Date,
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: String,
    emailVerificationExpires: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    twoFactorSecret: String,
    socialAccounts: {
      google: {
        id: String,
        email: String,
      },
      facebook: {
        id: String,
        email: String,
      },
    },
    preferences: {
      language: {
        type: String,
        default: 'en',
      },
      theme: {
        type: String,
        enum: ['light', 'dark', 'auto'],
        default: 'auto',
      },
      notifications: {
        email: { type: Boolean, default: true },
        push: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        dreamReminders: { type: Boolean, default: true },
        communityUpdates: { type: Boolean, default: true },
        therapyReminders: { type: Boolean, default: true },
      },
      privacy: {
        profileVisibility: {
          type: String,
          enum: ['public', 'private', 'friends-only'],
          default: 'public',
        },
        showDreamCount: { type: Boolean, default: true },
        allowMessaging: { type: Boolean, default: true },
        showOnlineStatus: { type: Boolean, default: true },
      },
      dreamSettings: {
        defaultVisibility: {
          type: String,
          enum: ['public', 'private', 'friends-only'],
          default: 'private',
        },
        autoAnalysis: { type: Boolean, default: true },
        videoGeneration: { type: Boolean, default: false },
        dailyReminder: { type: Boolean, default: true },
        reminderTime: String,
      },
    },
    statistics: {
      totalDreams: { type: Number, default: 0 },
      totalSymbols: { type: Number, default: 0 },
      totalTherapySessions: { type: Number, default: 0 },
      streakDays: { type: Number, default: 0 },
      longestStreak: { type: Number, default: 0 },
      lastDreamDate: Date,
      averageDreamsPerWeek: { type: Number, default: 0 },
      mostCommonEmotions: [String],
      mostCommonSymbols: [String],
    },
    achievements: [
      {
        achievementId: String,
        name: String,
        description: String,
        unlockedAt: Date,
        iconUrl: String,
      },
    ],
    followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    savedDreams: [{ type: Schema.Types.ObjectId, ref: 'Dream' }],
    deviceTokens: [
      {
        token: String,
        platform: {
          type: String,
          enum: ['ios', 'android', 'web'],
        },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    loginHistory: [
      {
        ip: String,
        userAgent: String,
        location: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    banReason: String,
    bannedUntil: Date,
    lastActive: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
UserSchema.index({ email: 1 });
UserSchema.index({ username: 1 });
UserSchema.index({ 'statistics.totalDreams': -1 });
UserSchema.index({ createdAt: -1 });
UserSchema.index({ lastActive: -1 });

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate password reset token
UserSchema.methods.generatePasswordResetToken = function (): string {
  const resetToken = Math.random().toString(36).substring(2, 15) +
                     Math.random().toString(36).substring(2, 15);
  this.passwordResetToken = resetToken;
  this.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
  return resetToken;
};

// Generate email verification token
UserSchema.methods.generateEmailVerificationToken = function (): string {
  const verificationToken = Math.random().toString(36).substring(2, 15) +
                           Math.random().toString(36).substring(2, 15);
  this.emailVerificationToken = verificationToken;
  this.emailVerificationExpires = new Date(Date.now() + 86400000); // 24 hours
  return verificationToken;
};

// Virtual for full name
UserSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for follower count
UserSchema.virtual('followerCount').get(function () {
  return this.followers?.length || 0;
});

// Virtual for following count
UserSchema.virtual('followingCount').get(function () {
  return this.following?.length || 0;
});

export default mongoose.model<IUser>('User', UserSchema);
