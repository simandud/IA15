import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.use(authorize('admin', 'moderator'));

router.get('/users', (req, res) => res.json({ message: 'Get all users' }));
router.get('/dreams', (req, res) => res.json({ message: 'Get all dreams' }));
router.put('/users/:id/ban', (req, res) => res.json({ message: 'Ban user' }));
router.put('/users/:id/unban', (req, res) => res.json({ message: 'Unban user' }));
router.delete('/dreams/:id', (req, res) => res.json({ message: 'Delete dream' }));
router.get('/statistics', (req, res) => res.json({ message: 'Get platform statistics' }));

export default router;
