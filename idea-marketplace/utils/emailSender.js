const nodemailer = require('nodemailer');
const logger = require('./logger');

class EmailSender {
  constructor() {
    this.transporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
      }
    });
  }

  async sendEmail(options) {
    const mailOptions = {
      from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
      to: options.email,
      subject: options.subject,
      html: options.html,
      text: options.text
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent: ${info.messageId}`);
      return info;
    } catch (error) {
      logger.error('Email send error:', error);
      throw error;
    }
  }

  // Welcome email
  async sendWelcomeEmail(user, verificationToken) {
    const verificationUrl = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to IdeaSphere! 🎉</h1>
          </div>
          <div class="content">
            <p>Hi ${user.username},</p>
            <p>Thank you for joining IdeaSphere - the world's premier marketplace for ideas!</p>
            <p>To get started, please verify your email address by clicking the button below:</p>
            <a href="${verificationUrl}" class="button">Verify Email Address</a>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #667eea;">${verificationUrl}</p>
            <p>Once verified, you'll be able to:</p>
            <ul>
              <li>List and sell your creative ideas</li>
              <li>Browse thousands of innovative concepts</li>
              <li>Participate in bidding and negotiations</li>
              <li>Build your reputation as a creator or buyer</li>
              <li>Access AI-powered idea evaluation tools</li>
            </ul>
            <p>If you didn't create an account, please ignore this email.</p>
            <p>Best regards,<br>The IdeaSphere Team</p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} IdeaSphere. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      email: user.email,
      subject: 'Welcome to IdeaSphere - Verify Your Email',
      html
    });
  }

  // Password reset email
  async sendPasswordResetEmail(user, resetToken) {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #dc2626; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #dc2626; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .warning { background: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Password Reset Request</h1>
          </div>
          <div class="content">
            <p>Hi ${user.username},</p>
            <p>You requested to reset your password. Click the button below to proceed:</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p>Or copy and paste this link:</p>
            <p style="word-break: break-all; color: #dc2626;">${resetUrl}</p>
            <div class="warning">
              <strong>Security Notice:</strong>
              <p>This link will expire in 10 minutes. If you didn't request this reset, please ignore this email and ensure your account is secure.</p>
            </div>
            <p>Best regards,<br>The IdeaSphere Team</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      email: user.email,
      subject: 'Password Reset Request - IdeaSphere',
      html
    });
  }

  // Idea sold notification
  async sendIdeaSoldNotification(seller, idea, transaction) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .success { background: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0; }
          .amount { font-size: 32px; font-weight: bold; color: #10b981; text-align: center; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Congratulations! Your Idea Sold!</h1>
          </div>
          <div class="content">
            <p>Hi ${seller.username},</p>
            <p>Great news! Your idea "<strong>${idea.title}</strong>" has been sold!</p>
            <div class="amount">$${transaction.amount.total.toFixed(2)}</div>
            <div class="success">
              <strong>Transaction Details:</strong>
              <ul>
                <li>Transaction ID: ${transaction.transactionId}</li>
                <li>Sale Price: $${transaction.amount.subtotal.toFixed(2)}</li>
                <li>Platform Fee: $${transaction.commission.platformAmount.toFixed(2)}</li>
                <li>You Receive: $${transaction.commission.sellerReceives.toFixed(2)}</li>
              </ul>
            </div>
            <p>The funds will be transferred to your wallet within 2-3 business days after the buyer confirms receipt.</p>
            <p>Keep creating amazing ideas!</p>
            <p>Best regards,<br>The IdeaSphere Team</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      email: seller.email,
      subject: 'Your Idea Has Been Sold! - IdeaSphere',
      html
    });
  }

  // New bid notification
  async sendNewBidNotification(seller, idea, bid, bidder) {
    const ideaUrl = `${process.env.CLIENT_URL}/ideas/${idea.slug}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .bid-amount { font-size: 28px; font-weight: bold; color: #3b82f6; text-align: center; margin: 20px 0; }
          .button { display: inline-block; padding: 12px 30px; background: #3b82f6; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>New Bid Received! 📢</h1>
          </div>
          <div class="content">
            <p>Hi ${seller.username},</p>
            <p>You've received a new bid on your idea "<strong>${idea.title}</strong>"!</p>
            <div class="bid-amount">$${bid.amount.toFixed(2)}</div>
            <p><strong>Bidder:</strong> ${bidder.username}</p>
            ${bid.message ? `<p><strong>Message:</strong> ${bid.message}</p>` : ''}
            <p>Review the bid and decide whether to accept, reject, or counter:</p>
            <a href="${ideaUrl}" class="button">View Bid Details</a>
            <p>Best regards,<br>The IdeaSphere Team</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      email: seller.email,
      subject: `New Bid on "${idea.title}" - IdeaSphere`,
      html
    });
  }

  // Generic notification email
  async sendNotificationEmail(user, notification) {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${notification.title}</h1>
          </div>
          <div class="content">
            <p>Hi ${user.username},</p>
            <p>${notification.message}</p>
            ${notification.actionUrl ? `<a href="${notification.actionUrl}" style="display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0;">${notification.actionText || 'View Details'}</a>` : ''}
            <p>Best regards,<br>The IdeaSphere Team</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      email: user.email,
      subject: notification.title,
      html
    });
  }
}

module.exports = new EmailSender();
