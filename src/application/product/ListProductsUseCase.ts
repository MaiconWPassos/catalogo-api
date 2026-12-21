import { ProductRepository } from "../../domain/product/ProductRepository";
import { ProductCache } from "./ProductCache";
import { CachedResult, ProductOutput, toProductOutput } from "./ProductOutput";

export class ListProductsUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly cache: ProductCache
  ) {}

  async execute(): Promise<CachedResult<ProductOutput[]>> {
    const cached = await this.cache.getList();
    if (cached) {
      return { data: cached, source: "cache" };
    }

    const products = await this.products.findAll();
    const output = products.map(toProductOutput);
    await this.cache.setList(output);

    return { data: output, source: "database" };
  }
}
