import prisma from '../config/db.js';
import ApiError from '../utils/ApiError.js';

export const createPost = async (user, data) => {
  // Validate scope against user's assigned school/market
  let schoolId = null;
  let marketId = null;

  if (data.scope === 'CAMPUS') {
    if (!user.schoolId) throw ApiError.forbidden('You must be assigned to a school to post in the Campus forum.');
    schoolId = user.schoolId;
    marketId = user.marketId;
  } else if (data.scope === 'MARKET') {
    if (!user.marketId) throw ApiError.forbidden('You must be assigned to a market to post in the Market forum.');
    marketId = user.marketId;
  }

  return prisma.forumPost.create({
    data: {
      userId: user.id,
      scope: data.scope,
      schoolId,
      marketId,
      title: data.title,
      body: data.body,
    },
    include: {
      user: {
        select: { id: true, fullName: true, schoolId: true },
      },
    },
  });
};

export const listPosts = async (user, filters) => {
  const { scope, search, sortBy, page = 1, limit = 10 } = filters;
  const skip = (page - 1) * limit;

  const where = { status: 'ACTIVE' };

  if (scope === 'CAMPUS') {
    where.scope = 'CAMPUS';
    where.schoolId = user.schoolId;
  } else if (scope === 'MARKET') {
    where.scope = 'MARKET';
    where.marketId = user.marketId;
  } else if (scope === 'NATIONAL') {
    where.scope = 'NATIONAL';
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { body: { contains: search, mode: 'insensitive' } },
    ];
  }

  const orderBy = [
    { isPinned: 'desc' }, // Pinned posts always on top
  ];

  if (sortBy === 'popular') {
    orderBy.push({ likesCount: 'desc' });
  } else {
    orderBy.push({ createdAt: 'desc' });
  }

  const [total, posts] = await Promise.all([
    prisma.forumPost.count({ where }),
    prisma.forumPost.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        user: { select: { id: true, fullName: true, role: true } },
      },
    }),
  ]);

  return { total, page, limit, totalPages: Math.ceil(total / limit), data: posts };
};

export const getPost = async (id) => {
  const post = await prisma.forumPost.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, fullName: true, role: true } },
      comments: {
        where: { status: 'ACTIVE' },
        include: {
          user: { select: { id: true, fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!post || post.status !== 'ACTIVE') {
    throw ApiError.notFound('Post not found.');
  }

  return post;
};

export const likePost = async (userId, postId) => {
  const existingLike = await prisma.forumLike.findUnique({
    where: { userId_postId: { userId, postId } },
  });

  if (existingLike) {
    throw ApiError.conflict('You have already liked this post.');
  }

  return prisma.$transaction(async (tx) => {
    const like = await tx.forumLike.create({
      data: { userId, postId },
    });

    await tx.forumPost.update({
      where: { id: postId },
      data: { likesCount: { increment: 1 } },
    });

    return like;
  });
};

export const commentOnPost = async (userId, postId, commentText) => {
  return prisma.$transaction(async (tx) => {
    const comment = await tx.forumComment.create({
      data: { userId, postId, commentText },
      include: {
        user: { select: { id: true, fullName: true } },
      },
    });

    await tx.forumPost.update({
      where: { id: postId },
      data: { commentsCount: { increment: 1 } },
    });

    return comment;
  });
};

export const togglePin = async (id, isPinned) => {
  return prisma.forumPost.update({
    where: { id },
    data: { isPinned },
  });
};

export const deletePost = async (id) => {
  return prisma.forumPost.update({
    where: { id },
    data: { status: 'INACTIVE' },
  });
};

export const deleteComment = async (id) => {
  return prisma.forumComment.update({
    where: { id },
    data: { status: 'INACTIVE' },
  });
};
