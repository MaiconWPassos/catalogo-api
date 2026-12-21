import { afterEach, describe, expect, it, vi } from "vitest";
import { required } from "./env";

describe("env", () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock("dotenv");
  });

  it("usa o valor da variável quando ela existe", () => {
    vi.stubEnv("CUSTOM_VALUE", "ok");
    expect(required("CUSTOM_VALUE", "fallback")).toBe("ok");
  });

  it("usa o fallback quando a variável não existe", () => {
    delete process.env.MISSING_VALUE;
    expect(required("MISSING_VALUE", "fallback")).toBe("fallback");
  });

  it("falha quando a variável e o fallback estão ausentes", () => {
    delete process.env.MISSING_VALUE;
    expect(() => required("MISSING_VALUE")).toThrow(
      "Variável de ambiente obrigatória ausente: MISSING_VALUE"
    );
  });

  it("aplica fallbacks quando as variáveis não estão definidas", async () => {
    vi.doMock("dotenv", () => ({
      default: { config: vi.fn() },
    }));

    delete process.env.PORT;
    delete process.env.NODE_ENV;
    delete process.env.DATABASE_URL;
    delete process.env.POSTGRES_HOST;
    delete process.env.POSTGRES_PORT;
    delete process.env.POSTGRES_USER;
    delete process.env.POSTGRES_PASSWORD;
    delete process.env.POSTGRES_DB;
    delete process.env.REDIS_URL;
    delete process.env.CACHE_TTL_SECONDS;

    const { env } = await import("./env");

    expect(env.port).toBe(3000);
    expect(env.nodeEnv).toBe("development");
    expect(env.databaseUrl).toBe(
      "postgresql://app:app@localhost:5432/cache_aside"
    );
    expect(env.redisUrl).toBe("redis://localhost:6379");
    expect(env.cacheTtlSeconds).toBe(60);
  });

  it("usa DATABASE_URL quando ela está definida", async () => {
    vi.doMock("dotenv", () => ({
      default: { config: vi.fn() },
    }));

    process.env.DATABASE_URL = "postgresql://app:app@localhost:5432/custom";

    const { env } = await import("./env");

    expect(env.databaseUrl).toBe("postgresql://app:app@localhost:5432/custom");
  });
});
