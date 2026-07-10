import prisma from '../config/db.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { generateRandomToken, hashToken, signJwt } from '../utils/token.util.js';
import * as referralService from './referral.service.js';
import * as emailService from './email.service.js';
import { MESSAGES, ROLES, INVITE_STATUS, REFERRAL_STATUS } from '../constants/index.js';
import { getActiveCompetition } from './competition.service.js';

const inviteExpiry = () =>
  new Date(Date.now() + env.inviteExpiryHours * 60 * 60 * 1000);

const buildInviteLink = (rawToken) =>
  `${env.appUrl}/ambassador/onboarding?token=${rawToken}`;

export const createInvite = async ({ email, adminId }) => {
  const [existingInvite, existingUser] = await Promise.all([
    prisma.ambassadorInvite.findUnique({ where: { email } }),
    prisma.user.findUnique({ where: { email } })
  ]);

  if (existingInvite) {
    const stillActive =
      existingInvite.status === INVITE_STATUS.PENDING &&
      existingInvite.expiresAt > new Date();

    if (stillActive || existingInvite.status === INVITE_STATUS.ACCEPTED) {
      throw ApiError.conflict(MESSAGES.INVITE_ALREADY_EXISTS);
    }
  }

  if (existingUser && existingUser.role === ROLES.AMBASSADOR) {
    throw ApiError.conflict(MESSAGES.ALREADY_AMBASSADOR);
  }

  const rawToken = generateRandomToken();
  const data = {
    email,
    status: INVITE_STATUS.PENDING,
    invitedByAdminId: adminId,
    tokenHash: hashToken(rawToken),
    expiresAt: inviteExpiry(),
    acceptedAt: null,
  };

  const invite = existingInvite
    ? await prisma.ambassadorInvite.update({ where: { id: existingInvite.id }, data })
    : await prisma.ambassadorInvite.create({ data });

  const inviteLink = buildInviteLink(rawToken);
  await emailService.sendAmbassadorInviteEmail(email, inviteLink);

  return { invite, inviteLink };
};

export const findValidInvite = async (rawToken) => {
  const invite = await prisma.ambassadorInvite.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  });

  if (!invite) {
    throw ApiError.unauthorized(MESSAGES.INVITE_INVALID);
  }
  if (invite.status === INVITE_STATUS.REVOKED) {
    throw ApiError.forbidden(MESSAGES.INVITE_REVOKED);
  }
  if (invite.status === INVITE_STATUS.ACCEPTED) {
    throw ApiError.conflict(MESSAGES.INVITE_ALREADY_ACCEPTED);
  }
  if (invite.expiresAt < new Date()) {
    throw ApiError.gone(MESSAGES.INVITE_EXPIRED);
  }

  return invite;
};

export const completeOnboarding = async ({ token, fullName, schoolId, marketId }) => {
  const invite = await findValidInvite(token);

  const school = await prisma.school.findUnique({ where: { id: schoolId } });
  if (!school) {
    throw ApiError.badRequest(MESSAGES.SCHOOL_NOT_FOUND);
  }
  const market = await prisma.market.findUnique({ where: { id: marketId } });
  if (!market) {
    throw ApiError.badRequest(MESSAGES.MARKET_NOT_FOUND);
  }

  const existingUser = await prisma.user.findUnique({ where: { email: invite.email } });
  const now = new Date();

  const user = await prisma.$transaction(async (tx) => {
    let ambassador;

    if (existingUser) {
      // Existing waitlist user is promoted; referral chain fields are preserved
      ambassador = await tx.user.update({
        where: { id: existingUser.id },
        data: {
          role: ROLES.AMBASSADOR,
          fullName,
          schoolId,
          marketId,
          onboardingCompletedAt: now,
          emailVerifiedAt: existingUser.emailVerifiedAt || now,
          lastLoginAt: now,
        },
      });
    } else {
      const referralCode = await referralService.generateUniqueReferralCode();
      ambassador = await tx.user.create({
        data: {
          email: invite.email,
          fullName,
          role: ROLES.AMBASSADOR,
          schoolId,
          marketId,
          referralCode,
          onboardingCompletedAt: now,
          emailVerifiedAt: now,
          lastLoginAt: now,
        },
      });
    }

    await tx.ambassadorInvite.update({
      where: { id: invite.id },
      data: { status: INVITE_STATUS.ACCEPTED, acceptedAt: now },
    });

    return ambassador;
  });

  return {
    user,
    token: signJwt({ sub: user.id, role: user.role }),
    referralLink: referralService.buildReferralLink(user.referralCode),
  };
};

export const listInvites = async ({ status, page = 1, limit = 20 }) => {
  const where = status ? { status } : {};
  const [invites, total] = await Promise.all([
    prisma.ambassadorInvite.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.ambassadorInvite.count({ where }),
  ]);

  return { invites, total, page, limit };
};

export const revokeInvite = async (inviteId) => {
  const invite = await prisma.ambassadorInvite.findUnique({ where: { id: inviteId } });
  if (!invite) {
    throw ApiError.notFound(MESSAGES.INVITE_NOT_FOUND);
  }
  if (invite.status === INVITE_STATUS.ACCEPTED) {
    throw ApiError.conflict(MESSAGES.INVITE_ALREADY_ACCEPTED);
  }

  return prisma.ambassadorInvite.update({
    where: { id: inviteId },
    data: { status: INVITE_STATUS.REVOKED },
  });
};

export const getDashboardStats = async (ambassadorId) => {
  const [directInvites, networkSize] = await Promise.all([
    prisma.referral.count({
      where: { referrerUserId: ambassadorId, status: REFERRAL_STATUS.COUNTED },
    }),
    prisma.user.count({ where: { rootAmbassadorId: ambassadorId } }),
  ]);

  return { directInvites, totalReferralNetwork: networkSize };
};

export const getReferralNetwork = async (ambassadorId) => {
  // Fetch users that originated from this ambassador
  const network = await prisma.user.findMany({
    where: { rootAmbassadorId: ambassadorId },
    select: {
      id: true,
      email: true,
      fullName: true,
      createdAt: true,
      referralDepth: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return network;
};

export const getAmbassadorLeaderboard = async () => {
  // Group all referrals by rootAmbassadorId
  const grouped = await prisma.user.groupBy({
    by: ['rootAmbassadorId'],
    where: { rootAmbassadorId: { not: null } },
    _count: {
      _all: true,
    },
  });

  // Fetch ambassador details
  const ambassadorIds = grouped.map((g) => g.rootAmbassadorId);
  const ambassadors = await prisma.user.findMany({
    where: { id: { in: ambassadorIds }, role: ROLES.AMBASSADOR },
    select: {
      id: true,
      fullName: true,
      school: { select: { name: true } },
      market: { select: { name: true } },
    }
  });

  // Calculate direct invites per ambassador to include in the leaderboard
  const directCounts = await prisma.referral.groupBy({
    by: ['referrerUserId'],
    where: { referrerUserId: { in: ambassadorIds }, status: REFERRAL_STATUS.COUNTED },
    _count: { _all: true }
  });

  // Assemble the leaderboard
  const leaderboard = ambassadors.map((ambassador) => {
    const networkStat = grouped.find((g) => g.rootAmbassadorId === ambassador.id);
    const directStat = directCounts.find((d) => d.referrerUserId === ambassador.id);

    return {
      userId: ambassador.id,
      fullName: ambassador.fullName || 'Anonymous',
      school: ambassador.school?.name || null,
      market: ambassador.market?.name || null,
      totalReferralNetwork: networkStat ? networkStat._count._all : 0,
      directInvites: directStat ? directStat._count._all : 0,
    };
  });

  // Sort by total network size descending
  leaderboard.sort((a, b) => b.totalReferralNetwork - a.totalReferralNetwork);

  // Add ranks
  return leaderboard.map((entry, index) => ({
    rank: index + 1,
    ...entry,
  }));
};

export const removeAmbassador = async (id) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    throw ApiError.notFound('Ambassador user not found.');
  }
  if (user.role !== ROLES.AMBASSADOR) {
    throw ApiError.badRequest('User is not an ambassador.');
  }

  // Remove ambassador status by reverting role to NORMAL_USER
  return prisma.user.update({
    where: { id },
    data: { role: ROLES.NORMAL_USER },
  });
};

export const getCalendarEvents = async (user) => {
  const events = [];
  
  // 1. User onboarding event
  if (user.onboardingCompletedAt || user.createdAt) {
    events.push({
      id: 'onboarding',
      title: 'Joined Ambassador Program',
      description: 'You completed onboarding and started your ambassador journey.',
      date: user.onboardingCompletedAt || user.createdAt,
      type: 'ONBOARDING',
    });
  }

  // 2. Active competition events
  const competition = await getActiveCompetition();
  if (competition) {
    events.push({
      id: `comp-start-${competition.id}`,
      title: `Competition Starts: ${competition.title}`,
      description: 'The referral and points competition begins. Start inviting friends!',
      date: competition.startDate,
      type: 'COMPETITION_START',
    });

    events.push({
      id: `comp-end-${competition.id}`,
      title: `Competition Ends: ${competition.title}`,
      description: 'All competition points calculation stops. No new invites counted for this round.',
      date: competition.endDate,
      type: 'COMPETITION_END',
    });

    if (competition.gracePeriodEndDate) {
      events.push({
        id: `grace-end-${competition.id}`,
        title: 'Grace Period Ends',
        description: 'Redemption and view window closes. App launch transition begins.',
        date: competition.gracePeriodEndDate,
        type: 'GRACE_PERIOD',
      });
    }

    // Add daily prompt milestones for the duration of the competition
    const durationDays = Math.ceil((new Date(competition.endDate) - new Date(competition.startDate)) / (1000 * 60 * 60 * 24));
    for (let i = 0; i < Math.min(durationDays, 14); i++) {
      const promptDate = new Date(new Date(competition.startDate).getTime() + i * 24 * 60 * 60 * 1000);
      events.push({
        id: `daily-prompt-${competition.id}-${i}`,
        title: `Daily Prompt Day ${i + 1}`,
        description: 'Submit your prompt response and like/comment on classmates responses for bonus points.',
        date: promptDate,
        type: 'DAILY_PROMPT',
      });
    }
  }

  // Sort events by date ascending
  events.sort((a, b) => new Date(a.date) - new Date(b.date));

  return events;
};

export const getAmbassadorDashboardData = async (user) => {
  const ambassadorId = user.id;

  // 1. Fetch full user details with school/market
  const fullUser = await prisma.user.findUnique({
    where: { id: ambassadorId },
    include: { school: true, market: true },
  });

  // 2. Fetch active competition
  const competition = await getActiveCompetition();

  // 3. Get Overview stats (direct invites, total referral network size)
  const overview = await getDashboardStats(ambassadorId);

  // 4. Get recent network activity (last 5 signups in network)
  const recentActivity = await prisma.user.findMany({
    where: { rootAmbassadorId: ambassadorId },
    select: {
      id: true,
      email: true,
      fullName: true,
      createdAt: true,
      referredByUserId: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 5,
  });

  // 5. Get leaderboard rank for this ambassador
  const leaderboard = await getAmbassadorLeaderboard();
  const myRankEntry = leaderboard.find((entry) => entry.userId === ambassadorId);
  const myRank = myRankEntry ? myRankEntry.rank : null;

  // 6. Get ambassador-specific prizes (rewards where unlockType is 'AMBASSADOR' or status is ACTIVE)
  const prizes = await prisma.reward.findMany({
    where: {
      status: 'ACTIVE',
      OR: [
        { unlockType: 'AMBASSADOR' },
        { rewardType: 'AMBASSADOR' }
      ]
    },
    orderBy: { createdAt: 'desc' },
  });

  // 7. Dynamic/milestone calendar events (last 5 upcoming events)
  const calendar = await getCalendarEvents(fullUser);

  // 8. Rules & Terms
  const rulesAndTerms = {
    title: "Ambassador Program Rules & Terms",
    content: "1. Respect the community guidelines and represent Bea values. 2. Points are awarded fairly; self-referrals or system abuse will result in disqualification. 3. Prizes are subject to availability and will be distributed at the end of the competition. 4. Referral network performance is verified dynamically.",
  };

  return {
    user: {
      id: fullUser.id,
      email: fullUser.email,
      fullName: fullUser.fullName,
      role: fullUser.role,
      referralCode: fullUser.referralCode,
      referralLink: referralService.buildReferralLink(fullUser.referralCode),
      joinedAt: fullUser.createdAt,
    },
    school: fullUser.school ? { id: fullUser.school.id, name: fullUser.school.name } : null,
    market: fullUser.market ? { id: fullUser.market.id, name: fullUser.market.name } : null,
    competition,
    overview,
    recentActivity,
    myRank,
    prizes,
    calendar: calendar.slice(0, 5), // return top 5 upcoming events
    rulesAndTerms,
  };
};

