import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import * as referralService from './referral.service.js';
import * as authService from './auth.service.js';
import * as emailService from './email.service.js';
import * as competitionService from './competition.service.js';
import { MESSAGES, ROLES } from '../constants/index.js';

const nextWaitlistPosition = async (tx) => {
  const result = await tx.user.aggregate({ _max: { waitlistPosition: true } });
  return (result._max.waitlistPosition || 0) + 1;
};

export const joinWaitlist = async ({ email, fullName, age, referralCode, schoolId, marketId, ipAddress, userAgent }) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw ApiError.conflict(MESSAGES.EMAIL_ALREADY_EXISTS);
  }

  if (schoolId) {
    const school = await prisma.school.findUnique({ where: { id: schoolId } });
    if (!school) {
      throw ApiError.badRequest(MESSAGES.SCHOOL_NOT_FOUND);
    }
    if (!marketId && school.marketId) {
      marketId = school.marketId;
    }
  }
  if (marketId) {
    const market = await prisma.market.findUnique({ where: { id: marketId } });
    if (!market) {
      throw ApiError.badRequest(MESSAGES.MARKET_NOT_FOUND);
    }
  }

  const activeCompetition = await competitionService.getActiveCompetition();

  const { referrer, rootAmbassadorId, referralDepth } =
    await referralService.resolveReferralChain(referralCode);
  const newReferralCode = await referralService.generateUniqueReferralCode();

  const { user, magicLink } = await prisma.$transaction(async (tx) => {
    const waitlistPosition = await nextWaitlistPosition(tx);

    const createdUser = await tx.user.create({
      data: {
        email,
        fullName,
        age,
        role: ROLES.NORMAL_USER,
        schoolId,
        marketId,
        referralCode: newReferralCode,
        referredByUserId: referrer?.id || null,
        rootAmbassadorId,
        referralDepth,
        waitlistPosition,
      },
    });

    if (referrer) {
      await referralService.recordReferral(tx, {
        referrer,
        referredUser: createdUser,
        referralCode,
        ipAddress,
        userAgent,
        competitionId: activeCompetition?.id || null,
      });
    }

    if (schoolId) {
      await tx.school.update({
        where: { id: schoolId },
        data: { participantCount: { increment: 1 } },
      });
    }
    if (marketId) {
      await tx.market.update({
        where: { id: marketId },
        data: { participantCount: { increment: 1 } },
      });
    }

    const link = await authService.createMagicLink(createdUser.id, tx);
    return { user: createdUser, magicLink: link };
  });

  await emailService.sendWaitlistWelcomeEmail(user.email, magicLink, user.waitlistPosition);

  return { user, magicLink };
};

export const getWaitlistStatus = async (user) => {
  const stats = await referralService.getReferralStats(user.id);
  const totalPoints = await prisma.pointsLedger.aggregate({
    where: { userId: user.id },
    _sum: { points: true },
  });

  return {
    waitlistPosition: user.waitlistPosition,
    referralCode: user.referralCode,
    referralLink: referralService.buildReferralLink(user.referralCode),
    directInvites: stats.directInvites,
    totalPoints: totalPoints._sum.points || 0,
    joinedAt: user.createdAt,
  };
};

const toDashboardEntity = (entity) =>
  entity ? { id: entity.id, name: entity.name, city: entity.city, state: entity.state } : null;

const toDashboardCompetition = (competition) =>
  competition
    ? {
      id: competition.id,
      title: competition.title,
      status: competition.status,
      startDate: competition.startDate,
      endDate: competition.endDate,
      gracePeriodEndDate: competition.gracePeriodEndDate,
    }
    : null;

export const getDashboard = async (user) => {
  const [fullUser, stats, competition] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      include: { school: true, market: true },
    }),
    referralService.getReferralStats(user.id),
    competitionService.getActiveCompetition(),
  ]);

  return {
    user: {
      id: fullUser.id,
      email: fullUser.email,
      fullName: fullUser.fullName,
      role: fullUser.role,
      waitlistPosition: fullUser.waitlistPosition,
      referralCode: fullUser.referralCode,
      referralLink: referralService.buildReferralLink(fullUser.referralCode),
      joinedAt: fullUser.createdAt,
    },
    school: toDashboardEntity(fullUser.school),
    market: toDashboardEntity(fullUser.market),
    referrals: { directInvites: stats.directInvites },
    competition: toDashboardCompetition(competition),
  };
};
