import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', (req, res) => res.json({ message: 'Create comment' }));
router.get('/:targetType/:targetId', (req, res) => res.json({ message: 'Get comments' }));
router.put('/:id', (req, res) => res.json({ message: 'Update comment' }));
router.delete('/:id', (req, res) => res.json({ message: 'Delete comment' }));
router.post('/:id/like', (req, res) => res.json({ message: 'Like comment' }));

export default router;
