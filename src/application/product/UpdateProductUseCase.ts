import { ProductEditHistoryRepository } from "../../domain/product/ProductEditHistoryRepository";
import { UpdateProductProps } from "../../domain/product/Product";
import { ProductNotFoundError } from "../../domain/product/ProductErrors";
import { ProductRepository } from "../../domain/product/ProductRepository";
import { ProductCache } from "./ProductCache";
import { ProductOutput, toProductOutput } from "./ProductOutput";

export class UpdateProductUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly cache: ProductCache,
    private readonly history: ProductEditHistoryRepository
  ) {}

  async execute(
    id: number,
    input: UpdateProductProps,
    adminUserId: number
  ): Promise<ProductOutput> {
    const product = await this.products.findById(id);
    if (!product) {
      throw new ProductNotFoundError();
    }

    const previous = {
      name: product.name,
      description: product.description,
      price: product.price,
    };

    product.update(input);
    const saved = await this.products.save(product);
    await this.history.save({
      productId: id,
      adminUserId,
      previous,
      next: {
        name: saved.name,
        description: saved.description,
        price: saved.price,
      },
    });
    await this.cache.invalidate(id);
    return toProductOutput(saved);
  }
}
