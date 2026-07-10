import bcrypt from 'bcryptjs';
import prisma from '../config/db.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { generateRandomToken, hashToken, signJwt } from '../utils/token.util.js';
import * as emailService from './email.service.js';
import { MESSAGES, ROLES } from '../constants/index.js';

const magicLinkExpiry = () =>
  new Date(Date.now() + env.magicLinkExpiryMinutes * 60 * 1000);

/**
 * Creates a single-use magic token for the user and returns the full login URL.
 */
export const createMagicLink = async (userId, tx = prisma) => {
  const rawToken = generateRandomToken();

  await tx.magicLinkToken.create({
    data: {
      userId,
      tokenHash: hashToken(rawToken),
      expiresAt: magicLinkExpiry(),
    },
  });

  return `${env.appUrl}/auth/verify?token=${rawToken}`;
};

export const requestMagicLink = async (email) => {
  let user = await prisma.user.findUnique({ where: { email } });

  // If in development mode and user doesn't exist, auto-create them for easy testing
  if (!user && env.nodeEnv !== 'production') {
    const { generateUniqueReferralCode } = await import('./referral.service.js');
    const referralCode = await generateUniqueReferralCode();
    user = await prisma.user.create({
      data: {
        email,
        fullName: email.split('@')[0],
        role: ROLES.NORMAL_USER,
        referralCode,
      },
    });
    console.log(`[Dev] Auto-created test user for magic link login: ${email}`);
  }

  if (!user || user.role === ROLES.ADMIN) {
    return null;
  }

  const magicLink = await createMagicLink(user.id);
  await emailService.sendMagicLinkEmail(user.email, magicLink);

  return magicLink;
};

export const verifyMagicLink = async (rawToken) => {
  const tokenRecord = await prisma.magicLinkToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
  });

  if (!tokenRecord || tokenRecord.usedAt) {
    throw ApiError.unauthorized(MESSAGES.MAGIC_LINK_INVALID);
  }

  if (tokenRecord.expiresAt < new Date()) {
    throw ApiError.gone(MESSAGES.MAGIC_LINK_EXPIRED);
  }

  const now = new Date();
  const [, user] = await prisma.$transaction([
    prisma.magicLinkToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: now },
    }),
    prisma.user.update({
      where: { id: tokenRecord.userId },
      data: { emailVerifiedAt: now, lastLoginAt: now },
    }),
  ]);

  return { user, token: signJwt({ sub: user.id, role: user.role }) };
};

export const adminLogin = async (email, password) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || user.role !== ROLES.ADMIN || !user.passwordHash) {
    throw ApiError.unauthorized(MESSAGES.INVALID_CREDENTIALS);
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw ApiError.unauthorized(MESSAGES.INVALID_CREDENTIALS);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return { user, token: signJwt({ sub: user.id, role: user.role }) };
};

export const toPublicUser = (user) => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  age: user.age,
  role: user.role,
  schoolId: user.schoolId,
  marketId: user.marketId,
  referralCode: user.referralCode,
  waitlistPosition: user.waitlistPosition,
  onboardingCompletedAt: user.onboardingCompletedAt,
  emailVerifiedAt: user.emailVerifiedAt,
  createdAt: user.createdAt,
});
