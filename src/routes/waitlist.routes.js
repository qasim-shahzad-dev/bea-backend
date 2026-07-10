import { Router } from 'express';
import * as waitlistController from '../controllers/waitlist.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authLimiter } from '../middlewares/rateLimiter.middleware.js';
import { joinWaitlistSchema } from '../validations/waitlist.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Waitlist
 *   description: Waitlist management
 */

/**
 * @swagger
 * /waitlist/join:
 *   post:
 *     summary: Join the waitlist
 *     tags: [Waitlist]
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
 *                 description: User email address (trimmed, lowercase)
 *               fullName:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 description: User's full name (optional)
 *               age:
 *                 type: integer
 *                 minimum: 16
 *                 maximum: 100
 *                 description: User's age (optional)
 *               referralCode:
 *                 type: string
 *                 description: Referral code of the referrer (optional)
 *               schoolId:
 *                 type: string
 *                 format: uuid
 *                 description: ID of the school (optional)
 *               marketId:
 *                 type: string
 *                 format: uuid
 *                 description: ID of the market (optional)
 *     responses:
 *       201:
 *         description: Joined waitlist successfully
 *       400:
 *         description: Validation error
 */
router.post('/join', authLimiter, validate(joinWaitlistSchema), waitlistController.join);

/**
 * @swagger
 * /waitlist/status:
 *   get:
 *     summary: Get waitlist status for current user
 *     tags: [Waitlist]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized
 */
router.get('/status', authenticate, waitlistController.status);

/**
 * @swagger
 * /waitlist/dashboard:
 *   get:
 *     summary: Get waitlist dashboard for current user
 *     description: Retrieve user status, school, market, referral stats, and active competition details.
 *     tags: [Waitlist]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                         email:
 *                           type: string
 *                         fullName:
 *                           type: string
 *                         role:
 *                           type: string
 *                         waitlistPosition:
 *                           type: integer
 *                         referralCode:
 *                           type: string
 *                         referralLink:
 *                           type: string
 *                         joinedAt:
 *                           type: string
 *                           format: date-time
 *                     school:
 *                       type: object
 *                       nullable: true
 *                     market:
 *                       type: object
 *                       nullable: true
 *                     referrals:
 *                       type: object
 *                       properties:
 *                         directInvites:
 *                           type: integer
 *                     competition:
 *                       type: object
 *                       nullable: true
 */
router.get('/dashboard', authenticate, waitlistController.dashboard);

export default router;