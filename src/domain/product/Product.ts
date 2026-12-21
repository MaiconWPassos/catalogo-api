import { InvalidProductError } from "./ProductErrors";

export interface ProductProps {
  id: number | null;
  name: string;
  description: string;
  price: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProductProps {
  name: string;
  description: string;
  price: number;
}

export interface UpdateProductProps {
  name?: string;
  description?: string;
  price?: number;
}

export class Product {
  private constructor(private props: ProductProps) {}

  static create(input: CreateProductProps): Product {
    const now = new Date();

    return new Product({
      id: null,
      name: Product.normalizeName(input.name),
      description: Product.normalizeDescription(input.description),
      price: Product.normalizePrice(input.price),
      createdAt: now,
      updatedAt: now,
    });
  }

  static restore(props: ProductProps): Product {
    return new Product({
      ...props,
      name: Product.normalizeName(props.name),
      description: Product.normalizeDescription(props.description),
      price: Product.normalizePrice(props.price),
    });
  }

  get id(): number | null {
    return this.props.id;
  }

  get name(): string {
    return this.props.name;
  }

  get description(): string {
    return this.props.description;
  }

  get price(): number {
    return this.props.price;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  update(input: UpdateProductProps): void {
    if (
      input.name === undefined &&
      input.description === undefined &&
      input.price === undefined
    ) {
      throw new InvalidProductError("Informe ao menos um campo para atualizar");
    }

    if (input.name !== undefined) {
      this.props.name = Product.normalizeName(input.name, true);
    }

    if (input.description !== undefined) {
      this.props.description = Product.normalizeDescription(input.description);
    }

    if (input.price !== undefined) {
      this.props.price = Product.normalizePrice(input.price);
    }

    this.props.updatedAt = new Date();
  }

  private static normalizeName(name: string, isUpdate = false): string {
    if (typeof name !== "string" || name.trim().length === 0) {
      throw new InvalidProductError(
        isUpdate
          ? "O campo name deve ser um texto não vazio"
          : "O campo name é obrigatório"
      );
    }

    const normalized = name.trim();
    if (normalized.length > 120) {
      throw new InvalidProductError("O campo name deve ter no máximo 120 caracteres");
    }

    return normalized;
  }

  private static normalizeDescription(description: string): string {
    if (typeof description !== "string") {
      throw new InvalidProductError("O campo description deve ser texto");
    }

    return description;
  }

  private static normalizePrice(price: number): number {
    if (!Number.isFinite(price) || price < 0) {
      throw new InvalidProductError(
        "O campo price deve ser um número maior ou igual a zero"
      );
    }

    return price;
  }
}
