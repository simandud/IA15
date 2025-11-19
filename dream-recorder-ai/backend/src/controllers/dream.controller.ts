import { Response, NextFunction } from 'express';
import { Dream, User, Symbol, DreamPattern } from '../models';
import { AuthRequest } from '../middleware/auth.middleware';
import { DreamAnalysisService } from '../services/ai/dreamAnalysis.service';
import { VideoGenerationService } from '../services/ai/videoGeneration.service';
import { EmailService } from '../services/email.service';

export class DreamController {
  /**
   * Create a new dream
   */
  static async createDream(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.userId!;
      const dreamData = req.body;

      // Create dream
      const dream = await Dream.create({
        ...dreamData,
        userId,
      });

      // Trigger AI analysis if enabled
      if (req.user.preferences.dreamSettings.autoAnalysis) {
        DreamAnalysisService.analyzeDream(dream)
          .then(async (analysis) => {
            dream.aiAnalysis = analysis;
            await dream.save();

            // Send notification
            const io = req.app.get('io');
            io.to(`user:${userId}`).emit('dream-analyzed', {
              dreamId: dream._id,
              analysis,
            });

            // Send email
            await EmailService.sendDreamAnalysisEmail(
              req.user.email,
              dream.title,
              `${process.env.BASE_URL}/dreams/${dream._id}`
            );
          })
          .catch((error) => {
            console.error('Error analyzing dream:', error);
          });
      }

      // Trigger video generation if enabled
      if (req.user.preferences.dreamSettings.videoGeneration &&
          req.user.subscriptionTier !== 'free') {
        VideoGenerationService.generateDreamVideo(dream)
          .then(async (result) => {
            if (result.status === 'completed') {
              dream.videoGeneration = result;
              await dream.save();

              const io = req.app.get('io');
              io.to(`user:${userId}`).emit('video-ready', {
                dreamId: dream._id,
                videoUrl: result.videoUrl,
              });

              await EmailService.sendVideoReadyEmail(
                req.user.email,
                dream.title,
                `${process.env.BASE_URL}/dreams/${dream._id}/video`
              );
            }
          })
          .catch((error) => {
            console.error('Error generating video:', error);
          });
      }

      // Update user statistics
      await User.findByIdAndUpdate(userId, {
        $inc: { 'statistics.totalDreams': 1 },
        'statistics.lastDreamDate': dream.dreamDate,
      });

      res.status(201).json({
        success: true,
        message: 'Dream created successfully',
        data: dream,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all dreams for authenticated user
   */
  static async getUserDreams(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.userId!;
      const {
        page = 1,
        limit = 20,
        sortBy = 'dreamDate',
        sortOrder = 'desc',
        category,
        lucid,
        nightmare,
        recurring,
        visibility,
        search,
        dateFrom,
        dateTo,
      } = req.query;

      const query: any = { userId, deleted: false };

      if (category) query.category = category;
      if (lucid !== undefined) query.lucidDream = lucid === 'true';
      if (nightmare !== undefined) query.nightmare = nightmare === 'true';
      if (recurring !== undefined) query.recurring = recurring === 'true';
      if (visibility) query.visibility = visibility;

      if (search) {
        query.$text = { $search: search as string };
      }

      if (dateFrom || dateTo) {
        query.dreamDate = {};
        if (dateFrom) query.dreamDate.$gte = new Date(dateFrom as string);
        if (dateTo) query.dreamDate.$lte = new Date(dateTo as string);
      }

      const skip = (Number(page) - 1) * Number(limit);
      const sort = { [sortBy as string]: sortOrder === 'desc' ? -1 : 1 };

      const [dreams, total] = await Promise.all([
        Dream.find(query)
          .sort(sort)
          .skip(skip)
          .limit(Number(limit))
          .populate('symbols', 'name description category')
          .lean(),
        Dream.countDocuments(query),
      ]);

      res.json({
        success: true,
        data: dreams,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get single dream by ID
   */
  static async getDreamById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.userId;

      const dream = await Dream.findById(id)
        .populate('userId', 'username firstName lastName avatar')
        .populate('symbols', 'name description category commonInterpretations')
        .populate('interpretations')
        .populate('comments')
        .lean();

      if (!dream) {
        res.status(404).json({ error: 'Dream not found' });
        return;
      }

      // Check visibility
      if (dream.visibility === 'private' && dream.userId._id.toString() !== userId) {
        res.status(403).json({ error: 'Access denied' });
        return;
      }

      // Increment view count if not owner
      if (dream.userId._id.toString() !== userId) {
        await Dream.findByIdAndUpdate(id, { $inc: { views: 1 } });
      }

      res.json({
        success: true,
        data: dream,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update dream
   */
  static async updateDream(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const updates = req.body;

      const dream = await Dream.findOne({ _id: id, userId });

      if (!dream) {
        res.status(404).json({ error: 'Dream not found' });
        return;
      }

      Object.assign(dream, updates);
      await dream.save();

      res.json({
        success: true,
        message: 'Dream updated successfully',
        data: dream,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete dream (soft delete)
   */
  static async deleteDream(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const dream = await Dream.findOne({ _id: id, userId });

      if (!dream) {
        res.status(404).json({ error: 'Dream not found' });
        return;
      }

      dream.deleted = true;
      dream.deletedAt = new Date();
      await dream.save();

      res.json({
        success: true,
        message: 'Dream deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Like a dream
   */
  static async likeDream(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const dream = await Dream.findById(id);

      if (!dream) {
        res.status(404).json({ error: 'Dream not found' });
        return;
      }

      const userObjectId = req.user._id;
      const likeIndex = dream.likes.findIndex(
        (like) => like.toString() === userObjectId.toString()
      );

      if (likeIndex > -1) {
        // Unlike
        dream.likes.splice(likeIndex, 1);
      } else {
        // Like
        dream.likes.push(userObjectId);

        // Send notification to dream owner
        if (dream.userId.toString() !== userId) {
          const io = req.app.get('io');
          io.to(`user:${dream.userId}`).emit('new-like', {
            dreamId: dream._id,
            userId,
            username: req.user.username,
          });
        }
      }

      await dream.save();

      res.json({
        success: true,
        message: likeIndex > -1 ? 'Dream unliked' : 'Dream liked',
        data: { likes: dream.likes.length },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Save/bookmark a dream
   */
  static async saveDream(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const dream = await Dream.findById(id);

      if (!dream) {
        res.status(404).json({ error: 'Dream not found' });
        return;
      }

      const user = await User.findById(userId);
      const dreamObjectId = dream._id;
      const saveIndex = user!.savedDreams.findIndex(
        (saved) => saved.toString() === dreamObjectId.toString()
      );

      if (saveIndex > -1) {
        // Unsave
        user!.savedDreams.splice(saveIndex, 1);
        await Dream.findByIdAndUpdate(id, { $inc: { saves: -1 } });
      } else {
        // Save
        user!.savedDreams.push(dreamObjectId);
        await Dream.findByIdAndUpdate(id, { $inc: { saves: 1 } });
      }

      await user!.save();

      res.json({
        success: true,
        message: saveIndex > -1 ? 'Dream unsaved' : 'Dream saved',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get public dreams feed
   */
  static async getPublicFeed(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        page = 1,
        limit = 20,
        category,
        featured,
        trending,
      } = req.query;

      const query: any = {
        visibility: 'public',
        deleted: false,
      };

      if (category) query.category = category;
      if (featured === 'true') query.featured = true;

      let sort: any = { createdAt: -1 };

      if (trending === 'true') {
        // Sort by engagement (likes + comments + shares + views)
        sort = { likes: -1, views: -1, comments: -1 };
      }

      const skip = (Number(page) - 1) * Number(limit);

      const [dreams, total] = await Promise.all([
        Dream.find(query)
          .sort(sort)
          .skip(skip)
          .limit(Number(limit))
          .populate('userId', 'username firstName lastName avatar')
          .select('-aiAnalysis.psychologicalInsights')
          .lean(),
        Dream.countDocuments(query),
      ]);

      res.json({
        success: true,
        data: dreams,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit)),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Analyze dream with AI
   */
  static async analyzeDream(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const dream = await Dream.findOne({ _id: id, userId });

      if (!dream) {
        res.status(404).json({ error: 'Dream not found' });
        return;
      }

      const analysis = await DreamAnalysisService.analyzeDream(dream);

      dream.aiAnalysis = analysis;
      await dream.save();

      res.json({
        success: true,
        message: 'Dream analyzed successfully',
        data: analysis,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Generate video for dream
   */
  static async generateVideo(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const { style, duration } = req.body;

      const dream = await Dream.findOne({ _id: id, userId });

      if (!dream) {
        res.status(404).json({ error: 'Dream not found' });
        return;
      }

      // Check subscription
      if (req.user.subscriptionTier === 'free') {
        res.status(403).json({ error: 'Video generation requires a premium subscription' });
        return;
      }

      // Set video status to processing
      dream.videoGeneration = {
        status: 'processing',
        model: 'stable-video-diffusion',
      };
      await dream.save();

      // Generate video asynchronously
      VideoGenerationService.generateDreamVideo(dream, { style, duration })
        .then(async (result) => {
          dream.videoGeneration = result;
          await dream.save();

          const io = req.app.get('io');
          io.to(`user:${userId}`).emit('video-ready', {
            dreamId: dream._id,
            result,
          });
        })
        .catch(async (error) => {
          console.error('Video generation error:', error);
          dream.videoGeneration = {
            status: 'failed',
            error: error.message,
          };
          await dream.save();
        });

      res.json({
        success: true,
        message: 'Video generation started',
        data: { status: 'processing' },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get dream statistics
   */
  static async getDreamStatistics(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.userId!;

      const dreams = await Dream.find({ userId, deleted: false });

      const statistics = {
        totalDreams: dreams.length,
        lucidDreams: dreams.filter(d => d.lucidDream).length,
        nightmares: dreams.filter(d => d.nightmare).length,
        recurringDreams: dreams.filter(d => d.recurring).length,
        averageSleepQuality: dreams.reduce((sum, d) => sum + (d.sleepQuality || 0), 0) / dreams.length,
        mostCommonEmotions: this.getMostCommonEmotions(dreams),
        mostCommonSymbols: this.getMostCommonSymbols(dreams),
        dreamsPerMonth: this.getDreamsPerMonth(dreams),
        categoryDistribution: this.getCategoryDistribution(dreams),
      };

      res.json({
        success: true,
        data: statistics,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Helper methods
   */
  private static getMostCommonEmotions(dreams: any[]) {
    const emotionCounts: Record<string, number> = {};

    dreams.forEach(dream => {
      dream.emotions?.forEach((e: any) => {
        emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
      });
    });

    return Object.entries(emotionCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([emotion, count]) => ({ emotion, count }));
  }

  private static getMostCommonSymbols(dreams: any[]) {
    const symbolCounts: Record<string, number> = {};

    dreams.forEach(dream => {
      dream.detectedSymbols?.forEach((s: any) => {
        symbolCounts[s.symbol] = (symbolCounts[s.symbol] || 0) + 1;
      });
    });

    return Object.entries(symbolCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([symbol, count]) => ({ symbol, count }));
  }

  private static getDreamsPerMonth(dreams: any[]) {
    const monthCounts: Record<string, number> = {};

    dreams.forEach(dream => {
      const month = new Date(dream.dreamDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
      });
      monthCounts[month] = (monthCounts[month] || 0) + 1;
    });

    return monthCounts;
  }

  private static getCategoryDistribution(dreams: any[]) {
    const categoryCounts: Record<string, number> = {};

    dreams.forEach(dream => {
      if (dream.category) {
        categoryCounts[dream.category] = (categoryCounts[dream.category] || 0) + 1;
      }
    });

    return categoryCounts;
  }
}

export default DreamController;
