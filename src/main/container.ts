import { AuthenticateUseCase } from "../application/auth/AuthenticateUseCase";
import { GetAuthenticatedAdminUseCase } from "../application/auth/GetAuthenticatedAdminUseCase";
import { LoginUseCase } from "../application/auth/LoginUseCase";
import { LogoutUseCase } from "../application/auth/LogoutUseCase";
import { CreateProductUseCase } from "../application/product/CreateProductUseCase";
import { DeleteProductUseCase } from "../application/product/DeleteProductUseCase";
import { GetProductUseCase } from "../application/product/GetProductUseCase";
import { ListProductEditHistoryUseCase } from "../application/product/ListProductEditHistoryUseCase";
import { ListProductsUseCase } from "../application/product/ListProductsUseCase";
import { UpdateProductUseCase } from "../application/product/UpdateProductUseCase";
import { PasetoTokenService } from "../infrastructure/auth/PasetoTokenService";
import { ScryptPasswordHasher } from "../infrastructure/auth/ScryptPasswordHasher";
import { RedisAuthSessionStore } from "../infrastructure/cache/RedisAuthSessionStore";
import { RedisProductCache } from "../infrastructure/cache/RedisProductCache";
import { env } from "../infrastructure/config/env";
import { PrismaAdminUserRepository } from "../infrastructure/persistence/PrismaAdminUserRepository";
import { PrismaProductEditHistoryRepository } from "../infrastructure/persistence/PrismaProductEditHistoryRepository";
import { PrismaProductRepository } from "../infrastructure/persistence/PrismaProductRepository";
import { AuthController } from "../presentation/http/controllers/AuthController";
import { ProductController } from "../presentation/http/controllers/ProductController";
import { createRequireAuth } from "../presentation/http/middleware/requireAuth";

export interface AppContainer {
  productController: ProductController;
  authController: AuthController;
  requireAuth: ReturnType<typeof createRequireAuth>;
}

export function createContainer(): AppContainer {
  const productRepository = new PrismaProductRepository();
  const productEditHistoryRepository = new PrismaProductEditHistoryRepository();
  const productCache = new RedisProductCache(env.cacheTtlSeconds);
  const adminRepository = new PrismaAdminUserRepository();
  const passwordHasher = new ScryptPasswordHasher();
  const tokenService = new PasetoTokenService(
    env.pasetoLocalKey,
    env.tokenTtlSeconds
  );
  const sessionStore = new RedisAuthSessionStore();
  const authenticate = new AuthenticateUseCase(tokenService, sessionStore);

  return {
    productController: new ProductController(
      new ListProductsUseCase(productRepository, productCache),
      new GetProductUseCase(productRepository, productCache),
      new CreateProductUseCase(productRepository, productCache),
      new UpdateProductUseCase(
        productRepository,
        productCache,
        productEditHistoryRepository
      ),
      new DeleteProductUseCase(productRepository, productCache),
      new ListProductEditHistoryUseCase(
        productRepository,
        productEditHistoryRepository
      )
    ),
    authController: new AuthController(
      new LoginUseCase(
        adminRepository,
        passwordHasher,
        tokenService,
        sessionStore,
        env.tokenTtlSeconds
      ),
      new LogoutUseCase(sessionStore),
      new GetAuthenticatedAdminUseCase(adminRepository)
    ),
    requireAuth: createRequireAuth(authenticate),
  };
}
