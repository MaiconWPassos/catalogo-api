import { DomainError } from "../shared/DomainError";

export class InvalidProductError extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = "InvalidProductError";
  }
}

export class ProductNotFoundError extends DomainError {
  constructor() {
    super("Produto não encontrado");
    this.name = "ProductNotFoundError";
  }
}
