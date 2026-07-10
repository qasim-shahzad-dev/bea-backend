import { Router } from 'express';
import * as rewardController from '../controllers/reward.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { rewardIdSchema } from '../validations/reward.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Rewards
 *   description: Rewards and Prizes APIs
 */

router.use(authenticate);

/**
 * @swagger
 * /rewards:
 *   get:
 *     summary: List available rewards and unlock status
 *     tags: [Rewards]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/', rewardController.listRewards);

/**
 * @swagger
 * /rewards/my-progress:
 *   get:
 *     summary: Get current user's progress towards rewards (points, invites, ranks, unlock progress)
 *     description: Retrieve user totals for points/invites/ranks, plus progress details (percentages and unlock statuses) for all active rewards.
 *     tags: [Rewards]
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
 *                     totalPoints:
 *                       type: integer
 *                     totalInvites:
 *                       type: integer
 *                     ranks:
 *                       type: object
 *                       properties:
 *                         nationalRank:
 *                           type: integer
 *                         schoolRank:
 *                           type: integer
 *                         marketRank:
 *                           type: integer
 *                     rewardsProgress:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           rewardId:
 *                             type: string
 *                           title:
 *                             type: string
 *                           description:
 *                             type: string
 *                           unlockStatus:
 *                             type: string
 *                             enum: [LOCKED, UNLOCKED, REQUESTED, APPROVED, REJECTED, REDEEMED, EXPIRED]
 *                           progress:
 *                             type: object
 */
router.get('/my-progress', rewardController.myProgress);

/**
 * @swagger
 * /rewards/{id}/redeem:
 *   post:
 *     summary: Request to redeem a reward
 *     tags: [Rewards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the reward to redeem
 *     responses:
 *       201:
 *         description: Redemption requested successfully
 *       400:
 *         description: Invalid reward ID (must be UUID)
 *       401:
 *         description: Unauthorized
 */
router.post('/:id/redeem', validate(rewardIdSchema), rewardController.redeemReward);

export default router;
