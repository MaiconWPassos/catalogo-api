import { describe, expect, it } from "vitest";
import { prisma } from "./prisma";
import { PrismaProductEditHistoryRepository } from "./PrismaProductEditHistoryRepository";
import { toProductEditHistoryDomain } from "./ProductEditHistoryMapper";
import { Prisma } from "../../../prisma/generated/client";

describe("PrismaProductEditHistoryRepository", () => {
  it("grava e lista o histórico com o administrador", async () => {
    const admin = await prisma.adminUser.create({
      data: {
        login: "admin",
        username: "Administrador",
        password: "hash",
      },
    });
    const product = await prisma.product.create({
      data: { name: "Headset", description: "Áudio 7.1", price: 299.9 },
    });
    const repository = new PrismaProductEditHistoryRepository();

    const saved = await repository.save({
      productId: product.id,
      adminUserId: admin.id,
      previous: { name: "Headset", description: "Áudio 7.1", price: 299.9 },
      next: { name: "Headset gamer", description: "Áudio 7.1", price: 319.9 },
    });
    const listed = await repository.findByProductId(product.id);

    expect(saved.adminUsername).toBe("Administrador");
    expect(listed).toHaveLength(1);
    expect(listed[0].next.name).toBe("Headset gamer");
  });
});

describe("ProductEditHistoryMapper", () => {
  it("converte o registro do Prisma", () => {
    const history = toProductEditHistoryDomain({
      id: 1,
      productId: 2,
      adminUserId: 3,
      previousName: "Headset",
      previousDescription: "Áudio 7.1",
      previousPrice: new Prisma.Decimal("299.90"),
      newName: "Headset gamer",
      newDescription: "Com microfone",
      newPrice: new Prisma.Decimal("319.90"),
      createdAt: new Date("2026-12-21T12:00:00.000Z"),
      adminUser: {
        id: 3,
        login: "admin",
        username: "Administrador",
        password: "hash",
        createdAt: new Date("2026-12-21T09:00:00.000Z"),
        updatedAt: new Date("2026-12-21T09:00:00.000Z"),
      },
    });

    expect(history.next.name).toBe("Headset gamer");
    expect(history.previous.price).toBe(299.9);
    expect(history.adminLogin).toBe("admin");
  });
});
