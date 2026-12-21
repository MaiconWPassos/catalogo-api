import { createClient, RedisClientType } from "redis";
import { env } from "../config/env";

export const redis: RedisClientType = createClient({
  url: env.redisUrl,
});

redis.on("error", (error) => {
  console.error("Erro no Redis:", error);
});

export async function connectRedis(): Promise<void> {
  if (!redis.isOpen) {
    await redis.connect();
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redis.isOpen) {
    await redis.quit();
  }
}
