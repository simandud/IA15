import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../config/database';
import { AppError } from '../middleware/errorHandler';

// Comments
export const createComment = async (req: AuthRequest, res: Response) => {
  try {
    const { ideaId, content, parentId } = req.body;

    // Check if idea exists
    const idea = await prisma.idea.findUnique({
      where: { id: ideaId },
    });

    if (!idea) {
      throw new AppError('Idea not found', 404);
    }

    // If parentId is provided, check if parent comment exists
    if (parentId) {
      const parentComment = await prisma.comment.findUnique({
        where: { id: parentId },
      });

      if (!parentComment) {
        throw new AppError('Parent comment not found', 404);
      }
    }

    const comment = await prisma.comment.create({
      data: {
        content,
        userId: req.user!.userId,
        ideaId,
        parentId,
      },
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
    });

    // Update comment count
    await prisma.idea.update({
      where: { id: ideaId },
      data: { commentCount: { increment: 1 } },
    });

    // Create notification for idea author
    if (idea.authorId !== req.user!.userId) {
      await prisma.notification.create({
        data: {
          userId: idea.authorId,
          type: 'comment',
          title: 'New Comment',
          message: 'Someone commented on your idea',
          link: `/ideas/${idea.slug}`,
        },
      });
    }

    res.status(201).json({
      message: 'Comment created successfully',
      comment,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Create comment error:', error);
    throw new AppError('Failed to create comment', 500);
  }
};

export const getComments = async (req: AuthRequest, res: Response) => {
  try {
    const { ideaId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    const [comments, total] = await Promise.all([
      prisma.comment.findMany({
        where: {
          ideaId,
          parentId: null, // Only get top-level comments
        },
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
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
          replies: {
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
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
      prisma.comment.count({
        where: {
          ideaId,
          parentId: null,
        },
      }),
    ]);

    res.json({
      comments,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get comments error:', error);
    throw new AppError('Failed to fetch comments', 500);
  }
};

export const deleteComment = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const comment = await prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      throw new AppError('Comment not found', 404);
    }

    if (comment.userId !== req.user!.userId && req.user!.role !== 'ADMIN') {
      throw new AppError('You can only delete your own comments', 403);
    }

    await prisma.comment.delete({
      where: { id },
    });

    // Update comment count
    await prisma.idea.update({
      where: { id: comment.ideaId },
      data: { commentCount: { decrement: 1 } },
    });

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Delete comment error:', error);
    throw new AppError('Failed to delete comment', 500);
  }
};

// Follow system
export const followUser = async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    if (userId === req.user!.userId) {
      throw new AppError('You cannot follow yourself', 400);
    }

    // Check if user exists
    const userToFollow = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!userToFollow) {
      throw new AppError('User not found', 404);
    }

    // Check if already following
    const existingFollow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: req.user!.userId,
          followingId: userId,
        },
      },
    });

    if (existingFollow) {
      // Unfollow
      await prisma.follow.delete({
        where: { id: existingFollow.id },
      });

      res.json({ message: 'User unfollowed', following: false });
    } else {
      // Follow
      await prisma.follow.create({
        data: {
          followerId: req.user!.userId,
          followingId: userId,
        },
      });

      // Create notification
      await prisma.notification.create({
        data: {
          userId: userId,
          type: 'follow',
          title: 'New Follower',
          message: 'Someone started following you',
          link: `/profile/${req.user!.userId}`,
        },
      });

      res.json({ message: 'User followed', following: true });
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Follow user error:', error);
    throw new AppError('Failed to follow/unfollow user', 500);
  }
};

export const getFollowers = async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    const [followers, total] = await Promise.all([
      prisma.follow.findMany({
        where: { followingId: userId },
        skip,
        take: Number(limit),
        include: {
          follower: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              avatar: true,
              bio: true,
              university: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.follow.count({ where: { followingId: userId } }),
    ]);

    res.json({
      followers: followers.map(f => f.follower),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get followers error:', error);
    throw new AppError('Failed to fetch followers', 500);
  }
};

export const getFollowing = async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    const [following, total] = await Promise.all([
      prisma.follow.findMany({
        where: { followerId: userId },
        skip,
        take: Number(limit),
        include: {
          following: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              avatar: true,
              bio: true,
              university: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.follow.count({ where: { followerId: userId } }),
    ]);

    res.json({
      following: following.map(f => f.following),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    console.error('Get following error:', error);
    throw new AppError('Failed to fetch following', 500);
  }
};

// Team collaboration
export const joinTeam = async (req: AuthRequest, res: Response) => {
  try {
    const { ideaId } = req.params;
    const { role } = req.body;

    // Check if idea exists and is open to collaboration
    const idea = await prisma.idea.findUnique({
      where: { id: ideaId },
    });

    if (!idea) {
      throw new AppError('Idea not found', 404);
    }

    if (!idea.isOpenToCollaboration) {
      throw new AppError('This idea is not open to collaboration', 400);
    }

    // Check if already a team member
    const existingMember = await prisma.teamMember.findUnique({
      where: {
        ideaId_userId: {
          ideaId,
          userId: req.user!.userId,
        },
      },
    });

    if (existingMember) {
      throw new AppError('You are already a team member', 400);
    }

    const teamMember = await prisma.teamMember.create({
      data: {
        ideaId,
        userId: req.user!.userId,
        role: role || 'Contributor',
      },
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
    });

    // Notify idea author
    await prisma.notification.create({
      data: {
        userId: idea.authorId,
        type: 'team_join',
        title: 'New Team Member',
        message: 'Someone joined your idea team',
        link: `/ideas/${idea.slug}`,
      },
    });

    res.status(201).json({
      message: 'Joined team successfully',
      teamMember,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Join team error:', error);
    throw new AppError('Failed to join team', 500);
  }
};

export const leaveTeam = async (req: AuthRequest, res: Response) => {
  try {
    const { ideaId } = req.params;

    const teamMember = await prisma.teamMember.findUnique({
      where: {
        ideaId_userId: {
          ideaId,
          userId: req.user!.userId,
        },
      },
    });

    if (!teamMember) {
      throw new AppError('You are not a team member', 404);
    }

    await prisma.teamMember.delete({
      where: { id: teamMember.id },
    });

    res.json({ message: 'Left team successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Leave team error:', error);
    throw new AppError('Failed to leave team', 500);
  }
};
