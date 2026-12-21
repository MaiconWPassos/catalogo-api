import { describe, expect, it, vi } from "vitest";
import { Product } from "../../domain/product/Product";
import { ProductEditHistory } from "../../domain/product/ProductEditHistory";
import { ProductNotFoundError } from "../../domain/product/ProductErrors";
import { ListProductEditHistoryUseCase } from "./ListProductEditHistoryUseCase";
import { UpdateProductUseCase } from "./UpdateProductUseCase";

const product = Product.restore({
  id: 1,
  name: "Headset",
  description: "Áudio 7.1",
  price: 299.9,
  createdAt: new Date("2026-12-21T09:00:00.000Z"),
  updatedAt: new Date("2026-12-21T09:00:00.000Z"),
});

describe("histórico de edição de produto", () => {
  it("grava o histórico com o administrador que editou", async () => {
    const history = { save: vi.fn(), findByProductId: vi.fn() };
    const cache = { invalidate: vi.fn() };
    const update = new UpdateProductUseCase(
      {
        findAll: vi.fn(),
        findById: vi.fn().mockResolvedValue(product),
        save: vi.fn().mockImplementation(async (saved: Product) => saved),
        delete: vi.fn(),
      },
      cache as never,
      history
    );

    const result = await update.execute(1, { price: 319.9 }, 7);

    expect(result.price).toBe(319.9);
    expect(history.save).toHaveBeenCalledWith({
      productId: 1,
      adminUserId: 7,
      previous: {
        name: "Headset",
        description: "Áudio 7.1",
        price: 299.9,
      },
      next: {
        name: "Headset",
        description: "Áudio 7.1",
        price: 319.9,
      },
    });
    expect(cache.invalidate).toHaveBeenCalledWith(1);
  });

  it("lista o histórico e rejeita produto inexistente", async () => {
    const entry = ProductEditHistory.restore({
      id: 1,
      productId: 1,
      adminUserId: 7,
      adminLogin: "admin",
      adminUsername: "Administrador",
      previous: { name: "Headset", description: "Áudio 7.1", price: 299.9 },
      next: { name: "Headset", description: "Áudio 7.1", price: 319.9 },
      createdAt: new Date("2026-12-21T12:00:00.000Z"),
    });
    const found = new ListProductEditHistoryUseCase(
      {
        findAll: vi.fn(),
        findById: vi.fn().mockResolvedValue(product),
        save: vi.fn(),
        delete: vi.fn(),
      },
      { save: vi.fn(), findByProductId: vi.fn().mockResolvedValue([entry]) }
    );
    const missing = new ListProductEditHistoryUseCase(
      {
        findAll: vi.fn(),
        findById: vi.fn().mockResolvedValue(null),
        save: vi.fn(),
        delete: vi.fn(),
      },
      { save: vi.fn(), findByProductId: vi.fn() }
    );

    await expect(found.execute(1)).resolves.toEqual([
      {
        id: 1,
        productId: 1,
        previous: { name: "Headset", description: "Áudio 7.1", price: 299.9 },
        next: { name: "Headset", description: "Áudio 7.1", price: 319.9 },
        editedBy: { id: 7, login: "admin", username: "Administrador" },
        createdAt: "2026-12-21T12:00:00.000Z",
      },
    ]);
    await expect(missing.execute(99)).rejects.toBeInstanceOf(ProductNotFoundError);
  });
});
