import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { MESSAGES, MAX_FEATURED_PRODUCTS } from '../constants/index.js';

// ─── Helpers ─────────────────────────────────────────

/**
 * Generate a URL-friendly slug from a string.
 * Appends a short random suffix to avoid collisions.
 */
const generateSlug = (text) => {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  const suffix = Math.random().toString(36).substring(2, 6);
  return `${base}-${suffix}`;
};

// ─── Category Service ────────────────────────────────

export const createCategory = async (data) => {
  if (!data.slug) {
    data.slug = generateSlug(data.name);
  }

  const existing = await prisma.category.findUnique({ where: { slug: data.slug } });
  if (existing) {
    throw ApiError.conflict(MESSAGES.CATEGORY_SLUG_EXISTS);
  }

  return prisma.category.create({ data });
};

export const updateCategory = async (id, data) => {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) {
    throw ApiError.notFound(MESSAGES.CATEGORY_NOT_FOUND);
  }

  if (data.slug) {
    const existing = await prisma.category.findFirst({
      where: { slug: data.slug, id: { not: id } },
    });
    if (existing) {
      throw ApiError.conflict(MESSAGES.CATEGORY_SLUG_EXISTS);
    }
  }

  return prisma.category.update({ where: { id }, data });
};

export const listCategories = async ({ page, limit, status, search, admin = false } = {}) => {
  const where = {};
  
  if (admin) {
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
  } else {
    where.status = 'ACTIVE';
  }

  if (page && limit) {
    const skip = (page - 1) * limit;
    const [total, items] = await Promise.all([
      prisma.category.count({ where }),
      prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { sortOrder: 'asc' },
        include: {
          _count: { select: { products: true } },
        },
      }),
    ]);
    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  return prisma.category.findMany({
    where,
    orderBy: { sortOrder: 'asc' },
    include: {
      _count: { select: { products: true } },
    },
  });
};

// ─── Product Service ─────────────────────────────────

export const createProduct = async (data) => {
  // Auto-generate slug from title if not provided
  if (!data.slug) {
    data.slug = generateSlug(data.title);
  }

  const existingSlug = await prisma.product.findUnique({ where: { slug: data.slug } });
  if (existingSlug) {
    throw ApiError.conflict(MESSAGES.PRODUCT_SLUG_EXISTS);
  }

  // Validate category exists if provided
  if (data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) {
      throw ApiError.notFound(MESSAGES.CATEGORY_NOT_FOUND);
    }
  }

  // Enforce max featured limit
  if (data.isFeatured) {
    const featuredCount = await prisma.product.count({ where: { isFeatured: true } });
    if (featuredCount >= MAX_FEATURED_PRODUCTS) {
      throw ApiError.badRequest(MESSAGES.MAX_FEATURED_REACHED);
    }
  }

  return prisma.product.create({
    data,
    include: { category: true },
  });
};

export const updateProduct = async (id, data) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    throw ApiError.notFound(MESSAGES.PRODUCT_NOT_FOUND);
  }

  // Validate slug uniqueness if changing
  if (data.slug && data.slug !== product.slug) {
    const existingSlug = await prisma.product.findFirst({
      where: { slug: data.slug, id: { not: id } },
    });
    if (existingSlug) {
      throw ApiError.conflict(MESSAGES.PRODUCT_SLUG_EXISTS);
    }
  }

  // Validate category if changing
  if (data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) {
      throw ApiError.notFound(MESSAGES.CATEGORY_NOT_FOUND);
    }
  }

  // Enforce max featured limit (only if toggling ON)
  if (data.isFeatured === true && !product.isFeatured) {
    const featuredCount = await prisma.product.count({ where: { isFeatured: true } });
    if (featuredCount >= MAX_FEATURED_PRODUCTS) {
      throw ApiError.badRequest(MESSAGES.MAX_FEATURED_REACHED);
    }
  }

  return prisma.product.update({
    where: { id },
    data,
    include: { category: true },
  });
};

export const deleteProduct = async (id) => {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    throw ApiError.notFound(MESSAGES.PRODUCT_NOT_FOUND);
  }

  return prisma.product.update({
    where: { id },
    data: { status: 'ARCHIVED', isFeatured: false },
  });
};

export const listProducts = async ({ page = 1, limit = 20, categoryId, status, featured, search }, admin = false) => {
  const skip = (page - 1) * limit;

  const where = {};
  if (categoryId) where.categoryId = categoryId;
  if (featured !== undefined) where.isFeatured = featured;
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (admin) {
    if (status) where.status = status;
  } else {
    where.status = { in: ['ACTIVE', 'OUT_OF_STOCK'] };
  }

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      include: { category: true },
    }),
  ]);

  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};
