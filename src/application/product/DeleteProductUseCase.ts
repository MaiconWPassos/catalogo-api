import { ProductNotFoundError } from "../../domain/product/ProductErrors";
import { ProductRepository } from "../../domain/product/ProductRepository";
import { ProductCache } from "./ProductCache";

export class DeleteProductUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly cache: ProductCache
  ) {}

  async execute(id: number): Promise<void> {
    const deleted = await this.products.delete(id);
    if (!deleted) {
      throw new ProductNotFoundError();
    }

    await this.cache.invalidate(id);
  }
}
