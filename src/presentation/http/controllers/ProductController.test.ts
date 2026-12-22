import { describe, expect, it, vi } from "vitest";
import {
  createNext,
  createRequest,
  createResponse,
  createUseCase,
} from "../../../../tests/helpers/http";
import { ProductController } from "./ProductController";

function createController(overrides?: {
  list?: () => Promise<unknown>;
  get?: () => Promise<unknown>;
  create?: () => Promise<unknown>;
  update?: () => Promise<unknown>;
  remove?: () => Promise<unknown>;
  history?: () => Promise<unknown>;
}) {
  return new ProductController(
    createUseCase(overrides?.list) as never,
    createUseCase(overrides?.get) as never,
    createUseCase(overrides?.create) as never,
    createUseCase(overrides?.update) as never,
    createUseCase(overrides?.remove) as never,
    createUseCase(overrides?.history) as never
  );
}

function authenticatedRequest(
  overrides: Parameters<typeof createRequest>[0] = {}
) {
  const req = createRequest(overrides);
  (req as { admin?: unknown }).admin = {
    adminUserId: 1,
    login: "admin",
    username: "Administrador",
    jti: "sessao-1",
  };
  return req;
}

describe("ProductController", () => {
  it("encaminha erros dos casos de uso", async () => {
    const next = createNext();
    const failure = new Error("falhou");
    const controller = createController({
      list: vi.fn().mockRejectedValue(failure),
      get: vi.fn().mockRejectedValue(failure),
      create: vi.fn().mockRejectedValue(failure),
      update: vi.fn().mockRejectedValue(failure),
      remove: vi.fn().mockRejectedValue(failure),
      history: vi.fn().mockRejectedValue(failure),
    });
    const res = createResponse();

    await controller.list(createRequest(), res, next);
    await controller.getById(createRequest({ params: { id: "1" } }), res, next);
    await controller.create(
      createRequest({ body: { name: "Mouse", price: 10 } }),
      res,
      next
    );
    await controller.update(
      authenticatedRequest({ params: { id: "1" }, body: { price: 11 } }),
      res,
      next
    );
    await controller.remove(createRequest({ params: { id: "1" } }), res, next);
    await controller.history(createRequest({ params: { id: "1" } }), res, next);

    expect(next).toHaveBeenCalledTimes(6);
  });

  it("encaminha busca e paginação e rejeita parâmetros inválidos", async () => {
    const list = vi.fn().mockResolvedValue({
      data: { items: [], page: 1, pageSize: 8, total: 0, totalPages: 1 },
      source: "database",
    });
    const controller = createController({ list });
    const res = createResponse();
    const next = createNext();

    await controller.list(
      createRequest({ query: { q: "mouse", page: "2", pageSize: "4" } }),
      res,
      next
    );
    expect(list).toHaveBeenCalledWith({ q: "mouse", page: 2, pageSize: 4 });

    await controller.list(createRequest({ query: { q: ["a", "b"] } }), res, next);
    await controller.list(createRequest({ query: { page: ["1"] } }), res, next);
    await controller.list(createRequest({ query: { pageSize: "0" } }), res, next);

    expect(next).toHaveBeenCalledTimes(3);
  });

  it("aceita id em formato de lista", async () => {
    const get = vi.fn().mockResolvedValue({
      data: { id: 1 },
      source: "database",
    });
    const controller = createController({ get });
    const res = createResponse();

    await controller.getById(
      createRequest({ params: { id: ["1"] } }),
      res,
      createNext()
    );

    expect(get).toHaveBeenCalledWith(1);
  });

  it("rejeita criação com corpo inválido, description inválida e price inválido", async () => {
    const next = createNext();
    const controller = createController();
    const res = createResponse();

    await controller.create(createRequest({ body: null }), res, next);
    await controller.create(
      createRequest({ body: { name: "Mouse", description: 10, price: 10 } }),
      res,
      next
    );
    await controller.create(
      createRequest({ body: { name: "Mouse", price: -1 } }),
      res,
      next
    );
    await controller.create(
      createRequest({ body: { name: "Mouse", price: 10 } }),
      res,
      next
    );

    expect(next).toHaveBeenCalledTimes(3);
  });

  it("valida todos os campos da atualização", async () => {
    const next = createNext();
    const update = vi.fn().mockResolvedValue({ id: 1 });
    const controller = createController({ update });
    const res = createResponse();

    await controller.update(
      authenticatedRequest({ params: { id: "1" }, body: null }),
      res,
      next
    );
    await controller.update(
      authenticatedRequest({ params: { id: "1" }, body: { name: "  " } }),
      res,
      next
    );
    await controller.update(
      authenticatedRequest({ params: { id: "1" }, body: { description: 10 } }),
      res,
      next
    );
    await controller.update(
      authenticatedRequest({ params: { id: "1" }, body: { price: -5 } }),
      res,
      next
    );
    await controller.update(
      authenticatedRequest({
        params: { id: "1" },
        body: { name: "  Mouse  ", description: "Sem fio" },
      }),
      res,
      next
    );

    expect(next).toHaveBeenCalledTimes(4);
    expect(update).toHaveBeenCalledWith(
      1,
      {
        name: "Mouse",
        description: "Sem fio",
      },
      1
    );
  });

  it("lista o histórico de edição", async () => {
    const history = vi.fn().mockResolvedValue([{ id: 1 }]);
    const controller = createController({ history });
    const res = createResponse();

    await controller.history(
      createRequest({ params: { id: "1" } }),
      res,
      createNext()
    );

    expect(history).toHaveBeenCalledWith(1);
    expect(res.body).toEqual([{ id: 1 }]);
  });
});
