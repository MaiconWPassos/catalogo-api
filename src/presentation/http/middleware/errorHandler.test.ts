import { describe, expect, it, vi } from "vitest";
import {
  createNext,
  createRequest,
  createResponse,
} from "../../../../tests/helpers/http";
import {
  InvalidCredentialsError,
  UnauthorizedError,
} from "../../../domain/admin/AdminUserErrors";
import {
  InvalidProductError,
  ProductNotFoundError,
} from "../../../domain/product/ProductErrors";
import { errorHandler, HttpError } from "./errorHandler";

describe("errorHandler", () => {
  it("responde erros HTTP, de domínio e internos", () => {
    const res = createResponse();
    const req = createRequest();
    const next = createNext();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    errorHandler(new HttpError(400, "ID inválido"), req, res, next);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: "ID inválido" });

    errorHandler(new InvalidProductError("O campo name é obrigatório"), req, res, next);
    expect(res.statusCode).toBe(400);

    errorHandler(new ProductNotFoundError(), req, res, next);
    expect(res.statusCode).toBe(404);

    errorHandler(new InvalidCredentialsError(), req, res, next);
    expect(res.statusCode).toBe(401);

    errorHandler(new UnauthorizedError(), req, res, next);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ error: "Não autenticado" });

    errorHandler(new Error("boom"), req, res, next);
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: "Erro interno do servidor" });

    consoleError.mockRestore();
  });
});
