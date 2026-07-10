import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import * as emailService from './email.service.js';

/**
 * Send an admin message.
 * Persists the message record and optionally delivers via forum post or email.
 */
export const sendMessage = async ({ title, body, targetType, targetId, deliveryChannel, adminId }) => {
  // Validate targetId is provided when targeting a specific school or market
  if ((targetType === 'school' || targetType === 'market') && !targetId) {
    throw ApiError.badRequest(`targetId is required when targeting a ${targetType}.`);
  }

  const message = await prisma.adminMessage.create({
    data: {
      title,
      body,
      targetType,
      targetId: targetId || null,
      deliveryChannel,
      createdByAdminId: adminId,
    },
  });

  // If delivery channel includes forum, create a pinned forum post
  if (deliveryChannel === 'forum' || deliveryChannel === 'both') {
    let scope = 'NATIONAL';
    let schoolId = null;
    let marketId = null;

    if (targetType === 'school') {
      scope = 'CAMPUS';
      schoolId = targetId;
    } else if (targetType === 'market') {
      scope = 'MARKET';
      marketId = targetId;
    }

    await prisma.forumPost.create({
      data: {
        userId: adminId,
        scope,
        schoolId,
        marketId,
        title: `[Announcement] ${title}`,
        body,
        isPinned: true,
      },
    });
  }

  if (deliveryChannel === 'email' || deliveryChannel === 'both') {
    let users = [];
    if (targetType === 'all') {
      users = await prisma.user.findMany({ select: { email: true } });
    } else if (targetType === 'ambassadors') {
      users = await prisma.user.findMany({ where: { role: 'AMBASSADOR' }, select: { email: true } });
    } else if (targetType === 'school') {
      users = await prisma.user.findMany({ where: { schoolId: targetId }, select: { email: true } });
    } else if (targetType === 'market') {
      users = await prisma.user.findMany({ where: { marketId: targetId }, select: { email: true } });
    }

    // Send emails asynchronously in the background so we don't block the request response
    Promise.all(
      users.map((u) =>
        emailService.sendEmail({
          to: u.email,
          subject: title,
          html: `<p>${body}</p>`,
        })
      )
    ).catch((err) => {
      console.error(`[AdminMessage] Failed sending bulk emails:`, err);
    });
  }

  return message;
};

export const listMessages = async ({ page = 1, limit = 20 }) => {
  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const skip = (pageNum - 1) * limitNum;

  const [total, messages] = await Promise.all([
    prisma.adminMessage.count(),
    prisma.adminMessage.findMany({
      skip,
      take: limitNum,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  return {
    items: messages,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};
