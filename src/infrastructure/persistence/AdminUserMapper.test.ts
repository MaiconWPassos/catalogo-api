import { describe, expect, it } from "vitest";
import { toAdminUserOutput } from "../../application/auth/AuthOutput";
import { toAdminUserDomain } from "./AdminUserMapper";

describe("AdminUserMapper", () => {
  it("converte o registro do Prisma para o contrato da API", () => {
    const admin = toAdminUserDomain({
      id: 1,
      login: "admin",
      username: "Administrador",
      password: "hash",
      createdAt: new Date("2026-12-21T09:00:00.000Z"),
      updatedAt: new Date("2026-12-21T10:00:00.000Z"),
    });

    expect(toAdminUserOutput(admin)).toEqual({
      id: 1,
      login: "admin",
      username: "Administrador",
      createdAt: "2026-12-21T09:00:00.000Z",
      updatedAt: "2026-12-21T10:00:00.000Z",
    });
  });
});
