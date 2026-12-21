import { ProductNotFoundError } from "../../domain/product/ProductErrors";
import { ProductRepository } from "../../domain/product/ProductRepository";
import { ProductCache } from "./ProductCache";
import { CachedResult, ProductOutput, toProductOutput } from "./ProductOutput";

export class GetProductUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly cache: ProductCache
  ) {}

  async execute(id: number): Promise<CachedResult<ProductOutput>> {
    const cached = await this.cache.getById(id);
    if (cached) {
      return { data: cached, source: "cache" };
    }

    const product = await this.products.findById(id);
    if (!product) {
      throw new ProductNotFoundError();
    }

    const output = toProductOutput(product);
    await this.cache.setById(output);

    return { data: output, source: "database" };
  }
}
