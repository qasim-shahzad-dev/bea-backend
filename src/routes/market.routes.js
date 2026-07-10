import { Router } from 'express';
import * as marketController from '../controllers/market.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Markets
 *   description: Market lookup endpoints
 */

/**
 * @swagger
 * /markets/all:
 *   get:
 *     summary: List all markets without pagination (Public)
 *     description: Retrieve a list of all active markets in the database. Used during registration/waitlist join.
 *     tags: [Markets]
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
router.get('/all', marketController.listAll);

export default router;
