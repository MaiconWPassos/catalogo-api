export interface ProductSnapshot {
  name: string;
  description: string;
  price: number;
}

export interface ProductEditHistoryProps {
  id: number;
  productId: number;
  adminUserId: number;
  adminLogin: string;
  adminUsername: string;
  previous: ProductSnapshot;
  next: ProductSnapshot;
  createdAt: Date;
}

export class ProductEditHistory {
  private constructor(private readonly props: ProductEditHistoryProps) {}

  static restore(props: ProductEditHistoryProps): ProductEditHistory {
    return new ProductEditHistory(props);
  }

  get id(): number {
    return this.props.id;
  }

  get productId(): number {
    return this.props.productId;
  }

  get adminUserId(): number {
    return this.props.adminUserId;
  }

  get adminLogin(): string {
    return this.props.adminLogin;
  }

  get adminUsername(): string {
    return this.props.adminUsername;
  }

  get previous(): ProductSnapshot {
    return this.props.previous;
  }

  get next(): ProductSnapshot {
    return this.props.next;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }
}
