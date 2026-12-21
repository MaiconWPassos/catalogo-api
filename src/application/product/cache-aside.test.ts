import { describe, expect, it } from "vitest";
import { cacheKeys } from "../../infrastructure/cache/keys";
import { redis } from "../../infrastructure/cache/redis";
import { api, createProduct, loginAdmin } from "../../../tests/helpers/api";

describe("Regressão do padrão cache-aside", () => {
  it("lista produtos no banco na primeira leitura e no cache na segunda", async () => {
    await createProduct({ name: "Mouse", price: 129.9 });

    const first = await api().get("/products");
    const second = await api().get("/products");

    expect(first.status).toBe(200);
    expect(first.headers["x-cache"]).toBe("database");
    expect(second.status).toBe(200);
    expect(second.headers["x-cache"]).toBe("cache");
    expect(second.body).toEqual(first.body);
    expect(await redis.get(cacheKeys.productList)).toBeTruthy();
  });

  it("busca um produto no banco na primeira leitura e no cache na segunda", async () => {
    await createProduct({ name: "Teclado", price: 349.9 });

    const first = await api().get("/products/1");
    const second = await api().get("/products/1");

    expect(first.headers["x-cache"]).toBe("database");
    expect(second.headers["x-cache"]).toBe("cache");
    expect(second.body).toEqual(first.body);
    expect(await redis.get(cacheKeys.product(1))).toBeTruthy();
  });

  it("não grava no cache um produto inexistente", async () => {
    const missing = await api().get("/products/1");

    expect(missing.status).toBe(404);
    expect(await redis.get(cacheKeys.product(1))).toBeNull();

    await createProduct({ name: "Monitor", price: 1499 });

    const found = await api().get("/products/1");
    expect(found.status).toBe(200);
    expect(found.body.name).toBe("Monitor");
  });

  it("invalida o cache da listagem depois de criar um produto", async () => {
    await createProduct({ name: "Mouse", price: 129.9 });
    await api().get("/products");

    const cached = await api().get("/products");
    expect(cached.headers["x-cache"]).toBe("cache");

    await createProduct({ name: "Headset", price: 299.9 });

    const afterWrite = await api().get("/products");
    expect(afterWrite.headers["x-cache"]).toBe("database");
    expect(afterWrite.body).toHaveLength(2);
  });

  it("não devolve dado antigo depois de atualizar um produto", async () => {
    await createProduct({ name: "Teclado", price: 349.9 });
    await api().get("/products/1");
    await api().get("/products");

    const token = await loginAdmin();
    const updated = await api()
      .put("/products/1")
      .set("Authorization", `Bearer ${token}`)
      .send({ price: 319.9 });
    expect(updated.status).toBe(200);

    const item = await api().get("/products/1");
    const list = await api().get("/products");

    expect(item.headers["x-cache"]).toBe("database");
    expect(item.body.price).toBe(319.9);
    expect(list.headers["x-cache"]).toBe("database");
    expect(list.body[0].price).toBe(319.9);
  });

  it("não devolve produto removido a partir do cache", async () => {
    await createProduct({ name: "Teclado", price: 349.9 });
    await api().get("/products/1");
    await api().get("/products");

    const token = await loginAdmin();
    const removed = await api()
      .delete("/products/1")
      .set("Authorization", `Bearer ${token}`);
    expect(removed.status).toBe(204);

    const item = await api().get("/products/1");
    const list = await api().get("/products");

    expect(item.status).toBe(404);
    expect(list.headers["x-cache"]).toBe("database");
    expect(list.body).toEqual([]);
    expect(await redis.get(cacheKeys.product(1))).toBeNull();
  });
});
