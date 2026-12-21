import { describe, expect, it } from "vitest";
import { AdminUser } from "./AdminUser";
import { InvalidCredentialsError, UnauthorizedError } from "./AdminUserErrors";

describe("AdminUser", () => {
  it("restaura um administrador persistido", () => {
    const admin = AdminUser.restore({
      id: 1,
      login: "admin",
      username: "Administrador",
      passwordHash: "hash",
      createdAt: new Date("2026-12-21T09:00:00.000Z"),
      updatedAt: new Date("2026-12-21T10:00:00.000Z"),
    });

    expect(admin.id).toBe(1);
    expect(admin.login).toBe("admin");
    expect(admin.username).toBe("Administrador");
    expect(admin.passwordHash).toBe("hash");
    expect(admin.createdAt.toISOString()).toBe("2026-12-21T09:00:00.000Z");
    expect(admin.updatedAt.toISOString()).toBe("2026-12-21T10:00:00.000Z");
  });
});

describe("AdminUserErrors", () => {
  it("expõe as mensagens de autenticação", () => {
    expect(new InvalidCredentialsError().message).toBe("Login ou senha inválidos");
    expect(new UnauthorizedError().message).toBe("Não autenticado");
    expect(new UnauthorizedError("Sessão encerrada").message).toBe(
      "Sessão encerrada"
    );
  });
});
