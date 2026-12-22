import { describe, expect, it } from "vitest";
import { api, createProduct, loginAdmin } from "../../../../tests/helpers/api";

describe("Regressão da API de produtos", () => {
  it("cria, lista, busca, atualiza e remove um produto", async () => {
    const created = await createProduct({
      name: "  Webcam  ",
      description: "Full HD",
      price: 259.9,
    });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1,
      name: "Webcam",
      description: "Full HD",
      price: 259.9,
    });

    const listed = await api().get("/products");
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);

    const found = await api().get("/products/1");
    expect(found.status).toBe(200);
    expect(found.body.name).toBe("Webcam");

    const token = await loginAdmin();
    const updated = await api()
      .put("/products/1")
      .set("Authorization", `Bearer ${token}`)
      .send({ price: 199.9 });
    expect(updated.status).toBe(200);
    expect(updated.body.price).toBe(199.9);
    expect(updated.body.name).toBe("Webcam");

    const removed = await api()
      .delete("/products/1")
      .set("Authorization", `Bearer ${token}`);
    expect(removed.status).toBe(204);

    const missing = await api().get("/products/1");
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual({ error: "Produto não encontrado" });
  });

  it("cria produto sem description usando texto vazio", async () => {
    const token = await loginAdmin();
    const response = await api()
      .post("/products")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Hub USB",
        price: 89.9,
      });

    expect(response.status).toBe(201);
    expect(response.body.description).toBe("");
  });

  it("rejeita payload inválido na criação", async () => {
    const token = await loginAdmin();
    const response = await api()
      .post("/products")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "",
        price: -10,
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("O campo name é obrigatório");
  });

  it("rejeita corpo, description e price inválidos na criação", async () => {
    const token = await loginAdmin();
    const invalidDescription = await api()
      .post("/products")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Mouse",
        description: 10,
        price: 10,
      });
    const invalidPrice = await api()
      .post("/products")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Mouse",
        price: -1,
      });

    expect(invalidDescription.body.error).toBe("O campo description deve ser texto");
    expect(invalidPrice.body.error).toBe(
      "O campo price deve ser um número maior ou igual a zero"
    );
  });

  it("rejeita atualização sem campos", async () => {
    await createProduct();
    const token = await loginAdmin();

    const response = await api()
      .put("/products/1")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Informe ao menos um campo para atualizar");
  });

  it("atualiza nome e description e rejeita campos inválidos", async () => {
    await createProduct();
    const token = await loginAdmin();

    const updated = await api()
      .put("/products/1")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "  Headset gamer  ",
        description: "Com microfone",
      });
    const invalidName = await api()
      .put("/products/1")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "  " });
    const invalidDescription = await api()
      .put("/products/1")
      .set("Authorization", `Bearer ${token}`)
      .send({ description: 10 });
    const invalidPrice = await api()
      .put("/products/1")
      .set("Authorization", `Bearer ${token}`)
      .send({ price: -1 });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe("Headset gamer");
    expect(updated.body.description).toBe("Com microfone");
    expect(invalidName.body.error).toBe("O campo name deve ser um texto não vazio");
    expect(invalidDescription.body.error).toBe("O campo description deve ser texto");
    expect(invalidPrice.body.error).toBe(
      "O campo price deve ser um número maior ou igual a zero"
    );
  });

  it("rejeita id inválido", async () => {
    const response = await api().get("/products/abc");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "ID inválido" });
  });

  it("retorna 404 ao atualizar ou remover produto inexistente", async () => {
    const token = await loginAdmin();
    const update = await api()
      .put("/products/99")
      .set("Authorization", `Bearer ${token}`)
      .send({ price: 10 });
    const remove = await api()
      .delete("/products/99")
      .set("Authorization", `Bearer ${token}`);

    expect(update.status).toBe(404);
    expect(remove.status).toBe(404);
  });

  it("grava o histórico de edição com o administrador autenticado", async () => {
    await createProduct({
      name: "Headset",
      description: "Áudio 7.1",
      price: 299.9,
    });
    const token = await loginAdmin();

    const updated = await api()
      .put("/products/1")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Headset gamer", price: 319.9 });
    expect(updated.status).toBe(200);

    const history = await api()
      .get("/products/1/history")
      .set("Authorization", `Bearer ${token}`);

    expect(history.status).toBe(200);
    expect(history.body).toHaveLength(1);
    expect(history.body[0]).toMatchObject({
      productId: 1,
      previous: {
        name: "Headset",
        description: "Áudio 7.1",
        price: 299.9,
      },
      next: {
        name: "Headset gamer",
        description: "Áudio 7.1",
        price: 319.9,
      },
      editedBy: {
        login: "admin",
        username: "Administrador",
      },
    });

    const anonymous = await api().get("/products/1/history");
    const missing = await api()
      .get("/products/99/history")
      .set("Authorization", `Bearer ${token}`);

    expect(anonymous.status).toBe(401);
    expect(missing.status).toBe(404);
  });

  it("busca e pagina a lista sem abandonar o cache da listagem", async () => {
    await createProduct({ name: "Mouse sem fio", description: "Sensor óptico", price: 129.9 });
    await createProduct({ name: "Teclado", description: "Switch marrom", price: 349.9 });
    await createProduct({ name: "Monitor", description: "IPS 27", price: 1499 });

    const first = await api().get("/products").query({ page: 1, pageSize: 2 });
    expect(first.status).toBe(200);
    expect(first.headers["x-cache"]).toBe("database");
    expect(first.body).toMatchObject({
      page: 1,
      pageSize: 2,
      total: 3,
      totalPages: 2,
    });
    expect(first.body.items).toHaveLength(2);

    const second = await api().get("/products").query({ q: "mouse", page: 1, pageSize: 2 });
    expect(second.status).toBe(200);
    expect(second.headers["x-cache"]).toBe("cache");
    expect(second.body.total).toBe(1);
    expect(second.body.items[0].name).toBe("Mouse sem fio");

    const byDescription = await api().get("/products").query({ q: "IPS" });
    expect(byDescription.body.items).toHaveLength(1);
    expect(byDescription.body.pageSize).toBe(8);

    const empty = await api().get("/products").query({ q: "inexistente", page: 1 });
    expect(empty.body.items).toEqual([]);
    expect(empty.body.totalPages).toBe(1);

    const beyond = await api().get("/products").query({ page: 9, pageSize: 2 });
    expect(beyond.body.items).toEqual([]);
  });

  it("rejeita busca e paginação inválidas", async () => {
    const badPage = await api().get("/products").query({ page: 0 });
    const badSize = await api().get("/products").query({ pageSize: 51 });
    const badText = await api().get("/products?page=abc");

    expect(badPage.status).toBe(400);
    expect(badPage.body.error).toBe("O campo page deve ser um inteiro maior ou igual a 1");
    expect(badSize.status).toBe(400);
    expect(badSize.body.error).toBe("O campo pageSize deve ser um inteiro entre 1 e 50");
    expect(badText.status).toBe(400);
  });

  it("exige autenticação para criar, atualizar ou remover produto", async () => {
    await createProduct();

    const created = await api().post("/products").send({
      name: "Sem login",
      price: 10,
    });
    const updated = await api().put("/products/1").send({ price: 11 });
    const removed = await api().delete("/products/1");

    expect(created.status).toBe(401);
    expect(updated.status).toBe(401);
    expect(removed.status).toBe(401);
    expect(created.body).toEqual({ error: "Não autenticado" });
  });
});
