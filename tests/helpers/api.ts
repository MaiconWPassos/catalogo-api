import request from "supertest";
import { seedAdminUser } from "../../src/infrastructure/persistence/seed";
import { createApp } from "../../src/presentation/http/app";

export const app = createApp();

export const ADMIN_CREDENTIALS = {
  login: "admin",
  password: "admin123",
};

export function api() {
  return request(app);
}

export async function loginAdmin(): Promise<string> {
  await seedAdminUser();
  const response = await api().post("/auth/login").send(ADMIN_CREDENTIALS);
  return response.body.token as string;
}

export async function createProduct(payload?: {
  name?: string;
  description?: string;
  price?: number;
}) {
  const token = await loginAdmin();
  const response = await api()
    .post("/products")
    .set("Authorization", `Bearer ${token}`)
    .send({
      name: payload?.name ?? "Headset",
      description: payload?.description ?? "Áudio 7.1",
      price: payload?.price ?? 299.9,
    });

  return response;
}
