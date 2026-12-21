import { UpdateProductProps } from "../../domain/product/Product";
import { ProductNotFoundError } from "../../domain/product/ProductErrors";
import { ProductRepository } from "../../domain/product/ProductRepository";
import { ProductCache } from "./ProductCache";
import { ProductOutput, toProductOutput } from "./ProductOutput";

export class UpdateProductUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly cache: ProductCache
  ) {}

  async execute(id: number, input: UpdateProductProps): Promise<ProductOutput> {
    const product = await this.products.findById(id);
    if (!product) {
      throw new ProductNotFoundError();
    }

    product.update(input);
    const saved = await this.products.save(product);
    await this.cache.invalidate(id);
    return toProductOutput(saved);
  }
}
