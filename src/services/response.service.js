import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { POINT_ACTIONS, POINT_CATEGORIES, DEFAULT_POINT_RULES } from '../constants/index.js';
import { getActiveCompetition } from './competition.service.js';

/**
 * Helper to check if user already earned points for a specific category today
 */
const hasEarnedPointsToday = async (userId, competitionId, category) => {
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const entry = await prisma.pointsLedger.findFirst({
    where: {
      userId,
      competitionId,
      pointCategory: category,
      createdAt: { gte: startOfDay, lte: endOfDay },
    },
  });

  return !!entry;
};

/**
 * Helper to award points if not already earned today
 */
const awardDailyPointsIfEligible = async (tx, userId, competitionId, category, actionName, sourceId) => {
  const earned = await hasEarnedPointsToday(userId, competitionId, category);
  if (!earned) {
    const rule = await tx.pointRule.findUnique({ where: { action: actionName } });
    const points = rule ? rule.points : 5; // Fallback to 5 based on SRS

    await tx.pointsLedger.create({
      data: {
        userId,
        competitionId,
        sourceType: 'prompt_engagement',
        sourceId,
        points,
        pointCategory: category,
        scope: 'national', // Defaults to national, could be dynamic
      },
    });
  }
};

export const submitResponse = async (promptId, user, responseText) => {
  const prompt = await prisma.prompt.findUnique({
    where: { id: promptId },
    include: { competition: true },
  });

  if (!prompt) throw ApiError.notFound('Prompt not found');
  
  const now = new Date();
  if (
    now < prompt.competition.startDate ||
    now > prompt.competition.endDate ||
    prompt.competition.status === 'ARCHIVED'
  ) {
    throw ApiError.badRequest('Cannot respond. Competition is not active.');
  }

  // Check unique constraint manually to return a nice message
  const existing = await prisma.promptResponse.findUnique({
    where: { promptId_userId: { promptId, userId: user.id } },
  });
  if (existing) {
    throw ApiError.conflict('You have already submitted a response for this prompt.');
  }

  return await prisma.$transaction(async (tx) => {
    const response = await tx.promptResponse.create({
      data: {
        promptId,
        userId: user.id,
        schoolId: user.schoolId,
        marketId: user.marketId,
        responseText,
      },
    });

    await awardDailyPointsIfEligible(
      tx,
      user.id,
      prompt.competitionId,
      POINT_CATEGORIES.PROMPT,
      POINT_ACTIONS.PROMPT_RESPONSE,
      response.id
    );

    return response;
  });
};

export const listResponses = async ({ promptId, scope, search, sortBy = 'liked', user, page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  const where = { promptId };

  if (scope === 'campus') {
    if (!user.schoolId) throw ApiError.badRequest('You are not assigned to a school.');
    where.schoolId = user.schoolId;
  } else if (scope === 'market') {
    if (!user.marketId) throw ApiError.badRequest('You are not assigned to a market.');
    where.marketId = user.marketId;
  }

  if (search && search.trim() !== '') {
    where.OR = [
      { responseText: { contains: search, mode: 'insensitive' } },
      { school: { name: { contains: search, mode: 'insensitive' } } },
      { market: { name: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const orderBy = sortBy === 'recent'
    ? { createdAt: 'desc' }
    : { likesCount: 'desc' };

  const [total, items, prompt] = await Promise.all([
    prisma.promptResponse.count({ where }),
    prisma.promptResponse.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        user: { select: { id: true, fullName: true } },
        school: { select: { id: true, name: true, imageUrl: true, city: true, state: true } },
        market: { select: { id: true, name: true } },
        likes: {
          where: { userId: user.id },
          select: { id: true },
        },
      },
    }),
    prisma.prompt.findUnique({
      where: { id: promptId },
      select: { id: true, title: true, description: true, promptDate: true },
    }),
  ]);

  const formattedItems = items.map((item) => {
    const { likes, ...rest } = item;
    return {
      ...rest,
      isLiked: likes.length > 0,
    };
  });

  return {
    prompt,
    items: formattedItems,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const likeResponse = async (responseId, user) => {
  const response = await prisma.promptResponse.findUnique({
    where: { id: responseId },
    include: { prompt: true },
  });

  if (!response) throw ApiError.notFound('Response not found');

  const existingLike = await prisma.like.findUnique({
    where: { userId_responseId: { userId: user.id, responseId } },
  });

  if (existingLike) {
    throw ApiError.conflict('You already liked this response.');
  }

  return await prisma.$transaction(async (tx) => {
    const like = await tx.like.create({
      data: { userId: user.id, responseId },
    });

    await tx.promptResponse.update({
      where: { id: responseId },
      data: { likesCount: { increment: 1 } },
    });

    await awardDailyPointsIfEligible(
      tx,
      user.id,
      response.prompt.competitionId,
      POINT_CATEGORIES.LIKE,
      POINT_ACTIONS.LIKE,
      responseId
    );

    return like;
  });
};

export const commentOnResponse = async (responseId, user, commentText) => {
  const response = await prisma.promptResponse.findUnique({
    where: { id: responseId },
    include: { prompt: true },
  });

  if (!response) throw ApiError.notFound('Response not found');

  return await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: { userId: user.id, responseId, commentText },
    });

    await tx.promptResponse.update({
      where: { id: responseId },
      data: { commentsCount: { increment: 1 } },
    });

    await awardDailyPointsIfEligible(
      tx,
      user.id,
      response.prompt.competitionId,
      POINT_CATEGORIES.COMMENT,
      POINT_ACTIONS.COMMENT,
      responseId
    );

    return comment;
  });
};

export const listComments = async ({ responseId, page = 1, limit = 20 }) => {
  const response = await prisma.promptResponse.findUnique({
    where: { id: responseId },
  });
  if (!response) throw ApiError.notFound('Response not found');

  const skip = (page - 1) * limit;

  const [total, items] = await Promise.all([
    prisma.comment.count({ where: { responseId } }),
    prisma.comment.findMany({
      where: { responseId },
      skip,
      take: limit,
      orderBy: { createdAt: 'asc' },
      include: {
        user: { select: { id: true, fullName: true } },
      },
    }),
  ]);

  return {
    items,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const listResponsesAdmin = async ({ promptId, schoolId, marketId, page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  const where = { promptId };

  if (schoolId) where.schoolId = schoolId;
  if (marketId) where.marketId = marketId;

  const [total, items] = await Promise.all([
    prisma.promptResponse.count({ where }),
    prisma.promptResponse.findMany({
      where,
      skip,
      take: limit,
      orderBy: { likesCount: 'desc' },
      include: {
        user: { select: { id: true, fullName: true, email: true, school: { select: { name: true } } } },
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
