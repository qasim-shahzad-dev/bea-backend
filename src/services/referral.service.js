import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { generateReferralCode } from '../utils/token.util.js';
import {
  ROLES,
  MESSAGES,
  REFERRAL_STATUS,
  POINT_ACTIONS,
  POINT_CATEGORIES,
  POINT_SOURCE_TYPES,
} from '../constants/index.js';

export const generateUniqueReferralCode = async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateReferralCode();
    const existing = await prisma.user.findUnique({ where: { referralCode: code } });
    if (!existing) {
      return code;
    }
  }
  throw new Error('Failed to generate a unique referral code');
};

/**
 * Resolves referral chain data for a new signup.
 * root_ambassador_id always points to the original ambassador of the chain, at any depth.
 */
export const resolveReferralChain = async (referralCode) => {
  if (!referralCode) {
    return { referrer: null, rootAmbassadorId: null, referralDepth: 0 };
  }

  const referrer = await prisma.user.findUnique({ where: { referralCode } });
  if (!referrer) {
    throw ApiError.badRequest(MESSAGES.INVALID_REFERRAL_CODE);
  }

  const rootAmbassadorId =
    referrer.role === ROLES.AMBASSADOR ? referrer.id : referrer.rootAmbassadorId;

  return {
    referrer,
    rootAmbassadorId,
    referralDepth: referrer.referralDepth + 1,
  };
};

/**
 * Records the referral and awards invite points to the referrer.
 * Must run inside the same transaction that creates the referred user.
 */
export const recordReferral = async (tx, { referrer, referredUser, referralCode, ipAddress, userAgent, competitionId }) => {
  await tx.referral.create({
    data: {
      referrerUserId: referrer.id,
      referredUserId: referredUser.id,
      rootAmbassadorId: referredUser.rootAmbassadorId,
      referralDepth: referredUser.referralDepth,
      referralCodeUsed: referralCode,
      status: REFERRAL_STATUS.COUNTED,
      countedAt: new Date(),
      ipAddress,
      userAgent,
    },
  });

  if (competitionId) {
    const inviteRule = await tx.pointRule.findUnique({
      where: { action: POINT_ACTIONS.INVITE },
    });

    if (inviteRule) {
      await tx.pointsLedger.create({
        data: {
          userId: referrer.id,
          sourceType: POINT_SOURCE_TYPES.REFERRAL,
          sourceId: referredUser.id,
          points: inviteRule.points,
          pointCategory: POINT_CATEGORIES.INVITE,
          competitionId,
        },
      });
    }
  }
};

export const buildReferralLink = (referralCode) => `https://datebea.com/link/${referralCode}`;

export const getReferralStats = async (userId) => {
  const [directInvites, networkSize] = await Promise.all([
    prisma.referral.count({
      where: { referrerUserId: userId, status: REFERRAL_STATUS.COUNTED },
    }),
    prisma.user.count({ where: { rootAmbassadorId: userId } }),
  ]);

  return { directInvites, totalReferralNetwork: networkSize };
};

export const listReferrals = async ({ page = 1, limit = 20 }) => {
  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const skip = (pageNum - 1) * limitNum;

  const [total, items] = await Promise.all([
    prisma.referral.count(),
    prisma.referral.findMany({
      skip,
      take: limitNum,
      orderBy: { createdAt: 'desc' },
      include: {
        referrer: { select: { id: true, email: true, fullName: true } },
        referred: { select: { id: true, email: true, fullName: true } },
      },
    }),
  ]);

  return { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum), data: items };
};

export const getReferralTree = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, fullName: true, email: true, role: true, rootAmbassadorId: true },
  });

  if (!user) {
    throw ApiError.notFound('User not found.');
  }

  const rootId = user.role === ROLES.AMBASSADOR ? user.id : user.rootAmbassadorId;
  
  let relatedUsers = [];
  if (rootId) {
    relatedUsers = await prisma.user.findMany({
      where: { rootAmbassadorId: rootId },
      select: { id: true, fullName: true, email: true, referredByUserId: true },
    });
    if (user.role !== ROLES.AMBASSADOR) {
      const rootAmb = await prisma.user.findUnique({
        where: { id: rootId },
        select: { id: true, fullName: true, email: true, referredByUserId: true },
      });
      if (rootAmb) relatedUsers.push(rootAmb);
    }
  } else {
    relatedUsers = await prisma.user.findMany({
      where: { rootAmbassadorId: null },
      select: { id: true, fullName: true, email: true, referredByUserId: true },
    });
  }

  const userMap = {};
  relatedUsers.forEach((u) => {
    userMap[u.id] = { id: u.id, fullName: u.fullName || 'Anonymous', children: [] };
  });

  if (!userMap[user.id]) {
    userMap[user.id] = { id: user.id, fullName: user.fullName || 'Anonymous', children: [] };
  }

  relatedUsers.forEach((u) => {
    const parentId = u.referredByUserId;
    const mappedUser = userMap[u.id];
    if (parentId && userMap[parentId]) {
      userMap[parentId].children.push(mappedUser);
    }
  });

  return userMap[user.id];
};

export const trackSignup = async (referralCode) => {
  const referrer = await prisma.user.findUnique({
    where: { referralCode },
  });
  if (!referrer) {
    throw ApiError.badRequest('Invalid referral code');
  }
  return { valid: true, referrerName: referrer.fullName || 'Anonymous' };
};


