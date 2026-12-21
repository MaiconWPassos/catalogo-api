import { ProductOutput } from "./ProductOutput";

export interface ProductCache {
  getList(): Promise<ProductOutput[] | null>;
  setList(products: ProductOutput[]): Promise<void>;
  getById(id: number): Promise<ProductOutput | null>;
  setById(product: ProductOutput): Promise<void>;
  invalidate(id?: number): Promise<void>;
}
