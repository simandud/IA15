import { Router } from 'express';
import { optionalAuthenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(optionalAuthenticate);

router.get('/', (req, res) => res.json({ message: 'Get all symbols' }));
router.get('/:id', (req, res) => res.json({ message: 'Get symbol by ID' }));
router.get('/search', (req, res) => res.json({ message: 'Search symbols' }));
router.get('/category/:category', (req, res) => res.json({ message: 'Get symbols by category' }));

export default router;
