import { describe, expect, it, vi } from "vitest";
import { redis } from "../../../infrastructure/cache/redis";
import { prisma } from "../../../infrastructure/persistence/prisma";
import { api } from "../../../../tests/helpers/api";

describe("GET /health", () => {
  it("informa que a API, o Postgres e o Redis estão disponíveis", async () => {
    const response = await api().get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "ok",
      postgres: "up",
      redis: "up",
    });
  });

  it("marca o Redis como down quando o ping não retorna PONG", async () => {
    vi.spyOn(redis, "ping").mockResolvedValueOnce("NOPE");

    const response = await api().get("/health");

    expect(response.status).toBe(200);
    expect(response.body.redis).toBe("down");
  });

  it("encaminha falha de dependência para o tratador de erros", async () => {
    vi.spyOn(prisma, "$queryRaw").mockRejectedValueOnce(new Error("postgres down"));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await api().get("/health");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "Erro interno do servidor" });
    consoleError.mockRestore();
  });
});
