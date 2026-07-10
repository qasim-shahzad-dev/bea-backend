import { Router } from 'express';
import express from 'express';
import { handleStripeWebhook } from '../controllers/webhook.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Webhooks
 *   description: Stripe webhook endpoint
 */

/**
 * @swagger
 * /webhooks/stripe:
 *   post:
 *     summary: Stripe webhook handler
 *     tags: [Webhooks]
 *     description: |
 *       Receives Stripe webhook events for payment confirmation.
 *       This endpoint uses raw body parsing for signature verification.
 *       Do NOT call this endpoint manually.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Webhook event acknowledged
 *       400:
 *         description: Invalid webhook signature
 */
router.post(
  '/stripe',
  express.raw({ type: 'application/json' }),
  handleStripeWebhook,
);

export default router;
