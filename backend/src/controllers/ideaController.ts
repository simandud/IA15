import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../config/database';
import { AppError } from '../middleware/errorHandler';

// Helper function to generate slug
const generateSlug = (title: string): string => {
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim() + '-' + Date.now();
};

export const createIdea = async (req: AuthRequest, res: Response) => {
  try {
    const {
      title,
      description,
      content,
      category,
      tags,
      isPremium,
      coverImage,
      images,
      documents,
      videoUrl,
      isOpenToCollaboration,
    } = req.body;

    const slug = generateSlug(title);

    const idea = await prisma.idea.create({
      data: {
        title,
        description,
        content,
        category,
        tags: tags || [],
        isPremium: isPremium || false,
        coverImage,
        images: images || [],
        documents: documents || [],
        videoUrl,
        isOpenToCollaboration: isOpenToCollaboration !== false,
        slug,
        authorId: req.user!.userId,
        status: 'DRAFT',
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    res.status(201).json({
      message: 'Idea created successfully',
      idea,
    });
  } catch (error) {
    console.error('Create idea error:', error);
    throw new AppError('Failed to create idea', 500);
  }
};

export const getIdeas = async (req: AuthRequest, res: Response) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      search,
      status,
      authorId,
      isPremium,
      sortBy = 'createdAt',
      order = 'desc',
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {
      status: status || 'PUBLISHED',
    };

    if (category) {
      where.category = category;
    }

    if (authorId) {
      where.authorId = authorId;
    }

    if (isPremium !== undefined) {
      where.isPremium = isPremium === 'true';
    }

    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
        { tags: { has: search as string } },
      ];
    }

    // Check if user has premium access for premium content
    if (req.user) {
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { subscriptionTier: true },
      });

      if (user?.subscriptionTier === 'FREE') {
        where.isPremium = false;
      }
    } else {
      where.isPremium = false;
    }

    const [ideas, total] = await Promise.all([
      prisma.idea.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { [sortBy as string]: order },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              avatar: true,
              university: true,
            },
          },
          _count: {
            select: {
              likes: true,
              comments: true,
            },
          },
        },
      }),
      prisma.idea.count({ where }),
    ]);

    res.json({
      ideas,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get ideas error:', error);
    throw new AppError('Failed to fetch ideas', 500);
  }
};

export const getIdeaBySlug = async (req: AuthRequest, res: Response) => {
  try {
    const { slug } = req.params;

    const idea = await prisma.idea.findUnique({
      where: { slug },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true,
            bio: true,
            university: true,
            major: true,
          },
        },
        teamMembers: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
        fundingGoal: {
          include: {
            donations: {
              where: { isAnonymous: false },
              take: 10,
              orderBy: { createdAt: 'desc' },
            },
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            views: true,
          },
        },
      },
    });

    if (!idea) {
      throw new AppError('Idea not found', 404);
    }

    // Check premium access
    if (idea.isPremium) {
      if (!req.user) {
        throw new AppError('Premium content requires authentication', 401);
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { subscriptionTier: true },
      });

      if (user?.subscriptionTier === 'FREE' && idea.authorId !== req.user.userId) {
        throw new AppError('Premium subscription required', 403);
      }
    }

    // Track view
    await prisma.ideaView.create({
      data: {
        ideaId: idea.id,
        userId: req.user?.userId,
      },
    });

    // Update view count
    await prisma.idea.update({
      where: { id: idea.id },
      data: { viewCount: { increment: 1 } },
    });

    res.json({ idea });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Get idea error:', error);
    throw new AppError('Failed to fetch idea', 500);
  }
};

export const updateIdea = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      content,
      category,
      tags,
      status,
      isPremium,
      coverImage,
      images,
      documents,
      videoUrl,
      isOpenToCollaboration,
    } = req.body;

    // Check if idea exists and user is the author
    const existingIdea = await prisma.idea.findUnique({
      where: { id },
    });

    if (!existingIdea) {
      throw new AppError('Idea not found', 404);
    }

    if (existingIdea.authorId !== req.user!.userId) {
      throw new AppError('You can only update your own ideas', 403);
    }

    const idea = await prisma.idea.update({
      where: { id },
      data: {
        title,
        description,
        content,
        category,
        tags,
        status,
        isPremium,
        coverImage,
        images,
        documents,
        videoUrl,
        isOpenToCollaboration,
        publishedAt: status === 'PUBLISHED' && !existingIdea.publishedAt ? new Date() : existingIdea.publishedAt,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    res.json({
      message: 'Idea updated successfully',
      idea,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Update idea error:', error);
    throw new AppError('Failed to update idea', 500);
  }
};

export const deleteIdea = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Check if idea exists and user is the author
    const idea = await prisma.idea.findUnique({
      where: { id },
    });

    if (!idea) {
      throw new AppError('Idea not found', 404);
    }

    if (idea.authorId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      throw new AppError('You can only delete your own ideas', 403);
    }

    await prisma.idea.delete({
      where: { id },
    });

    res.json({ message: 'Idea deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Delete idea error:', error);
    throw new AppError('Failed to delete idea', 500);
  }
};

export const likeIdea = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Check if idea exists
    const idea = await prisma.idea.findUnique({
      where: { id },
    });

    if (!idea) {
      throw new AppError('Idea not found', 404);
    }

    // Check if already liked
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_ideaId: {
          userId: req.user!.userId,
          ideaId: id,
        },
      },
    });

    if (existingLike) {
      // Unlike
      await prisma.like.delete({
        where: { id: existingLike.id },
      });

      await prisma.idea.update({
        where: { id },
        data: { likeCount: { decrement: 1 } },
      });

      res.json({ message: 'Idea unliked', liked: false });
    } else {
      // Like
      await prisma.like.create({
        data: {
          userId: req.user!.userId,
          ideaId: id,
        },
      });

      await prisma.idea.update({
        where: { id },
        data: { likeCount: { increment: 1 } },
      });

      // Create notification for author
      if (idea.authorId !== req.user!.userId) {
        await prisma.notification.create({
          data: {
            userId: idea.authorId,
            type: 'like',
            title: 'New Like',
            message: 'Someone liked your idea',
            link: `/ideas/${idea.slug}`,
          },
        });
      }

      res.json({ message: 'Idea liked', liked: true });
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Like idea error:', error);
    throw new AppError('Failed to like/unlike idea', 500);
  }
};
