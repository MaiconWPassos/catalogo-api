import { ProductEditHistoryRepository } from "../../domain/product/ProductEditHistoryRepository";
import { ProductNotFoundError } from "../../domain/product/ProductErrors";
import { ProductRepository } from "../../domain/product/ProductRepository";
import {
  ProductEditHistoryOutput,
  toProductEditHistoryOutput,
} from "./ProductEditHistoryOutput";

export class ListProductEditHistoryUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly history: ProductEditHistoryRepository
  ) {}

  async execute(productId: number): Promise<ProductEditHistoryOutput[]> {
    const product = await this.products.findById(productId);
    if (!product) {
      throw new ProductNotFoundError();
    }

    const entries = await this.history.findByProductId(productId);
    return entries.map(toProductEditHistoryOutput);
  }
}
