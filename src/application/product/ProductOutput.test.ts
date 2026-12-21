import { describe, expect, it } from "vitest";
import { Product } from "../../domain/product/Product";
import { toProductOutput } from "./ProductOutput";

describe("toProductOutput", () => {
  it("rejeita produto ainda não persistido", () => {
    const product = Product.create({
      name: "Mouse",
      description: "",
      price: 10,
    });

    expect(() => toProductOutput(product)).toThrow(
      "Produto persistido precisa ter id"
    );
  });
});
