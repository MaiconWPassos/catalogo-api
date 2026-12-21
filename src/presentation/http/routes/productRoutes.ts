import { RequestHandler, Router } from "express";
import { ProductController } from "../controllers/ProductController";

export function createProductRoutes(
  controller: ProductController,
  requireAuth: RequestHandler
): Router {
  const router = Router();

  router.get("/", controller.list);
  router.get("/:id/history", requireAuth, controller.history);
  router.get("/:id", controller.getById);
  router.post("/", requireAuth, controller.create);
  router.put("/:id", requireAuth, controller.update);
  router.delete("/:id", requireAuth, controller.remove);

  return router;
}
