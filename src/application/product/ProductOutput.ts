import { Product } from "../../domain/product/Product";

export type CacheSource = "cache" | "database";

export interface CachedResult<T> {
  data: T;
  source: CacheSource;
}

export interface ProductOutput {
  id: number;
  name: string;
  description: string;
  price: number;
  createdAt: string;
  updatedAt: string;
}

export function toProductOutput(product: Product): ProductOutput {
  if (product.id === null) {
    throw new Error("Produto persistido precisa ter id");
  }

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}
