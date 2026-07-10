import { Router } from 'express';
import * as ambassadorController from '../controllers/ambassador.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authLimiter } from '../middlewares/rateLimiter.middleware.js';
import { authenticate, ambassadorOnly } from '../middlewares/auth.middleware.js';
import {
  validateInviteSchema,
  completeOnboardingSchema,
} from '../validations/ambassador.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Ambassadors
 *   description: Ambassador onboarding and features
 */

/**
 * @swagger
 * /ambassador/onboarding/validate:
 *   get:
 *     summary: Validate an ambassador invite token
 *     tags: [Ambassadors]
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 32
 *         description: The unique ambassador token received in invite email
 *     responses:
 *       200:
 *         description: Invite is valid
 *       400:
 *         description: Token is missing or too short
 *       404:
 *         description: Invalid or expired token
 */
router.get(
  '/onboarding/validate',
  authLimiter,
  validate(validateInviteSchema),
  ambassadorController.validateInvite
);

/**
 * @swagger
 * /ambassador/onboarding/complete:
 *   post:
 *     summary: Complete ambassador onboarding
 *     tags: [Ambassadors]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - fullName
 *               - schoolId
 *               - marketId
 *             properties:
 *               token:
 *                 type: string
 *                 minLength: 32
 *                 description: The unique ambassador token
 *               fullName:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 description: Ambassador's full name
 *               schoolId:
 *                 type: string
 *                 format: uuid
 *                 description: School UUID selected by the ambassador
 *               marketId:
 *                 type: string
 *                 format: uuid
 *                 description: Market UUID selected by the ambassador
 *     responses:
 *       200:
 *         description: Onboarding complete
 *       400:
 *         description: Validation error or invalid inputs
 *       404:
 *         description: Ambassador invite token not found
 */
router.post(
  '/onboarding/complete',
  authLimiter,
  validate(completeOnboardingSchema),
  ambassadorController.completeOnboarding
);

// Protected Ambassador Routes
router.use(authenticate, ambassadorOnly);

/**
 * @swagger
 * /ambassador/dashboard:
 *   get:
 *     summary: Get ambassador dashboard
 *     description: Retrieve user info, school, market, current competition, stats overview, recent activity, leaderboard rank, prizes, calendar events, and rules.
 *     tags: [Ambassadors]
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
 *                     school:
 *                       type: object
 *                     market:
 *                       type: object
 *                     competition:
 *                       type: object
 *                     overview:
 *                       type: object
 *                     recentActivity:
 *                       type: array
 *                     myRank:
 *                       type: integer
 *                     prizes:
 *                       type: array
 *                     calendar:
 *                       type: array
 *                     rulesAndTerms:
 *                       type: object
 */
router.get('/dashboard', ambassadorController.getDashboard);

/**
 * @swagger
 * /ambassador/calendar:
 *   get:
 *     summary: Get ambassador calendar events
 *     description: Retrieve all dynamic and milestone events (onboarding, competition start/end, grace period, daily prompts).
 *     tags: [Ambassadors]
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
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       title:
 *                         type: string
 *                       description:
 *                         type: string
 *                       date:
 *                         type: string
 *                         format: date-time
 *                       type:
 *                         type: string
 */
router.get('/calendar', ambassadorController.getCalendar);

/**
 * @swagger
 * /ambassador/referrals:
 *   get:
 *     summary: Get ambassador referral network
 *     tags: [Ambassadors]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/referrals', ambassadorController.getReferrals);

/**
 * @swagger
 * /ambassador/leaderboard:
 *   get:
 *     summary: Get ambassador leaderboard
 *     tags: [Ambassadors]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/leaderboard', ambassadorController.getLeaderboard);

export default router;
