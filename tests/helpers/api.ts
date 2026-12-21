import request from "supertest";
import { createApp } from "../../src/presentation/http/app";

export const app = createApp();

export function api() {
  return request(app);
}

export async function createProduct(payload?: {
  name?: string;
  description?: string;
  price?: number;
}) {
  const response = await api()
    .post("/products")
    .send({
      name: payload?.name ?? "Headset",
      description: payload?.description ?? "Áudio 7.1",
      price: payload?.price ?? 299.9,
    });

  return response;
}
