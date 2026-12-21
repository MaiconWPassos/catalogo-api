import { describe, expect, it } from "vitest";
import { cacheKeys } from "./keys";

describe("cacheKeys", () => {
  it("gera a chave da listagem de produtos", () => {
    expect(cacheKeys.productList).toBe("products:list");
  });

  it("gera a chave de um produto pelo id", () => {
    expect(cacheKeys.product(12)).toBe("product:12");
  });

  it("gera a chave da sessão de autenticação", () => {
    expect(cacheKeys.authSession("abc")).toBe("auth:session:abc");
  });
});
