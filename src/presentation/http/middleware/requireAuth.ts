import { NextFunction, Request, Response } from "express";
import { AuthenticateUseCase } from "../../../application/auth/AuthenticateUseCase";
import { AuthSession } from "../../../application/auth/AuthSessionStore";
import { UnauthorizedError } from "../../../domain/admin/AdminUserErrors";

export type AuthenticatedRequest = Request & {
  admin: AuthSession;
};

export function extractBearerToken(header: string | undefined): string {
  if (!header) {
    throw new UnauthorizedError();
  }

  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    throw new UnauthorizedError();
  }

  return token;
}

export function createRequireAuth(authenticate: AuthenticateUseCase) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const token = extractBearerToken(req.header("authorization"));
      (req as AuthenticatedRequest).admin = await authenticate.execute(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}
