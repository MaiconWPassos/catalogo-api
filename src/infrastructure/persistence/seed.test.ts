import { describe, expect, it } from "vitest";
import { prisma } from "./prisma";
import { seedAdminUser, seedDatabase, seedProducts } from "./seed";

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

describe("seedAdminUser", () => {
  it("não reinsere o admin quando já existe", async () => {
    await prisma.adminUser.create({
      data: {
        login: "outro",
        username: "Outro",
        password: "hash",
      },
    });

    await seedAdminUser();

    expect(await prisma.adminUser.count()).toBe(1);
  });

  it("faz o seed do admin quando a tabela está vazia", async () => {
    await seedAdminUser();

    const admin = await prisma.adminUser.findUnique({ where: { login: "admin" } });
    expect(admin?.username).toBe("Administrador");
    expect(admin?.password.startsWith("scrypt$")).toBe(true);
  });
});

describe("seedDatabase", () => {
  it("cadastra admin e produtos", async () => {
    await seedDatabase();

    expect(await prisma.adminUser.count()).toBe(1);
    expect(await prisma.product.count()).toBe(3);
  });
});
