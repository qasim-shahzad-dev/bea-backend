import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { MESSAGES, ORDER_STATUS, PAYMENT_METHODS } from '../constants/index.js';
import { createPaymentIntent, createRefund } from './stripe.service.js';

// ─── Helpers ─────────────────────────────────────────

/**
 * Generate a human-readable order number: BEA-YYYYMMDD-XXXX
 */
const generateOrderNumber = () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BEA-${dateStr}-${rand}`;
};

/**
 * Get user's total available points.
 */
const getUserTotalPoints = async (userId) => {
  const result = await prisma.pointsLedger.aggregate({
    where: { userId },
    _sum: { points: true },
  });
  return result._sum.points || 0;
};

/**
 * Valid order status transitions.
 */
const VALID_TRANSITIONS = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: ['REFUNDED'],
  CANCELLED: ['REFUNDED'],
  REFUNDED: [],
};

/**
 * Shared product validation & order item preparation.
 * Returns { orderItems, subtotal, totalPointsCost }.
 */
const validateAndPrepareItems = async (tx, userId, items) => {
  let subtotal = 0;
  let totalPointsCost = 0;
  const orderItems = [];

  for (const item of items) {
    const product = await tx.product.findUnique({ where: { id: item.productId } });

    if (!product || product.status !== 'ACTIVE') {
      throw ApiError.badRequest(`Product not found or unavailable: ${item.productId}`);
    }

    if (product.stock < item.quantity) {
      throw ApiError.badRequest(`${MESSAGES.INSUFFICIENT_STOCK} Product: ${product.title}`);
    }

    // Check per-user purchase limit
    if (product.maxPerUser) {
      const existingPurchased = await tx.orderItem.aggregate({
        where: {
          productId: product.id,
          order: {
            userId,
            status: { notIn: ['CANCELLED', 'REFUNDED'] },
          },
        },
        _sum: { quantity: true },
      });
      const alreadyPurchased = existingPurchased._sum.quantity || 0;
      if (alreadyPurchased + item.quantity > product.maxPerUser) {
        throw ApiError.badRequest(`${MESSAGES.MAX_PER_USER_REACHED} Product: ${product.title}`);
      }
    }

    // Validate selectedOptions against product metadata options
    if (product.metadata && typeof product.metadata === 'object') {
      const productOptions = product.metadata.options;
      if (productOptions && typeof productOptions === 'object') {
        for (const [key, allowedValues] of Object.entries(productOptions)) {
          const userValue = item.selectedOptions?.[key];
          if (Array.isArray(allowedValues)) {
            if (!userValue) {
              throw ApiError.badRequest(`Product option '${key}' is required.`);
            }
            if (!allowedValues.includes(userValue)) {
              throw ApiError.badRequest(`Invalid value '${userValue}' for product option '${key}'. Allowed values: ${allowedValues.join(', ')}`);
            }
          }
        }
      }
    }

    const unitPrice = Number(product.price);
    const pointsCost = product.priceInPoints ? product.priceInPoints * item.quantity : 0;
    const totalPrice = unitPrice * item.quantity;

    subtotal += totalPrice;
    totalPointsCost += pointsCost;

    orderItems.push({
      productId: product.id,
      quantity: item.quantity,
      unitPrice,
      pointsCost,
      totalPrice,
      selectedOptions: item.selectedOptions || null,
    });
  }

  return { orderItems, subtotal, totalPointsCost };
};

// ─── Place Order ─────────────────────────────────────

export const placeOrder = async (userId, data) => {
  const { items, paymentMethod, notes, ...shippingData } = data;

  // ── Points Payment (existing flow — immediate confirmation) ──
  if (paymentMethod === PAYMENT_METHODS.POINTS) {
    return prisma.$transaction(async (tx) => {
      const { orderItems, subtotal, totalPointsCost } = await validateAndPrepareItems(tx, userId, items);

      // Check user has enough points
      if (totalPointsCost > 0) {
        const userPoints = await getUserTotalPoints(userId);
        if (userPoints < totalPointsCost) {
          throw ApiError.badRequest(MESSAGES.INSUFFICIENT_POINTS);
        }

        // Deduct points via PointsLedger (negative entry)
        await tx.pointsLedger.create({
          data: {
            userId,
            sourceType: 'order_purchase',
            points: -totalPointsCost,
            pointCategory: 'order_purchase',
          },
        });
      }

      // Decrement stock immediately for points orders
      for (const item of orderItems) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity },
            ...(product.stock - item.quantity <= 0 ? { status: 'OUT_OF_STOCK' } : {}),
          },
        });
      }

      const orderNumber = generateOrderNumber();
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: ORDER_STATUS.CONFIRMED,
          subtotal,
          discount: 0,
          total: subtotal,
          pointsUsed: totalPointsCost,
          paymentMethod: PAYMENT_METHODS.POINTS,
          notes: notes || null,
          paidAt: new Date(),
          confirmedAt: new Date(),
          ...shippingData,
          items: {
            create: orderItems,
          },
        },
        include: {
          items: {
            include: { product: { select: { id: true, title: true, imageUrl: true } } },
          },
        },
      });

      return { order };
    });
  }

  // ── Stripe Payment (new flow — deferred confirmation via webhook) ──
  if (paymentMethod === PAYMENT_METHODS.STRIPE) {
    // Step 1: Validate items and calculate total (inside transaction for consistency)
    const result = await prisma.$transaction(async (tx) => {
      const { orderItems, subtotal } = await validateAndPrepareItems(tx, userId, items);

      // Step 2: Create the order in PENDING state (no stock decrement yet)
      const orderNumber = generateOrderNumber();
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: ORDER_STATUS.PENDING,
          subtotal,
          discount: 0,
          total: subtotal,
          pointsUsed: 0,
          paymentMethod: PAYMENT_METHODS.STRIPE,
          notes: notes || null,
          ...shippingData,
          items: {
            create: orderItems,
          },
        },
        include: {
          items: {
            include: { product: { select: { id: true, title: true, imageUrl: true } } },
          },
        },
      });

      return { order, subtotal };
    });

    // Step 3: Create Stripe PaymentIntent (outside transaction — external API call)
    const amountInCents = Math.round(result.subtotal * 100);
    const paymentIntent = await createPaymentIntent(amountInCents, {
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      userId,
    });

    // Step 4: Store the PaymentIntent ID on the order
    const updatedOrder = await prisma.order.update({
      where: { id: result.order.id },
      data: { stripePaymentIntentId: paymentIntent.id },
      include: {
        items: {
          include: { product: { select: { id: true, title: true, imageUrl: true } } },
        },
      },
    });

    return {
      order: updatedOrder,
      clientSecret: paymentIntent.client_secret,
    };
  }

  throw ApiError.badRequest('Invalid payment method.');
};

// ─── Get User's Order ────────────────────────────────

export const getOrder = async (orderId, userId) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: {
            select: { id: true, title: true, imageUrl: true, slug: true },
          },
        },
      },
    },
  });

  if (!order) {
    throw ApiError.notFound(MESSAGES.ORDER_NOT_FOUND);
  }

  // Ensure user can only see their own order (unless admin check is done at controller level)
  if (order.userId !== userId) {
    throw ApiError.notFound(MESSAGES.ORDER_NOT_FOUND);
  }

  return order;
};

// ─── List User Orders ────────────────────────────────

export const listUserOrders = async (userId, { page = 1, limit = 20, status }) => {
  const skip = (page - 1) * limit;

  const where = { userId };
  if (status) where.status = status;

  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            product: { select: { id: true, title: true, imageUrl: true } },
          },
        },
      },
    }),
  ]);

  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ─── Cancel Order ────────────────────────────────────

export const cancelOrder = async (orderId, userId, cancelReason) => {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order || order.userId !== userId) {
      throw ApiError.notFound(MESSAGES.ORDER_NOT_FOUND);
    }

    // Only allow cancel if PENDING or CONFIRMED
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw ApiError.badRequest(MESSAGES.ORDER_CANNOT_CANCEL);
    }

    // Restore stock for each item (only if stock was decremented, i.e. non-PENDING Stripe orders)
    const shouldRestoreStock = order.paymentMethod !== PAYMENT_METHODS.STRIPE || order.status !== ORDER_STATUS.PENDING;
    if (shouldRestoreStock) {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity },
            // If product was OUT_OF_STOCK, restore to ACTIVE
            status: 'ACTIVE',
          },
        });
      }
    }

    // Refund points if points were used
    if (order.pointsUsed > 0) {
      await tx.pointsLedger.create({
        data: {
          userId,
          sourceType: 'order_refund',
          sourceId: order.id,
          points: order.pointsUsed,
          pointCategory: 'order_refund',
        },
      });
    }

    // Update order status
    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        status: ORDER_STATUS.CANCELLED,
        cancelReason,
        cancelledAt: new Date(),
      },
    });

    return updatedOrder;
  });
};

/**
 * After cancelling a Stripe-paid order, issue a refund via Stripe.
 * This is called after the transaction completes.
 */
export const refundStripeOrder = async (order) => {
  if (order.paymentMethod === PAYMENT_METHODS.STRIPE && order.stripePaymentIntentId && order.paidAt) {
    await createRefund(order.stripePaymentIntentId);
  }
};

// ─── Admin: List All Orders ──────────────────────────

export const listAllOrders = async ({ page = 1, limit = 20, status }) => {
  const skip = (page - 1) * limit;

  const where = {};
  if (status) where.status = status;

  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        items: {
          include: {
            product: { select: { id: true, title: true } },
          },
        },
      },
    }),
  ]);

  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ─── Admin: Update Order Status ──────────────────────

export const updateOrderStatus = async (orderId, newStatus, adminNotes, trackingNumber) => {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw ApiError.notFound(MESSAGES.ORDER_NOT_FOUND);
    }

    // Validate transition
    const allowedTransitions = VALID_TRANSITIONS[order.status] || [];
    if (!allowedTransitions.includes(newStatus)) {
      throw ApiError.badRequest(
        `${MESSAGES.ORDER_INVALID_TRANSITION} Cannot move from ${order.status} to ${newStatus}.`
      );
    }

    // Build update data with appropriate timestamps
    const updateData = { status: newStatus };
    if (adminNotes) updateData.adminNotes = adminNotes;
    if (trackingNumber) updateData.trackingNumber = trackingNumber;

    if (newStatus === ORDER_STATUS.CONFIRMED) updateData.confirmedAt = new Date();
    if (newStatus === ORDER_STATUS.SHIPPED) updateData.shippedAt = new Date();
    if (newStatus === ORDER_STATUS.DELIVERED) updateData.deliveredAt = new Date();
    if (newStatus === ORDER_STATUS.CANCELLED) updateData.cancelledAt = new Date();

    // Handle cancellation by admin — restore stock + refund points
    if (newStatus === ORDER_STATUS.CANCELLED) {
      // Only restore stock if it was decremented (not for PENDING Stripe orders)
      const shouldRestoreStock = order.paymentMethod !== PAYMENT_METHODS.STRIPE || order.status !== ORDER_STATUS.PENDING;
      if (shouldRestoreStock) {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity }, status: 'ACTIVE' },
          });
        }
      }
      if (order.pointsUsed > 0) {
        await tx.pointsLedger.create({
          data: {
            userId: order.userId,
            sourceType: 'order_refund',
            sourceId: order.id,
            points: order.pointsUsed,
            pointCategory: 'order_refund',
          },
        });
      }
    }

    // Handle refund
    if (newStatus === ORDER_STATUS.REFUNDED && order.status !== ORDER_STATUS.CANCELLED) {
      // Restore stock
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity }, status: 'ACTIVE' },
        });
      }
      // Refund points
      if (order.pointsUsed > 0) {
        await tx.pointsLedger.create({
          data: {
            userId: order.userId,
            sourceType: 'order_refund',
            sourceId: order.id,
            points: order.pointsUsed,
            pointCategory: 'order_refund',
          },
        });
      }
    }

    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: updateData,
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        items: { include: { product: { select: { id: true, title: true } } } },
      },
    });

    return updatedOrder;
  });
};

/**
 * After admin status update, issue Stripe refund if applicable.
 */
export const handlePostStatusUpdate = async (order, newStatus) => {
  if (
    (newStatus === ORDER_STATUS.CANCELLED || newStatus === ORDER_STATUS.REFUNDED) &&
    order.paymentMethod === PAYMENT_METHODS.STRIPE &&
    order.stripePaymentIntentId &&
    order.paidAt
  ) {
    await createRefund(order.stripePaymentIntentId);
  }
};
