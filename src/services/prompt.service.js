import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { MESSAGES, ENTITY_STATUS } from '../constants/index.js';
import { getActiveCompetition } from './competition.service.js';

export const createPrompt = async (data, adminId) => {
  // A prompt must belong to an active or upcoming competition based on date.
  // The SRS says "admin can schedule prompts for each day of competition".
  // For simplicity, we just link it to the competition that covers promptDate.
  const competition = await prisma.competition.findFirst({
    where: {
      startDate: { lte: data.promptDate },
      endDate: { gte: data.promptDate },
      status: { not: 'ARCHIVED' },
    },
  });

  if (!competition) {
    throw ApiError.badRequest('No valid competition found for the given prompt date.');
  }

  // Prevent multiple prompts on the same day for the same competition
  const startOfDay = new Date(data.promptDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(data.promptDate);
  endOfDay.setHours(23, 59, 59, 999);

  const existing = await prisma.prompt.findFirst({
    where: {
      competitionId: competition.id,
      promptDate: { gte: startOfDay, lte: endOfDay },
    },
  });

  if (existing) {
    throw ApiError.conflict('A prompt already exists for this date.');
  }

  return await prisma.prompt.create({
    data: {
      title: data.title,
      description: data.description,
      promptDate: data.promptDate,
      competitionId: competition.id,
      createdByAdminId: adminId,
    },
  });
};

export const updatePrompt = async (id, data) => {
  const prompt = await prisma.prompt.findUnique({ where: { id } });
  if (!prompt) {
    throw ApiError.notFound('Prompt not found');
  }

  return await prisma.prompt.update({
    where: { id },
    data,
  });
};

export const listPromptsAdmin = async ({ competitionId, status, page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  const where = {};
  if (competitionId) where.competitionId = competitionId;
  if (status) where.status = status;

  const [total, items] = await Promise.all([
    prisma.prompt.count({ where }),
    prisma.prompt.findMany({
      where,
      skip,
      take: limit,
      orderBy: { promptDate: 'desc' },
      include: {
        _count: { select: { responses: true } },
      },
    }),
  ]);

  return {
    items,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const getTodayPrompt = async () => {
  const competition = await getActiveCompetition();
  if (!competition) {
    throw ApiError.notFound('No active competition right now.');
  }

  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const prompt = await prisma.prompt.findFirst({
    where: {
      competitionId: competition.id,
      promptDate: { gte: startOfDay, lte: endOfDay },
      status: ENTITY_STATUS.ACTIVE,
    },
  });

  if (!prompt) {
    throw ApiError.notFound('No prompt found for today.');
  }

  return prompt;
};

export const listPromptsArchive = async ({ page = 1, limit = 20 }) => {
  const competition = await getActiveCompetition();
  if (!competition) {
    throw ApiError.notFound('No active competition right now.');
  }

  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const skip = (page - 1) * limit;
  const where = {
    competitionId: competition.id,
    promptDate: { lt: startOfDay }, // past days
    status: ENTITY_STATUS.ACTIVE,
  };

  const [total, items] = await Promise.all([
    prisma.prompt.count({ where }),
    prisma.prompt.findMany({
      where,
      skip,
      take: limit,
      orderBy: { promptDate: 'desc' },
      include: {
        _count: { select: { responses: true } },
      },
    }),
  ]);

  return {
    items,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const calculateAndAwardPromptWinners = async (promptId) => {
  const prompt = await prisma.prompt.findUnique({
    where: { id: promptId },
  });

  if (!prompt) {
    throw ApiError.notFound('Prompt not found');
  }

  const responses = await prisma.promptResponse.findMany({
    where: { promptId },
    orderBy: [
      { likesCount: 'desc' },
      { commentsCount: 'desc' },
      { createdAt: 'asc' },
    ],
  });

  if (responses.length === 0) {
    return { message: 'No responses to evaluate.', awardsCount: 0 };
  }

  const responseIds = responses.map((r) => r.id);

  const existingBonus = await prisma.pointsLedger.findFirst({
    where: {
      pointCategory: 'winner_bonus',
      sourceType: 'prompt_response_winner',
      sourceId: { in: responseIds },
    },
  });

  if (existingBonus) {
    throw ApiError.conflict('Winners have already been calculated and awarded for this prompt.');
  }

  const transactions = [];

  const createAward = (userId, responseId, points, scope) => {
    return prisma.pointsLedger.create({
      data: {
        userId,
        competitionId: prompt.competitionId,
        sourceType: 'prompt_response_winner',
        sourceId: responseId,
        points,
        pointCategory: 'winner_bonus',
        scope,
      },
    });
  };

  const nationalPrizes = [1000, 500, 250];
  for (let i = 0; i < Math.min(responses.length, 3); i++) {
    const r = responses[i];
    transactions.push(createAward(r.userId, r.id, nationalPrizes[i], 'national'));
  }

  const campusPrizes = [100, 50, 25];
  const responsesBySchool = {};
  responses.forEach((r) => {
    if (r.schoolId) {
      if (!responsesBySchool[r.schoolId]) responsesBySchool[r.schoolId] = [];
      responsesBySchool[r.schoolId].push(r);
    }
  });

  Object.keys(responsesBySchool).forEach((schoolId) => {
    const schoolResponses = responsesBySchool[schoolId];
    for (let i = 0; i < Math.min(schoolResponses.length, 3); i++) {
      const r = schoolResponses[i];
      transactions.push(createAward(r.userId, r.id, campusPrizes[i], 'campus'));
    }
  });

  const marketPrizes = [300, 150, 75];
  const responsesByMarket = {};
  responses.forEach((r) => {
    if (r.marketId) {
      if (!responsesByMarket[r.marketId]) responsesByMarket[r.marketId] = [];
      responsesByMarket[r.marketId].push(r);
    }
  });

  Object.keys(responsesByMarket).forEach((marketId) => {
    const marketResponses = responsesByMarket[marketId];
    for (let i = 0; i < Math.min(marketResponses.length, 3); i++) {
      const r = marketResponses[i];
      transactions.push(createAward(r.userId, r.id, marketPrizes[i], 'market'));
    }
  });

  await prisma.$transaction(transactions);

  return { message: 'Winners successfully calculated and points awarded.', awardsCount: transactions.length };
};

