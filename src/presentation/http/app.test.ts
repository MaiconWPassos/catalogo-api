import { describe, expect, it } from "vitest";
import { api } from "../../../tests/helpers/api";

describe("Documentação", () => {
  it("lista os endpoints na raiz", async () => {
    const response = await api().get("/");

    expect(response.status).toBe(200);
    expect(response.body.name).toBe("catalogo");
    expect(response.body.docs).toBe("GET /docs");
    expect(response.body.endpoints.products).toBe("GET /products");
  });

  it("expõe o documento OpenAPI com os endpoints principais", async () => {
    const response = await api().get("/openapi.json");

    expect(response.status).toBe(200);
    expect(response.body.openapi).toBe("3.1.0");
    expect(response.body.paths["/health"]).toBeDefined();
    expect(response.body.paths["/auth/login"]).toBeDefined();
    expect(response.body.paths["/products"]).toBeDefined();
    expect(response.body.paths["/products/{id}"]).toBeDefined();
    expect(response.body.paths["/products/{id}/history"]).toBeDefined();
    expect(response.body.components.securitySchemes.bearerAuth).toBeDefined();
    expect(
      response.body.paths["/products"].get.responses["200"].headers["X-Cache"]
    ).toBeDefined();
  });

  it("serve a referência interativa do Scalar", async () => {
    const response = await api().get("/docs");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/html/);
    expect(response.text).toContain("Catálogo de produtos");
    expect(response.text).toContain("/openapi.json");
  });
});
