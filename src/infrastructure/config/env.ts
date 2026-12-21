import dotenv from "dotenv";

dotenv.config();

export function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

function buildDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  const host = required("POSTGRES_HOST", "localhost");
  const port = process.env.POSTGRES_PORT ?? "5432";
  const user = required("POSTGRES_USER", "app");
  const password = required("POSTGRES_PASSWORD", "app");
  const database = required("POSTGRES_DB", "cache_aside");

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${database}`;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  databaseUrl: buildDatabaseUrl(),
  redisUrl: required("REDIS_URL", "redis://localhost:6379"),
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS ?? 60),
};
