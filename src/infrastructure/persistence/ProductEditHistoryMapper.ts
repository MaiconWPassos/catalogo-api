import { ProductEditHistory } from "../../domain/product/ProductEditHistory";
import type {
  AdminUser as AdminUserRecord,
  ProductEditHistory as ProductEditHistoryRecord,
} from "../../../prisma/generated/client";

export type ProductEditHistoryRow = ProductEditHistoryRecord & {
  adminUser: AdminUserRecord;
};

export function toProductEditHistoryDomain(
  row: ProductEditHistoryRow
): ProductEditHistory {
  return ProductEditHistory.restore({
    id: row.id,
    productId: row.productId,
    adminUserId: row.adminUserId,
    adminLogin: row.adminUser.login,
    adminUsername: row.adminUser.username,
    previous: {
      name: row.previousName,
      description: row.previousDescription,
      price: Number(row.previousPrice),
    },
    next: {
      name: row.newName,
      description: row.newDescription,
      price: Number(row.newPrice),
    },
    createdAt: row.createdAt,
  });
}
