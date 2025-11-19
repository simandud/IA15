import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/dashboard', (req, res) => res.json({ message: 'Get dashboard analytics' }));
router.get('/patterns', (req, res) => res.json({ message: 'Get dream patterns' }));
router.get('/insights', (req, res) => res.json({ message: 'Get AI insights' }));
router.get('/trends', (req, res) => res.json({ message: 'Get trends' }));

export default router;
