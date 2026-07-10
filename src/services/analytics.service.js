import prisma from '../config/db.js';

/**
 * Admin Analytics Service — aggregates data from existing tables.
 * No new database model needed; this is purely a read layer.
 */
export const getDashboardAnalytics = async () => {
  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalAmbassadors,
    todaySignups,
    totalReferrals,
    totalPointsResult,
    totalRewardsUnlocked,
    signupsBySchool,
    signupsByMarket,
    pointsByCategory,
    ambassadorPerformance,
    dailySignupsRaw,
    dailyActiveRaw,
  ] = await Promise.all([
    // Total users
    prisma.user.count(),

    // Total ambassadors
    prisma.user.count({ where: { role: 'AMBASSADOR' } }),

    // Today's signups (daily active participation proxy)
    prisma.user.count({ where: { createdAt: { gte: todayStart } } }),

    // Total referral count
    prisma.referral.count({ where: { status: 'COUNTED' } }),

    // Total points earned across the platform
    prisma.pointsLedger.aggregate({ _sum: { points: true } }),

    // Total rewards unlocked (redeemed or approved)
    prisma.rewardRedemption.count({
      where: { status: { in: ['APPROVED', 'REDEEMED'] } },
    }),

    // Signups grouped by school (top 10)
    prisma.user.groupBy({
      by: ['schoolId'],
      where: { schoolId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { schoolId: 'desc' } },
      take: 10,
    }),

    // Signups grouped by market (top 10)
    prisma.user.groupBy({
      by: ['marketId'],
      where: { marketId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { marketId: 'desc' } },
      take: 10,
    }),

    // Points earned by category
    prisma.pointsLedger.groupBy({
      by: ['pointCategory'],
      _sum: { points: true },
      _count: { _all: true },
    }),

    // Ambassador performance (top 10 by network size)
    prisma.user.groupBy({
      by: ['rootAmbassadorId'],
      where: { rootAmbassadorId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { rootAmbassadorId: 'desc' } },
      take: 10,
    }),

    // Daily Signups (Last 30 days)
    prisma.$queryRaw`
      SELECT DATE(created_at) as "date", COUNT(*)::int as "count"
      FROM users
      GROUP BY DATE(created_at)
      ORDER BY "date" DESC
      LIMIT 30
    `,

    // Daily Active Logins (Last 30 days)
    prisma.$queryRaw`
      SELECT DATE(last_login_at) as "date", COUNT(*)::int as "count"
      FROM users
      WHERE last_login_at IS NOT NULL
      GROUP BY DATE(last_login_at)
      ORDER BY "date" DESC
      LIMIT 30
    `,
  ]);

  // Enrich signupsBySchool with school names
  const schoolIds = signupsBySchool.map((s) => s.schoolId);
  const schools = await prisma.school.findMany({
    where: { id: { in: schoolIds } },
    select: { id: true, name: true },
  });

  const enrichedSchools = signupsBySchool.map((s) => ({
    schoolId: s.schoolId,
    schoolName: schools.find((sc) => sc.id === s.schoolId)?.name || 'Unknown',
    count: s._count._all,
  }));

  // Enrich signupsByMarket with market names
  const marketIds = signupsByMarket.map((m) => m.marketId);
  const markets = await prisma.market.findMany({
    where: { id: { in: marketIds } },
    select: { id: true, name: true },
  });

  const enrichedMarkets = signupsByMarket.map((m) => ({
    marketId: m.marketId,
    marketName: markets.find((mk) => mk.id === m.marketId)?.name || 'Unknown',
    count: m._count._all,
  }));

  // Enrich ambassador performance with names
  const ambassadorIds = ambassadorPerformance.map((a) => a.rootAmbassadorId);
  const ambassadors = await prisma.user.findMany({
    where: { id: { in: ambassadorIds } },
    select: { id: true, fullName: true },
  });

  const enrichedAmbassadors = ambassadorPerformance.map((a) => ({
    ambassadorId: a.rootAmbassadorId,
    name: ambassadors.find((amb) => amb.id === a.rootAmbassadorId)?.fullName || 'Unknown',
    networkSize: a._count._all,
  }));

  // Format points by category
  const formattedPointsByCategory = pointsByCategory.map((p) => ({
    category: p.pointCategory,
    totalPoints: p._sum.points || 0,
    entries: p._count._all,
  }));

  // Assemble Daily Metrics
  const dailyMetricsMap = new Map();

  dailySignupsRaw.forEach(row => {
    // Some drivers return string or Date object for DATE()
    const dateStr = row.date instanceof Date ? row.date.toISOString().split('T')[0] : String(row.date);
    if (!dailyMetricsMap.has(dateStr)) dailyMetricsMap.set(dateStr, { date: dateStr, signups: 0, active: 0 });
    dailyMetricsMap.get(dateStr).signups = Number(row.count);
  });

  dailyActiveRaw.forEach(row => {
    const dateStr = row.date instanceof Date ? row.date.toISOString().split('T')[0] : String(row.date);
    if (!dailyMetricsMap.has(dateStr)) dailyMetricsMap.set(dateStr, { date: dateStr, signups: 0, active: 0 });
    dailyMetricsMap.get(dateStr).active = Number(row.count);
  });

  // Sort chronologically (oldest to newest)
  const dailyMetrics = Array.from(dailyMetricsMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    overview: {
      totalUsers,
      totalAmbassadors,
      todaySignups,
      nationalSignups: totalUsers,
      totalReferrals,
      totalPointsEarned: totalPointsResult._sum.points || 0,
      totalRewardsUnlocked,
    },
    signupsBySchool: enrichedSchools,
    signupsByMarket: enrichedMarkets,
    pointsByCategory: formattedPointsByCategory,
    topAmbassadors: enrichedAmbassadors,
    dailyMetrics,
  };
};
