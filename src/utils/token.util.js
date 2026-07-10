import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { AUTH } from '../constants/index.js';

export const generateRandomToken = () =>
  crypto.randomBytes(AUTH.MAGIC_TOKEN_BYTES).toString('hex');

export const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const signJwt = (payload) =>
  jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const verifyJwt = (token) => jwt.verify(token, env.jwtSecret);

export const generateReferralCode = () =>
  crypto
    .randomBytes(AUTH.REFERRAL_CODE_LENGTH)
    .toString('base64url')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, AUTH.REFERRAL_CODE_LENGTH)
    .toLowerCase();
