import { Product } from "./Product";

export interface ProductRepository {
  findAll(): Promise<Product[]>;
  findById(id: number): Promise<Product | null>;
  save(product: Product): Promise<Product>;
  delete(id: number): Promise<boolean>;
}
