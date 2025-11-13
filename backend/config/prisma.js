const { PrismaClient } = require('@prisma/client');

let prisma;

if (!global.prisma) {
  global.prisma = new PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });
}
prisma = global.prisma;

// Test the connection
prisma.$connect()
  .then(() => {
    console.log('Connected to MySQL database with Prisma');
  })
  .catch((error) => {
    console.error('Error connecting to MySQL database with Prisma:', error);
  });

// Gestion des erreurs de connexion
process.on('beforeExit', async () => {
  console.log('Prisma beforeExit: closing connection');
  await prisma.$disconnect();
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, closing Prisma connection');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing Prisma connection');
  await prisma.$disconnect();
  process.exit(0);
});

module.exports = prisma;