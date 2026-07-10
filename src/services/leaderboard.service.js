import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { getActiveCompetition } from './competition.service.js';

/**
 * Single unified endpoint for the leaderboard page.
 * Returns the user's personal stats, scope metadata, and the full leaderboard list.
 *
 * @param {string} userId - Authenticated user's ID
 * @param {string} scope  - 'campus' | 'market' | 'national'
 */
export const getMyLeaderboard = async (userId, scope = 'campus') => {
  // 1. Fetch authenticated user with school/market info
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      schoolId: true,
      marketId: true,
      school: { select: { id: true, name: true } },
      market: { select: { id: true, name: true } },
    },
  });

  if (!user) {
    throw ApiError.notFound('User not found.');
  }

  // 2. Get active competition
  const competition = await getActiveCompetition();
  if (!competition) {
    return {
      meta: {
        scopeName: null,
        scopeLabel: null,
        competition: null,
        totalParticipants: 0,
        userRank: null,
        totalPoints: 0,
        breakdown: { invitePoints: 0, promptPoints: 0, participationPoints: 0 },
      },
      leaderboard: [],
    };
  }

  // 3. Build the scope filter for the leaderboard query
  const whereClause = { competitionId: competition.id };
  let scopeName = null;
  let scopeLabel = null;

  if (scope === 'campus') {
    if (!user.schoolId) {
      throw ApiError.badRequest('You are not assigned to a school.');
    }
    whereClause.user = { schoolId: user.schoolId };
    scopeName = user.school?.name || 'Unknown School';
    scopeLabel = 'Campus Competition';
  } else if (scope === 'market') {
    if (!user.marketId) {
      throw ApiError.badRequest('You are not assigned to a market.');
    }
    whereClause.user = { marketId: user.marketId };
    scopeName = user.market?.name || 'Unknown Market';
    scopeLabel = 'Market Competition';
  } else {
    scopeName = 'National';
    scopeLabel = 'National Competition';
  }

  // 4. Get ALL grouped points for this scope (for accurate count + user rank)
  const allGroupedPoints = await prisma.pointsLedger.groupBy({
    by: ['userId'],
    where: whereClause,
    _sum: { points: true },
    orderBy: { _sum: { points: 'desc' } },
  });

  const totalParticipants = allGroupedPoints.length;

  // Find the authenticated user's rank within this scope
  const userIndex = allGroupedPoints.findIndex((g) => g.userId === userId);
  const userRank = userIndex >= 0 ? userIndex + 1 : null;
  const userTotalPoints = userIndex >= 0 ? allGroupedPoints[userIndex]._sum.points || 0 : 0;

  // 5. Get the user's personal point breakdown
  const userEntries = await prisma.pointsLedger.findMany({
    where: { userId, competitionId: competition.id },
  });

  const invitePoints = userEntries
    .filter((e) => e.pointCategory === 'invite')
    .reduce((sum, e) => sum + e.points, 0);

  const promptPoints = userEntries
    .filter((e) => e.pointCategory === 'prompt' || e.pointCategory === 'winner_bonus')
    .reduce((sum, e) => sum + e.points, 0);

  const participationPoints = userEntries
    .filter((e) => e.pointCategory === 'like' || e.pointCategory === 'comment')
    .reduce((sum, e) => sum + e.points, 0);

  // 6. Build the leaderboard list (top 100)
  const groupedPoints = allGroupedPoints.slice(0, 100);
  const leaderboardUserIds = groupedPoints.map((g) => g.userId);

  const [leaderboardUsers, ledgerEntries] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: leaderboardUserIds } },
      select: {
        id: true,
        fullName: true,
        school: { select: { name: true } },
        market: { select: { name: true } },
      },
    }),
    prisma.pointsLedger.findMany({
      where: {
        userId: { in: leaderboardUserIds },
        competitionId: competition.id,
      },
    }),
  ]);

  const leaderboard = groupedPoints.map((group, index) => {
    const lbUser = leaderboardUsers.find((u) => u.id === group.userId);
    const entries = ledgerEntries.filter((e) => e.userId === group.userId);

    return {
      rank: index + 1,
      userId: group.userId,
      fullName: lbUser?.fullName || 'Anonymous',
      school: lbUser?.school?.name || null,
      market: lbUser?.market?.name || null,
      invitePoints: entries
        .filter((e) => e.pointCategory === 'invite')
        .reduce((sum, e) => sum + e.points, 0),
      promptPoints: entries
        .filter((e) => e.pointCategory === 'prompt' || e.pointCategory === 'winner_bonus')
        .reduce((sum, e) => sum + e.points, 0),
      participationPoints: entries
        .filter((e) => e.pointCategory === 'like' || e.pointCategory === 'comment')
        .reduce((sum, e) => sum + e.points, 0),
      totalPoints: group._sum.points || 0,
      rankMovement: 0, // Placeholder per SRS
    };
  });

  // 7. Return unified response
  return {
    meta: {
      scopeName,
      scopeLabel,
      competition: {
        id: competition.id,
        title: competition.title,
        endDate: competition.endDate,
        status: competition.status,
      },
      totalParticipants,
      userRank,
      totalPoints: userTotalPoints,
      breakdown: {
        invitePoints,
        promptPoints,
        participationPoints,
      },
    },
    leaderboard,
  };
};

/**
 * Standalone leaderboard list for a specific scope.
 * Used by admin or when viewing a leaderboard for a school/market
 * the user doesn't belong to.
 */
export const getLeaderboard = async (scope, filterId = null, userId = null) => {
  const competition = await getActiveCompetition();
  if (!competition) {
    return {
      meta: {
        scopeName: null,
        scopeLabel: null,
        competition: null,
        totalParticipants: 0,
        userRank: null,
      },
      leaderboard: [],
    };
  }

  const whereClause = { competitionId: competition.id };
  let scopeName = null;
  let scopeLabel = null;

  if (scope === 'school' && filterId) {
    whereClause.user = { schoolId: filterId };
    const school = await prisma.school.findUnique({
      where: { id: filterId },
      select: { name: true },
    });
    scopeName = school?.name || 'Unknown School';
    scopeLabel = 'Campus Competition';
  } else if (scope === 'market' && filterId) {
    whereClause.user = { marketId: filterId };
    const market = await prisma.market.findUnique({
      where: { id: filterId },
      select: { name: true },
    });
    scopeName = market?.name || 'Unknown Market';
    scopeLabel = 'Market Competition';
  } else {
    scopeName = 'National';
    scopeLabel = 'National Competition';
  }

  const allGroupedPoints = await prisma.pointsLedger.groupBy({
    by: ['userId'],
    where: whereClause,
    _sum: { points: true },
    orderBy: { _sum: { points: 'desc' } },
  });

  const totalParticipants = allGroupedPoints.length;

  let userRank = null;
  if (userId) {
    const userIndex = allGroupedPoints.findIndex((g) => g.userId === userId);
    userRank = userIndex >= 0 ? userIndex + 1 : null;
  }

  const groupedPoints = allGroupedPoints.slice(0, 100);
  const userIds = groupedPoints.map((g) => g.userId);

  const [users, ledgerEntries] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        fullName: true,
        school: { select: { name: true } },
        market: { select: { name: true } },
      },
    }),
    prisma.pointsLedger.findMany({
      where: {
        userId: { in: userIds },
        competitionId: competition.id,
      },
    }),
  ]);

  const leaderboard = groupedPoints.map((group, index) => {
    const user = users.find((u) => u.id === group.userId);
    const userEntries = ledgerEntries.filter((e) => e.userId === group.userId);

    return {
      rank: index + 1,
      userId: group.userId,
      fullName: user?.fullName || 'Anonymous',
      school: user?.school?.name || null,
      market: user?.market?.name || null,
      invitePoints: userEntries
        .filter((e) => e.pointCategory === 'invite')
        .reduce((sum, e) => sum + e.points, 0),
      promptPoints: userEntries
        .filter((e) => e.pointCategory === 'prompt' || e.pointCategory === 'winner_bonus')
        .reduce((sum, e) => sum + e.points, 0),
      participationPoints: userEntries
        .filter((e) => e.pointCategory === 'like' || e.pointCategory === 'comment')
        .reduce((sum, e) => sum + e.points, 0),
      totalPoints: group._sum.points || 0,
      rankMovement: 0,
    };
  });

  return {
    meta: {
      scopeName,
      scopeLabel,
      competition: {
        id: competition.id,
        title: competition.title,
        endDate: competition.endDate,
        status: competition.status,
      },
      totalParticipants,
      userRank,
    },
    leaderboard,
  };
};

export const getUserRanks = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      schoolId: true,
      marketId: true,
      school: { select: { name: true } },
      market: { select: { name: true } },
    },
  });

  if (!user) {
    throw ApiError.notFound('User not found.');
  }

  const competition = await getActiveCompetition();
  if (!competition) {
    return {
      nationalRank: null,
      marketRank: null,
      schoolRank: null,
      totalPoints: 0,
      breakdown: { invitePoints: 0, promptPoints: 0, participationPoints: 0 },
      competition: null,
      school: null,
      market: null,
    };
  }

  // 1. Calculate user's total points in this competition
  const userPointsSum = await prisma.pointsLedger.aggregate({
    where: { userId, competitionId: competition.id },
    _sum: { points: true },
  });
  const totalPoints = userPointsSum._sum.points || 0;

  // 2. Fetch point breakdowns for this user
  const userEntries = await prisma.pointsLedger.findMany({
    where: { userId, competitionId: competition.id },
  });

  const invitePoints = userEntries
    .filter((e) => e.pointCategory === 'invite')
    .reduce((sum, e) => sum + e.points, 0);

  const promptPoints = userEntries
    .filter((e) => e.pointCategory === 'prompt' || e.pointCategory === 'winner_bonus')
    .reduce((sum, e) => sum + e.points, 0);

  const participationPoints = userEntries
    .filter((e) => e.pointCategory === 'like' || e.pointCategory === 'comment')
    .reduce((sum, e) => sum + e.points, 0);

  // 3. Calculate National Rank
  const higherNational = await prisma.pointsLedger.groupBy({
    by: ['userId'],
    where: { competitionId: competition.id },
    _sum: { points: true },
    having: {
      points: {
        _sum: { gt: totalPoints },
      },
    },
  });
  const nationalRank = higherNational.length + 1;

  // 4. Calculate Market Rank
  let marketRank = null;
  if (user.marketId) {
    const higherMarket = await prisma.pointsLedger.groupBy({
      by: ['userId'],
      where: {
        competitionId: competition.id,
        user: { marketId: user.marketId },
      },
      _sum: { points: true },
      having: {
        points: {
          _sum: { gt: totalPoints },
        },
      },
    });
    marketRank = higherMarket.length + 1;
  }

  // 5. Calculate School Rank
  let schoolRank = null;
  if (user.schoolId) {
    const higherSchool = await prisma.pointsLedger.groupBy({
      by: ['userId'],
      where: {
        competitionId: competition.id,
        user: { schoolId: user.schoolId },
      },
      _sum: { points: true },
      having: {
        points: {
          _sum: { gt: totalPoints },
        },
      },
    });
    schoolRank = higherSchool.length + 1;
  }

  return {
    nationalRank,
    marketRank,
    schoolRank,
    totalPoints,
    breakdown: {
      invitePoints,
      promptPoints,
      participationPoints,
    },
    competition: {
      id: competition.id,
      title: competition.title,
      endDate: competition.endDate,
      status: competition.status,
    },
    school: user.school?.name || null,
    market: user.market?.name || null,
  };
};
