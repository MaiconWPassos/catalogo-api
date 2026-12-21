import { afterEach, describe, expect, it, vi } from "vitest";
import { connectRedis, disconnectRedis, redis } from "./redis";

describe("redis", () => {
  afterEach(async () => {
    await connectRedis();
  });

  it("registra erros do cliente", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    redis.emit("error", new Error("redis down"));

    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("não reconecta quando o cliente já está aberto", async () => {
    await connectRedis();
    const connect = vi.spyOn(redis, "connect");

    await connectRedis();

    expect(connect).not.toHaveBeenCalled();
    connect.mockRestore();
  });

  it("desconecta e ignora quit quando o cliente já está fechado", async () => {
    await disconnectRedis();
    expect(redis.isOpen).toBe(false);

    await disconnectRedis();
    expect(redis.isOpen).toBe(false);
  });
});
