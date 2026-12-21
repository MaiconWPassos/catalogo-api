import { describe, expect, it, vi } from "vitest";
import {
  createNext,
  createRequest,
  createResponse,
} from "../../../../tests/helpers/http";
import { UnauthorizedError } from "../../../domain/admin/AdminUserErrors";
import { createRequireAuth, extractBearerToken } from "./requireAuth";

describe("extractBearerToken", () => {
  it("extrai o token do header Authorization", () => {
    expect(extractBearerToken("Bearer abc")).toBe("abc");
  });

  it("rejeita header ausente ou malformado", () => {
    expect(() => extractBearerToken(undefined)).toThrow(UnauthorizedError);
    expect(() => extractBearerToken("Basic abc")).toThrow(UnauthorizedError);
    expect(() => extractBearerToken("Bearer")).toThrow(UnauthorizedError);
  });
});

describe("requireAuth", () => {
  it("anexa o admin autenticado e segue", async () => {
    const authenticate = {
      execute: vi.fn().mockResolvedValue({
        jti: "abc",
        adminUserId: 1,
        login: "admin",
        username: "Administrador",
      }),
    };
    const requireAuth = createRequireAuth(authenticate as never);
    const req = createRequest({
      header: ((name: string) =>
        name === "authorization" ? "Bearer token" : undefined) as never,
    });
    const next = createNext();

    await requireAuth(req, createResponse(), next);

    expect((req as { admin?: { login: string } }).admin?.login).toBe("admin");
    expect(next).toHaveBeenCalledWith();
  });

  it("encaminha falha de autenticação", async () => {
    const requireAuth = createRequireAuth({
      execute: vi.fn(),
    } as never);
    const next = createNext();

    await requireAuth(
      createRequest({
        header: (() => undefined) as never,
      }),
      createResponse(),
      next
    );

    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });
});
