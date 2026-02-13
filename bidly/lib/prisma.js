import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const { Pool } = pg;

// Prevent multiple instances of Prisma Client and DB Pools in development
const globalForPrisma = globalThis;

// 1. Initialize the PostgreSQL connection pool (only once)
if (!globalForPrisma.pool) {
  globalForPrisma.pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
}

// 2. Initialize the Prisma Client with the adapter (only once)
if (!globalForPrisma.prisma) {
  const adapter = new PrismaPg(globalForPrisma.pool);

  // In Prisma v7+, the adapter MUST be passed to the constructor
  globalForPrisma.prisma = new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma;
