import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-11-20.acacia',
});

// Subscription plans
export const SUBSCRIPTION_PLANS = {
  FREE: {
    name: 'Free',
    price: 0,
    features: [
      'Browse public ideas',
      'Post up to 5 ideas',
      'Basic commenting',
      'Profile page',
    ],
  },
  PREMIUM: {
    name: 'Premium',
    price: 9.99,
    priceId: process.env.STRIPE_PREMIUM_PRICE_ID || 'price_premium',
    features: [
      'All Free features',
      'Unlimited ideas',
      'Access to premium ideas',
      'Priority support',
      'Advanced analytics',
      'No ads',
      'Team collaboration tools',
    ],
  },
  ENTERPRISE: {
    name: 'Enterprise',
    price: 49.99,
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || 'price_enterprise',
    features: [
      'All Premium features',
      'Dedicated account manager',
      'Custom branding',
      'API access',
      'White-label options',
      'Consulting credits',
      'Featured placement',
    ],
  },
};

export const getPlans = async (req: AuthRequest, res: Response) => {
  try {
    res.json({ plans: SUBSCRIPTION_PLANS });
  } catch (error) {
    throw new AppError('Failed to fetch plans', 500);
  }
};

export const createCheckoutSession = async (req: AuthRequest, res: Response) => {
  try {
    const { plan } = req.body;

    if (!['PREMIUM', 'ENTERPRISE'].includes(plan)) {
      throw new AppError('Invalid plan', 400);
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    const priceId = plan === 'PREMIUM'
      ? SUBSCRIPTION_PLANS.PREMIUM.priceId
      : SUBSCRIPTION_PLANS.ENTERPRISE.priceId;

    // Create or retrieve Stripe customer
    let customerId = user.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          userId: user.id,
        },
      });

      customerId = customer.id;

      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.CLIENT_URL}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/subscription/cancel`,
      metadata: {
        userId: user.id,
        plan,
      },
    });

    res.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error('Create checkout session error:', error);
    throw new AppError('Failed to create checkout session', 500);
  }
};

export const handleWebhook = async (req: any, res: Response) => {
  try {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      throw new AppError('Webhook secret not configured', 500);
    }

    let event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as any;
        const userId = session.metadata.userId;
        const plan = session.metadata.plan;

        await prisma.user.update({
          where: { id: userId },
          data: { subscriptionTier: plan },
        });

        console.log(`Subscription activated for user ${userId}: ${plan}`);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as any;
        const customer = await stripe.customers.retrieve(subscription.customer);

        if (typeof customer !== 'string' && !customer.deleted) {
          const userId = customer.metadata.userId;

          if (userId) {
            await prisma.user.update({
              where: { id: userId },
              data: { subscriptionTier: 'FREE' },
            });

            console.log(`Subscription cancelled for user ${userId}`);
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as any;
        // Handle subscription updates
        console.log('Subscription updated:', subscription.id);
        break;
      }

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(400).json({ error: 'Webhook handler failed' });
  }
};

export const cancelSubscription = async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user?.stripeCustomerId) {
      throw new AppError('No active subscription found', 404);
    }

    // Get customer's subscriptions
    const subscriptions = await stripe.subscriptions.list({
      customer: user.stripeCustomerId,
      status: 'active',
    });

    if (subscriptions.data.length === 0) {
      throw new AppError('No active subscription found', 404);
    }

    // Cancel the subscription
    await stripe.subscriptions.cancel(subscriptions.data[0].id);

    // Update user's subscription tier
    await prisma.user.update({
      where: { id: user.id },
      data: { subscriptionTier: 'FREE' },
    });

    res.json({ message: 'Subscription cancelled successfully' });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Cancel subscription error:', error);
    throw new AppError('Failed to cancel subscription', 500);
  }
};

export const getSubscriptionStatus = async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        subscriptionTier: true,
        stripeCustomerId: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    let subscriptionDetails = null;

    if (user.stripeCustomerId) {
      const subscriptions = await stripe.subscriptions.list({
        customer: user.stripeCustomerId,
        status: 'active',
        limit: 1,
      });

      if (subscriptions.data.length > 0) {
        const sub = subscriptions.data[0];
        subscriptionDetails = {
          id: sub.id,
          status: sub.status,
          currentPeriodEnd: new Date(sub.current_period_end * 1000),
          cancelAtPeriodEnd: sub.cancel_at_period_end,
        };
      }
    }

    res.json({
      tier: user.subscriptionTier,
      subscription: subscriptionDetails,
      features: SUBSCRIPTION_PLANS[user.subscriptionTier].features,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Get subscription status error:', error);
    throw new AppError('Failed to fetch subscription status', 500);
  }
};

// Crowdfunding/Donation
export const createDonation = async (req: AuthRequest, res: Response) => {
  try {
    const { fundingGoalId, amount, donorName, message, isAnonymous } = req.body;

    const fundingGoal = await prisma.fundingGoal.findUnique({
      where: { id: fundingGoalId },
      include: { idea: true },
    });

    if (!fundingGoal) {
      throw new AppError('Funding goal not found', 404);
    }

    if (fundingGoal.status !== 'ACTIVE') {
      throw new AppError('Funding goal is not active', 400);
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: fundingGoal.currency.toLowerCase(),
      metadata: {
        fundingGoalId,
        ideaId: fundingGoal.ideaId,
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Create donation error:', error);
    throw new AppError('Failed to process donation', 500);
  }
};

export const confirmDonation = async (req: AuthRequest, res: Response) => {
  try {
    const { paymentIntentId, fundingGoalId, amount, donorEmail, donorName, message, isAnonymous } = req.body;

    // Verify payment intent
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      throw new AppError('Payment not completed', 400);
    }

    // Create donation record
    const donation = await prisma.donation.create({
      data: {
        fundingGoalId,
        amount,
        donorEmail,
        donorName,
        message,
        isAnonymous: isAnonymous || false,
        stripePaymentId: paymentIntentId,
      },
    });

    // Update funding goal current amount
    await prisma.fundingGoal.update({
      where: { id: fundingGoalId },
      data: {
        currentAmount: {
          increment: amount,
        },
      },
    });

    // Check if goal is reached
    const updatedGoal = await prisma.fundingGoal.findUnique({
      where: { id: fundingGoalId },
      include: { idea: true },
    });

    if (updatedGoal && updatedGoal.currentAmount >= updatedGoal.targetAmount) {
      await prisma.fundingGoal.update({
        where: { id: fundingGoalId },
        data: { status: 'COMPLETED' },
      });

      // Notify idea author
      await prisma.notification.create({
        data: {
          userId: updatedGoal.idea.authorId,
          type: 'funding_complete',
          title: 'Funding Goal Reached!',
          message: 'Your idea has reached its funding goal',
          link: `/ideas/${updatedGoal.idea.slug}`,
        },
      });
    }

    res.json({
      message: 'Donation successful',
      donation,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    console.error('Confirm donation error:', error);
    throw new AppError('Failed to confirm donation', 500);
  }
};
