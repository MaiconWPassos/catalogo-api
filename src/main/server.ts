import { env } from "../infrastructure/config/env";
import { connectRedis, disconnectRedis } from "../infrastructure/cache/redis";
import {
  connectDatabase,
  disconnectDatabase,
} from "../infrastructure/persistence/prisma";
import { seedDatabase } from "../infrastructure/persistence/seed";
import { createApp } from "../presentation/http/app";

export interface ServerDeps {
  connectDatabase: () => Promise<void>;
  connectRedis: () => Promise<void>;
  disconnectDatabase: () => Promise<void>;
  disconnectRedis: () => Promise<void>;
  seedDatabase: () => Promise<void>;
  createApp: typeof createApp;
}

export const defaultDeps: ServerDeps = {
  connectDatabase,
  connectRedis,
  disconnectDatabase,
  disconnectRedis,
  seedDatabase,
  createApp,
};

export async function waitForDependencies(
  retries = 20,
  delayMs = 1500,
  deps: Pick<ServerDeps, "connectDatabase" | "connectRedis"> = defaultDeps
): Promise<void> {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await deps.connectDatabase();
      await deps.connectRedis();
      return;
    } catch (error) {
      console.warn(
        `Aguardando Postgres/Redis (${attempt}/${retries})...`,
        error instanceof Error ? error.message : error
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw new Error("Não foi possível conectar ao Postgres e ao Redis");
}

export async function startServer(deps: ServerDeps = defaultDeps): Promise<void> {
  await waitForDependencies(20, 1500, deps);
  await deps.seedDatabase();

  const app = deps.createApp();
  const port = Number(process.env.PORT ?? env.port);
  const server = app.listen(port, () => {
    console.log(`API disponível em http://localhost:${port}`);
    console.log(`Documentação Scalar em http://localhost:${port}/docs`);
  });

  const shutdown = async () => {
    console.log("Encerrando aplicação...");
    server.close();
    await deps.disconnectRedis();
    await deps.disconnectDatabase();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
