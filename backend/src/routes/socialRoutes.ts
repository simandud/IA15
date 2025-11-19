import express from 'express';
import { body } from 'express-validator';
import {
  createComment,
  getComments,
  deleteComment,
  followUser,
  getFollowers,
  getFollowing,
  joinTeam,
  leaveTeam,
} from '../controllers/socialController';
import { authenticate, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = express.Router();

const commentValidation = [
  body('ideaId').notEmpty().withMessage('Idea ID is required'),
  body('content').isLength({ min: 1, max: 1000 }).withMessage('Comment must be 1-1000 characters'),
  validate,
];

// Comment routes
router.post('/comments', authenticate, commentValidation, createComment);
router.get('/comments/:ideaId', optionalAuth, getComments);
router.delete('/comments/:id', authenticate, deleteComment);

// Follow routes
router.post('/follow/:userId', authenticate, followUser);
router.get('/followers/:userId', getFollowers);
router.get('/following/:userId', getFollowing);

// Team collaboration routes
router.post('/team/:ideaId/join', authenticate, joinTeam);
router.post('/team/:ideaId/leave', authenticate, leaveTeam);

export default router;
