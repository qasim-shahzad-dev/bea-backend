import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';

/**
 * Awards points to a user based on a specific action defined in PointRules.
 * 
 * @param {string} userId - The ID of the user receiving points
 * @param {string} action - The action identifier (e.g., 'SUBMIT_PROMPT', 'REFER_FRIEND')
 * @param {object} context - Context object containing sourceType and sourceId
 * @param {string} [context.sourceType] - The type of source (e.g., 'PROMPT_RESPONSE', 'REFERRAL')
 * @param {string} [context.sourceId] - The ID of the source entity
 * @param {string} [context.competitionId] - The ID of the current competition, if applicable
 * @param {string} [context.scope] - Any specific scope for the points
 */
export const awardPoints = async (userId, action, context = {}) => {
  const { sourceType = 'SYSTEM', sourceId = null, competitionId = null, scope = null } = context;

  // 1. Fetch the rule for the action
  const rule = await prisma.pointRule.findUnique({
    where: { action },
  });

  if (!rule) {
    console.warn(`[PointsEngine] No PointRule found for action: ${action}. Skipping points award.`);
    return null;
  }

  const pointsToAward = rule.points;

  if (pointsToAward === 0) {
    return null; // No points to award
  }

  // 2. Create the Ledger entry
  const ledgerEntry = await prisma.pointsLedger.create({
    data: {
      userId,
      points: pointsToAward,
      pointCategory: action,
      sourceType,
      sourceId,
      competitionId,
      scope,
    },
  });

  return ledgerEntry;
};

export const listPointsLedger = async ({ userId, competitionId, pointCategory, scope, page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  const where = {};
  if (userId) where.userId = userId;
  if (competitionId) where.competitionId = competitionId;
  if (pointCategory) where.pointCategory = pointCategory;
  if (scope) where.scope = scope;

  const [total, items] = await Promise.all([
    prisma.pointsLedger.count({ where }),
    prisma.pointsLedger.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        competition: { select: { id: true, title: true } },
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

export const adjustPoints = async ({ userId, points, pointCategory = 'admin_adjustment', scope = 'national', competitionId, adminId }) => {
  const targetUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!targetUser) {
    throw ApiError.notFound('Target user not found');
  }

  let finalCompetitionId = competitionId;
  if (!finalCompetitionId) {
    const activeComp = await prisma.competition.findFirst({
      where: {
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
        status: { not: 'ARCHIVED' },
      },
    });
    finalCompetitionId = activeComp?.id || null;
  }

  const ledgerEntry = await prisma.pointsLedger.create({
    data: {
      userId,
      points,
      pointCategory,
      sourceType: 'admin_adjustment',
      sourceId: adminId,
      competitionId: finalCompetitionId,
      scope,
    },
  });

  return ledgerEntry;
};
