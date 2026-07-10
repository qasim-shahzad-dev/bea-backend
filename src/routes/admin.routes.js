import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import * as marketController from '../controllers/market.controller.js';
import * as schoolController from '../controllers/school.controller.js';
import * as competitionController from '../controllers/competition.controller.js';
import * as promptController from '../controllers/prompt.controller.js';
import * as forumController from '../controllers/forum.controller.js';
import * as rewardController from '../controllers/reward.controller.js';
import * as adminUserController from '../controllers/adminUser.controller.js';
import * as pointRuleController from '../controllers/pointRule.controller.js';
import * as messageController from '../controllers/message.controller.js';
import * as analyticsController from '../controllers/analytics.controller.js';
import * as productController from '../controllers/product.controller.js';
import * as orderController from '../controllers/order.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate, adminOnly } from '../middlewares/auth.middleware.js';
import { upload, parseProductFormData, parseCategoryFormData } from '../middlewares/upload.middleware.js';
import { inviteLimiter } from '../middlewares/rateLimiter.middleware.js';
import {
  inviteAmbassadorSchema,
  listInvitesSchema,
  inviteIdSchema,
  listPointsLedgerSchema,
  adjustPointsSchema,
} from '../validations/admin.validation.js';
import {
  createMarketSchema,
  updateMarketSchema,
  listMarketsSchema,
  marketIdSchema,
} from '../validations/market.validation.js';
import {
  createSchoolSchema,
  updateSchoolSchema,
  listSchoolsSchema,
  schoolIdSchema,
} from '../validations/school.validation.js';
import {
  createCompetitionSchema,
  updateCompetitionSchema,
  listCompetitionsSchema,
  competitionIdSchema,
  extendCompetitionSchema,
} from '../validations/competition.validation.js';
import {
  createPromptSchema,
  updatePromptSchema,
  listPromptsAdminSchema,
  promptIdSchema,
  listResponsesAdminSchema,
} from '../validations/prompt.validation.js';
import {
  createRewardSchema,
  updateRewardSchema,
  updateRedemptionStatusSchema,
} from '../validations/reward.validation.js';
import {
  sendMessageSchema,
  listMessagesSchema,
} from '../validations/message.validation.js';
import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  createCategorySchema,
  updateCategorySchema,
  listProductsAdminQuerySchema,
  listCategoriesAdminQuerySchema,
} from '../validations/product.validation.js';
import {
  listOrdersQuerySchema,
  updateOrderStatusSchema,
} from '../validations/order.validation.js';

const router = Router();

router.use(authenticate, adminOnly);

// Ambassador Invitation Management
/**
 * @swagger
 * /admin/ambassadors/invite:
 *   post:
 *     summary: Send an ambassador invite to an email
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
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
 *     responses:
 *       201:
 *         description: Invite sent successfully
 *       409:
 *         description: Invite already exists or user is already an ambassador
 */
router.post(
  '/ambassadors/invite',
  inviteLimiter,
  validate(inviteAmbassadorSchema),
  adminController.inviteAmbassador
);

/**
 * @swagger
 * /admin/ambassadors/invites:
 *   get:
 *     summary: List all ambassador invites
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, ACCEPTED, EXPIRED, REVOKED]
 *         description: Filter invites by status
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/ambassadors/invites', validate(listInvitesSchema), adminController.listInvites);

/**
 * @swagger
 * /admin/ambassadors/invites/{id}:
 *   delete:
 *     summary: Revoke an ambassador invite
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The UUID of the invite to revoke
 *     responses:
 *       200:
 *         description: Invite revoked
 *       400:
 *         description: Invalid invite ID format
 *       404:
 *         description: Invite not found
 *       409:
 *         description: Invite already accepted
 */
router.delete('/ambassadors/invites/:id', validate(inviteIdSchema), adminController.revokeInvite);

/**
 * @swagger
 * /admin/ambassadors:
 *   get:
 *     summary: List onboarded ambassadors
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/ambassadors', adminController.listAmbassadors);

/**
 * @swagger
 * /admin/ambassadors/{id}:
 *   delete:
 *     summary: Remove ambassador status (reverts user to NORMAL_USER)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The UUID of the user to remove from ambassador role
 *     responses:
 *       200:
 *         description: Ambassador status removed
 *       400:
 *         description: Invalid user ID format
 *       404:
 *         description: Ambassador not found
 */
router.delete('/ambassadors/:id', adminController.removeAmbassador);

/**
 * @swagger
 * /admin/ambassadors/{id}/referral-tree:
 *   get:
 *     summary: View referral tree of an ambassador (Admin)
 *     description: Retrieve the full downstream referral tree for a specific ambassador.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Ambassador user ID
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
router.get('/ambassadors/:id/referral-tree', validate(inviteIdSchema), adminController.getAmbassadorReferralTree);

/**
 * @swagger
 * /admin/markets:
 *   post:
 *     summary: Create a new market
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Name of the market
 *               city:
 *                 type: string
 *                 description: Optional city name
 *               state:
 *                 type: string
 *                 description: Optional state name
 *               country:
 *                 type: string
 *                 description: Optional country name
 *               unlockTarget:
 *                 type: integer
 *                 minimum: 0
 *                 description: Optional signup target for unlocking the market
 *     responses:
 *       201:
 *         description: Market created
 *       400:
 *         description: Validation error
 */
router.post('/markets', validate(createMarketSchema), marketController.create);

/**
 * @swagger
 * /admin/markets:
 *   get:
 *     summary: List all markets
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, INACTIVE]
 *           default: ACTIVE
 *         description: Filter markets by active/inactive status
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search query to filter markets by name/city/state/country
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized
 */
router.get('/markets', validate(listMarketsSchema), marketController.list);

/**
 * @swagger
 * /admin/markets/all:
 *   get:
 *     summary: Get all markets (non-paginated) for dropdowns
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized
 */
router.get('/markets/all', marketController.listAll);

/**
 * @swagger
 * /admin/markets/{id}:
 *   get:
 *     summary: Get a single market
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Market UUID
 *     responses:
 *       200:
 *         description: Success
 *       400:
 *         description: Invalid market ID format
 *       404:
 *         description: Market not found
 */
router.get('/markets/:id', validate(marketIdSchema), marketController.getById);

/**
 * @swagger
 * /admin/markets/{id}:
 *   put:
 *     summary: Update a market
 *     tags: [Admin]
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
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               city:
 *                 type: string
 *               state:
 *                 type: string
 *               country:
 *                 type: string
 *               unlockTarget:
 *                 type: integer
 *                 minimum: 0
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE]
 *     responses:
 *       200:
 *         description: Market updated
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: Market not found
 */
router.put('/markets/:id', validate(updateMarketSchema), marketController.update);

/**
 * @swagger
 * /admin/markets/{id}:
 *   delete:
 *     summary: Soft delete a market
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the market to delete
 *     responses:
 *       200:
 *         description: Market deleted
 *       400:
 *         description: Invalid market ID format
 *       404:
 *         description: Market not found
 */
router.delete('/markets/:id', validate(marketIdSchema), marketController.deleteById);

/**
 * @swagger
 * /admin/schools:
 *   post:
 *     summary: Create a new school
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Name of the school
 *               city:
 *                 type: string
 *               state:
 *                 type: string
 *               marketId:
 *                 type: string
 *                 format: uuid
 *                 description: Optional market UUID school belongs to
 *               imageUrl:
 *                 type: string
 *                 format: url
 *                 description: Optional image URL for school logo/banner
 *     responses:
 *       201:
 *         description: School created successfully
 *       400:
 *         description: Validation error
 */
router.post('/schools', validate(createSchoolSchema), schoolController.create);

/**
 * @swagger
 * /admin/schools:
 *   get:
 *     summary: List all schools with filters and pagination
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, INACTIVE]
 *           default: ACTIVE
 *       - in: query
 *         name: marketId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter schools by market UUID
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search query to filter schools by name/city/state
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *     responses:
 *       200:
 *         description: Success
 *       400:
 *         description: Invalid query parameters
 */
router.get('/schools', validate(listSchoolsSchema), schoolController.list);

/**
 * @swagger
 * /admin/schools/all:
 *   get:
 *     summary: Get all schools (non-paginated) for dropdowns
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, INACTIVE]
 *         description: Optional filter by school status
 *       - in: query
 *         name: marketId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Optional filter by market UUID
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized
 */
router.get('/schools/all', schoolController.listAll);

/**
 * @swagger
 * /admin/schools/{id}:
 *   get:
 *     summary: Get a single school
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: School UUID
 *     responses:
 *       200:
 *         description: Success
 *       400:
 *         description: Invalid school ID format
 *       404:
 *         description: School not found
 */
router.get('/schools/:id', validate(schoolIdSchema), schoolController.getById);

/**
 * @swagger
 * /admin/schools/{id}:
 *   put:
 *     summary: Update a school
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: School UUID to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               city:
 *                 type: string
 *               state:
 *                 type: string
 *               marketId:
 *                 type: string
 *                 format: uuid
 *               imageUrl:
 *                 type: string
 *                 format: url
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE]
 *     responses:
 *       200:
 *         description: School updated successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: School not found
 */
router.put('/schools/:id', validate(updateSchoolSchema), schoolController.update);

/**
 * @swagger
 * /admin/schools/{id}:
 *   delete:
 *     summary: Soft delete a school
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: School UUID to delete
 *     responses:
 *       200:
 *         description: School deleted successfully
 *       400:
 *         description: Invalid school ID format
 *       404:
 *         description: School not found
 */
router.delete('/schools/:id', validate(schoolIdSchema), schoolController.deleteById);

/**
 * @swagger
 * /admin/competitions:
 *   post:
 *     summary: Create a new competition
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - startDate
 *               - endDate
 *             properties:
 *               title:
 *                 type: string
 *                 description: Title of the competition
 *               description:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               gracePeriodEndDate:
 *                 type: string
 *                 format: date-time
 *               status:
 *                 type: string
 *                 enum: [UPCOMING, ACTIVE, PAUSED, COMPLETED]
 *     responses:
 *       201:
 *         description: Competition created successfully
 *       400:
 *         description: Validation error
 */
router.post('/competitions', validate(createCompetitionSchema), competitionController.create);

/**
 * @swagger
 * /admin/competitions:
 *   get:
 *     summary: List all competitions
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [UPCOMING, ACTIVE, PAUSED, COMPLETED]
 *         description: Filter by competition status
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/competitions', validate(listCompetitionsSchema), competitionController.list);

/**
 * @swagger
 * /admin/competitions/all:
 *   get:
 *     summary: Get all competitions (non-paginated) for dropdowns
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [UPCOMING, ACTIVE, PAUSED, COMPLETED, ARCHIVED]
 *         description: Optional filter by competition status
 *     responses:
 *       200:
 *         description: Success
 *       401:
 *         description: Unauthorized
 */
router.get('/competitions/all', competitionController.listAll);

/**
 * @swagger
 * /admin/competitions/{id}:
 *   put:
 *     summary: Update a competition
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the competition
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               gracePeriodEndDate:
 *                 type: string
 *                 format: date-time
 *               status:
 *                 type: string
 *                 enum: [UPCOMING, ACTIVE, PAUSED, COMPLETED]
 *               isExtended:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Competition updated successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: Competition not found
 */
router.put('/competitions/:id', validate(updateCompetitionSchema), competitionController.update);

/**
 * @swagger
 * /admin/competitions/{id}:
 *   get:
 *     summary: Get details of a single competition (Admin)
 *     description: Retrieve details for a specific competition by ID.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The competition UUID
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       404:
 *         description: Competition not found
 */
router.get('/competitions/:id', validate(competitionIdSchema), competitionController.getById);

/**
 * @swagger
 * /admin/competitions/{id}:
 *   delete:
 *     summary: Soft-delete/Archive a competition (Admin)
 *     description: Archive an inactive competition by setting status to ARCHIVED. Active or Grace Period competitions cannot be deleted.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The competition UUID to delete
 *     responses:
 *       200:
 *         description: Competition deleted successfully
 *       400:
 *         description: Cannot delete active or grace period competition
 *       404:
 *         description: Competition not found
 */
router.delete('/competitions/:id', validate(competitionIdSchema), competitionController.deleteById);

/**
 * @swagger
 * /admin/competitions/{id}/extend:
 *   post:
 *     summary: Extend a competition's end date
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the competition to extend
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - newEndDate
 *             properties:
 *               newEndDate:
 *                 type: string
 *                 format: date-time
 *                 description: The new date-time when the competition should end
 *               gracePeriodEndDate:
 *                 type: string
 *                 format: date-time
 *                 description: Optional new grace period end date-time
 *     responses:
 *       200:
 *         description: Competition extended successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: Competition not found
 */
router.post('/competitions/:id/extend', validate(extendCompetitionSchema), competitionController.extend);

/**
 * @swagger
 * /admin/prompts:
 *   post:
 *     summary: Create a prompt for an active competition
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - promptDate
 *             properties:
 *               title:
 *                 type: string
 *                 description: Title/Question of the daily prompt
 *               description:
 *                 type: string
 *               promptDate:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Prompt created successfully
 *       400:
 *         description: Validation error
 */
router.post('/prompts', validate(createPromptSchema), promptController.create);

/**
 * @swagger
 * /admin/prompts:
 *   get:
 *     summary: List all prompts with filters and pagination
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: competitionId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter prompts by competition ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, INACTIVE]
 *         description: Filter prompts by active/inactive status
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/prompts', validate(listPromptsAdminSchema), promptController.listAdmin);

/**
 * @swagger
 * /admin/prompts/{id}:
 *   put:
 *     summary: Update a prompt
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               promptDate:
 *                 type: string
 *                 format: date-time
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE]
 *     responses:
 *       200:
 *         description: Prompt updated successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: Prompt not found
 */
router.put('/prompts/:id', validate(updatePromptSchema), promptController.update);

/**
 * @swagger
 * /admin/prompts/{id}/calculate-winners:
 *   post:
 *     summary: Calculate and award points for daily prompt winners
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the prompt to calculate winners for
 *     responses:
 *       200:
 *         description: Winners calculated and points awarded successfully
 *       400:
 *         description: Validation error or invalid prompt ID format
 *       404:
 *         description: Prompt not found
 *       409:
 *         description: Winners already calculated for this prompt
 */
router.post('/prompts/:id/calculate-winners', validate(promptIdSchema), promptController.calculateWinners);

/**
 * @swagger
 * /admin/prompts/{id}/responses:
 *   get:
 *     summary: View prompt responses (Admin)
 *     description: Retrieve paginated responses for a specific prompt, filterable by school or market.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Prompt ID
 *       - in: query
 *         name: schoolId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by School ID
 *       - in: query
 *         name: marketId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by Market ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
router.get('/prompts/:id/responses', validate(listResponsesAdminSchema), promptController.listResponsesAdmin);

// Forum Moderation
/**
 * @swagger
 * /admin/forum/posts/{id}/pin:
 *   post:
 *     summary: Pin or unpin a forum post
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The unique UUID of the forum post to pin/unpin
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isPinned
 *             properties:
 *               isPinned:
 *                 type: boolean
 *                 description: Set to true to pin, false to unpin
 *     responses:
 *       200:
 *         description: Pin status updated successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: Post not found
 */
router.post('/forum/posts/:id/pin', forumController.pinPost);

/**
 * @swagger
 * /admin/forum/posts/{id}:
 *   delete:
 *     summary: Soft delete a forum post
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Forum post UUID to delete
 *     responses:
 *       200:
 *         description: Post deleted successfully
 *       400:
 *         description: Invalid post ID format
 *       404:
 *         description: Post not found
 */
router.delete('/forum/posts/:id', forumController.deletePost);

/**
 * @swagger
 * /admin/forum/comments/{id}:
 *   delete:
 *     summary: Soft delete a forum comment
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Forum comment UUID to delete
 *     responses:
 *       200:
 *         description: Comment deleted successfully
 *       400:
 *         description: Invalid comment ID format
 *       404:
 *         description: Comment not found
 */
router.delete('/forum/comments/:id', forumController.deleteComment);

// Rewards Management
/**
 * @swagger
 * /admin/rewards:
 *   post:
 *     summary: Create a new reward/prize
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - rewardType
 *               - unlockType
 *             properties:
 *               title:
 *                 type: string
 *                 description: Title of the reward
 *               description:
 *                 type: string
 *               rewardType:
 *                 type: string
 *                 description: Type of reward (e.g., physical, digital)
 *               unlockType:
 *                 type: string
 *                 description: How it is unlocked (e.g., points, invites, rank)
 *               requiredPoints:
 *                 type: integer
 *                 minimum: 0
 *               requiredInvites:
 *                 type: integer
 *                 minimum: 0
 *               requiredRank:
 *                 type: integer
 *                 minimum: 1
 *               quantity:
 *                 type: integer
 *                 minimum: 0
 *     responses:
 *       201:
 *         description: Reward created successfully
 *       400:
 *         description: Validation error
 */
router.post('/rewards', validate(createRewardSchema), rewardController.create);

/**
 * @swagger
 * /admin/rewards:
 *   get:
 *     summary: List all rewards
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/rewards', rewardController.listAdmin);

/**
 * @swagger
 * /admin/rewards/{id}:
 *   put:
 *     summary: Update a reward
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Reward UUID to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               rewardType:
 *                 type: string
 *               unlockType:
 *                 type: string
 *               requiredPoints:
 *                 type: integer
 *                 minimum: 0
 *               requiredInvites:
 *                 type: integer
 *                 minimum: 0
 *               requiredRank:
 *                 type: integer
 *                 minimum: 1
 *               quantity:
 *                 type: integer
 *                 minimum: 0
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE]
 *     responses:
 *       200:
 *         description: Reward updated successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: Reward not found
 */
router.put('/rewards/:id', validate(updateRewardSchema), rewardController.update);

/**
 * @swagger
 * /admin/rewards/redemptions:
 *   get:
 *     summary: List all redemption requests
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [REQUESTED, APPROVED, REJECTED, REDEEMED, EXPIRED]
 *         description: Filter redemption requests by status
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/rewards/redemptions', rewardController.listRedemptions);

/**
 * @swagger
 * /admin/rewards/redemptions/{id}/status:
 *   post:
 *     summary: Update a redemption request status
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Redemption request UUID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [APPROVED, REJECTED, REDEEMED]
 *     responses:
 *       200:
 *         description: Status updated successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: Redemption request not found
 */
router.post('/rewards/redemptions/:id/status', validate(updateRedemptionStatusSchema), rewardController.updateRedemptionStatus);

// Admin Users CRUD
/**
 * @swagger
 * /admin/users:
 *   get:
 *     summary: List all users with filters and pagination
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [NORMAL_USER, AMBASSADOR, ADMIN]
 *         description: Filter by user role
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, INACTIVE]
 *         description: Filter by user status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by email or full name
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Results per page
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/users', adminUserController.listUsers);

/**
 * @swagger
 * /admin/users/{id}:
 *   get:
 *     summary: Get user details
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User UUID to fetch
 *     responses:
 *       200:
 *         description: Success
 *       400:
 *         description: Invalid user ID format
 *       404:
 *         description: User not found
 */
router.get('/users/:id', adminUserController.getUserById);

/**
 * @swagger
 * /admin/users/{id}/status:
 *   put:
 *     summary: Update user status or role
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: User UUID to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE]
 *               role:
 *                 type: string
 *                 enum: [NORMAL_USER, AMBASSADOR, ADMIN]
 *     responses:
 *       200:
 *         description: User updated successfully
 *       400:
 *         description: Validation error or invalid ID format
 *       404:
 *         description: User not found
 */
router.put('/users/:id/status', adminUserController.updateStatus);

// Point Rules CRUD
/**
 * @swagger
 * /admin/point-rules:
 *   get:
 *     summary: List all point rules
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/point-rules', pointRuleController.listPointRules);

/**
 * @swagger
 * /admin/point-rules/{action}:
 *   put:
 *     summary: Update points for a specific action
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: action
 *         required: true
 *         schema:
 *           type: string
 *         description: The action name (e.g., REFERRAL_SIGNUP, DAILY_PROMPT_RESPONSE)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - points
 *             properties:
 *               points:
 *                 type: integer
 *                 minimum: 0
 *                 description: The number of points awarded for the action
 *     responses:
 *       200:
 *         description: Point rule updated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Action rule not found
 */
router.put('/point-rules/:action', pointRuleController.updatePointRule);

/**
 * @swagger
 * /admin/point-rules/ledger:
 *   get:
 *     summary: View points ledger entries
 *     description: Retrieve paginated points ledger entries with search and filters by user, competition, category, or scope.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by user ID
 *       - in: query
 *         name: competitionId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by competition ID
 *       - in: query
 *         name: pointCategory
 *         schema:
 *           type: string
 *         description: Filter by point category (e.g. invite, prompt, like, comment, winner_bonus, admin_adjustment)
 *       - in: query
 *         name: scope
 *         schema:
 *           type: string
 *         description: Filter by scope (e.g. campus, market, national)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
router.get('/point-rules/ledger', validate(listPointsLedgerSchema), pointRuleController.listPointsLedger);

/**
 * @swagger
 * /admin/point-rules/adjust:
 *   post:
 *     summary: Manually adjust points for a user
 *     description: Adjust (award or deduct) points for a specific user.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - points
 *             properties:
 *               userId:
 *                 type: string
 *                 format: uuid
 *                 description: User ID to adjust points for
 *               points:
 *                 type: integer
 *                 description: Points to add (positive) or subtract (negative)
 *               pointCategory:
 *                 type: string
 *                 default: admin_adjustment
 *               scope:
 *                 type: string
 *                 enum: [campus, market, national]
 *                 default: national
 *               competitionId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Points adjusted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 */
router.post('/point-rules/adjust', validate(adjustPointsSchema), pointRuleController.adjustPoints);

// Admin Messaging
/**
 * @swagger
 * /admin/messages/send:
 *   post:
 *     summary: Send a message to a target audience
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - body
 *               - targetType
 *               - deliveryChannel
 *             properties:
 *               title:
 *                 type: string
 *                 description: Title of the message
 *               body:
 *                 type: string
 *                 description: Content of the message
 *               targetType:
 *                 type: string
 *                 enum: [all, ambassadors, school, market]
 *                 description: Target audience segment
 *               targetId:
 *                 type: string
 *                 format: uuid
 *                 description: Required when targetType is school or market
 *               deliveryChannel:
 *                 type: string
 *                 enum: [forum, email, both]
 *                 description: Method of message delivery
 *     responses:
 *       201:
 *         description: Message sent successfully
 *       400:
 *         description: Validation error
 */
router.post('/messages/send', validate(sendMessageSchema), messageController.sendMessage);

/**
 * @swagger
 * /admin/messages:
 *   get:
 *     summary: List all sent admin messages
 *     tags: [Admin]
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
 *         description: Number of messages per page
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/messages', validate(listMessagesSchema), messageController.listMessages);

// Admin Analytics
/**
 * @swagger
 * /admin/analytics:
 *   get:
 *     summary: Get admin dashboard analytics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/analytics', analyticsController.getDashboard);

/**
 * @swagger
 * /admin/referrals:
 *   get:
 *     summary: List all referrals for fraud audit
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/referrals', adminController.listReferrals);

/**
 * @swagger
 * /admin/export/{type}:
 *   get:
 *     summary: Export system data as CSV (Admin)
 *     description: Export database tables (users, ambassadors, referrals, points, rewards) in CSV format.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [users, ambassadors, referrals, points, rewards]
 *         description: The type of data to export
 *     responses:
 *       200:
 *         description: A CSV file download
 *         headers:
 *           Content-Disposition:
 *             schema:
 *               type: string
 *               example: attachment; filename=export_users_2026-07-08.csv
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 */
router.get('/export/:type', adminController.exportData);

/**
 * @swagger
 * /admin/leaderboards:
 *   get:
 *     summary: Get combined leaderboards for admin view
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/leaderboards', adminController.getLeaderboards);

/**
 * @swagger
 * /admin/products:
 *   get:
 *     summary: List all products (Admin)
 *     description: Retrieve all products in the catalog (including drafts and out-of-stock items) with full search and status filters.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [DRAFT, ACTIVE, OUT_OF_STOCK, ARCHIVED]
 *       - in: query
 *         name: featured
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Paginated product list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *             example:
 *               success: true
 *               data:
 *                 items:
 *                   - id: "ebc11fe2-7ab1-4486-84fa-420fa0bd167f"
 *                     title: "Custom Hoodie"
 *                     price: 29.99
 *                     status: "ACTIVE"
 *                 pagination:
 *                   total: 1
 *                   page: 1
 *                   limit: 20
 *                   totalPages: 1
 */
router.get('/products', validate(listProductsAdminQuerySchema), productController.listProductsAdmin);

/**
 * @swagger
 * /admin/products:
 *   post:
 *     summary: Create a new product (Admin)
 *     description: Create a product in the catalog. Supports direct binary image file upload.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - price
 *             properties:
 *               categoryId:
 *                 type: string
 *                 format: uuid
 *                 description: The category ID the product belongs to (optional/nullable)
 *               title:
 *                 type: string
 *                 description: Title of the product
 *                 example: Bea Classic T-Shirt
 *               slug:
 *                 type: string
 *                 description: Unique URL-friendly slug. Auto-generated from title if blank.
 *                 example: bea-classic-t-shirt
 *               description:
 *                 type: string
 *                 description: Detailed description of the product
 *                 example: Premium heavyweight 100% cotton tee.
 *               price:
 *                 type: number
 *                 description: Price in USD
 *                 example: 29.99
 *               priceInPoints:
 *                 type: integer
 *                 description: Optional price in reward points
 *                 example: 300
 *               compareAtPrice:
 *                 type: number
 *                 description: Optional original price for markdown/discount comparison
 *                 example: 39.99
 *               status:
 *                 type: string
 *                 enum: [DRAFT, ACTIVE, OUT_OF_STOCK, ARCHIVED]
 *                 description: Product status
 *                 default: DRAFT
 *               stock:
 *                 type: integer
 *                 description: Initial inventory quantity
 *                 default: 0
 *                 example: 100
 *               maxPerUser:
 *                 type: integer
 *                 description: Purchase limit per user
 *                 example: 5
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Product image file to upload directly to Cloudinary
 *               imageUrl:
 *                 type: string
 *                 description: Optional direct image URL fallback (used if no file uploaded)
 *                 example: https://res.cloudinary.com/droprfliu/image/upload/v1783370113/products/shirt.jpg
 *               isFeatured:
 *                 type: boolean
 *                 description: Whether to show this product on frontpage
 *                 default: false
 *               metadata:
 *                 type: string
 *                 description: Stringified JSON object containing customizable variations (e.g. colors, sizes)
 *                 example: '{"options": {"color": ["Red", "Black"], "size": ["S", "M", "L"]}}'
 *     responses:
 *       201:
 *         description: Product created successfully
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
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     categoryId:
 *                       type: string
 *                       format: uuid
 *                     title:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     price:
 *                       type: string
 *                     priceInPoints:
 *                       type: integer
 *                     compareAtPrice:
 *                       type: string
 *                     status:
 *                       type: string
 *                     stock:
 *                       type: integer
 *                     maxPerUser:
 *                       type: integer
 *                     imageUrl:
 *                       type: string
 *                     isFeatured:
 *                       type: boolean
 *                     metadata:
 *                       type: object
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Validation failed (missing/invalid fields) or max featured limit (5) reached
 *       401:
 *         description: Authentication token missing or invalid
 *       403:
 *         description: Forbidden (requires admin role)
 *       409:
 *         description: Product slug already exists
 */
router.post(
  '/products',
  upload.single('image'),
  parseProductFormData,
  validate(createProductSchema),
  productController.createProduct
);

/**
 * @swagger
 * /admin/products/{id}:
 *   put:
 *     summary: Update a product (Admin)
 *     description: Update an existing product. Supports direct binary image file replacement.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Unique UUID of the product to update
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               categoryId:
 *                 type: string
 *                 format: uuid
 *                 description: The category ID the product belongs to (optional/nullable)
 *               title:
 *                 type: string
 *                 description: Title of the product
 *               slug:
 *                 type: string
 *                 description: Unique URL-friendly slug.
 *               description:
 *                 type: string
 *                 description: Detailed description of the product
 *               price:
 *                 type: number
 *                 description: Price in USD
 *               priceInPoints:
 *                 type: integer
 *                 description: Optional price in reward points
 *               compareAtPrice:
 *                 type: number
 *                 description: Optional compare-at price
 *               status:
 *                 type: string
 *                 enum: [DRAFT, ACTIVE, OUT_OF_STOCK, ARCHIVED]
 *                 description: Product status
 *               stock:
 *                 type: integer
 *                 description: Inventory quantity
 *               maxPerUser:
 *                 type: integer
 *                 description: Purchase limit per user
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Optional new product image file to upload
 *               imageUrl:
 *                 type: string
 *                 description: Optional new direct image URL
 *               isFeatured:
 *                 type: boolean
 *                 description: Whether to show this product on frontpage
 *               metadata:
 *                 type: string
 *                 description: Stringified JSON object containing customizable variations (e.g. colors, sizes)
 *     responses:
 *       200:
 *         description: Product updated successfully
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
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     categoryId:
 *                       type: string
 *                       format: uuid
 *                     title:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     price:
 *                       type: string
 *                     priceInPoints:
 *                       type: integer
 *                     compareAtPrice:
 *                       type: string
 *                     status:
 *                       type: string
 *                     stock:
 *                       type: integer
 *                     maxPerUser:
 *                       type: integer
 *                     imageUrl:
 *                       type: string
 *                     isFeatured:
 *                       type: boolean
 *                     metadata:
 *                       type: object
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Validation failed (missing/invalid fields) or max featured limit (5) reached
 *       401:
 *         description: Authentication token missing or invalid
 *       403:
 *         description: Forbidden (requires admin role)
 *       404:
 *         description: Product not found
 *       409:
 *         description: Product slug already exists
 */
router.put(
  '/products/:id',
  upload.single('image'),
  parseProductFormData,
  validate(updateProductSchema),
  productController.updateProduct
);

/**
 * @swagger
 * /admin/products/{id}:
 *   delete:
 *     summary: Archive a product (Admin, soft-delete)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Product archived
 *       404:
 *         description: Product not found
 */
router.delete('/products/:id', validate(productIdSchema), productController.deleteProduct);

/**
 * @swagger
 * /admin/products/categories:
 *   get:
 *     summary: List all categories (Admin)
 *     description: Retrieve all categories in the catalog (including active and inactive items) with pagination, status, and search filters.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, INACTIVE]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Paginated list of categories
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *             example:
 *               success: true
 *               data:
 *                 items:
 *                   - id: "category-uuid"
 *                     name: "Apparel"
 *                     slug: "apparel"
 *                     status: "ACTIVE"
 *                     _count:
 *                       products: 12
 *                 pagination:
 *                   total: 1
 *                   page: 1
 *                   limit: 20
 *                   totalPages: 1
 */
router.get(
  '/products/categories',
  validate(listCategoriesAdminQuerySchema),
  productController.listCategoriesAdmin
);

/**
 * @swagger
 * /admin/products/categories:
 *   post:
 *     summary: Create a new category (Admin)
 *     description: Create a product category in the catalog. Supports direct binary image file upload.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Unique name of the category
 *                 example: Apparel
 *               slug:
 *                 type: string
 *                 description: Unique URL-friendly slug. Auto-generated from name if blank.
 *                 example: apparel
 *               description:
 *                 type: string
 *                 description: Optional detailed description of the category
 *                 example: Hoodies, T-shirts, and other branded merchandise.
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Optional category image file to upload directly to Cloudinary
 *               imageUrl:
 *                 type: string
 *                 description: Optional direct image URL fallback (used if no file uploaded)
 *                 example: https://res.cloudinary.com/droprfliu/image/upload/v1783370113/categories/apparel.jpg
 *               sortOrder:
 *                 type: integer
 *                 description: Display sorting order index (must be non-negative)
 *                 default: 0
 *                 example: 2
 *     responses:
 *       201:
 *         description: Category created successfully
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
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     name:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     imageUrl:
 *                       type: string
 *                     sortOrder:
 *                       type: integer
 *                     status:
 *                       type: string
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Validation failed (missing/invalid fields)
 *       401:
 *         description: Authentication token missing or invalid
 *       403:
 *         description: Forbidden (requires admin role)
 *       409:
 *         description: Category name or slug already exists
 */
router.post(
  '/products/categories',
  upload.single('image'),
  parseCategoryFormData,
  validate(createCategorySchema),
  productController.createCategory
);

/**
 * @swagger
 * /admin/products/categories/{id}:
 *   put:
 *     summary: Update a category (Admin)
 *     description: Update an existing category. Supports direct binary image file replacement.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Unique UUID of the category to update
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Unique name of the category
 *               slug:
 *                 type: string
 *                 description: Unique URL-friendly slug.
 *               description:
 *                 type: string
 *                 description: Detailed description of the category
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Optional new category image file to upload
 *               imageUrl:
 *                 type: string
 *                 description: Optional direct image URL fallback
 *               sortOrder:
 *                 type: integer
 *                 description: Display sorting order index
 *               status:
 *                 type: string
 *                 enum: [ACTIVE, INACTIVE]
 *                 description: Category activation status
 *     responses:
 *       200:
 *         description: Category updated successfully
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
 *                     id:
 *                       type: string
 *                       format: uuid
 *                     name:
 *                       type: string
 *                     slug:
 *                       type: string
 *                     description:
 *                       type: string
 *                     imageUrl:
 *                       type: string
 *                     sortOrder:
 *                       type: integer
 *                     status:
 *                       type: string
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     updatedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Validation failed (missing/invalid fields)
 *       401:
 *         description: Authentication token missing or invalid
 *       403:
 *         description: Forbidden (requires admin role)
 *       404:
 *         description: Category not found
 *       409:
 *         description: Category name or slug already exists
 */
router.put(
  '/products/categories/:id',
  upload.single('image'),
  parseCategoryFormData,
  validate(updateCategorySchema),
  productController.updateCategory
);

/**
 * @swagger
 * /admin/orders:
 *   get:
 *     summary: List all orders (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED, REFUNDED]
 *     responses:
 *       200:
 *         description: Paginated list of all orders
 */
router.get('/orders', validate(listOrdersQuerySchema), orderController.listAllOrders);

/**
 * @swagger
 * /admin/orders/{id}/status:
 *   put:
 *     summary: Update order status (Admin)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED, REFUNDED]
 *               adminNotes:
 *                 type: string
 *               trackingNumber:
 *                 type: string
 *     responses:
 *       200:
 *         description: Order status updated
 *       400:
 *         description: Invalid status transition
 */
router.put('/orders/:id/status', validate(updateOrderStatusSchema), orderController.updateOrderStatus);

export default router;


