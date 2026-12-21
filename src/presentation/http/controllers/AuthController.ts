import { NextFunction, Request, Response } from "express";
import { GetAuthenticatedAdminUseCase } from "../../../application/auth/GetAuthenticatedAdminUseCase";
import { LoginUseCase } from "../../../application/auth/LoginUseCase";
import { LogoutUseCase } from "../../../application/auth/LogoutUseCase";
import { HttpError } from "../middleware/errorHandler";
import { AuthenticatedRequest } from "../middleware/requireAuth";

export class AuthController {
  constructor(
    private readonly loginAdmin: LoginUseCase,
    private readonly logoutAdmin: LogoutUseCase,
    private readonly getAuthenticatedAdmin: GetAuthenticatedAdminUseCase
  ) {}

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.loginAdmin.execute(parseLoginInput(req.body));
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const admin = (req as AuthenticatedRequest).admin;
      const user = await this.getAuthenticatedAdmin.execute(admin.adminUserId);
      res.json(user);
    } catch (error) {
      next(error);
    }
  };

  logout = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const admin = (req as AuthenticatedRequest).admin;
      await this.logoutAdmin.execute(admin.jti);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}

function parseLoginInput(body: unknown): { login: string; password: string } {
  if (!body || typeof body !== "object") {
    throw new HttpError(400, "Corpo da requisição inválido");
  }

  const { login, password } = body as Record<string, unknown>;

  if (typeof login !== "string" || login.trim().length === 0) {
    throw new HttpError(400, "O campo login é obrigatório");
  }

  if (typeof password !== "string" || password.length === 0) {
    throw new HttpError(400, "O campo password é obrigatório");
  }

  return {
    login: login.trim(),
    password,
  };
}
