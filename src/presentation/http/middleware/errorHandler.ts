import { NextFunction, Request, Response } from "express";
import {
  InvalidCredentialsError,
  UnauthorizedError,
} from "../../../domain/admin/AdminUserErrors";
import {
  InvalidProductError,
  ProductNotFoundError,
} from "../../../domain/product/ProductErrors";

export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (error instanceof HttpError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  if (error instanceof InvalidProductError) {
    res.status(400).json({ error: error.message });
    return;
  }

  if (error instanceof ProductNotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }

  if (
    error instanceof InvalidCredentialsError ||
    error instanceof UnauthorizedError
  ) {
    res.status(401).json({ error: error.message });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Erro interno do servidor" });
}
