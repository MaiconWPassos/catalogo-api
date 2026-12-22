import { NextFunction, Request, Response } from "express";
import { CreateProductUseCase } from "../../../application/product/CreateProductUseCase";
import { DeleteProductUseCase } from "../../../application/product/DeleteProductUseCase";
import { GetProductUseCase } from "../../../application/product/GetProductUseCase";
import { ListProductsUseCase } from "../../../application/product/ListProductsUseCase";
import { ListProductEditHistoryUseCase } from "../../../application/product/ListProductEditHistoryUseCase";
import { UpdateProductUseCase } from "../../../application/product/UpdateProductUseCase";
import { ProductListQuery } from "../../../application/product/ListProductsUseCase";
import { CreateProductProps, UpdateProductProps } from "../../../domain/product/Product";
import { HttpError } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/requireAuth";

export class ProductController {
  constructor(
    private readonly listProducts: ListProductsUseCase,
    private readonly getProduct: GetProductUseCase,
    private readonly createProduct: CreateProductUseCase,
    private readonly updateProduct: UpdateProductUseCase,
    private readonly deleteProduct: DeleteProductUseCase,
    private readonly listProductEditHistory: ListProductEditHistoryUseCase
  ) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = parseListQuery(req.query);
      const result = query
        ? await this.listProducts.execute(query)
        : await this.listProducts.execute();
      res.setHeader("X-Cache", result.source);
      res.json(result.data);
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.getProduct.execute(parseId(req.params.id));
      res.setHeader("X-Cache", result.source);
      res.json(result.data);
    } catch (error) {
      next(error);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const product = await this.createProduct.execute(parseCreateInput(req.body));
      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const admin = (req as AuthenticatedRequest).admin;
      const product = await this.updateProduct.execute(
        parseId(req.params.id),
        parseUpdateInput(req.body),
        admin.adminUserId
      );
      res.json(product);
    } catch (error) {
      next(error);
    }
  };

  history = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const entries = await this.listProductEditHistory.execute(
        parseId(req.params.id)
      );
      res.json(entries);
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.deleteProduct.execute(parseId(req.params.id));
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

function parseListQuery(query: Request["query"]): ProductListQuery | undefined {
  const hasQuery =
    query.q !== undefined || query.page !== undefined || query.pageSize !== undefined;
  if (!hasQuery) {
    return undefined;
  }

  if (query.q !== undefined && typeof query.q !== "string") {
    throw new HttpError(400, "O campo q deve ser texto");
  }

  const page = query.page === undefined ? 1 : Number(singleQuery(query.page, "page"));
  const pageSize =
    query.pageSize === undefined ? 8 : Number(singleQuery(query.pageSize, "pageSize"));

  if (!Number.isInteger(page) || page < 1) {
    throw new HttpError(400, "O campo page deve ser um inteiro maior ou igual a 1");
  }

  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) {
    throw new HttpError(400, "O campo pageSize deve ser um inteiro entre 1 e 50");
  }

  return {
    q: typeof query.q === "string" ? query.q : undefined,
    page,
    pageSize,
  };
}

function singleQuery(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new HttpError(400, `O campo ${field} deve ser texto`);
  }
  return value;
}

function parseId(value: string | string[]): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "ID inválido");
  }
  return id;
}

function parseCreateInput(body: unknown): CreateProductProps {
  if (!body || typeof body !== "object") {
    throw new HttpError(400, "Corpo da requisição inválido");
  }

  const { name, description, price } = body as Record<string, unknown>;

  if (typeof name !== "string" || name.trim().length === 0) {
    throw new HttpError(400, "O campo name é obrigatório");
  }

  if (description !== undefined && typeof description !== "string") {
    throw new HttpError(400, "O campo description deve ser texto");
  }

  const parsedPrice = Number(price);
  if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
    throw new HttpError(400, "O campo price deve ser um número maior ou igual a zero");
  }

  return {
    name: name.trim(),
    description: typeof description === "string" ? description : "",
    price: parsedPrice,
  };
}

function parseUpdateInput(body: unknown): UpdateProductProps {
  if (!body || typeof body !== "object") {
    throw new HttpError(400, "Corpo da requisição inválido");
  }

  const { name, description, price } = body as Record<string, unknown>;
  const input: UpdateProductProps = {};

  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length === 0) {
      throw new HttpError(400, "O campo name deve ser um texto não vazio");
    }
    input.name = name.trim();
  }

  if (description !== undefined) {
    if (typeof description !== "string") {
      throw new HttpError(400, "O campo description deve ser texto");
    }
    input.description = description;
  }

  if (price !== undefined) {
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      throw new HttpError(400, "O campo price deve ser um número maior ou igual a zero");
    }
    input.price = parsedPrice;
  }

  if (Object.keys(input).length === 0) {
    throw new HttpError(400, "Informe ao menos um campo para atualizar");
  }

  return input;
}
