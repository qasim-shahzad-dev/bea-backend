import dns from 'node:dns';
import app from './app.js';
import env from './config/env.js';
import prisma from './config/db.js';

// Force DNS lookup to prefer IPv4.
// This resolves ENETUNREACH issues when connecting to SMTP servers/other services on IPv6-unsupported cloud environments like Railway.
dns.setDefaultResultOrder('ipv4first');

const server = app.listen(env.port, () => {
  console.log(`Bea API running on port ${env.port} [${env.nodeEnv}]`);
});

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
