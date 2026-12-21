import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    setupFiles: ["./tests/setup-env.ts", "./tests/setup.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    fileParallelism: false,
    hookTimeout: 30000,
    testTimeout: 15000,
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/application/product/ProductCache.ts",
        "src/application/auth/AuthSessionStore.ts",
        "src/application/auth/PasswordHasher.ts",
        "src/application/auth/TokenService.ts",
        "src/domain/product/ProductRepository.ts",
        "src/domain/product/ProductEditHistoryRepository.ts",
        "src/domain/admin/AdminUserRepository.ts",
      ],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});

