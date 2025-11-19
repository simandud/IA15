import nodemailer from 'nodemailer';
import handlebars from 'handlebars';
import fs from 'fs/promises';
import path from 'path';

export class EmailService {
  private static transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  /**
   * Send verification email
   */
  static async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verificationUrl = `${process.env.BASE_URL}/verify-email?token=${token}`;

    const template = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4F46E5;">Welcome to Dream Recorder AI!</h1>
        <p>Thank you for joining our dream analysis community.</p>
        <p>Please verify your email address by clicking the button below:</p>
        <a href="${verificationUrl}"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
          Verify Email
        </a>
        <p>Or copy and paste this link into your browser:</p>
        <p style="color: #6B7280; word-break: break-all;">${verificationUrl}</p>
        <p>This link will expire in 24 hours.</p>
        <p>If you didn't create an account, you can safely ignore this email.</p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Verify Your Email - Dream Recorder AI',
      html: template,
    });
  }

  /**
   * Send password reset email
   */
  static async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${process.env.BASE_URL}/reset-password?token=${token}`;

    const template = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4F46E5;">Password Reset Request</h1>
        <p>We received a request to reset your password.</p>
        <p>Click the button below to reset your password:</p>
        <a href="${resetUrl}"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
          Reset Password
        </a>
        <p>Or copy and paste this link into your browser:</p>
        <p style="color: #6B7280; word-break: break-all;">${resetUrl}</p>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request a password reset, you can safely ignore this email.</p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Reset Your Password - Dream Recorder AI',
      html: template,
    });
  }

  /**
   * Send welcome email
   */
  static async sendWelcomeEmail(email: string, firstName: string): Promise<void> {
    const template = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4F46E5;">Welcome, ${firstName}!</h1>
        <p>Your email has been verified successfully.</p>
        <p>Start your dream journaling journey today!</p>
        <h2>Getting Started:</h2>
        <ul>
          <li>Record your first dream</li>
          <li>Get AI-powered analysis</li>
          <li>Generate dream videos</li>
          <li>Connect with the community</li>
        </ul>
        <a href="${process.env.BASE_URL}/dashboard"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
          Go to Dashboard
        </a>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Welcome to Dream Recorder AI!',
      html: template,
    });
  }

  /**
   * Send dream analysis notification
   */
  static async sendDreamAnalysisEmail(
    email: string,
    dreamTitle: string,
    analysisUrl: string
  ): Promise<void> {
    const template = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4F46E5;">Your Dream Analysis is Ready!</h1>
        <p>We've completed the AI analysis for your dream: <strong>${dreamTitle}</strong></p>
        <p>Discover insights about your subconscious mind.</p>
        <a href="${analysisUrl}"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
          View Analysis
        </a>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: `Dream Analysis Ready: ${dreamTitle}`,
      html: template,
    });
  }

  /**
   * Send therapy session reminder
   */
  static async sendTherapyReminder(
    email: string,
    sessionDetails: {
      title: string;
      date: Date;
      duration: number;
      meetingLink?: string;
    }
  ): Promise<void> {
    const template = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4F46E5;">Therapy Session Reminder</h1>
        <p>Your dream therapy session is coming up soon:</p>
        <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Session:</strong> ${sessionDetails.title}</p>
          <p><strong>Date:</strong> ${sessionDetails.date.toLocaleString()}</p>
          <p><strong>Duration:</strong> ${sessionDetails.duration} minutes</p>
        </div>
        ${sessionDetails.meetingLink ? `
          <a href="${sessionDetails.meetingLink}"
             style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
            Join Session
          </a>
        ` : ''}
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: `Reminder: ${sessionDetails.title}`,
      html: template,
    });
  }

  /**
   * Send subscription confirmation
   */
  static async sendSubscriptionConfirmation(
    email: string,
    plan: string,
    amount: number
  ): Promise<void> {
    const template = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4F46E5;">Subscription Confirmed!</h1>
        <p>Thank you for subscribing to Dream Recorder AI ${plan} plan.</p>
        <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Plan:</strong> ${plan}</p>
          <p><strong>Amount:</strong> $${amount.toFixed(2)}</p>
        </div>
        <p>You now have access to premium features!</p>
        <a href="${process.env.BASE_URL}/dashboard"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
          Explore Features
        </a>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Subscription Confirmed - Dream Recorder AI',
      html: template,
    });
  }

  /**
   * Send video generation notification
   */
  static async sendVideoReadyEmail(
    email: string,
    dreamTitle: string,
    videoUrl: string
  ): Promise<void> {
    const template = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4F46E5;">Your Dream Video is Ready!</h1>
        <p>We've finished generating the video for your dream: <strong>${dreamTitle}</strong></p>
        <p>Watch your dream come to life with AI-generated visuals.</p>
        <a href="${videoUrl}"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
          Watch Video
        </a>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: `Dream Video Ready: ${dreamTitle}`,
      html: template,
    });
  }

  /**
   * Send daily dream reminder
   */
  static async sendDailyReminder(email: string, firstName: string): Promise<void> {
    const template = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #4F46E5;">Good Morning, ${firstName}!</h1>
        <p>Did you have any dreams last night?</p>
        <p>Recording your dreams soon after waking helps capture the most vivid details.</p>
        <a href="${process.env.BASE_URL}/dreams/new"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0;">
          Record Dream
        </a>
        <p style="color: #6B7280; font-size: 12px;">
          You can manage your notification preferences in your account settings.
        </p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Time to Record Your Dreams',
      html: template,
    });
  }

  /**
   * Base send email method
   */
  private static async sendEmail(options: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  }): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || 'Dream Recorder AI <noreply@dreamrecorder.ai>',
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });

      console.log(`Email sent to ${options.to}: ${options.subject}`);
    } catch (error) {
      console.error('Error sending email:', error);
      throw new Error('Failed to send email');
    }
  }

  /**
   * Send bulk emails (for newsletters, etc.)
   */
  static async sendBulkEmail(
    recipients: string[],
    subject: string,
    html: string
  ): Promise<void> {
    const promises = recipients.map(recipient =>
      this.sendEmail({ to: recipient, subject, html })
    );

    await Promise.allSettled(promises);
  }
}

export default EmailService;
