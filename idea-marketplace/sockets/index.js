const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const Bid = require('../models/Bid');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');

const initializeSocketHandlers = (io) => {
  // Middleware to authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Authentication error'));
    }
  });

  // Connection handler
  io.on('connection', (socket) => {
    logger.info(`User connected: ${socket.userId}`);

    // Join user's personal room
    socket.join(`user:${socket.userId}`);

    // Emit connection success
    socket.emit('connected', {
      userId: socket.userId,
      timestamp: new Date()
    });

    // Handle joining conversation rooms
    socket.on('join:conversation', async (conversationId) => {
      try {
        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
          return socket.emit('error', { message: 'Conversation not found' });
        }

        // Check if user is participant
        const isParticipant = conversation.participants.some(
          p => p.user.toString() === socket.userId
        );

        if (!isParticipant) {
          return socket.emit('error', { message: 'Not authorized' });
        }

        socket.join(`conversation:${conversationId}`);
        socket.emit('joined:conversation', { conversationId });

        logger.info(`User ${socket.userId} joined conversation ${conversationId}`);
      } catch (error) {
        logger.error('Join conversation error:', error);
        socket.emit('error', { message: 'Error joining conversation' });
      }
    });

    // Handle leaving conversation rooms
    socket.on('leave:conversation', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
      socket.emit('left:conversation', { conversationId });
    });

    // Handle sending messages
    socket.on('send:message', async (data) => {
      try {
        const { conversationId, content, type, attachments } = data;

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
          return socket.emit('error', { message: 'Conversation not found' });
        }

        // Check if user is participant
        const isParticipant = conversation.participants.some(
          p => p.user.toString() === socket.userId
        );

        if (!isParticipant) {
          return socket.emit('error', { message: 'Not authorized' });
        }

        // Get recipient
        const recipient = conversation.participants.find(
          p => p.user.toString() !== socket.userId
        ).user;

        // Create message
        const message = await Message.create({
          conversation: conversationId,
          sender: socket.userId,
          recipient: recipient,
          content: content,
          type: type || 'text',
          attachments: attachments || []
        });

        // Update conversation
        await conversation.updateLastMessage(message._id);
        await conversation.incrementUnreadCount(recipient);

        // Populate message for broadcasting
        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'username profile.avatar')
          .populate('recipient', 'username profile.avatar');

        // Broadcast to conversation room
        io.to(`conversation:${conversationId}`).emit('new:message', populatedMessage);

        // Notify recipient
        io.to(`user:${recipient}`).emit('notification:message', {
          conversationId,
          message: populatedMessage
        });

        logger.info(`Message sent in conversation ${conversationId}`);
      } catch (error) {
        logger.error('Send message error:', error);
        socket.emit('error', { message: 'Error sending message' });
      }
    });

    // Handle typing indicators
    socket.on('typing:start', (data) => {
      const { conversationId } = data;
      socket.to(`conversation:${conversationId}`).emit('user:typing', {
        userId: socket.userId,
        conversationId
      });
    });

    socket.on('typing:stop', (data) => {
      const { conversationId } = data;
      socket.to(`conversation:${conversationId}`).emit('user:stopped:typing', {
        userId: socket.userId,
        conversationId
      });
    });

    // Handle message read receipts
    socket.on('message:read', async (data) => {
      try {
        const { messageId, conversationId } = data;

        const message = await Message.findById(messageId);

        if (message && message.recipient.toString() === socket.userId) {
          await message.markAsRead();

          // Notify sender
          socket.to(`conversation:${conversationId}`).emit('message:read:confirmed', {
            messageId,
            readAt: message.readAt
          });
        }
      } catch (error) {
        logger.error('Message read error:', error);
      }
    });

    // Handle joining idea auction rooms
    socket.on('join:auction', async (ideaId) => {
      try {
        const Idea = require('../models/Idea');
        const idea = await Idea.findById(ideaId);

        if (!idea || !idea.bidding.enabled) {
          return socket.emit('error', { message: 'Auction not found or not active' });
        }

        socket.join(`auction:${ideaId}`);
        socket.emit('joined:auction', { ideaId });

        // Send current auction status
        const highestBid = await Bid.getHighestBid(ideaId);

        socket.emit('auction:status', {
          ideaId,
          currentBid: idea.pricing.currentBid,
          highestBid: highestBid,
          bidsCount: idea.statistics.bidsCount,
          endTime: idea.bidding.endTime
        });

        logger.info(`User ${socket.userId} joined auction ${ideaId}`);
      } catch (error) {
        logger.error('Join auction error:', error);
        socket.emit('error', { message: 'Error joining auction' });
      }
    });

    // Handle leaving auction rooms
    socket.on('leave:auction', (ideaId) => {
      socket.leave(`auction:${ideaId}`);
      socket.emit('left:auction', { ideaId });
    });

    // Handle new bids
    socket.on('place:bid', async (data) => {
      try {
        const { ideaId, amount, message } = data;

        const Idea = require('../models/Idea');
        const idea = await Idea.findById(ideaId);

        if (!idea || !idea.bidding.enabled) {
          return socket.emit('error', { message: 'Auction not available' });
        }

        // Check if auction is still active
        if (idea.bidding.endTime && idea.bidding.endTime < new Date()) {
          return socket.emit('error', { message: 'Auction has ended' });
        }

        // Check if bid meets minimum
        const minimumBid = idea.pricing.currentBid + idea.bidding.minimumIncrement;
        if (amount < minimumBid) {
          return socket.emit('error', { message: `Minimum bid is $${minimumBid}` });
        }

        // Create bid
        const bid = await Bid.create({
          idea: ideaId,
          bidder: socket.userId,
          amount: amount,
          message: message
        });

        // Update idea
        idea.pricing.currentBid = amount;
        idea.statistics.bidsCount += 1;
        idea.bidding.highestBid = bid._id;
        await idea.save();

        // Mark previous bids as outbid
        await Bid.updateMany(
          {
            idea: ideaId,
            _id: { $ne: bid._id },
            status: { $in: ['active', 'winning'] }
          },
          { status: 'outbid' }
        );

        // Mark new bid as winning
        await bid.markAsWinning();

        // Populate bid for broadcasting
        const populatedBid = await Bid.findById(bid._id)
          .populate('bidder', 'username profile.avatar reputation');

        // Broadcast to auction room
        io.to(`auction:${ideaId}`).emit('new:bid', {
          ideaId,
          bid: populatedBid,
          currentBid: amount,
          bidsCount: idea.statistics.bidsCount
        });

        // Notify idea owner
        io.to(`user:${idea.creator}`).emit('notification:bid', {
          ideaId,
          bid: populatedBid
        });

        socket.emit('bid:placed', { bid: populatedBid });

        logger.info(`Bid placed on idea ${ideaId} by user ${socket.userId}`);
      } catch (error) {
        logger.error('Place bid error:', error);
        socket.emit('error', { message: 'Error placing bid' });
      }
    });

    // Handle notifications
    socket.on('notification:read', async (notificationId) => {
      try {
        const notification = await Notification.findById(notificationId);

        if (notification && notification.recipient.toString() === socket.userId) {
          await notification.markAsRead();
          socket.emit('notification:read:confirmed', { notificationId });
        }
      } catch (error) {
        logger.error('Notification read error:', error);
      }
    });

    socket.on('notifications:read:all', async () => {
      try {
        await Notification.markAllAsRead(socket.userId);
        socket.emit('notifications:read:all:confirmed');
      } catch (error) {
        logger.error('Mark all notifications read error:', error);
      }
    });

    // Handle user presence
    socket.on('presence:online', async () => {
      try {
        await User.findByIdAndUpdate(socket.userId, {
          lastActive: new Date()
        });

        socket.broadcast.emit('user:online', { userId: socket.userId });
      } catch (error) {
        logger.error('Presence online error:', error);
      }
    });

    // Disconnect handler
    socket.on('disconnect', async () => {
      logger.info(`User disconnected: ${socket.userId}`);

      try {
        await User.findByIdAndUpdate(socket.userId, {
          lastActive: new Date()
        });

        socket.broadcast.emit('user:offline', { userId: socket.userId });
      } catch (error) {
        logger.error('Disconnect handler error:', error);
      }
    });

    // Error handler
    socket.on('error', (error) => {
      logger.error('Socket error:', error);
    });
  });

  logger.info('Socket.IO handlers initialized');
};

module.exports = { initializeSocketHandlers };
