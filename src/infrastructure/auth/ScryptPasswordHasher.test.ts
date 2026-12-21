import { describe, expect, it } from "vitest";
import { ScryptPasswordHasher } from "./ScryptPasswordHasher";

describe("ScryptPasswordHasher", () => {
  const hasher = new ScryptPasswordHasher();

  it("gera hash e confere a senha correta", async () => {
    const hash = await hasher.hash("admin123");

    expect(hash.startsWith("scrypt$")).toBe(true);
    await expect(hasher.verify("admin123", hash)).resolves.toBe(true);
    await expect(hasher.verify("outra", hash)).resolves.toBe(false);
  });

  it("rejeita hash malformado ou com tamanho diferente", async () => {
    await expect(hasher.verify("admin123", "texto")).resolves.toBe(false);
    await expect(hasher.verify("admin123", "bcrypt$salt$hash")).resolves.toBe(
      false
    );
    await expect(hasher.verify("admin123", "scrypt$$abcd")).resolves.toBe(false);
    await expect(hasher.verify("admin123", "scrypt$salt$")).resolves.toBe(false);
    await expect(hasher.verify("admin123", "scrypt$salt$aa")).resolves.toBe(
      false
    );
  });
});
