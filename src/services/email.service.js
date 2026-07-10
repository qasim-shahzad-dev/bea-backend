import nodemailer from 'nodemailer';
import env from '../config/env.js';
import { EMAIL_SUBJECTS } from '../constants/index.js';

const isSmtpConfigured = false; // Temporarily disabled to prevent SMTP timeouts during testing

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: env.email.smtpHost,
      port: env.email.smtpPort,
      secure: env.email.smtpPort === 465,
      auth: { user: env.email.smtpUser, pass: env.email.smtpPass },
    })
  : null;

export const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    // SMTP not configured (local dev) — surface the email in the server log instead
    console.log(`[email:dev] To: ${to} | Subject: ${subject}\n${html}\n`);
    return;
  }

  try {
    const info = await transporter.sendMail({ from: env.email.from, to, subject, html });
    console.log(`[email] Successfully sent "${subject}" to ${to}. MessageId: ${info.messageId}`);
  } catch (error) {
    console.error(`[email] Failed to send "${subject}" to ${to}:`, error.message);
  }
};

export const sendMagicLinkEmail = (to, magicLink) =>
  sendEmail({
    to,
    subject: EMAIL_SUBJECTS.MAGIC_LINK,
    html: `
      <p>Hi,</p>
      <p>Click the link below to log in to Bea. This link expires in ${env.magicLinkExpiryMinutes} minutes and can only be used once.</p>
      <p><a href="${magicLink}">Log in to Bea</a></p>
      <p>If you did not request this, you can safely ignore this email.</p>
    `,
  });

export const sendWaitlistWelcomeEmail = (to, magicLink, waitlistPosition) =>
  sendEmail({
    to,
    subject: EMAIL_SUBJECTS.WAITLIST_WELCOME,
    html: `
      <p>Welcome to Bea!</p>
      <p>You are #${waitlistPosition} on the waitlist.</p>
      <p>Click the link below to access your dashboard. This link expires in ${env.magicLinkExpiryMinutes} minutes.</p>
      <p><a href="${magicLink}">Open my dashboard</a></p>
    `,
  });

export const sendAmbassadorInviteEmail = (to, inviteLink) =>
  sendEmail({
    to,
    subject: EMAIL_SUBJECTS.AMBASSADOR_INVITE,
    html: `
      <p>Hi,</p>
      <p>You have been invited to become a Bea Ambassador.</p>
      <p><a href="${inviteLink}">Complete your ambassador onboarding</a></p>
      <p>This invite expires in ${env.inviteExpiryHours} hours.</p>
    `,
  });
