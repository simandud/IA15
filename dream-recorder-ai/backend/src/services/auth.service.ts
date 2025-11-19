import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { User, IUser } from '../models';
import { EmailService } from './email.service';

interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: Partial<IUser>;
}

export class AuthService {
  /**
   * Register a new user
   */
  static async register(userData: {
    email: string;
    username: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<AuthTokens> {
    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email: userData.email }, { username: userData.username }],
    });

    if (existingUser) {
      if (existingUser.email === userData.email) {
        throw new Error('Email already in use');
      }
      throw new Error('Username already taken');
    }

    // Create new user
    const user = await User.create({
      ...userData,
      emailVerified: false,
      role: 'user',
      subscriptionTier: 'free',
      subscriptionStatus: 'active',
      isActive: true,
    });

    // Generate email verification token
    const verificationToken = user.generateEmailVerificationToken();
    await user.save();

    // Send verification email
    await EmailService.sendVerificationEmail(user.email, verificationToken);

    // Generate tokens
    const tokens = this.generateTokens(user);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Login user
   */
  static async login(email: string, password: string): Promise<AuthTokens> {
    // Find user with password field
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      throw new Error('Invalid credentials');
    }

    if (!user.isActive) {
      throw new Error('Account is deactivated');
    }

    if (user.isBanned) {
      throw new Error('Account is banned');
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Update last active
    user.lastActive = new Date();
    await user.save();

    // Generate tokens
    const tokens = this.generateTokens(user);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Refresh access token
   */
  static async refreshToken(refreshToken: string): Promise<AuthTokens> {
    try {
      const decoded = jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_SECRET || 'refresh-secret'
      ) as TokenPayload;

      const user = await User.findById(decoded.userId);

      if (!user || !user.isActive) {
        throw new Error('Invalid token');
      }

      const tokens = this.generateTokens(user);

      return {
        ...tokens,
        user: this.sanitizeUser(user),
      };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Verify email
   */
  static async verifyEmail(token: string): Promise<boolean> {
    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new Error('Invalid or expired verification token');
    }

    user.emailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    return true;
  }

  /**
   * Request password reset
   */
  static async requestPasswordReset(email: string): Promise<void> {
    const user = await User.findOne({ email });

    if (!user) {
      // Don't reveal if user exists
      return;
    }

    const resetToken = user.generatePasswordResetToken();
    await user.save();

    await EmailService.sendPasswordResetEmail(user.email, resetToken);
  }

  /**
   * Reset password
   */
  static async resetPassword(token: string, newPassword: string): Promise<void> {
    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new Error('Invalid or expired reset token');
    }

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
  }

  /**
   * Change password
   */
  static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await User.findById(userId).select('+password');

    if (!user) {
      throw new Error('User not found');
    }

    const isPasswordValid = await user.comparePassword(currentPassword);

    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    user.password = newPassword;
    await user.save();
  }

  /**
   * Generate JWT tokens
   */
  private static generateTokens(user: IUser) {
    const payload: TokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(
      payload,
      process.env.JWT_SECRET || 'secret',
      {
        expiresIn: process.env.JWT_EXPIRE || '7d',
      }
    );

    const refreshToken = jwt.sign(
      payload,
      process.env.JWT_REFRESH_SECRET || 'refresh-secret',
      {
        expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d',
      }
    );

    return { accessToken, refreshToken };
  }

  /**
   * Verify JWT token
   */
  static verifyToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, process.env.JWT_SECRET || 'secret') as TokenPayload;
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  /**
   * Sanitize user data (remove sensitive fields)
   */
  private static sanitizeUser(user: IUser): Partial<IUser> {
    const userObj = user.toObject();
    const {
      password,
      passwordResetToken,
      passwordResetExpires,
      emailVerificationToken,
      emailVerificationExpires,
      twoFactorSecret,
      ...sanitized
    } = userObj;

    return sanitized;
  }

  /**
   * OAuth - Google
   */
  static async googleAuth(profile: any): Promise<AuthTokens> {
    let user = await User.findOne({ 'socialAccounts.google.id': profile.id });

    if (!user) {
      // Check if email already exists
      user = await User.findOne({ email: profile.emails[0].value });

      if (user) {
        // Link Google account to existing user
        user.socialAccounts = {
          ...user.socialAccounts,
          google: {
            id: profile.id,
            email: profile.emails[0].value,
          },
        };
        user.emailVerified = true;
        await user.save();
      } else {
        // Create new user
        user = await User.create({
          email: profile.emails[0].value,
          username: profile.emails[0].value.split('@')[0] + '_' + Date.now(),
          firstName: profile.name.givenName,
          lastName: profile.name.familyName,
          avatar: profile.photos?.[0]?.value,
          emailVerified: true,
          socialAccounts: {
            google: {
              id: profile.id,
              email: profile.emails[0].value,
            },
          },
        });
      }
    }

    const tokens = this.generateTokens(user);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * OAuth - Facebook
   */
  static async facebookAuth(profile: any): Promise<AuthTokens> {
    let user = await User.findOne({ 'socialAccounts.facebook.id': profile.id });

    if (!user) {
      user = await User.findOne({ email: profile.emails?.[0]?.value });

      if (user) {
        user.socialAccounts = {
          ...user.socialAccounts,
          facebook: {
            id: profile.id,
            email: profile.emails?.[0]?.value,
          },
        };
        user.emailVerified = true;
        await user.save();
      } else {
        user = await User.create({
          email: profile.emails?.[0]?.value || `${profile.id}@facebook.com`,
          username: profile.displayName.replace(/\s+/g, '_').toLowerCase() + '_' + Date.now(),
          firstName: profile.name.givenName,
          lastName: profile.name.familyName,
          avatar: profile.photos?.[0]?.value,
          emailVerified: true,
          socialAccounts: {
            facebook: {
              id: profile.id,
              email: profile.emails?.[0]?.value,
            },
          },
        });
      }
    }

    const tokens = this.generateTokens(user);

    return {
      ...tokens,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Generate 2FA secret
   */
  static generate2FASecret(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Enable 2FA
   */
  static async enable2FA(userId: string): Promise<string> {
    const user = await User.findById(userId);

    if (!user) {
      throw new Error('User not found');
    }

    const secret = this.generate2FASecret();
    user.twoFactorSecret = secret;
    user.twoFactorEnabled = true;
    await user.save();

    return secret;
  }

  /**
   * Disable 2FA
   */
  static async disable2FA(userId: string): Promise<void> {
    const user = await User.findById(userId);

    if (!user) {
      throw new Error('User not found');
    }

    user.twoFactorSecret = undefined;
    user.twoFactorEnabled = false;
    await user.save();
  }
}

export default AuthService;
