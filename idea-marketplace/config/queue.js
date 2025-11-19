const Queue = require('bull');
const logger = require('../utils/logger');
const emailSender = require('../utils/emailSender');
const aiEvaluationService = require('../services/aiEvaluationService');

let emailQueue;
let aiEvaluationQueue;
let notificationQueue;
let analyticsQueue;

const initializeQueue = async () => {
  const redisConfig = {
    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || undefined
    }
  };

  // Email Queue
  emailQueue = new Queue('email', redisConfig);
  emailQueue.process(async (job) => {
    const { type, data } = job.data;
    logger.info(`Processing email job: ${type}`);

    try {
      switch (type) {
        case 'welcome':
          await emailSender.sendWelcomeEmail(data.user, data.verificationToken);
          break;
        case 'password_reset':
          await emailSender.sendPasswordResetEmail(data.user, data.resetToken);
          break;
        case 'idea_sold':
          await emailSender.sendIdeaSoldNotification(data.seller, data.idea, data.transaction);
          break;
        case 'new_bid':
          await emailSender.sendNewBidNotification(data.seller, data.idea, data.bid, data.bidder);
          break;
        case 'notification':
          await emailSender.sendNotificationEmail(data.user, data.notification);
          break;
        default:
          logger.warn(`Unknown email type: ${type}`);
      }
    } catch (error) {
      logger.error('Email queue error:', error);
      throw error;
    }
  });

  emailQueue.on('completed', (job) => {
    logger.info(`Email job ${job.id} completed`);
  });

  emailQueue.on('failed', (job, err) => {
    logger.error(`Email job ${job.id} failed:`, err);
  });

  // AI Evaluation Queue
  aiEvaluationQueue = new Queue('ai-evaluation', redisConfig);
  aiEvaluationQueue.process(async (job) => {
    const { ideaId } = job.data;
    logger.info(`Processing AI evaluation for idea: ${ideaId}`);

    try {
      const Idea = require('../models/Idea');
      const idea = await Idea.findById(ideaId);

      if (!idea) {
        throw new Error('Idea not found');
      }

      await aiEvaluationService.evaluateIdea(idea);
      logger.info(`AI evaluation completed for idea: ${ideaId}`);
    } catch (error) {
      logger.error('AI evaluation queue error:', error);
      throw error;
    }
  });

  aiEvaluationQueue.on('completed', (job) => {
    logger.info(`AI evaluation job ${job.id} completed`);
  });

  aiEvaluationQueue.on('failed', (job, err) => {
    logger.error(`AI evaluation job ${job.id} failed:`, err);
  });

  // Notification Queue
  notificationQueue = new Queue('notification', redisConfig);
  notificationQueue.process(async (job) => {
    const { type, data } = job.data;
    logger.info(`Processing notification: ${type}`);

    try {
      const Notification = require('../models/Notification');
      await Notification.createAndSend(data);
    } catch (error) {
      logger.error('Notification queue error:', error);
      throw error;
    }
  });

  // Analytics Queue
  analyticsQueue = new Queue('analytics', redisConfig);
  analyticsQueue.process(async (job) => {
    const { event, data } = job.data;
    logger.info(`Processing analytics event: ${event}`);

    try {
      // Process analytics events (tracking, metrics, etc.)
      // This would integrate with your analytics service
      logger.info('Analytics event processed:', { event, data });
    } catch (error) {
      logger.error('Analytics queue error:', error);
      throw error;
    }
  });

  logger.info('Queue system initialized');
};

const getQueues = () => {
  return {
    emailQueue,
    aiEvaluationQueue,
    notificationQueue,
    analyticsQueue
  };
};

// Helper functions to add jobs
const addEmailJob = async (type, data, options = {}) => {
  try {
    await emailQueue.add({ type, data }, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000
      },
      ...options
    });
  } catch (error) {
    logger.error('Error adding email job:', error);
  }
};

const addAIEvaluationJob = async (ideaId, options = {}) => {
  try {
    await aiEvaluationQueue.add({ ideaId }, {
      attempts: 2,
      backoff: {
        type: 'exponential',
        delay: 5000
      },
      ...options
    });
  } catch (error) {
    logger.error('Error adding AI evaluation job:', error);
  }
};

const addNotificationJob = async (type, data, options = {}) => {
  try {
    await notificationQueue.add({ type, data }, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000
      },
      ...options
    });
  } catch (error) {
    logger.error('Error adding notification job:', error);
  }
};

const addAnalyticsJob = async (event, data, options = {}) => {
  try {
    await analyticsQueue.add({ event, data }, options);
  } catch (error) {
    logger.error('Error adding analytics job:', error);
  }
};

module.exports = {
  initializeQueue,
  getQueues,
  addEmailJob,
  addAIEvaluationJob,
  addNotificationJob,
  addAnalyticsJob
};
