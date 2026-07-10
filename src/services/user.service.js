import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';

export const listUsers = async (filters = {}) => {
  const { role, status, search } = filters;
  const page = Number(filters.page) || 1;
  const limit = Number(filters.limit) || 20;
  const skip = (page - 1) * limit;

  const where = {};
  if (role) where.role = role;
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { fullName: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        school: { select: { name: true } },
        market: { select: { name: true } },
      },
    }),
  ]);

  return { total, page, limit, totalPages: Math.ceil(total / limit), data: users };
};

export const getUserById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      school: true,
      market: true,
    },
  });

  if (!user) throw ApiError.notFound('User not found.');

  // Optionally aggregate points/invites here
  const [pointsResult, invitesCount] = await Promise.all([
    prisma.pointsLedger.aggregate({ where: { userId: id }, _sum: { points: true } }),
    prisma.referral.count({ where: { referrerUserId: id, status: 'COUNTED' } }),
  ]);

  return {
    ...user,
    totalPoints: pointsResult._sum.points || 0,
    totalInvites: invitesCount,
  };
};

export const updateUserStatus = async (id, data) => {
  const { role, status } = data;
  return prisma.user.update({
    where: { id },
    data: { role, status },
  });
};
