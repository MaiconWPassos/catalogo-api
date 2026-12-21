import { describe, expect, it } from "vitest";
import { prisma } from "./prisma";
import { PrismaAdminUserRepository } from "./PrismaAdminUserRepository";

describe("PrismaAdminUserRepository", () => {
  it("busca por login e por id e retorna nulo quando não existe", async () => {
    const created = await prisma.adminUser.create({
      data: {
        login: "admin",
        username: "Administrador",
        password: "hash",
      },
    });
    const repository = new PrismaAdminUserRepository();

    const byLogin = await repository.findByLogin("admin");
    const byId = await repository.findById(created.id);
    const missingLogin = await repository.findByLogin("ninguem");
    const missingId = await repository.findById(999);

    expect(byLogin?.username).toBe("Administrador");
    expect(byId?.login).toBe("admin");
    expect(missingLogin).toBeNull();
    expect(missingId).toBeNull();
  });
});
