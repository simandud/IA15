import { Router } from 'express';
import { DreamController } from '../controllers/dream.controller';
import { authenticate, optionalAuthenticate, checkSubscription } from '../middleware/auth.middleware';

const router = Router();

// Public routes
router.get('/feed', optionalAuthenticate, DreamController.getPublicFeed);
router.get('/:id/public', optionalAuthenticate, DreamController.getDreamById);

// Protected routes
router.use(authenticate);

router.post('/', DreamController.createDream);
router.get('/', DreamController.getUserDreams);
router.get('/statistics', DreamController.getDreamStatistics);
router.get('/:id', DreamController.getDreamById);
router.put('/:id', DreamController.updateDream);
router.delete('/:id', DreamController.deleteDream);
router.post('/:id/like', DreamController.likeDream);
router.post('/:id/save', DreamController.saveDream);
router.post('/:id/analyze', DreamController.analyzeDream);
router.post(
  '/:id/generate-video',
  checkSubscription('premium', 'pro', 'enterprise'),
  DreamController.generateVideo
);

export default router;
