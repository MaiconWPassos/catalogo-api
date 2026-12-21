import { Product } from "../../domain/product/Product";
import type { Product as ProductRecord } from "../../../prisma/generated/client";

export function toDomain(row: ProductRecord): Product {
  return Product.restore({
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
