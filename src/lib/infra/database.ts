import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.ts";

const globalDb = globalThis as unknown as { courtsidePrisma?: PrismaClient };

export function databaseConfigured() { return Boolean(process.env.DATABASE_URL?.trim()); }

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("Database is not configured.");
  if (!globalDb.courtsidePrisma) {
    globalDb.courtsidePrisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 2000, max: 5 }),
    });
  }
  return globalDb.courtsidePrisma;
}
