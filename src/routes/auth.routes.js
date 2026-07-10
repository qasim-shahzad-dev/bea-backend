import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authLimiter } from '../middlewares/rateLimiter.middleware.js';
import {
  requestMagicLinkSchema,
  verifyMagicLinkSchema,
  adminLoginSchema,
} from '../validations/auth.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication APIs
 */

/**
 * @swagger
 * /auth/request-magic-link:
 *   post:
 *     summary: Request a magic login link
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email address
 *     responses:
 *       200:
 *         description: Magic link sent successfully
 *       400:
 *         description: Invalid email format
 */
router.post(
  '/request-magic-link',
  authLimiter,
  validate(requestMagicLinkSchema),
  authController.requestMagicLink
);
/**
 * @swagger
 * /auth/verify-magic-link:
 *   get:
 *     summary: Verify magic link token
 *     tags: [Auth]
 *     parameters:
 *       - in: query
 *         name: token
 *         schema:
 *           type: string
 *           minLength: 32
 *         required: true
 *         description: The unique magic link token sent to user's email
 *     responses:
 *       200:
 *         description: Successfully logged in
 *       400:
 *         description: Invalid or short token format
 *       401:
 *         description: Token expired or invalid
 */
router.get(
  '/verify-magic-link',
  authLimiter,
  validate(verifyMagicLinkSchema),
  authController.verifyMagicLink
);

/**
 * @swagger
 * /auth/admin/login:
 *   post:
 *     summary: Admin login with password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Admin's registered email
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 description: Admin's account password
 *     responses:
 *       200:
 *         description: Admin logged in successfully
 *       400:
 *         description: Invalid input parameters
 *       401:
 *         description: Incorrect email or password
 */
router.post('/admin/login', authLimiter, validate(adminLoginSchema), authController.adminLogin);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Log out user (clear cookie)
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Logged out
 */
router.post('/logout', authController.logout);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current logged-in user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile data
 */
router.get('/me', authenticate, authController.me);

export default router;
