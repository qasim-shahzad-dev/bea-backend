import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { DEFAULT_POINT_RULES, ROLES } from '../src/constants/index.js';

const prisma = new PrismaClient();

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.log('ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping admin seed');
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: ROLES.ADMIN },
    create: {
      email,
      fullName: 'Bea Admin',
      role: ROLES.ADMIN,
      passwordHash,
      referralCode: crypto.randomBytes(6).toString('hex'),
      emailVerifiedAt: new Date(),
    },
  });
  console.log(`Admin user ready: ${email}`);
};

const seedPointRules = async () => {
  for (const rule of DEFAULT_POINT_RULES) {
    await prisma.pointRule.upsert({
      where: { action: rule.action },
      update: {},
      create: rule,
    });
  }
  console.log('Point rules ready');
};

const seedSampleData = async () => {
  const existingMarket = await prisma.market.findFirst();
  if (existingMarket) {
    return;
  }

  const market = await prisma.market.create({
    data: { name: 'Austin', city: 'Austin', state: 'TX', country: 'USA', unlockTarget: 1000 },
  });
  await prisma.school.createMany({
    data: [
      { name: 'University of Texas at Austin', city: 'Austin', state: 'TX', marketId: market.id },
      { name: 'Texas State University', city: 'San Marcos', state: 'TX', marketId: market.id },
    ],
  });
  console.log('Sample market and schools ready');
};

const main = async () => {
  await seedAdmin();
  await seedPointRules();
  await seedSampleData();
};

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
