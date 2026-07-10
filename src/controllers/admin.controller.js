import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as ambassadorService from '../services/ambassador.service.js';
import * as userService from '../services/user.service.js';
import * as referralService from '../services/referral.service.js';
import * as leaderboardService from '../services/leaderboard.service.js';
import { MESSAGES } from '../constants/index.js';

export const inviteAmbassador = asyncHandler(async (req, res) => {
  const { invite, inviteLink } = await ambassadorService.createInvite({
    email: req.validated.body.email,
    adminId: req.user.id,
  });

  sendSuccess(res, {
    statusCode: 201,
    message: MESSAGES.INVITE_SENT,
    data: {
      invite: {
        id: invite.id,
        email: invite.email,
        status: invite.status,
        expiresAt: invite.expiresAt,
      },
      inviteLink,
    },
  });
});

export const listInvites = asyncHandler(async (req, res) => {
  const data = await ambassadorService.listInvites(req.validated.query);
  sendSuccess(res, { data });
});

export const revokeInvite = asyncHandler(async (req, res) => {
  await ambassadorService.revokeInvite(req.validated.params.id);
  sendSuccess(res, { message: MESSAGES.INVITE_REVOKE_SUCCESS });
});

export const listAmbassadors = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const data = await userService.listUsers({ role: 'AMBASSADOR', page, limit });
  sendSuccess(res, { data });
});

export const removeAmbassador = asyncHandler(async (req, res) => {
  const user = await ambassadorService.removeAmbassador(req.params.id);
  sendSuccess(res, { message: 'Ambassador removed successfully.', data: user });
});

export const listReferrals = asyncHandler(async (req, res) => {
  const data = await referralService.listReferrals(req.query);
  sendSuccess(res, { data });
});

export const getLeaderboards = asyncHandler(async (req, res) => {
  const [national, ambassador] = await Promise.all([
    leaderboardService.getLeaderboard('national'),
    ambassadorService.getAmbassadorLeaderboard(),
  ]);
  sendSuccess(res, { data: { national, ambassador } });
});

export const getAmbassadorReferralTree = asyncHandler(async (req, res) => {
  const tree = await referralService.getReferralTree(req.params.id);
  sendSuccess(res, { data: tree });
});

export const exportData = asyncHandler(async (req, res) => {
  const { type } = req.params;
  let headers = [];
  let rows = [];

  // Query database based on type
  switch (type) {
    case 'users': {
      headers = ['ID', 'Email', 'Full Name', 'Role', 'Status', 'School ID', 'Market ID', 'Referral Code', 'Referral Depth', 'Waitlist Position', 'Created At'];
      const users = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
      });
      rows = users.map((u) => [
        u.id,
        u.email,
        u.fullName || '',
        u.role,
        u.status,
        u.schoolId || '',
        u.marketId || '',
        u.referralCode,
        u.referralDepth,
        u.waitlistPosition || '',
        u.createdAt.toISOString(),
      ]);
      break;
    }
    case 'ambassadors': {
      headers = ['ID', 'Email', 'Full Name', 'Status', 'School ID', 'Market ID', 'Referral Code', 'Created At'];
      const ambassadors = await prisma.user.findMany({
        where: { role: 'AMBASSADOR' },
        orderBy: { createdAt: 'desc' },
      });
      rows = ambassadors.map((u) => [
        u.id,
        u.email,
        u.fullName || '',
        u.status,
        u.schoolId || '',
        u.marketId || '',
        u.referralCode,
        u.createdAt.toISOString(),
      ]);
      break;
    }
    case 'referrals': {
      headers = ['ID', 'Referrer User ID', 'Referred User ID', 'Root Ambassador ID', 'Referral Depth', 'Referral Code Used', 'Status', 'IP Address', 'User Agent', 'Created At'];
      const referrals = await prisma.referral.findMany({
        orderBy: { createdAt: 'desc' },
      });
      rows = referrals.map((r) => [
        r.id,
        r.referrerUserId,
        r.referredUserId,
        r.rootAmbassadorId || '',
        r.referralDepth,
        r.referralCodeUsed,
        r.status,
        r.ipAddress || '',
        r.userAgent || '',
        r.createdAt.toISOString(),
      ]);
      break;
    }
    case 'points': {
      headers = ['ID', 'User ID', 'Points', 'Category', 'Source Type', 'Source ID', 'Competition ID', 'Scope', 'Created At'];
      const ledger = await prisma.pointsLedger.findMany({
        orderBy: { createdAt: 'desc' },
      });
      rows = ledger.map((pl) => [
        pl.id,
        pl.userId,
        pl.points,
        pl.pointCategory,
        pl.sourceType,
        pl.sourceId || '',
        pl.competitionId || '',
        pl.scope || '',
        pl.createdAt.toISOString(),
      ]);
      break;
    }
    case 'rewards': {
      headers = ['ID', 'Title', 'Description', 'Reward Type', 'Unlock Type', 'Required Points', 'Required Invites', 'Required Rank', 'Quantity', 'Status', 'Created At'];
      const rewards = await prisma.reward.findMany({
        orderBy: { createdAt: 'desc' },
      });
      rows = rewards.map((rw) => [
        rw.id,
        rw.title,
        rw.description || '',
        rw.rewardType,
        rw.unlockType,
        rw.requiredPoints || '',
        rw.requiredInvites || '',
        rw.requiredRank || '',
        rw.quantity || '',
        rw.status,
        rw.createdAt.toISOString(),
      ]);
      break;
    }
    default: {
      return res.status(400).json({ success: false, message: 'Invalid export type. Supported types: users, ambassadors, referrals, points, rewards.' });
    }
  }

  // Format cells to escape commas/quotes
  const formatCell = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val).replace(/"/g, '""');
    return str.includes(',') || str.includes('\n') || str.includes('"') ? `"${str}"` : str;
  };

  let csvContent = headers.map(formatCell).join(',') + '\n';
  rows.forEach((row) => {
    csvContent += row.map(formatCell).join(',') + '\n';
  });

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=export_${type}_${new Date().toISOString().split('T')[0]}.csv`);
  return res.send(csvContent);
});

