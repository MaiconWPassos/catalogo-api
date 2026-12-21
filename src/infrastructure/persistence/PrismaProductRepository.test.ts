import { describe, expect, it } from "vitest";
import { PrismaProductRepository } from "./PrismaProductRepository";

describe("PrismaProductRepository", () => {
  it("retorna falso ao excluir um produto inexistente", async () => {
    const repository = new PrismaProductRepository();

    await expect(repository.delete(999)).resolves.toBe(false);
  });
});
