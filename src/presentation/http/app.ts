import { Scalar } from "@scalar/express-api-reference";
import cors from "cors";
import express from "express";
import { createContainer } from "../../main/container";
import { createOpenApiDocument } from "./docs/openapi";
import { errorHandler } from "./middleware/errorHandler";
import { createAuthRoutes } from "./routes/authRoutes";
import { healthRoutes } from "./routes/healthRoutes";
import { createProductRoutes } from "./routes/productRoutes";

export function createApp() {
  const app = express();
  const openApiDocument = createOpenApiDocument();
  const { productController, authController, requireAuth } = createContainer();

  app.use(cors());
  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({
      name: "catalogo",
      docs: "GET /docs",
      openapi: "GET /openapi.json",
      endpoints: {
        health: "GET /health",
        login: "POST /auth/login",
        me: "GET /auth/me",
        logout: "POST /auth/logout",
        products: "GET /products",
        product: "GET /products/:id",
        create: "POST /products",
        update: "PUT /products/:id",
        history: "GET /products/:id/history",
        delete: "DELETE /products/:id",
      },
    });
  });

  app.get("/openapi.json", (_req, res) => {
    res.json(openApiDocument);
  });

  app.use(
    "/docs",
    Scalar({
      url: "/openapi.json",
      pageTitle: "Catálogo de produtos",
      showDeveloperTools: "never",
    })
  );

  app.use("/health", healthRoutes);
  app.use("/auth", createAuthRoutes(authController, requireAuth));
  app.use("/products", createProductRoutes(productController, requireAuth));
  app.use(errorHandler);

  return app;
}
