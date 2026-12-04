import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Prevents exhausting DB connections in dev due to Next.js hot-reloading
// creating a new PrismaClient on every file change.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function create(): PrismaClient {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Create a .env file in the project root (copy .env.example) with your PostgreSQL connection string, then restart `npm run dev`."
    );
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
}

// Created lazily on first use, so importing this module never fails (e.g. during unit tests),
// while a missing DATABASE_URL produces a clear message at the first real query.
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = (globalForPrisma.prisma ??= create());
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export default prisma;
