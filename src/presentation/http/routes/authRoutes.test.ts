import { describe, expect, it } from "vitest";
import { redis } from "../../../infrastructure/cache/redis";
import { cacheKeys } from "../../../infrastructure/cache/keys";
import {
  ADMIN_CREDENTIALS,
  api,
  loginAdmin,
} from "../../../../tests/helpers/api";
import { seedAdminUser } from "../../../infrastructure/persistence/seed";

describe("Autenticação de administradores", () => {
  it("faz login, consulta o perfil e encerra a sessão", async () => {
    await seedAdminUser();

    const login = await api().post("/auth/login").send(ADMIN_CREDENTIALS);
    expect(login.status).toBe(200);
    expect(login.body.tokenType).toBe("Bearer");
    expect(login.body.token.startsWith("v4.local.")).toBe(true);
    expect(login.body.user).toMatchObject({
      login: "admin",
      username: "Administrador",
    });
    expect(login.body.user.password).toBeUndefined();

    const token = login.body.token as string;
    const me = await api()
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.username).toBe("Administrador");

    const sessions = await redis.keys("auth:session:*");
    expect(sessions).toHaveLength(1);
    expect(await redis.get(sessions[0])).toBeTruthy();

    const logout = await api()
      .post("/auth/logout")
      .set("Authorization", `Bearer ${token}`);
    expect(logout.status).toBe(204);

    const afterLogout = await api()
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);
    expect(await redis.get(cacheKeys.authSession(sessions[0].split(":")[2]))).toBeNull();
  });

  it("rejeita credenciais inválidas", async () => {
    await seedAdminUser();

    const unknown = await api()
      .post("/auth/login")
      .send({ login: "ninguem", password: "admin123" });
    const wrongPassword = await api()
      .post("/auth/login")
      .send({ login: "admin", password: "errada" });

    expect(unknown.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(unknown.body).toEqual({ error: "Login ou senha inválidos" });
  });

  it("rejeita payload de login inválido", async () => {
    const missingBody = await api().post("/auth/login").send();
    const missingLogin = await api()
      .post("/auth/login")
      .send({ password: "admin123" });
    const missingPassword = await api()
      .post("/auth/login")
      .send({ login: "admin" });

    expect(missingBody.status).toBe(400);
    expect(missingLogin.body.error).toBe("O campo login é obrigatório");
    expect(missingPassword.body.error).toBe("O campo password é obrigatório");
  });

  it("rejeita token ausente, malformado ou adulterado", async () => {
    const missing = await api().get("/auth/me");
    const basic = await api()
      .get("/auth/me")
      .set("Authorization", "Basic abc");
    const emptyBearer = await api()
      .get("/auth/me")
      .set("Authorization", "Bearer");
    const tampered = await api()
      .get("/auth/me")
      .set("Authorization", "Bearer v4.local.token-invalido");

    expect(missing.status).toBe(401);
    expect(basic.status).toBe(401);
    expect(emptyBearer.status).toBe(401);
    expect(tampered.status).toBe(401);
  });

  it("permite escrita de produto somente com token válido", async () => {
    const token = await loginAdmin();

    const created = await api()
      .post("/products")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Headset", price: 299.9 });

    expect(created.status).toBe(201);
  });
});
