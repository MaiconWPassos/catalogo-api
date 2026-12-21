import { afterEach, describe, expect, it, vi } from "vitest";
import { startServer, waitForDependencies } from "./server";

describe("server", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("espera as dependências, sobe a API e encerra com SIGINT", async () => {
    const close = vi.fn();
    const deps = {
      connectDatabase: vi.fn().mockResolvedValue(undefined),
      connectRedis: vi.fn().mockResolvedValue(undefined),
      disconnectDatabase: vi.fn().mockResolvedValue(undefined),
      disconnectRedis: vi.fn().mockResolvedValue(undefined),
      seedDatabase: vi.fn().mockResolvedValue(undefined),
      createApp: vi.fn().mockReturnValue({
        listen: (_port: number, callback: () => void) => {
          callback();
          return { close };
        },
      }),
    };

    const exit = vi.spyOn(process, "exit").mockImplementation((() => undefined) as never);
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    const previousPort = process.env.PORT;
    process.env.PORT = "0";
    const { defaultDeps } = await import("./server");
    const originalCreateApp = defaultDeps.createApp;
    const originalDisconnectDatabase = defaultDeps.disconnectDatabase;
    const originalDisconnectRedis = defaultDeps.disconnectRedis;
    const originalSeedDatabase = defaultDeps.seedDatabase;
    const originalConnectDatabase = defaultDeps.connectDatabase;
    const originalConnectRedis = defaultDeps.connectRedis;

    defaultDeps.connectDatabase = deps.connectDatabase;
    defaultDeps.connectRedis = deps.connectRedis;
    defaultDeps.disconnectDatabase = deps.disconnectDatabase;
    defaultDeps.disconnectRedis = deps.disconnectRedis;
    defaultDeps.seedDatabase = deps.seedDatabase;
    defaultDeps.createApp = deps.createApp as never;

    await startServer();
    process.emit("SIGTERM");

    await vi.waitFor(() => {
      expect(close).toHaveBeenCalled();
      expect(deps.disconnectRedis).toHaveBeenCalled();
      expect(deps.disconnectDatabase).toHaveBeenCalled();
      expect(exit).toHaveBeenCalledWith(0);
    });

    defaultDeps.createApp = originalCreateApp;
    defaultDeps.disconnectDatabase = originalDisconnectDatabase;
    defaultDeps.disconnectRedis = originalDisconnectRedis;
    defaultDeps.seedDatabase = originalSeedDatabase;
    defaultDeps.connectDatabase = originalConnectDatabase;
    defaultDeps.connectRedis = originalConnectRedis;
    process.env.PORT = previousPort;
  });

  it("tenta de novo quando a conexão falha e depois sobe", async () => {
    const connectDatabase = vi
      .fn()
      .mockRejectedValueOnce(new Error("postgres down"))
      .mockRejectedValueOnce("redis down")
      .mockResolvedValue(undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await waitForDependencies(3, 0, {
      connectDatabase,
      connectRedis: vi.fn().mockResolvedValue(undefined),
    });

    expect(connectDatabase).toHaveBeenCalledTimes(3);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("conecta usando as dependências padrão", async () => {
    await waitForDependencies(1, 0);
  });

  it("usa a porta padrão quando PORT não está definido", async () => {
    const previousPort = process.env.PORT;
    delete process.env.PORT;

    const deps = {
      connectDatabase: vi.fn().mockResolvedValue(undefined),
      connectRedis: vi.fn().mockResolvedValue(undefined),
      disconnectDatabase: vi.fn().mockResolvedValue(undefined),
      disconnectRedis: vi.fn().mockResolvedValue(undefined),
      seedDatabase: vi.fn().mockResolvedValue(undefined),
      createApp: vi.fn().mockReturnValue({
        listen: (port: number, callback: () => void) => {
          expect(port).toBe(3000);
          callback();
          return { close: vi.fn() };
        },
      }),
    };

    vi.spyOn(console, "log").mockImplementation(() => undefined);
    await startServer(deps);

    process.env.PORT = previousPort;
  });

  it("falha depois de esgotar as tentativas", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await expect(
      waitForDependencies(2, 0, {
        connectDatabase: vi.fn().mockRejectedValue(new Error("offline")),
        connectRedis: vi.fn(),
      })
    ).rejects.toThrow("Não foi possível conectar ao Postgres e ao Redis");
  });
});
