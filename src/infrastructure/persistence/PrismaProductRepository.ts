import { Product } from "../../domain/product/Product";
import { ProductRepository } from "../../domain/product/ProductRepository";
import { prisma } from "./prisma";
import { toDomain } from "./ProductMapper";

export class PrismaProductRepository implements ProductRepository {
  async findAll(): Promise<Product[]> {
    const rows = await prisma.product.findMany({
      orderBy: { id: "asc" },
    });
    return rows.map(toDomain);
  }

  async findById(id: number): Promise<Product | null> {
    const row = await prisma.product.findUnique({
      where: { id },
    });
    return row ? toDomain(row) : null;
  }

  async save(product: Product): Promise<Product> {
    if (product.id === null) {
      const row = await prisma.product.create({
        data: {
          name: product.name,
          description: product.description,
          price: product.price,
        },
      });
      return toDomain(row);
    }

    const row = await prisma.product.update({
      where: { id: product.id },
      data: {
        name: product.name,
        description: product.description,
        price: product.price,
        updatedAt: product.updatedAt,
      },
    });
    return toDomain(row);
  }

  async delete(id: number): Promise<boolean> {
    const result = await prisma.product.deleteMany({
      where: { id },
    });
    return result.count > 0;
  }
}
