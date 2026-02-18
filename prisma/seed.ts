import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('Seeding database...');

  // Create test user
  const hashedPassword = await bcrypt.hash('qc44?0N+d1g~5KnJ923v', 10);

  await prisma.user.upsert({
    where: { email: 'admin@neoon.com' },
    update: {},
    create: {
      email: 'admin@neoon.com',
      password: hashedPassword,
      name: 'Admin User',
    },
  });
}

(async () => {
  try {
    await main();
  } catch (e) {
    console.error(e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
})();
