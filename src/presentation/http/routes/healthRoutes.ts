import { Router } from "express";
import { redis } from "../../../infrastructure/cache/redis";
import { prisma } from "../../../infrastructure/persistence/prisma";

export const healthRoutes = Router();

healthRoutes.get("/", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const redisPing = await redis.ping();

    res.json({
      status: "ok",
      postgres: "up",
      redis: redisPing === "PONG" ? "up" : "down",
    });
  } catch (error) {
    next(error);
  }
});
