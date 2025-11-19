import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/profile', (req, res) => res.json({ message: 'Get user profile' }));
router.put('/profile', (req, res) => res.json({ message: 'Update user profile' }));
router.get('/:id', (req, res) => res.json({ message: 'Get user by ID' }));
router.post('/:id/follow', (req, res) => res.json({ message: 'Follow user' }));
router.post('/:id/unfollow', (req, res) => res.json({ message: 'Unfollow user' }));
router.get('/:id/followers', (req, res) => res.json({ message: 'Get followers' }));
router.get('/:id/following', (req, res) => res.json({ message: 'Get following' }));

export default router;
