import Stripe from 'stripe';
import { User, Subscription } from '../models';
import { EmailService } from './email.service';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-11-20.acacia',
});

export class PaymentService {
  /**
   * Create a Stripe customer
   */
  static async createCustomer(userId: string, email: string): Promise<string> {
    const customer = await stripe.customers.create({
      email,
      metadata: {
        userId,
      },
    });

    await User.findByIdAndUpdate(userId, {
      stripeCustomerId: customer.id,
    });

    return customer.id;
  }

  /**
   * Create a subscription
   */
  static async createSubscription(
    userId: string,
    priceId: string,
    paymentMethodId: string
  ): Promise<any> {
    const user = await User.findById(userId);

    if (!user) {
      throw new Error('User not found');
    }

    let customerId = user.stripeCustomerId;

    // Create customer if doesn't exist
    if (!customerId) {
      customerId = await this.createCustomer(userId, user.email);
    }

    // Attach payment method to customer
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customerId,
    });

    // Set as default payment method
    await stripe.customers.update(customerId, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    // Create subscription
    const stripeSubscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      expand: ['latest_invoice.payment_intent'],
      metadata: {
        userId,
      },
    });

    // Determine plan from price ID
    const plan = this.getPlanFromPriceId(priceId);

    // Update or create subscription in database
    await Subscription.findOneAndUpdate(
      { userId },
      {
        userId,
        plan,
        status: 'active',
        stripeSubscriptionId: stripeSubscription.id,
        stripePriceId: priceId,
        stripeCustomerId: customerId,
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        amount: stripeSubscription.items.data[0].price.unit_amount! / 100,
        currency: stripeSubscription.items.data[0].price.currency.toUpperCase(),
        billingCycle: this.getBillingCycle(stripeSubscription.items.data[0].price.recurring?.interval),
        features: this.getPlanFeatures(plan),
      },
      { upsert: true, new: true }
    );

    // Update user subscription tier
    await User.findByIdAndUpdate(userId, {
      subscriptionTier: plan,
      subscriptionStatus: 'active',
    });

    // Send confirmation email
    await EmailService.sendSubscriptionConfirmation(
      user.email,
      plan,
      stripeSubscription.items.data[0].price.unit_amount! / 100
    );

    return stripeSubscription;
  }

  /**
   * Cancel subscription
   */
  static async cancelSubscription(userId: string, cancelAtPeriodEnd: boolean = true): Promise<void> {
    const subscription = await Subscription.findOne({ userId });

    if (!subscription || !subscription.stripeSubscriptionId) {
      throw new Error('No active subscription found');
    }

    if (cancelAtPeriodEnd) {
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });

      subscription.cancelAtPeriodEnd = true;
      subscription.cancelledAt = new Date();
      await subscription.save();
    } else {
      await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);

      subscription.status = 'cancelled';
      subscription.cancelledAt = new Date();
      await subscription.save();

      await User.findByIdAndUpdate(userId, {
        subscriptionStatus: 'cancelled',
      });
    }
  }

  /**
   * Resume subscription
   */
  static async resumeSubscription(userId: string): Promise<void> {
    const subscription = await Subscription.findOne({ userId });

    if (!subscription || !subscription.stripeSubscriptionId) {
      throw new Error('No subscription found');
    }

    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: false,
    });

    subscription.cancelAtPeriodEnd = false;
    subscription.cancelledAt = undefined;
    await subscription.save();
  }

  /**
   * Update subscription plan
   */
  static async updateSubscriptionPlan(userId: string, newPriceId: string): Promise<void> {
    const subscription = await Subscription.findOne({ userId });

    if (!subscription || !subscription.stripeSubscriptionId) {
      throw new Error('No active subscription found');
    }

    const stripeSubscription = await stripe.subscriptions.retrieve(
      subscription.stripeSubscriptionId
    );

    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      items: [
        {
          id: stripeSubscription.items.data[0].id,
          price: newPriceId,
        },
      ],
      proration_behavior: 'create_prorations',
    });

    const newPlan = this.getPlanFromPriceId(newPriceId);

    subscription.plan = newPlan;
    subscription.stripePriceId = newPriceId;
    subscription.features = this.getPlanFeatures(newPlan);

    subscription.upgrades.push({
      fromPlan: subscription.plan,
      toPlan: newPlan,
      upgradedAt: new Date(),
    });

    await subscription.save();

    await User.findByIdAndUpdate(userId, {
      subscriptionTier: newPlan,
    });
  }

  /**
   * Handle webhook events
   */
  static async handleWebhook(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;

      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;

      case 'invoice.payment_succeeded':
        await this.handlePaymentSucceeded(event.data.object as Stripe.Invoice);
        break;

      case 'invoice.payment_failed':
        await this.handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  }

  /**
   * Handle subscription updated
   */
  private static async handleSubscriptionUpdated(stripeSubscription: Stripe.Subscription): Promise<void> {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: stripeSubscription.id,
    });

    if (subscription) {
      subscription.status = stripeSubscription.status as any;
      subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
      subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
      subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;
      await subscription.save();
    }
  }

  /**
   * Handle subscription deleted
   */
  private static async handleSubscriptionDeleted(stripeSubscription: Stripe.Subscription): Promise<void> {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: stripeSubscription.id,
    });

    if (subscription) {
      subscription.status = 'cancelled';
      await subscription.save();

      await User.findByIdAndUpdate(subscription.userId, {
        subscriptionTier: 'free',
        subscriptionStatus: 'cancelled',
      });
    }
  }

  /**
   * Handle payment succeeded
   */
  private static async handlePaymentSucceeded(invoice: Stripe.Invoice): Promise<void> {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: invoice.subscription as string,
    });

    if (subscription) {
      subscription.paymentHistory.push({
        amount: invoice.amount_paid / 100,
        currency: invoice.currency.toUpperCase(),
        status: 'succeeded',
        description: invoice.description || 'Subscription payment',
        invoiceId: invoice.id,
        paymentDate: new Date(invoice.created * 1000),
      });

      await subscription.save();
    }
  }

  /**
   * Handle payment failed
   */
  private static async handlePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: invoice.subscription as string,
    });

    if (subscription) {
      subscription.status = 'past_due';
      subscription.paymentHistory.push({
        amount: invoice.amount_due / 100,
        currency: invoice.currency.toUpperCase(),
        status: 'failed',
        description: invoice.description || 'Subscription payment',
        invoiceId: invoice.id,
        paymentDate: new Date(invoice.created * 1000),
        failureReason: 'Payment failed',
      });

      await subscription.save();

      await User.findByIdAndUpdate(subscription.userId, {
        subscriptionStatus: 'past_due',
      });
    }
  }

  /**
   * Get plan from price ID
   */
  private static getPlanFromPriceId(priceId: string): 'free' | 'premium' | 'pro' | 'enterprise' {
    if (priceId === process.env.STRIPE_PREMIUM_PRICE_ID) return 'premium';
    if (priceId === process.env.STRIPE_PRO_PRICE_ID) return 'pro';
    return 'free';
  }

  /**
   * Get billing cycle from interval
   */
  private static getBillingCycle(interval?: string): 'monthly' | 'quarterly' | 'yearly' | 'lifetime' {
    if (interval === 'year') return 'yearly';
    if (interval === 'month') return 'monthly';
    return 'monthly';
  }

  /**
   * Get plan features
   */
  private static getPlanFeatures(plan: string) {
    const features = {
      free: {
        maxDreams: 10,
        maxVideoGenerations: 0,
        maxTherapySessions: 0,
        aiAnalysis: true,
        videoGeneration: false,
        premiumTherapy: false,
        advancedAnalytics: false,
        prioritySupport: false,
        adFree: false,
        customThemes: false,
        dataExport: false,
        apiAccess: false,
      },
      premium: {
        maxDreams: -1,
        maxVideoGenerations: 10,
        maxTherapySessions: 2,
        aiAnalysis: true,
        videoGeneration: true,
        premiumTherapy: false,
        advancedAnalytics: true,
        prioritySupport: false,
        adFree: true,
        customThemes: true,
        dataExport: true,
        apiAccess: false,
      },
      pro: {
        maxDreams: -1,
        maxVideoGenerations: -1,
        maxTherapySessions: -1,
        aiAnalysis: true,
        videoGeneration: true,
        premiumTherapy: true,
        advancedAnalytics: true,
        prioritySupport: true,
        adFree: true,
        customThemes: true,
        dataExport: true,
        apiAccess: true,
      },
    };

    return features[plan as keyof typeof features] || features.free;
  }

  /**
   * Create payment intent for one-time purchase
   */
  static async createPaymentIntent(
    userId: string,
    amount: number,
    currency: string = 'usd'
  ): Promise<Stripe.PaymentIntent> {
    const user = await User.findById(userId);

    if (!user) {
      throw new Error('User not found');
    }

    let customerId = user.stripeCustomerId;

    if (!customerId) {
      customerId = await this.createCustomer(userId, user.email);
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      customer: customerId,
      metadata: {
        userId,
      },
    });

    return paymentIntent;
  }

  /**
   * Refund payment
   */
  static async refundPayment(paymentIntentId: string): Promise<Stripe.Refund> {
    return await stripe.refunds.create({
      payment_intent: paymentIntentId,
    });
  }
}

export default PaymentService;
