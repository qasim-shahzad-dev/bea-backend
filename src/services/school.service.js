import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { MESSAGES, ENTITY_STATUS } from '../constants/index.js';

export const createSchool = async (data) => {
  if (data.marketId) {
    const market = await prisma.market.findUnique({
      where: { id: data.marketId },
    });
    if (!market) {
      throw ApiError.badRequest(MESSAGES.MARKET_NOT_FOUND);
    }
  }

  return await prisma.school.create({
    data,
  });
};

export const getSchoolById = async (id) => {
  const school = await prisma.school.findUnique({
    where: { id },
    include: {
      market: true,
      _count: {
        select: { users: true },
      },
    },
  });
  if (!school) {
    throw ApiError.notFound(MESSAGES.SCHOOL_NOT_FOUND);
  }
  return school;
};

export const updateSchool = async (id, data) => {
  // Ensure school exists
  await getSchoolById(id);

  if (data.marketId) {
    const market = await prisma.market.findUnique({
      where: { id: data.marketId },
    });
    if (!market) {
      throw ApiError.badRequest(MESSAGES.MARKET_NOT_FOUND);
    }
  }

  return await prisma.school.update({
    where: { id },
    data,
  });
};

export const deleteSchool = async (id) => {
  // Soft delete by setting status to INACTIVE
  await getSchoolById(id);

  return await prisma.school.update({
    where: { id },
    data: { status: ENTITY_STATUS.INACTIVE },
  });
};

export const listSchools = async ({ status, marketId, page = 1, limit = 20, search }) => {
  const skip = (page - 1) * limit;

  const where = {};
  if (status) {
    where.status = status;
  }
  if (marketId) {
    where.marketId = marketId;
  }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { city: { contains: search, mode: 'insensitive' } },
      { state: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.school.count({ where }),
    prisma.school.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        market: true,
        _count: {
          select: { users: true },
        },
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
};

export const listAllSchools = async ({ status, marketId } = {}) => {
  const where = {};
  if (status) {
    where.status = status;
  }
  if (marketId) {
    where.marketId = marketId;
  }
  return await prisma.school.findMany({
    where,
    orderBy: { name: 'asc' },
    include: {
      market: true,
    },
  });
};
