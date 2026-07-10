import { z } from 'zod';

// ─── Category Schemas ────────────────────────────────

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Category name is required').max(100),
    slug: z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase with hyphens only').optional(),
    description: z.string().max(500).optional(),
    imageUrl: z.string().url('Invalid image URL').optional(),
    sortOrder: z.number().int().min(0).optional(),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid category ID'),
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    slug: z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase with hyphens only').optional(),
    description: z.string().max(500).optional().nullable(),
    imageUrl: z.string().url('Invalid image URL').optional().nullable(),
    sortOrder: z.number().int().min(0).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  }),
});

export const categoryIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid category ID'),
  }),
});

export const listCategoriesAdminQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
    search: z.string().max(100).optional(),
  }),
});

// ─── Product Schemas ─────────────────────────────────

export const createProductSchema = z.object({
  body: z.object({
    categoryId: z.string().uuid('Invalid category ID').optional().nullable(),
    title: z.string().min(1, 'Product title is required').max(200),
    slug: z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase with hyphens only').optional(),
    description: z.string().max(2000).optional(),
    price: z.number().min(0, 'Price must be non-negative'),
    priceInPoints: z.number().int().min(0).optional().nullable(),
    compareAtPrice: z.number().min(0).optional().nullable(),
    status: z.enum(['DRAFT', 'ACTIVE', 'OUT_OF_STOCK', 'ARCHIVED']).optional(),
    stock: z.number().int().min(0).optional(),
    maxPerUser: z.number().int().min(1).optional().nullable(),
    imageUrl: z.string().url('Invalid image URL').optional().nullable(),
    isFeatured: z.boolean().optional(),
    metadata: z.record(z.any()).optional().nullable(),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid product ID'),
  }),
  body: z.object({
    categoryId: z.string().uuid('Invalid category ID').optional().nullable(),
    title: z.string().min(1).max(200).optional(),
    slug: z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase with hyphens only').optional(),
    description: z.string().max(2000).optional().nullable(),
    price: z.number().min(0).optional(),
    priceInPoints: z.number().int().min(0).optional().nullable(),
    compareAtPrice: z.number().min(0).optional().nullable(),
    status: z.enum(['DRAFT', 'ACTIVE', 'OUT_OF_STOCK', 'ARCHIVED']).optional(),
    stock: z.number().int().min(0).optional(),
    maxPerUser: z.number().int().min(1).optional().nullable(),
    imageUrl: z.string().url('Invalid image URL').optional().nullable(),
    isFeatured: z.boolean().optional(),
    metadata: z.record(z.any()).optional().nullable(),
  }),
});

export const productIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid product ID'),
  }),
});

export const listProductsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    categoryId: z.string().uuid().optional(),
    featured: z.coerce.boolean().optional(),
    search: z.string().max(100).optional(),
  }),
});

export const listProductsAdminQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    categoryId: z.string().uuid().optional(),
    status: z.enum(['DRAFT', 'ACTIVE', 'OUT_OF_STOCK', 'ARCHIVED']).optional(),
    featured: z.coerce.boolean().optional(),
    search: z.string().max(100).optional(),
  }),
});
