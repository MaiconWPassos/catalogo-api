process.env.NODE_ENV = "test";
process.env.PORT = process.env.PORT ?? "3000";
process.env.POSTGRES_HOST = process.env.POSTGRES_HOST ?? "localhost";
process.env.POSTGRES_PORT = process.env.POSTGRES_PORT ?? "5432";
process.env.POSTGRES_USER = process.env.POSTGRES_USER ?? "app";
process.env.POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD ?? "app";
process.env.POSTGRES_DB = "cache_aside_test";
process.env.DATABASE_URL = `postgresql://${encodeURIComponent(process.env.POSTGRES_USER)}:${encodeURIComponent(process.env.POSTGRES_PASSWORD)}@${process.env.POSTGRES_HOST}:${process.env.POSTGRES_PORT}/cache_aside_test`;
process.env.REDIS_URL = "redis://localhost:6379/1";
process.env.CACHE_TTL_SECONDS = process.env.CACHE_TTL_SECONDS ?? "60";
process.env.TOKEN_TTL_SECONDS = process.env.TOKEN_TTL_SECONDS ?? "3600";
process.env.PASETO_LOCAL_KEY =
  process.env.PASETO_LOCAL_KEY ??
  "d8eb9958256949facb241084e5102c1cb77b53baf97a65f3ea3cc983f3ff1a08";
