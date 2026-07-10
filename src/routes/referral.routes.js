import { Router } from 'express';
import * as referralController from '../controllers/referral.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { trackSignupSchema } from '../validations/referral.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Referrals
 *   description: Referral stats, tree, and links for users
 */

/**
 * @swagger
 * /referrals/my-link:
 *   get:
 *     summary: Get current user's referral code and full link
 *     tags: [Referrals]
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
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: object
 *                   properties:
 *                     referralLink:
 *                       type: string
 *                       example: https://datebea.com/link/ppy8jsca
 *                     referralCode:
 *                       type: string
 *                       example: ppy8jsca
 */
router.get('/my-link', authenticate, referralController.getMyLink);

/**
 * @swagger
 * /referrals/my-stats:
 *   get:
 *     summary: Get current user's referral statistics
 *     tags: [Referrals]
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
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: object
 *                   properties:
 *                     directInvites:
 *                       type: integer
 *                       example: 10
 *                     totalReferralNetwork:
 *                       type: integer
 *                       example: 25
 */
router.get('/my-stats', authenticate, referralController.getMyStats);

/**
 * @swagger
 * /referrals/tree:
 *   get:
 *     summary: Get current user's downstream referral tree (hierarchical network)
 *     tags: [Referrals]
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
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     fullName:
 *                       type: string
 *                     children:
 *                       type: array
 *                       items:
 *                         type: object
 */
router.get('/tree', authenticate, referralController.getTree);

/**
 * @swagger
 * /referrals/track-signup:
 *   post:
 *     summary: Validate a referral code and get referrer details
 *     tags: [Referrals]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - referralCode
 *             properties:
 *               referralCode:
 *                 type: string
 *                 example: AMBYCODE
 *     responses:
 *       200:
 *         description: Code is valid
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 data:
 *                   type: object
 *                   properties:
 *                     valid:
 *                       type: boolean
 *                     referrerName:
 *                       type: string
 */
router.post('/track-signup', validate(trackSignupSchema), referralController.trackSignup);

export default router;
