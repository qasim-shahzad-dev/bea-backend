import { Router } from 'express';
import * as leaderboardController from '../controllers/leaderboard.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /leaderboards/me:
 *   get:
 *     summary: Get current user's ranks and points breakdown
 *     tags: [Leaderboards]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized
 */
router.get('/me', leaderboardController.getMeLeaderboard);

/**
 * @swagger
 * /leaderboards/national:
 *   get:
 *     summary: Get national leaderboard
 *     tags: [Leaderboards]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/national', leaderboardController.getNationalLeaderboard);

/**
 * @swagger
 * /leaderboards/market/{id}:
 *   get:
 *     summary: Get market leaderboard
 *     tags: [Leaderboards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the market
 *     responses:
 *       200:
 *         description: Success
 *       400:
 *         description: Invalid market ID format
 *       401:
 *         description: Unauthorized
 */
router.get('/market/:id', leaderboardController.getMarketLeaderboard);

/**
 * @swagger
 * /leaderboards/school/{id}:
 *   get:
 *     summary: Get school leaderboard
 *     tags: [Leaderboards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the school
 *     responses:
 *       200:
 *         description: Success
 *       400:
 *         description: Invalid school ID format
 *       401:
 *         description: Unauthorized
 */
router.get('/school/:id', leaderboardController.getSchoolLeaderboard);

export default router;
