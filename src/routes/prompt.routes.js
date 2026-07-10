import { Router } from 'express';
import * as promptController from '../controllers/prompt.controller.js';
import * as responseController from '../controllers/response.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import {
  listPromptsUserSchema,
} from '../validations/prompt.validation.js';
import {
  submitResponseSchema,
  listResponsesSchema,
  responseIdSchema,
  submitCommentSchema,
  listCommentsSchema,
} from '../validations/response.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Prompts & Responses
 *   description: User engagement mechanics (Answers, Likes, Comments)
 */

// All prompt interaction requires authentication
router.use(authenticate);

/**
 * @swagger
 * /prompts/today:
 *   get:
 *     summary: Fetch today's prompt
 *     tags: [Prompts & Responses]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/today', promptController.getToday);

/**
 * @swagger
 * /prompts/archive:
 *   get:
 *     summary: Fetch past prompts
 *     tags: [Prompts & Responses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized
 */
router.get('/archive', validate(listPromptsUserSchema), promptController.listArchive);

/**
 * @swagger
 * /prompts/{promptId}/response:
 *   post:
 *     summary: Submit a response to a prompt
 *     tags: [Prompts & Responses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: promptId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the prompt
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - responseText
 *             properties:
 *               responseText:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 2000
 *                 description: The user's response text (max 2000 characters)
 *     responses:
 *       201:
 *         description: Response submitted successfully
 *       400:
 *         description: Validation error or invalid prompt ID format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Prompt not found
 */
router.post('/:promptId/response', validate(submitResponseSchema), responseController.submitResponse);

/**
 * @swagger
 * /prompts/{promptId}/responses:
 *   get:
 *     summary: List responses for a prompt
 *     tags: [Prompts & Responses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: promptId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the prompt
 *       - in: query
 *         name: scope
 *         schema:
 *           type: string
 *           enum: [campus, market, national]
 *           default: national
 *         description: The audience scope of responses to list
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search query to filter responses by response text, school name, or market name
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [liked, recent]
 *           default: liked
 *         description: Sort order for listing responses
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of items per page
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
 *                     prompt:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           format: uuid
 *                         title:
 *                           type: string
 *                         description:
 *                           type: string
 *                           nullable: true
 *                         promptDate:
 *                           type: string
 *                           format: date-time
 *                     items:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           promptId:
 *                             type: string
 *                             format: uuid
 *                           userId:
 *                             type: string
 *                             format: uuid
 *                           schoolId:
 *                             type: string
 *                             format: uuid
 *                             nullable: true
 *                           marketId:
 *                             type: string
 *                             format: uuid
 *                             nullable: true
 *                           responseText:
 *                             type: string
 *                           likesCount:
 *                             type: integer
 *                           commentsCount:
 *                             type: integer
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           user:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                                 format: uuid
 *                               fullName:
 *                                 type: string
 *                                 nullable: true
 *                           school:
 *                             type: object
 *                             nullable: true
 *                             properties:
 *                               id:
 *                                 type: string
 *                                 format: uuid
 *                               name:
 *                                 type: string
 *                               imageUrl:
 *                                 type: string
 *                                 nullable: true
 *                               city:
 *                                 type: string
 *                                 nullable: true
 *                               state:
 *                                 type: string
 *                                 nullable: true
 *                           market:
 *                             type: object
 *                             nullable: true
 *                             properties:
 *                               id:
 *                                 type: string
 *                                 format: uuid
 *                               name:
 *                                 type: string
 *                           isLiked:
 *                             type: boolean
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *       400:
 *         description: Invalid parameters or path variable format
 *       401:
 *         description: Unauthorized
 */
router.get('/:promptId/responses', validate(listResponsesSchema), responseController.listResponses);

/**
 * @swagger
 * /prompts/responses/{id}/like:
 *   post:
 *     summary: Like a response
 *     tags: [Prompts & Responses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the response to like
 *     responses:
 *       201:
 *         description: Liked successfully
 *       400:
 *         description: Invalid response ID format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Response not found
 */
router.post('/responses/:id/like', validate(responseIdSchema), responseController.likeResponse);

/**
 * @swagger
 * /prompts/responses/{id}/comment:
 *   post:
 *     summary: Comment on a response
 *     tags: [Prompts & Responses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the response to comment on
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - commentText
 *             properties:
 *               commentText:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 1000
 *                 description: The comment text (max 1000 characters)
 *     responses:
 *       201:
 *         description: Comment added successfully
 *       400:
 *         description: Validation error or invalid response ID format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Response not found
 */
router.post('/responses/:id/comment', validate(submitCommentSchema), responseController.commentOnResponse);

/**
 * @swagger
 * /prompts/responses/{id}/comments:
 *   get:
 *     summary: List comments for a prompt response
 *     tags: [Prompts & Responses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the response
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of items per page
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
 *                     items:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             format: uuid
 *                           commentText:
 *                             type: string
 *                           createdAt:
 *                             type: string
 *                             format: date-time
 *                           user:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                                 format: uuid
 *                               fullName:
 *                                 type: string
 *                                 nullable: true
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 *       400:
 *         description: Invalid parameters or ID format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Response not found
 */
router.get('/responses/:id/comments', validate(listCommentsSchema), responseController.listComments);

export default router;
