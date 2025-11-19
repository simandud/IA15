export interface User {
  _id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatar?: string;
  bio?: string;
  role: 'user' | 'therapist' | 'admin' | 'moderator';
  subscriptionTier: 'free' | 'premium' | 'pro' | 'enterprise';
  subscriptionStatus: string;
  emailVerified: boolean;
  statistics: {
    totalDreams: number;
    streakDays: number;
    totalTherapySessions: number;
  };
  followerCount: number;
  followingCount: number;
}

export interface Dream {
  _id: string;
  userId: User;
  title: string;
  description: string;
  dreamDate: Date;
  lucidDream: boolean;
  nightmare: boolean;
  recurring: boolean;
  category?: string;
  visibility: 'public' | 'private' | 'friends-only';
  emotions: Array<{
    emotion: string;
    intensity: number;
    color?: string;
  }>;
  tags: string[];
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
  };
  videoGeneration?: {
    status: string;
    videoUrl?: string;
    thumbnailUrl?: string;
  };
  likes: string[];
  likeCount: number;
  commentCount: number;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Symbol {
  _id: string;
  name: string;
  description: string;
  category: string;
  commonInterpretations: Array<{
    interpretation: string;
    context?: string;
  }>;
  culturalMeanings: Array<{
    culture: string;
    meaning: string;
  }>;
}

export interface TherapySession {
  _id: string;
  userId: string;
  therapistId: User;
  type: string;
  format: string;
  status: string;
  title: string;
  scheduledDate: Date;
  duration: number;
  meetingLink?: string;
  payment: {
    amount: number;
    status: string;
  };
}

export interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  data?: any;
}

export interface Subscription {
  plan: string;
  status: string;
  currentPeriodEnd: Date;
  features: {
    maxDreams: number;
    maxVideoGenerations: number;
    maxTherapySessions: number;
    aiAnalysis: boolean;
    videoGeneration: boolean;
    premiumTherapy: boolean;
  };
}
