import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', (req, res) => res.json({ message: 'Get subscription' }));
router.post('/create', (req, res) => res.json({ message: 'Create subscription' }));
router.post('/cancel', (req, res) => res.json({ message: 'Cancel subscription' }));
router.post('/resume', (req, res) => res.json({ message: 'Resume subscription' }));
router.put('/upgrade', (req, res) => res.json({ message: 'Upgrade subscription' }));
router.get('/plans', (req, res) => res.json({ message: 'Get available plans' }));

export default router;
