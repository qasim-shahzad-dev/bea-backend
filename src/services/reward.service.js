import ApiError from '../utils/ApiError.js';
import prisma from '../config/db.js';
import { getUserRanks } from './leaderboard.service.js';

/**
 * Returns user's total points and total invites.
 */
const getUserStats = async (userId) => {
  const [pointsResult, invitesCount] = await Promise.all([
    prisma.pointsLedger.aggregate({
      where: { userId },
      _sum: { points: true },
    }),
    prisma.referral.count({
      where: { referrerUserId: userId, status: 'COUNTED' },
    }),
  ]);

  return {
    totalPoints: pointsResult._sum.points || 0,
    totalInvites: invitesCount,
  };
};

export const listAvailableRewards = async (user) => {
  const [rewards, userStats, userRedemptions, userRankInfo] = await Promise.all([
    prisma.reward.findMany({ where: { status: 'ACTIVE' } }),
    getUserStats(user.id),
    prisma.rewardRedemption.findMany({ where: { userId: user.id } }),
    getUserRanks(user.id),
  ]);

  const { totalPoints, totalInvites } = userStats;
  const { nationalRank } = userRankInfo;

  // Map over rewards to inject unlock status
  return rewards.map((reward) => {
    const existingRedemption = userRedemptions.find((r) => r.rewardId === reward.id);
    let unlockStatus = 'LOCKED';
    
    if (existingRedemption) {
      unlockStatus = existingRedemption.status; // REQUESTED, APPROVED, etc.
    } else {
      let meetsCriteria = true;
      if (reward.requiredPoints && totalPoints < reward.requiredPoints) meetsCriteria = false;
      if (reward.requiredInvites && totalInvites < reward.requiredInvites) meetsCriteria = false;
      if (reward.requiredRank && (!nationalRank || nationalRank > reward.requiredRank)) meetsCriteria = false;

      if (meetsCriteria) {
        unlockStatus = 'UNLOCKED';
      }
    }

    return {
      ...reward,
      unlockStatus,
      userStats: { totalPoints, totalInvites, nationalRank }, // Return context for debugging/UI display
    };
  });
};

export const requestRedemption = async (userId, rewardId) => {
  // Check if reward exists
  const reward = await prisma.reward.findUnique({ where: { id: rewardId } });
  if (!reward || reward.status !== 'ACTIVE') {
    throw ApiError.notFound('Reward not found or inactive.');
  }

  // Check if user already requested it
  const existing = await prisma.rewardRedemption.findFirst({
    where: { userId, rewardId },
  });
  if (existing) {
    throw ApiError.conflict(`You have already requested this reward. Status: ${existing.status}`);
  }

  // Check stats
  const [{ totalPoints, totalInvites }, { nationalRank }] = await Promise.all([
    getUserStats(userId),
    getUserRanks(userId),
  ]);

  if (reward.requiredPoints && totalPoints < reward.requiredPoints) {
    throw ApiError.badRequest('You do not have enough points to unlock this reward.');
  }
  if (reward.requiredInvites && totalInvites < reward.requiredInvites) {
    throw ApiError.badRequest('You do not have enough invites to unlock this reward.');
  }
  if (reward.requiredRank && (!nationalRank || nationalRank > reward.requiredRank)) {
    throw ApiError.badRequest('Your national rank is not high enough to unlock this reward.');
  }

  // Create redemption request
  return prisma.rewardRedemption.create({
    data: {
      userId,
      rewardId,
      status: 'REQUESTED',
    },
  });
};

export const getMyProgress = async (userId) => {
  const [userStats, userRankInfo, rewards, userRedemptions, user] = await Promise.all([
    getUserStats(userId),
    getUserRanks(userId),
    prisma.reward.findMany({ where: { status: 'ACTIVE' } }),
    prisma.rewardRedemption.findMany({ where: { userId } }),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);

  const { totalPoints, totalInvites } = userStats;
  const { nationalRank, schoolRank, marketRank } = userRankInfo;

  const rewardsProgress = rewards.map((reward) => {
    const redemption = userRedemptions.find((r) => r.rewardId === reward.id);
    let unlockStatus = 'LOCKED';

    if (redemption) {
      unlockStatus = redemption.status; // REQUESTED, APPROVED, etc.
    } else {
      let meetsCriteria = true;
      if (reward.requiredPoints && totalPoints < reward.requiredPoints) meetsCriteria = false;
      if (reward.requiredInvites && totalInvites < reward.requiredInvites) meetsCriteria = false;
      if (reward.requiredRank && (!nationalRank || nationalRank > reward.requiredRank)) meetsCriteria = false;

      if (meetsCriteria) {
        unlockStatus = 'UNLOCKED';
      }
    }

    // Calculate progress percentages towards this reward
    let pointsPercent = 100;
    let invitesPercent = 100;
    let rankPercent = 100;

    if (reward.requiredPoints && reward.requiredPoints > 0) {
      pointsPercent = Math.min(Math.round((totalPoints / reward.requiredPoints) * 100), 100);
    }
    if (reward.requiredInvites && reward.requiredInvites > 0) {
      invitesPercent = Math.min(Math.round((totalInvites / reward.requiredInvites) * 100), 100);
    }
    if (reward.requiredRank && reward.requiredRank > 0 && nationalRank) {
      rankPercent = nationalRank <= reward.requiredRank ? 100 : Math.min(Math.round((reward.requiredRank / nationalRank) * 100), 100);
    }

    return {
      rewardId: reward.id,
      title: reward.title,
      description: reward.description,
      rewardType: reward.rewardType,
      unlockType: reward.unlockType,
      requiredPoints: reward.requiredPoints,
      requiredInvites: reward.requiredInvites,
      requiredRank: reward.requiredRank,
      progress: {
        points: { current: totalPoints, required: reward.requiredPoints || 0, percent: pointsPercent },
        invites: { current: totalInvites, required: reward.requiredInvites || 0, percent: invitesPercent },
        rank: { current: nationalRank || null, required: reward.requiredRank || null, percent: rankPercent },
      },
      unlockStatus,
    };
  });

  return {
    totalPoints,
    totalInvites,
    ranks: {
      nationalRank,
      schoolRank,
      marketRank,
    },
    rewardsProgress,
  };
};

// Admin Methods
export const createReward = async (data) => {
  return prisma.reward.create({ data });
};

export const listRewards = async () => {
  return prisma.reward.findMany({ orderBy: { createdAt: 'desc' } });
};

export const updateReward = async (id, data) => {
  return prisma.reward.update({
    where: { id },
    data,
  });
};

export const listRedemptions = async (status) => {
  const where = status ? { status } : {};
  return prisma.rewardRedemption.findMany({
    where,
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      reward: { select: { id: true, title: true, rewardType: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const updateRedemptionStatus = async (id, status) => {
  const data = { status };
  if (status === 'REDEEMED') {
    data.redeemedAt = new Date();
  }

  return prisma.rewardRedemption.update({
    where: { id },
    data,
  });
};
