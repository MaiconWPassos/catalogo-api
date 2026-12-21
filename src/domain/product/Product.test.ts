import { describe, expect, it } from "vitest";
import { Product } from "./Product";
import { InvalidProductError } from "./ProductErrors";

describe("Product", () => {
  it("cria um produto válido com nome normalizado", () => {
    const product = Product.create({
      name: "  Webcam  ",
      description: "Full HD",
      price: 259.9,
    });

    expect(product.id).toBeNull();
    expect(product.name).toBe("Webcam");
    expect(product.description).toBe("Full HD");
    expect(product.price).toBe(259.9);
    expect(product.createdAt).toBeInstanceOf(Date);
    expect(product.updatedAt).toBeInstanceOf(Date);
  });

  it("rejeita nome vazio", () => {
    expect(() =>
      Product.create({
        name: "   ",
        description: "",
        price: 10,
      })
    ).toThrow(InvalidProductError);
  });

  it("rejeita nome maior que 120 caracteres", () => {
    expect(() =>
      Product.create({
        name: "a".repeat(121),
        description: "",
        price: 10,
      })
    ).toThrow("O campo name deve ter no máximo 120 caracteres");
  });

  it("rejeita description que não é texto", () => {
    expect(() =>
      Product.create({
        name: "Mouse",
        description: 10 as unknown as string,
        price: 10,
      })
    ).toThrow("O campo description deve ser texto");
  });

  it("rejeita price inválido", () => {
    expect(() =>
      Product.create({
        name: "Mouse",
        description: "",
        price: -1,
      })
    ).toThrow("O campo price deve ser um número maior ou igual a zero");
  });

  it("atualiza nome, description e price", () => {
    const product = Product.restore({
      id: 1,
      name: "Teclado",
      description: "Mecânico",
      price: 349.9,
      createdAt: new Date("2026-12-21T09:00:00.000Z"),
      updatedAt: new Date("2026-12-21T09:00:00.000Z"),
    });

    product.update({
      name: "  Teclado gamer  ",
      description: "Switch marrom",
      price: 319.9,
    });

    expect(product.id).toBe(1);
    expect(product.name).toBe("Teclado gamer");
    expect(product.description).toBe("Switch marrom");
    expect(product.price).toBe(319.9);
    expect(product.createdAt.toISOString()).toBe("2026-12-21T09:00:00.000Z");
    expect(product.updatedAt.getTime()).toBeGreaterThan(
      new Date("2026-12-21T09:00:00.000Z").getTime()
    );
  });

  it("rejeita atualização sem campos", () => {
    const product = Product.restore({
      id: 1,
      name: "Teclado",
      description: "Mecânico",
      price: 349.9,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    expect(() => product.update({})).toThrow(
      "Informe ao menos um campo para atualizar"
    );
  });

  it("rejeita nome vazio na atualização", () => {
    const product = Product.restore({
      id: 1,
      name: "Teclado",
      description: "Mecânico",
      price: 349.9,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    expect(() => product.update({ name: "   " })).toThrow(
      "O campo name deve ser um texto não vazio"
    );
  });
});
