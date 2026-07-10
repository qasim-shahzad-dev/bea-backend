import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';

export const listPointRules = async () => {
  return prisma.pointRule.findMany({
    orderBy: { action: 'asc' },
  });
};

export const updatePointRule = async (action, points) => {
  const rule = await prisma.pointRule.findUnique({ where: { action } });
  
  if (!rule) {
    // Upsert if it doesn't exist
    return prisma.pointRule.create({
      data: { action, points }
    });
  }

  return prisma.pointRule.update({
    where: { action },
    data: { points },
  });
};
