import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { MESSAGES, COMPETITION_STATUS } from '../constants/index.js';

/**
 * Checks if any non-archived competition overlaps with the given date range.
 * Prevents admin from creating two competitions that run at the same time.
 */
const checkDateOverlap = async (startDate, endDate, excludeId = null) => {
  const where = {
    status: { not: COMPETITION_STATUS.ARCHIVED },
    AND: [
      { startDate: { lt: endDate } },
      { endDate: { gt: startDate } },
    ],
  };
  if (excludeId) {
    where.id = { not: excludeId };
  }

  const overlapping = await prisma.competition.findFirst({ where });
  if (overlapping) {
    throw ApiError.conflict(MESSAGES.COMPETITION_DATE_CONFLICT);
  }
};

/**
 * Automatically computes competition status based on current date/time.
 * Called on read operations to keep status accurate without cron jobs.
 */
const computeStatus = (competition) => {
  const now = new Date();
  let computedStatus = competition.status;

  if (competition.status === COMPETITION_STATUS.ARCHIVED) {
    return competition;
  }

  if (now < competition.startDate) {
    computedStatus = COMPETITION_STATUS.UPCOMING;
  } else if (now >= competition.startDate && now <= competition.endDate) {
    computedStatus = COMPETITION_STATUS.ACTIVE;
  } else if (competition.gracePeriodEndDate && now <= competition.gracePeriodEndDate) {
    computedStatus = COMPETITION_STATUS.GRACE_PERIOD;
  } else {
    computedStatus = COMPETITION_STATUS.ENDED;
  }

  return { ...competition, status: computedStatus };
};

/**
 * Syncs the database status if the computed status differs from the stored one.
 */
const syncStatus = async (competition) => {
  const updated = computeStatus(competition);
  if (updated.status !== competition.status) {
    await prisma.competition.update({
      where: { id: competition.id },
      data: { status: updated.status },
    });
  }
  return updated;
};

export const createCompetition = async (data, adminId) => {
  if (data.endDate <= data.startDate) {
    throw ApiError.badRequest(MESSAGES.COMPETITION_END_BEFORE_START);
  }

  await checkDateOverlap(data.startDate, data.endDate);

  // Auto-calculate grace period if not provided (7 days after end date per SRS)
  const gracePeriodEndDate = data.gracePeriodEndDate
    || new Date(new Date(data.endDate).getTime() + 7 * 24 * 60 * 60 * 1000);

  // Auto-compute initial status
  const now = new Date();
  let status = COMPETITION_STATUS.UPCOMING;
  if (now >= data.startDate && now <= data.endDate) {
    status = COMPETITION_STATUS.ACTIVE;
  }

  const competition = await prisma.competition.create({
    data: {
      title: data.title,
      description: data.description,
      startDate: data.startDate,
      endDate: data.endDate,
      gracePeriodEndDate,
      status,
      createdByAdminId: adminId,
    },
  });

  return competition;
};

export const getCompetitionById = async (id) => {
  const competition = await prisma.competition.findUnique({
    where: { id },
    include: {
      _count: {
        select: { pointsEntries: true },
      },
    },
  });

  if (!competition) {
    throw ApiError.notFound(MESSAGES.COMPETITION_NOT_FOUND);
  }

  return syncStatus(competition);
};

export const updateCompetition = async (id, data) => {
  const competition = await getCompetitionById(id);

  // If dates are being changed, validate them
  const newStart = data.startDate || competition.startDate;
  const newEnd = data.endDate || competition.endDate;

  if (newEnd <= newStart) {
    throw ApiError.badRequest(MESSAGES.COMPETITION_END_BEFORE_START);
  }

  if (data.startDate || data.endDate) {
    await checkDateOverlap(newStart, newEnd, id);
  }

  return await prisma.competition.update({
    where: { id },
    data,
  });
};

export const deleteCompetition = async (id) => {
  const competition = await getCompetitionById(id);

  // Cannot delete an active or grace period competition
  if (
    competition.status === COMPETITION_STATUS.ACTIVE ||
    competition.status === COMPETITION_STATUS.GRACE_PERIOD
  ) {
    throw ApiError.badRequest(MESSAGES.COMPETITION_CANNOT_DELETE_ACTIVE);
  }

  // Soft-delete by archiving
  return await prisma.competition.update({
    where: { id },
    data: { status: COMPETITION_STATUS.ARCHIVED },
  });
};

export const extendCompetition = async (id, { newEndDate, gracePeriodEndDate }) => {
  const competition = await getCompetitionById(id);

  if (newEndDate <= competition.startDate) {
    throw ApiError.badRequest(MESSAGES.COMPETITION_END_BEFORE_START);
  }

  await checkDateOverlap(competition.startDate, newEndDate, id);

  const updatedGracePeriod = gracePeriodEndDate
    || new Date(new Date(newEndDate).getTime() + 7 * 24 * 60 * 60 * 1000);

  return await prisma.competition.update({
    where: { id },
    data: {
      endDate: newEndDate,
      gracePeriodEndDate: updatedGracePeriod,
      isExtended: true,
    },
  });
};

export const listCompetitions = async ({ status, page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;

  const where = {};
  if (status) {
    where.status = status;
  }

  const [total, items] = await Promise.all([
    prisma.competition.count({ where }),
    prisma.competition.findMany({
      where,
      skip,
      take: limit,
      orderBy: { startDate: 'desc' },
      include: {
        _count: {
          select: { pointsEntries: true },
        },
      },
    }),
  ]);

  // Sync computed statuses for all returned competitions
  const syncedItems = await Promise.all(items.map(syncStatus));

  return {
    items: syncedItems,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Returns the currently active competition, if one exists.
 * Useful for user-facing APIs (prompts, points, leaderboards).
 */
export const getActiveCompetition = async () => {
  const now = new Date();

  const competition = await prisma.competition.findFirst({
    where: {
      startDate: { lte: now },
      endDate: { gte: now },
      status: { not: COMPETITION_STATUS.ARCHIVED },
    },
  });

  if (!competition) {
    return null;
  }

  return syncStatus(competition);
};

export const listAllCompetitions = async ({ status } = {}) => {
  const where = {};
  if (status) {
    where.status = status;
  }
  const items = await prisma.competition.findMany({
    where,
    orderBy: { startDate: 'desc' },
  });
  return await Promise.all(items.map(syncStatus));
};
