import * as orderService from '../services/order.service.js';
import { sendSuccess } from '../utils/response.js';
import asyncHandler from '../utils/asyncHandler.js';
import { MESSAGES } from '../constants/index.js';

// ─── User Controllers ────────────────────────────────

export const placeOrder = asyncHandler(async (req, res) => {
  const result = await orderService.placeOrder(req.user.id, req.body);

  // For Stripe orders, include clientSecret so the frontend can confirm payment
  if (result.clientSecret) {
    sendSuccess(res, {
      statusCode: 201,
      message: MESSAGES.ORDER_AWAITING_PAYMENT,
      data: {
        order: result.order,
        clientSecret: result.clientSecret,
      },
    });
  } else {
    sendSuccess(res, {
      statusCode: 201,
      data: result.order,
    });
  }
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const result = await orderService.listUserOrders(req.user.id, req.validated.query);
  sendSuccess(res, { data: result });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getOrder(req.params.id, req.user.id);
  sendSuccess(res, { data: order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(req.params.id, req.user.id, req.body.cancelReason);

  // Issue Stripe refund after transaction completes (non-blocking)
  orderService.refundStripeOrder(order).catch((err) => {
    console.error('[CancelOrder] Stripe refund failed:', err.message);
  });

  sendSuccess(res, { data: order });
});

// ─── Admin Controllers ───────────────────────────────

export const listAllOrders = asyncHandler(async (req, res) => {
  const result = await orderService.listAllOrders(req.validated.query);
  sendSuccess(res, { data: result });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, adminNotes, trackingNumber } = req.body;
  const order = await orderService.updateOrderStatus(req.params.id, status, adminNotes, trackingNumber);

  // Issue Stripe refund if order was cancelled/refunded (non-blocking)
  orderService.handlePostStatusUpdate(order, status).catch((err) => {
    console.error('[UpdateOrderStatus] Stripe refund failed:', err.message);
  });

  sendSuccess(res, { data: order });
});
