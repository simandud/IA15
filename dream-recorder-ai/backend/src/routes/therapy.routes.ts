import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/sessions', (req, res) => res.json({ message: 'Create therapy session' }));
router.get('/sessions', (req, res) => res.json({ message: 'Get therapy sessions' }));
router.get('/sessions/:id', (req, res) => res.json({ message: 'Get session by ID' }));
router.put('/sessions/:id', (req, res) => res.json({ message: 'Update session' }));
router.delete('/sessions/:id', (req, res) => res.json({ message: 'Cancel session' }));
router.get('/therapists', (req, res) => res.json({ message: 'Get available therapists' }));

export default router;
