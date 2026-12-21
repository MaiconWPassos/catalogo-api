import { ProductEditHistory } from "../../domain/product/ProductEditHistory";
import {
  ProductEditHistoryRepository,
  RecordProductEditInput,
} from "../../domain/product/ProductEditHistoryRepository";
import { toProductEditHistoryDomain } from "./ProductEditHistoryMapper";
import { prisma } from "./prisma";

export class PrismaProductEditHistoryRepository
  implements ProductEditHistoryRepository
{
  async save(input: RecordProductEditInput): Promise<ProductEditHistory> {
    const row = await prisma.productEditHistory.create({
      data: {
        productId: input.productId,
        adminUserId: input.adminUserId,
        previousName: input.previous.name,
        previousDescription: input.previous.description,
        previousPrice: input.previous.price,
        newName: input.next.name,
        newDescription: input.next.description,
        newPrice: input.next.price,
      },
      include: { adminUser: true },
    });

    return toProductEditHistoryDomain(row);
  }

  async findByProductId(productId: number): Promise<ProductEditHistory[]> {
    const rows = await prisma.productEditHistory.findMany({
      where: { productId },
      include: { adminUser: true },
      orderBy: { id: "desc" },
    });

    return rows.map(toProductEditHistoryDomain);
  }
}
