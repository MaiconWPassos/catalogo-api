import {
  AuthSession,
  AuthSessionStore,
} from "../../application/auth/AuthSessionStore";
import { cacheKeys } from "./keys";
import { redis } from "./redis";

export class RedisAuthSessionStore implements AuthSessionStore {
  async save(session: AuthSession, ttlSeconds: number): Promise<void> {
    await redis.set(cacheKeys.authSession(session.jti), JSON.stringify(session), {
      EX: ttlSeconds,
    });
  }

  async get(jti: string): Promise<AuthSession | null> {
    const cached = await redis.get(cacheKeys.authSession(jti));
    if (!cached) {
      return null;
    }
    return JSON.parse(cached) as AuthSession;
  }

  async delete(jti: string): Promise<void> {
    await redis.del(cacheKeys.authSession(jti));
  }
}
