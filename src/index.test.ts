import { afterEach, describe, expect, it, vi } from "vitest";

const startServer = vi.fn();

vi.mock("./main/server", () => ({
  startServer,
}));

describe("index", () => {
  afterEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("inicia o servidor", async () => {
    startServer.mockResolvedValue(undefined);

    await import("./index");
    await vi.waitFor(() => {
      expect(startServer).toHaveBeenCalled();
    });
  });

  it("encerra o processo quando a inicialização falha", async () => {
    startServer.mockRejectedValue(new Error("falhou"));
    const exit = vi.spyOn(process, "exit").mockImplementation((() => undefined) as never);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await import("./index");
    await vi.waitFor(() => {
      expect(exit).toHaveBeenCalledWith(1);
    });

    exit.mockRestore();
    error.mockRestore();
  });
});
