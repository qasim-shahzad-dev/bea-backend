import stripe from '../config/stripe.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { MESSAGES } from '../constants/index.js';

/**
 * Create a Stripe PaymentIntent for an order.
 * @param {number} amount - Amount in cents (e.g., $10.00 = 1000)
 * @param {object} metadata - Metadata to attach (orderId, userId, orderNumber)
 * @returns {Promise<object>} - The created PaymentIntent
 */
export const createPaymentIntent = async (amount, metadata = {}) => {
  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount, // in cents
      currency: 'usd',
      metadata,
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return paymentIntent;
  } catch (error) {
    console.error('[Stripe] Failed to create PaymentIntent:', error.message);
    throw ApiError.badRequest(MESSAGES.STRIPE_PAYMENT_FAILED);
  }
};

/**
 * Retrieve a PaymentIntent by its ID.
 * @param {string} paymentIntentId
 * @returns {Promise<object>}
 */
export const retrievePaymentIntent = async (paymentIntentId) => {
  try {
    return await stripe.paymentIntents.retrieve(paymentIntentId);
  } catch (error) {
    console.error('[Stripe] Failed to retrieve PaymentIntent:', error.message);
    throw ApiError.badRequest(MESSAGES.STRIPE_PAYMENT_FAILED);
  }
};

/**
 * Create a Stripe refund for a PaymentIntent.
 * @param {string} paymentIntentId - The PaymentIntent ID to refund
 * @param {number|null} amount - Amount in cents to refund (null = full refund)
 * @returns {Promise<object>}
 */
export const createRefund = async (paymentIntentId, amount = null) => {
  try {
    const refundData = { payment_intent: paymentIntentId };
    if (amount) {
      refundData.amount = amount;
    }
    return await stripe.refunds.create(refundData);
  } catch (error) {
    console.error('[Stripe] Failed to create refund:', error.message);
    throw ApiError.badRequest(MESSAGES.STRIPE_REFUND_FAILED);
  }
};

/**
 * Construct and verify a Stripe webhook event from the raw body and signature.
 * @param {Buffer} rawBody - The raw request body
 * @param {string} signature - The Stripe-Signature header
 * @returns {object} - The verified Stripe event
 */
export const constructWebhookEvent = (rawBody, signature) => {
  try {
    return stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.stripe.webhookSecret,
    );
  } catch (error) {
    console.error('[Stripe] Webhook signature verification failed:', error.message);
    throw ApiError.badRequest(MESSAGES.STRIPE_WEBHOOK_INVALID);
  }
};
