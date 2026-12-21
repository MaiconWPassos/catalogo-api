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
    delete process.env.PASETO_LOCAL_KEY;
    delete process.env.TOKEN_TTL_SECONDS;

    const { env } = await import("./env");

    expect(env.port).toBe(3000);
    expect(env.nodeEnv).toBe("development");
    expect(env.databaseUrl).toBe(
      "postgresql://app:app@localhost:5432/cache_aside"
    );
    expect(env.redisUrl).toBe("redis://localhost:6379");
    expect(env.cacheTtlSeconds).toBe(60);
    expect(env.pasetoLocalKey).toEqual(
      Buffer.from(
        "d8eb9958256949facb241084e5102c1cb77b53baf97a65f3ea3cc983f3ff1a08",
        "hex"
      )
    );
    expect(env.tokenTtlSeconds).toBe(3600);
  });

  it("rejeita chave PASETO inválida", async () => {
    vi.doMock("dotenv", () => ({
      default: { config: vi.fn() },
    }));

    process.env.PASETO_LOCAL_KEY = "chave-invalida";

    await expect(import("./env")).rejects.toThrow(
      "PASETO_LOCAL_KEY deve ter 64 caracteres hexadecimais"
    );

    process.env.PASETO_LOCAL_KEY =
      "d8eb9958256949facb241084e5102c1cb77b53baf97a65f3ea3cc983f3ff1a08";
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
