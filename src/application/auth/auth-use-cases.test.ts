import { describe, expect, it, vi } from "vitest";
import { AdminUser } from "../../domain/admin/AdminUser";
import {
  InvalidCredentialsError,
  UnauthorizedError,
} from "../../domain/admin/AdminUserErrors";
import { AuthenticateUseCase } from "./AuthenticateUseCase";
import { GetAuthenticatedAdminUseCase } from "./GetAuthenticatedAdminUseCase";
import { LoginUseCase } from "./LoginUseCase";
import { LogoutUseCase } from "./LogoutUseCase";

const admin = AdminUser.restore({
  id: 1,
  login: "admin",
  username: "Administrador",
  passwordHash: "hash",
  createdAt: new Date("2026-12-21T09:00:00.000Z"),
  updatedAt: new Date("2026-12-21T10:00:00.000Z"),
});

describe("casos de uso de autenticação", () => {
  it("autentica e grava a sessão", async () => {
    const sessions = { save: vi.fn(), get: vi.fn(), delete: vi.fn() };
    const login = new LoginUseCase(
      { findByLogin: vi.fn().mockResolvedValue(admin), findById: vi.fn() },
      { hash: vi.fn(), verify: vi.fn().mockResolvedValue(true) },
      { issue: vi.fn().mockReturnValue("v4.local.token"), decrypt: vi.fn() },
      sessions,
      3600
    );

    const result = await login.execute({ login: "admin", password: "admin123" });

    expect(result.token).toBe("v4.local.token");
    expect(result.user.username).toBe("Administrador");
    expect(sessions.save).toHaveBeenCalled();
  });

  it("rejeita login inexistente ou senha incorreta", async () => {
    const missing = new LoginUseCase(
      { findByLogin: vi.fn().mockResolvedValue(null), findById: vi.fn() },
      { hash: vi.fn(), verify: vi.fn() },
      { issue: vi.fn(), decrypt: vi.fn() },
      { save: vi.fn(), get: vi.fn(), delete: vi.fn() },
      3600
    );
    const wrongPassword = new LoginUseCase(
      { findByLogin: vi.fn().mockResolvedValue(admin), findById: vi.fn() },
      { hash: vi.fn(), verify: vi.fn().mockResolvedValue(false) },
      { issue: vi.fn(), decrypt: vi.fn() },
      { save: vi.fn(), get: vi.fn(), delete: vi.fn() },
      3600
    );

    await expect(
      missing.execute({ login: "admin", password: "admin123" })
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
    await expect(
      wrongPassword.execute({ login: "admin", password: "errada" })
    ).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  it("autentica o token quando a sessão existe no Redis", async () => {
    const session = {
      jti: "abc",
      adminUserId: 1,
      login: "admin",
      username: "Administrador",
    };
    const authenticate = new AuthenticateUseCase(
      {
        issue: vi.fn(),
        decrypt: vi.fn().mockReturnValue({
          adminUserId: 1,
          login: "admin",
          username: "Administrador",
          jti: "abc",
        }),
      },
      { save: vi.fn(), get: vi.fn().mockResolvedValue(session), delete: vi.fn() }
    );

    await expect(authenticate.execute("token")).resolves.toEqual(session);
  });

  it("rejeita token cuja sessão não está no Redis", async () => {
    const authenticate = new AuthenticateUseCase(
      {
        issue: vi.fn(),
        decrypt: vi.fn().mockReturnValue({
          adminUserId: 1,
          login: "admin",
          username: "Administrador",
          jti: "abc",
        }),
      },
      { save: vi.fn(), get: vi.fn().mockResolvedValue(null), delete: vi.fn() }
    );

    await expect(authenticate.execute("token")).rejects.toBeInstanceOf(
      UnauthorizedError
    );
  });

  it("remove a sessão no logout", async () => {
    const sessions = { save: vi.fn(), get: vi.fn(), delete: vi.fn() };
    const logout = new LogoutUseCase(sessions);

    await logout.execute("abc");

    expect(sessions.delete).toHaveBeenCalledWith("abc");
  });

  it("retorna o admin autenticado e rejeita sessão órfã", async () => {
    const found = new GetAuthenticatedAdminUseCase({
      findByLogin: vi.fn(),
      findById: vi.fn().mockResolvedValue(admin),
    });
    const missing = new GetAuthenticatedAdminUseCase({
      findByLogin: vi.fn(),
      findById: vi.fn().mockResolvedValue(null),
    });

    await expect(found.execute(1)).resolves.toMatchObject({
      login: "admin",
      username: "Administrador",
    });
    await expect(missing.execute(1)).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
