import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', (req, res) => res.json({ message: 'Create interpretation' }));
router.get('/dream/:dreamId', (req, res) => res.json({ message: 'Get interpretations for dream' }));
router.get('/:id', (req, res) => res.json({ message: 'Get interpretation by ID' }));
router.put('/:id', (req, res) => res.json({ message: 'Update interpretation' }));
router.delete('/:id', (req, res) => res.json({ message: 'Delete interpretation' }));
router.post('/:id/vote', (req, res) => res.json({ message: 'Vote on interpretation' }));

export default router;
