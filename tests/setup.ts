import { beforeAll, beforeEach } from "vitest";
import { connectRedis, redis } from "../src/infrastructure/cache/redis";
import {
  connectDatabase,
  prisma,
} from "../src/infrastructure/persistence/prisma";

export async function resetTestState(): Promise<void> {
  await prisma.$executeRawUnsafe(
    "TRUNCATE products, admin_users, product_edit_history RESTART IDENTITY CASCADE"
  );
  await redis.flushDb();
}

beforeAll(async () => {
  await connectDatabase();
  await connectRedis();
});

beforeEach(async () => {
  await resetTestState();
});
