import { describe, expect, it } from "vitest";
import { toProductOutput } from "../../application/product/ProductOutput";
import { Prisma } from "../../../prisma/generated/client";
import { toDomain } from "./ProductMapper";

describe("ProductMapper", () => {
  it("converte o registro do Prisma para o contrato da API", () => {
    const product = toDomain({
      id: 1,
      name: "Teclado mecânico",
      description: "Switch marrom",
      price: new Prisma.Decimal("349.90"),
      createdAt: new Date("2026-12-21T09:00:00.000Z"),
      updatedAt: new Date("2026-12-21T10:00:00.000Z"),
    });

    expect(toProductOutput(product)).toEqual({
      id: 1,
      name: "Teclado mecânico",
      description: "Switch marrom",
      price: 349.9,
      createdAt: "2026-12-21T09:00:00.000Z",
      updatedAt: "2026-12-21T10:00:00.000Z",
    });
  });
});
