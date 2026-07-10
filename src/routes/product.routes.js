import { Router } from 'express';
import * as productController from '../controllers/product.controller.js';
import validate from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { listProductsQuerySchema } from '../validations/product.validation.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Product catalog APIs
 */

router.use(authenticate);

// ─── Public (Authenticated Users) ────────────────────

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Browse product catalog (paginated, filterable)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         description: Items per page
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Filter by category
 *       - in: query
 *         name: featured
 *         schema:
 *           type: boolean
 *         description: Filter featured products only
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by title or description
 *     responses:
 *       200:
 *         description: Paginated product list
 */
router.get('/', validate(listProductsQuerySchema), productController.listProducts);

/**
 * @swagger
 * /products/categories:
 *   get:
 *     summary: List all active categories
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of categories
 */
router.get('/categories', productController.listCategories);

export default router;
