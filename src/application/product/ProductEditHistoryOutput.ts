import { ProductEditHistory, ProductSnapshot } from "../../domain/product/ProductEditHistory";

export interface ProductEditHistoryOutput {
  id: number;
  productId: number;
  previous: ProductSnapshot;
  next: ProductSnapshot;
  editedBy: {
    id: number;
    login: string;
    username: string;
  };
  createdAt: string;
}

export function toProductEditHistoryOutput(
  history: ProductEditHistory
): ProductEditHistoryOutput {
  return {
    id: history.id,
    productId: history.productId,
    previous: history.previous,
    next: history.next,
    editedBy: {
      id: history.adminUserId,
      login: history.adminLogin,
      username: history.adminUsername,
    },
    createdAt: history.createdAt.toISOString(),
  };
}
