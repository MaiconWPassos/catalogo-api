import { describe, expect, it } from "vitest";
import { prisma } from "./prisma";
import { seedProducts } from "./seed";

describe("seedProducts", () => {
  it("não reinsere o seed quando já existem produtos", async () => {
    await prisma.product.create({
      data: { name: "Já existe", description: "", price: 10 },
    });

    await seedProducts();

    expect(await prisma.product.count()).toBe(1);
  });

  it("faz o seed quando a tabela está vazia", async () => {
    await seedProducts();

    expect(await prisma.product.count()).toBe(3);
  });
});
