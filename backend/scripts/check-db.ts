import { PrismaClient } from '@prisma/client';

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const safeDatabaseUrl = databaseUrl?.replace(/:[^:@/]+@/, ':***@');
  console.log(`Using DATABASE_URL: ${safeDatabaseUrl ?? 'not set'}`);

  const prisma = new PrismaClient();
  const result = await prisma.$queryRaw<
    Array<{ database_name: string; current_user: string }>
  >`select current_database() as database_name, current_user`;

  console.log(
    `Database OK: ${result[0]?.database_name} as ${result[0]?.current_user}`,
  );

  await prisma.$disconnect();
}

void main().catch(async (error) => {
  console.error(error);
  process.exit(1);
});
