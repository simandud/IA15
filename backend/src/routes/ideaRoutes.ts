import express from 'express';
import { body } from 'express-validator';
import {
  createIdea,
  getIdeas,
  getIdeaBySlug,
  updateIdea,
  deleteIdea,
  likeIdea,
} from '../controllers/ideaController';
import { authenticate, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = express.Router();

const createIdeaValidation = [
  body('title').isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
  body('description').isLength({ min: 20, max: 500 }).withMessage('Description must be 20-500 characters'),
  body('content').notEmpty().withMessage('Content is required'),
  body('category').notEmpty().withMessage('Category is required'),
  validate,
];

// Routes
router.post('/', authenticate, createIdeaValidation, createIdea);
router.get('/', optionalAuth, getIdeas);
router.get('/:slug', optionalAuth, getIdeaBySlug);
router.put('/:id', authenticate, updateIdea);
router.delete('/:id', authenticate, deleteIdea);
router.post('/:id/like', authenticate, likeIdea);

export default router;
