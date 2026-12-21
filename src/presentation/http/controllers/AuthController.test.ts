import { describe, expect, it, vi } from "vitest";
import {
  createNext,
  createRequest,
  createResponse,
  createUseCase,
} from "../../../../tests/helpers/http";
import { AuthController } from "./AuthController";

function createController(overrides?: {
  login?: () => Promise<unknown>;
  logout?: () => Promise<unknown>;
  me?: () => Promise<unknown>;
}) {
  return new AuthController(
    createUseCase(overrides?.login) as never,
    createUseCase(overrides?.logout) as never,
    createUseCase(overrides?.me) as never
  );
}

describe("AuthController", () => {
  it("encaminha erros dos casos de uso", async () => {
    const next = createNext();
    const failure = new Error("falhou");
    const controller = createController({
      login: vi.fn().mockRejectedValue(failure),
      logout: vi.fn().mockRejectedValue(failure),
      me: vi.fn().mockRejectedValue(failure),
    });
    const res = createResponse();
    const req = createRequest({
      body: { login: "admin", password: "admin123" },
    });
    (req as { admin?: unknown }).admin = { adminUserId: 1, jti: "abc" };

    await controller.login(req, res, next);
    await controller.me(req, res, next);
    await controller.logout(req, res, next);

    expect(next).toHaveBeenCalledTimes(3);
  });

  it("rejeita corpo de login inválido", async () => {
    const next = createNext();
    const controller = createController();
    const res = createResponse();

    await controller.login(createRequest({ body: null }), res, next);
    await controller.login(createRequest({ body: { login: "  " } }), res, next);
    await controller.login(
      createRequest({ body: { login: "admin", password: "" } }),
      res,
      next
    );

    expect(next).toHaveBeenCalledTimes(3);
  });
});
