import { execSync } from "node:child_process";
import dotenv from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../prisma/generated/client";

dotenv.config();

const TEST_DATABASE = "cache_aside_test";

function databaseUrl(database: string): string {
  const host = process.env.POSTGRES_HOST ?? "localhost";
  const port = process.env.POSTGRES_PORT ?? "5432";
  const user = encodeURIComponent(process.env.POSTGRES_USER ?? "app");
  const password = encodeURIComponent(process.env.POSTGRES_PASSWORD ?? "app");

  return `postgresql://${user}:${password}@${host}:${port}/${database}`;
}

export default async function globalSetup(): Promise<void> {
  const admin = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: databaseUrl("postgres"),
    }),
  });

  try {
    await admin.$executeRawUnsafe(`
      SELECT pg_terminate_backend(pid)
      FROM pg_stat_activity
      WHERE datname = '${TEST_DATABASE}' AND pid <> pg_backend_pid()
    `);
    await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${TEST_DATABASE}`);
    await admin.$executeRawUnsafe(`CREATE DATABASE ${TEST_DATABASE}`);
  } finally {
    await admin.$disconnect();
  }

  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl(TEST_DATABASE),
    },
  });
}
