import { describe, expect, it } from "vitest";
import { ProductEditHistory } from "./ProductEditHistory";

describe("ProductEditHistory", () => {
  it("restaura um registro de edição", () => {
    const history = ProductEditHistory.restore({
      id: 1,
      productId: 10,
      adminUserId: 2,
      adminLogin: "admin",
      adminUsername: "Administrador",
      previous: { name: "Headset", description: "7.1", price: 299.9 },
      next: { name: "Headset", description: "7.1", price: 319.9 },
      createdAt: new Date("2026-12-21T12:00:00.000Z"),
    });

    expect(history.id).toBe(1);
    expect(history.productId).toBe(10);
    expect(history.adminUserId).toBe(2);
    expect(history.adminLogin).toBe("admin");
    expect(history.adminUsername).toBe("Administrador");
    expect(history.previous.price).toBe(299.9);
    expect(history.next.price).toBe(319.9);
    expect(history.createdAt.toISOString()).toBe("2026-12-21T12:00:00.000Z");
  });
});
