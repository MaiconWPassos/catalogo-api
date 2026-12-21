import { CreateProductUseCase } from "../application/product/CreateProductUseCase";
import { DeleteProductUseCase } from "../application/product/DeleteProductUseCase";
import { GetProductUseCase } from "../application/product/GetProductUseCase";
import { ListProductsUseCase } from "../application/product/ListProductsUseCase";
import { UpdateProductUseCase } from "../application/product/UpdateProductUseCase";
import { RedisProductCache } from "../infrastructure/cache/RedisProductCache";
import { env } from "../infrastructure/config/env";
import { PrismaProductRepository } from "../infrastructure/persistence/PrismaProductRepository";
import { ProductController } from "../presentation/http/controllers/ProductController";

export interface AppContainer {
  productController: ProductController;
}

export function createContainer(): AppContainer {
  const productRepository = new PrismaProductRepository();
  const productCache = new RedisProductCache(env.cacheTtlSeconds);

  return {
    productController: new ProductController(
      new ListProductsUseCase(productRepository, productCache),
      new GetProductUseCase(productRepository, productCache),
      new CreateProductUseCase(productRepository, productCache),
      new UpdateProductUseCase(productRepository, productCache),
      new DeleteProductUseCase(productRepository, productCache)
    ),
  };
}
