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
}) {
  return new ProductController(
    createUseCase(overrides?.list) as never,
    createUseCase(overrides?.get) as never,
    createUseCase(overrides?.create) as never,
    createUseCase(overrides?.update) as never,
    createUseCase(overrides?.remove) as never
  );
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
      createRequest({ params: { id: "1" }, body: { price: 11 } }),
      res,
      next
    );
    await controller.remove(createRequest({ params: { id: "1" } }), res, next);

    expect(next).toHaveBeenCalledTimes(5);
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
      createRequest({ params: { id: "1" }, body: null }),
      res,
      next
    );
    await controller.update(
      createRequest({ params: { id: "1" }, body: { name: "  " } }),
      res,
      next
    );
    await controller.update(
      createRequest({ params: { id: "1" }, body: { description: 10 } }),
      res,
      next
    );
    await controller.update(
      createRequest({ params: { id: "1" }, body: { price: -5 } }),
      res,
      next
    );
    await controller.update(
      createRequest({
        params: { id: "1" },
        body: { name: "  Mouse  ", description: "Sem fio" },
      }),
      res,
      next
    );

    expect(next).toHaveBeenCalledTimes(4);
    expect(update).toHaveBeenCalledWith(1, {
      name: "Mouse",
      description: "Sem fio",
    });
  });
});
