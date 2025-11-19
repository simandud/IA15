const redis = require('redis');
const logger = require('../utils/logger');

let redisClient = null;

const initializeRedis = async () => {
  try {
    redisClient = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || undefined,
      retry_strategy: (options) => {
        if (options.error && options.error.code === 'ECONNREFUSED') {
          logger.error('Redis connection refused');
          return new Error('Redis server refused connection');
        }
        if (options.total_retry_time > 1000 * 60 * 60) {
          return new Error('Redis retry time exhausted');
        }
        if (options.attempt > 10) {
          return undefined;
        }
        return Math.min(options.attempt * 100, 3000);
      }
    });

    redisClient.on('error', (err) => {
      logger.error('Redis error:', err);
    });

    redisClient.on('connect', () => {
      logger.info('Redis connected');
    });

    redisClient.on('ready', () => {
      logger.info('Redis ready');
    });

    await redisClient.connect();

    return redisClient;
  } catch (error) {
    logger.error('Redis initialization error:', error);
    throw error;
  }
};

const getRedisClient = () => {
  if (!redisClient) {
    throw new Error('Redis client not initialized');
  }
  return redisClient;
};

// Cache helper functions
const cacheHelpers = {
  // Set cache with TTL
  async set(key, value, ttl = 3600) {
    try {
      const client = getRedisClient();
      await client.setEx(key, ttl, JSON.stringify(value));
    } catch (error) {
      logger.error('Redis set error:', error);
    }
  },

  // Get from cache
  async get(key) {
    try {
      const client = getRedisClient();
      const value = await client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.error('Redis get error:', error);
      return null;
    }
  },

  // Delete from cache
  async del(key) {
    try {
      const client = getRedisClient();
      await client.del(key);
    } catch (error) {
      logger.error('Redis del error:', error);
    }
  },

  // Delete pattern
  async delPattern(pattern) {
    try {
      const client = getRedisClient();
      const keys = await client.keys(pattern);
      if (keys.length > 0) {
        await client.del(keys);
      }
    } catch (error) {
      logger.error('Redis delPattern error:', error);
    }
  },

  // Check if key exists
  async exists(key) {
    try {
      const client = getRedisClient();
      return await client.exists(key);
    } catch (error) {
      logger.error('Redis exists error:', error);
      return false;
    }
  },

  // Increment counter
  async incr(key) {
    try {
      const client = getRedisClient();
      return await client.incr(key);
    } catch (error) {
      logger.error('Redis incr error:', error);
      return 0;
    }
  },

  // Set expiration
  async expire(key, seconds) {
    try {
      const client = getRedisClient();
      await client.expire(key, seconds);
    } catch (error) {
      logger.error('Redis expire error:', error);
    }
  },

  // Add to sorted set
  async zadd(key, score, member) {
    try {
      const client = getRedisClient();
      await client.zAdd(key, { score, value: member });
    } catch (error) {
      logger.error('Redis zadd error:', error);
    }
  },

  // Get range from sorted set
  async zrange(key, start, stop) {
    try {
      const client = getRedisClient();
      return await client.zRange(key, start, stop);
    } catch (error) {
      logger.error('Redis zrange error:', error);
      return [];
    }
  },

  // Publish message
  async publish(channel, message) {
    try {
      const client = getRedisClient();
      await client.publish(channel, JSON.stringify(message));
    } catch (error) {
      logger.error('Redis publish error:', error);
    }
  }
};

module.exports = {
  initializeRedis,
  getRedisClient,
  cache: cacheHelpers
};
