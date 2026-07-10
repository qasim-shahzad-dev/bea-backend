import { Router } from 'express';
import * as schoolController from '../controllers/school.controller.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Schools
 *   description: School lookup endpoints
 */

/**
 * @swagger
 * /schools/all:
 *   get:
 *     summary: List all schools without pagination (Public)
 *     description: Retrieve a list of all active schools in the database. Used during registration/waitlist join.
 *     tags: [Schools]
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
router.get('/all', schoolController.listAll);

export default router;
