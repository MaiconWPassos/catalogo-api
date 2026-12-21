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

function parsePasetoLocalKey(): Buffer {
  const value = required(
    "PASETO_LOCAL_KEY",
    "d8eb9958256949facb241084e5102c1cb77b53baf97a65f3ea3cc983f3ff1a08"
  );

  if (!/^[0-9a-fA-F]{64}$/.test(value)) {
    throw new Error("PASETO_LOCAL_KEY deve ter 64 caracteres hexadecimais");
  }

  return Buffer.from(value, "hex");
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  databaseUrl: buildDatabaseUrl(),
  redisUrl: required("REDIS_URL", "redis://localhost:6379"),
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS ?? 60),
  pasetoLocalKey: parsePasetoLocalKey(),
  tokenTtlSeconds: Number(process.env.TOKEN_TTL_SECONDS ?? 3600),
};
