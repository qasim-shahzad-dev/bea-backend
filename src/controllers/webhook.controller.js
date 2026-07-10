import prisma from '../config/db.js';
import { constructWebhookEvent } from '../services/stripe.service.js';
import { ORDER_STATUS, MESSAGES } from '../constants/index.js';

/**
 * Handle incoming Stripe webhook events.
 * This endpoint receives raw body (not JSON-parsed) for signature verification.
 */
export const handleStripeWebhook = async (req, res) => {
  const signature = req.headers['stripe-signature'];

  if (!signature) {
    return res.status(400).json({ error: 'Missing stripe-signature header' });
  }

  let event;
  try {
    event = constructWebhookEvent(req.body, signature);
  } catch (error) {
    console.error('[Webhook] Signature verification failed:', error.message);
    return res.status(400).json({ error: 'Webhook signature verification failed' });
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await handlePaymentSuccess(event.data.object);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentFailure(event.data.object);
        break;

      default:
        console.log(`[Webhook] Unhandled event type: ${event.type}`);
    }

    // Acknowledge receipt to Stripe
    res.status(200).json({ received: true });
  } catch (error) {
    console.error(`[Webhook] Error processing ${event.type}:`, error.message);
    // Still acknowledge receipt so Stripe doesn't retry
    res.status(200).json({ received: true });
  }
};

// ─── Event Handlers ──────────────────────────────────

/**
 * Handle successful payment — confirm order and decrement stock.
 */
const handlePaymentSuccess = async (paymentIntent) => {
  const { orderId } = paymentIntent.metadata;
  if (!orderId) {
    console.error('[Webhook] payment_intent.succeeded missing orderId in metadata');
    return;
  }

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      console.error(`[Webhook] Order not found: ${orderId}`);
      return;
    }

    // Only process if order is still PENDING (idempotency guard)
    if (order.status !== ORDER_STATUS.PENDING) {
      console.log(`[Webhook] Order ${orderId} already processed (status: ${order.status})`);
      return;
    }

    // Decrement stock for each item
    for (const item of order.items) {
      const product = await tx.product.findUnique({ where: { id: item.productId } });
      if (product) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity },
            ...(product.stock - item.quantity <= 0 ? { status: 'OUT_OF_STOCK' } : {}),
          },
        });
      }
    }

    // Update order status to CONFIRMED
    await tx.order.update({
      where: { id: orderId },
      data: {
        status: ORDER_STATUS.CONFIRMED,
        stripeChargeId: paymentIntent.latest_charge || null,
        paidAt: new Date(),
        confirmedAt: new Date(),
      },
    });

    console.log(`[Webhook] Order ${order.orderNumber} confirmed via Stripe payment`);
  });
};

/**
 * Handle failed payment — cancel the order and release reserved stock.
 */
const handlePaymentFailure = async (paymentIntent) => {
  const { orderId } = paymentIntent.metadata;
  if (!orderId) {
    console.error('[Webhook] payment_intent.payment_failed missing orderId in metadata');
    return;
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    console.error(`[Webhook] Order not found: ${orderId}`);
    return;
  }

  // Only cancel if still PENDING
  if (order.status !== ORDER_STATUS.PENDING) {
    console.log(`[Webhook] Order ${orderId} not in PENDING state, skipping cancellation`);
    return;
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      status: ORDER_STATUS.CANCELLED,
      cancelReason: 'Payment failed',
      cancelledAt: new Date(),
    },
  });

  console.log(`[Webhook] Order ${order.orderNumber} cancelled due to payment failure`);
};
