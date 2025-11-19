const cron = require('cron');
const logger = require('../utils/logger');
const Idea = require('../models/Idea');
const Bid = require('../models/Bid');
const Transaction = require('../models/Transaction');
const User = require('../models/User');

const startScheduledJobs = () => {
  // Check for expired auctions every 5 minutes
  const checkExpiredAuctions = new cron.CronJob('*/5 * * * *', async () => {
    try {
      logger.info('Checking for expired auctions...');

      const expiredIdeas = await Idea.find({
        'bidding.enabled': true,
        'bidding.endTime': { $lte: new Date() },
        'saleInfo.status': 'active'
      });

      for (const idea of expiredIdeas) {
        const highestBid = await Bid.findById(idea.bidding.highestBid);

        if (highestBid && idea.pricing.reservePrice && highestBid.amount >= idea.pricing.reservePrice) {
          // Auction won
          await highestBid.markAsWon();
          idea.saleInfo.status = 'sold';
          idea.saleInfo.soldAt = new Date();
          idea.saleInfo.buyer = highestBid.bidder;
          idea.saleInfo.finalPrice = highestBid.amount;

          logger.info(`Auction won: ${idea._id} by ${highestBid.bidder}`);
        } else {
          // Auction expired without meeting reserve
          idea.saleInfo.status = 'expired';
          logger.info(`Auction expired: ${idea._id}`);
        }

        await idea.save();
      }
    } catch (error) {
      logger.error('Check expired auctions error:', error);
    }
  });

  // Clean up old notifications every day
  const cleanupNotifications = new cron.CronJob('0 0 * * *', async () => {
    try {
      logger.info('Cleaning up old notifications...');

      const Notification = require('../models/Notification');
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      await Notification.deleteMany({
        createdAt: { $lt: thirtyDaysAgo },
        read: true,
        archived: true
      });

      logger.info('Notification cleanup completed');
    } catch (error) {
      logger.error('Cleanup notifications error:', error);
    }
  });

  // Update category statistics daily
  const updateCategoryStats = new cron.CronJob('0 2 * * *', async () => {
    try {
      logger.info('Updating category statistics...');

      const Category = require('../models/Category');
      const categories = await Category.find();

      for (const category of categories) {
        await category.updateStatistics();
      }

      logger.info('Category statistics updated');
    } catch (error) {
      logger.error('Update category stats error:', error);
    }
  });

  // Update user reputation scores daily
  const updateReputationScores = new cron.CronJob('0 3 * * *', async () => {
    try {
      logger.info('Updating user reputation scores...');

      const users = await User.find({ status: 'active' });

      for (const user of users) {
        // Calculate reputation based on various factors
        let reputationScore = 100; // Base score

        // Add points for successful transactions
        reputationScore += user.statistics.successfulTransactions * 2;

        // Add points for positive reviews
        if (user.statistics.averageRating > 4) {
          reputationScore += (user.statistics.averageRating - 4) * 20;
        }

        // Subtract points for cancelled transactions
        reputationScore -= user.statistics.cancelledTransactions * 5;

        // Cap between 0 and 1000
        user.reputation.score = Math.max(0, Math.min(1000, reputationScore));

        await user.save();
      }

      logger.info('Reputation scores updated');
    } catch (error) {
      logger.error('Update reputation scores error:', error);
    }
  });

  // Start all jobs
  checkExpiredAuctions.start();
  cleanupNotifications.start();
  updateCategoryStats.start();
  updateReputationScores.start();

  logger.info('All scheduled jobs started');
};

module.exports = { startScheduledJobs };
