import { CreateProductProps, Product } from "../../domain/product/Product";
import { ProductRepository } from "../../domain/product/ProductRepository";
import { ProductCache } from "./ProductCache";
import { ProductOutput, toProductOutput } from "./ProductOutput";

export class CreateProductUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly cache: ProductCache
  ) {}

  async execute(input: CreateProductProps): Promise<ProductOutput> {
    const product = Product.create(input);
    const saved = await this.products.save(product);
    await this.cache.invalidate();
    return toProductOutput(saved);
  }
}
