import { ProductEditHistory, ProductSnapshot } from "./ProductEditHistory";

export interface RecordProductEditInput {
  productId: number;
  adminUserId: number;
  previous: ProductSnapshot;
  next: ProductSnapshot;
}

export interface ProductEditHistoryRepository {
  save(input: RecordProductEditInput): Promise<ProductEditHistory>;
  findByProductId(productId: number): Promise<ProductEditHistory[]>;
}
