import { describe, expect, it } from "vitest";
import { RedisAuthSessionStore } from "./RedisAuthSessionStore";

describe("RedisAuthSessionStore", () => {
  it("grava, lê e remove a sessão", async () => {
    const store = new RedisAuthSessionStore();
    const session = {
      jti: "sessao-1",
      adminUserId: 1,
      login: "admin",
      username: "Administrador",
    };

    await store.save(session, 60);
    await expect(store.get("sessao-1")).resolves.toEqual(session);

    await store.delete("sessao-1");
    await expect(store.get("sessao-1")).resolves.toBeNull();
  });
});
