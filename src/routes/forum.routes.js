import { Router } from 'express';
import * as forumController from '../controllers/forum.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import {
  createPostSchema,
  listPostsSchema,
  postIdSchema,
  createCommentSchema,
} from '../validations/forum.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Forum
 *   description: Community Forum APIs
 */

router.use(authenticate);

/**
 * @swagger
 * /forum/posts:
 *   get:
 *     summary: List forum posts with filters and pagination
 *     tags: [Forum]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: scope
 *         schema:
 *           type: string
 *           enum: [CAMPUS, MARKET, NATIONAL]
 *         description: Filter posts by audience scope
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search query to filter posts by content or title
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [recent, popular]
 *         description: Sort order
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
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized
 */
router.get('/posts', validate(listPostsSchema), forumController.listPosts);

/**
 * @swagger
 * /forum/posts:
 *   post:
 *     summary: Create a forum post
 *     tags: [Forum]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - body
 *               - scope
 *             properties:
 *               title:
 *                 type: string
 *                 description: Optional title of the post
 *               body:
 *                 type: string
 *                 minLength: 1
 *                 description: Main text content of the post
 *               scope:
 *                 type: string
 *                 enum: [CAMPUS, MARKET, NATIONAL]
 *                 description: Visibility scope of the post
 *     responses:
 *       201:
 *         description: Post created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.post('/posts', validate(createPostSchema), forumController.createPost);

/**
 * @swagger
 * /forum/posts/{id}:
 *   get:
 *     summary: Get a single forum post with comments
 *     tags: [Forum]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the forum post
 *     responses:
 *       200:
 *         description: Success
 *       400:
 *         description: Invalid post ID format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Post not found
 */
router.get('/posts/:id', validate(postIdSchema), forumController.getPost);

/**
 * @swagger
 * /forum/posts/{id}/like:
 *   post:
 *     summary: Like a forum post
 *     tags: [Forum]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the forum post
 *     responses:
 *       201:
 *         description: Post liked successfully
 *       400:
 *         description: Invalid post ID format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Post not found
 */
router.post('/posts/:id/like', validate(postIdSchema), forumController.likePost);

/**
 * @swagger
 * /forum/posts/{id}/comments:
 *   post:
 *     summary: Comment on a forum post
 *     tags: [Forum]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the forum post to comment on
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
 *                 description: Text content of the comment
 *     responses:
 *       201:
 *         description: Comment added successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Post not found
 */
router.post('/posts/:id/comments', validate(createCommentSchema), forumController.commentOnPost);

export default router;
