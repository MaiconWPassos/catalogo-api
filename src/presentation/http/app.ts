import { Scalar } from "@scalar/express-api-reference";
import cors from "cors";
import express from "express";
import { createContainer } from "../../main/container";
import { createOpenApiDocument } from "./docs/openapi";
import { errorHandler } from "./middleware/errorHandler";
import { healthRoutes } from "./routes/healthRoutes";
import { createProductRoutes } from "./routes/productRoutes";

export function createApp() {
  const app = express();
  const openApiDocument = createOpenApiDocument();
  const { productController } = createContainer();

  app.use(cors());
  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({
      name: "cache-aside",
      docs: "GET /docs",
      openapi: "GET /openapi.json",
      endpoints: {
        health: "GET /health",
        products: "GET /products",
        product: "GET /products/:id",
        create: "POST /products",
        update: "PUT /products/:id",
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
      pageTitle: "Cache-aside API",
      showDeveloperTools: "never",
    })
  );

  app.use("/health", healthRoutes);
  app.use("/products", createProductRoutes(productController));
  app.use(errorHandler);

  return app;
}
