import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { MESSAGES, ENTITY_STATUS } from '../constants/index.js';

export const createMarket = async (data) => {
  return await prisma.market.create({
    data,
  });
};

export const getMarketById = async (id) => {
  const market = await prisma.market.findUnique({
    where: { id },
    include: {
      _count: {
        select: { schools: true, users: true },
      },
    },
  });
  if (!market) {
    throw ApiError.notFound(MESSAGES.MARKET_NOT_FOUND);
  }
  return market;
};

export const updateMarket = async (id, data) => {
  // Ensure market exists
  await getMarketById(id);

  return await prisma.market.update({
    where: { id },
    data,
  });
};

export const deleteMarket = async (id) => {
  // Soft delete by setting status to INACTIVE
  await getMarketById(id);

  return await prisma.market.update({
    where: { id },
    data: { status: ENTITY_STATUS.INACTIVE },
  });
};

export const listMarkets = async ({ status, page = 1, limit = 20, search }) => {
  const skip = (page - 1) * limit;

  const where = {};
  if (status) {
    where.status = status;
  }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { city: { contains: search, mode: 'insensitive' } },
      { state: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.market.count({ where }),
    prisma.market.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { schools: true, users: true },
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

export const listAllMarkets = async () => {
  return await prisma.market.findMany({
    orderBy: { name: 'asc' },
  });
};
