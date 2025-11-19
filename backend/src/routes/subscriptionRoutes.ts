import express from 'express';
import {
  getPlans,
  createCheckoutSession,
  handleWebhook,
  cancelSubscription,
  getSubscriptionStatus,
  createDonation,
  confirmDonation,
} from '../controllers/subscriptionController';
import { authenticate } from '../middleware/auth';

const router = express.Router();

// Subscription routes
router.get('/plans', getPlans);
router.post('/checkout', authenticate, createCheckoutSession);
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);
router.post('/cancel', authenticate, cancelSubscription);
router.get('/status', authenticate, getSubscriptionStatus);

// Donation routes
router.post('/donations', createDonation);
router.post('/donations/confirm', confirmDonation);

export default router;
