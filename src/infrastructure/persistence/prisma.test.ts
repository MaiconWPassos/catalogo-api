import { describe, expect, it, vi } from "vitest";
import { connectDatabase, disconnectDatabase, prisma } from "./prisma";

describe("prisma", () => {
  it("conecta no banco", async () => {
    await expect(connectDatabase()).resolves.toBeUndefined();
  });

  it("encerra o client", async () => {
    const disconnect = vi
      .spyOn(prisma, "$disconnect")
      .mockResolvedValue(undefined);

    await disconnectDatabase();

    expect(disconnect).toHaveBeenCalled();
  });
});
