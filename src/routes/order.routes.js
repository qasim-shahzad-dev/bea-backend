import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import {
  placeOrderSchema,
  cancelOrderSchema,
  orderIdSchema,
  listOrdersQuerySchema,
} from '../validations/order.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management APIs
 */

router.use(authenticate);

// ─── User Endpoints ──────────────────────────────────

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Place a new order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - items
 *             example:
 *               items:
 *                 - productId: "ebc11fe2-7ab1-4486-84fa-420fa0bd167f"
 *                   quantity: 1
 *               paymentMethod: "stripe"
 *               shippingName: "Backend Tester"
 *               shippingLine1: "123 API Ave"
 *               shippingCity: "Dev Town"
 *               shippingState: "TX"
 *               shippingZip: "75001"
 *               notes: "Please deliver carefully."
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - productId
 *                     - quantity
 *                   properties:
 *                     productId:
 *                       type: string
 *                       format: uuid
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *               paymentMethod:
 *                 type: string
 *                 enum: [points, stripe]
 *                 default: points
 *                 description: Use "points" for points-based payment, "stripe" for card payment
 *               shippingName:
 *                 type: string
 *               shippingLine1:
 *                 type: string
 *               shippingLine2:
 *                 type: string
 *               shippingCity:
 *                 type: string
 *               shippingState:
 *                 type: string
 *               shippingZip:
 *                 type: string
 *               shippingPhone:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Order placed. For Stripe orders, includes clientSecret to confirm payment on frontend.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *             example:
 *               success: true
 *               data:
 *                 order:
 *                   id: "c3a20ae3-45bd-48ad-bf15-ba3a41d75fbd"
 *                   orderNumber: "ORD-1A2B3C"
 *                   status: "PENDING"
 *                   total: 15.99
 *                   stripePaymentIntentId: "pi_3PjXyzI9huLbqMzu0A1b2c3d"
 *                 clientSecret: "pi_3PjXyzI9huLbqMzu0A1b2c3d_secret_abc123"
 *       400:
 *         description: Validation error, insufficient stock, or insufficient points
 */
router.post('/', validate(placeOrderSchema), orderController.placeOrder);

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: List my orders (paginated)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED, REFUNDED]
 *     responses:
 *       200:
 *         description: Paginated list of user's orders
 */
router.get('/', validate(listOrdersQuerySchema), orderController.listMyOrders);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get order details
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Order details with items
 *       404:
 *         description: Order not found
 */
router.get('/:id', validate(orderIdSchema), orderController.getOrder);

/**
 * @swagger
 * /orders/{id}/cancel:
 *   post:
 *     summary: Cancel an order (only if PENDING or CONFIRMED)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - cancelReason
 *             properties:
 *               cancelReason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Order cancelled, points refunded
 *       400:
 *         description: Order cannot be cancelled in current status
 */
router.post('/:id/cancel', validate(cancelOrderSchema), orderController.cancelOrder);

export default router;
