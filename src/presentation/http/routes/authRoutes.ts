import { RequestHandler, Router } from "express";
import { AuthController } from "../controllers/AuthController";

export function createAuthRoutes(
  controller: AuthController,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.post("/login", controller.login);
  router.get("/me", requireAuth, controller.me);
  router.post("/logout", requireAuth, controller.logout);

  return router;
}
