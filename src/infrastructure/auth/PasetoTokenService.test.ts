import { encrypt, keys } from "@exortek/paseto";
import { describe, expect, it } from "vitest";
import { UnauthorizedError } from "../../domain/admin/AdminUserErrors";
import { PasetoTokenService } from "./PasetoTokenService";

const localKey = Buffer.from(
  "d8eb9958256949facb241084e5102c1cb77b53baf97a65f3ea3cc983f3ff1a08",
  "hex"
);

describe("PasetoTokenService", () => {
  const tokens = new PasetoTokenService(localKey, 3600);
  const key = keys.local(localKey);

  it("emite e descriptografa um token v4.local", () => {
    const token = tokens.issue({
      adminUserId: 1,
      login: "admin",
      username: "Administrador",
      jti: "sessao-1",
    });

    expect(token.startsWith("v4.local.")).toBe(true);
    expect(tokens.decrypt(token)).toEqual({
      adminUserId: 1,
      login: "admin",
      username: "Administrador",
      jti: "sessao-1",
    });
  });

  it("rejeita token inválido ou com claims incompletos", () => {
    expect(() => tokens.decrypt("v4.local.invalido")).toThrow(UnauthorizedError);

    const stringToken = encrypt("texto", key, {
      expiresIn: "1h",
      issuer: "cache-aside-api",
      subject: "1",
      jti: "sessao-1",
    });
    expect(() => tokens.decrypt(stringToken)).toThrow(UnauthorizedError);

    const incomplete = encrypt({ login: "admin" }, key, {
      expiresIn: "1h",
      issuer: "cache-aside-api",
      subject: "1",
      jti: "sessao-1",
    });
    expect(() => tokens.decrypt(incomplete)).toThrow(UnauthorizedError);

    const badSubject = encrypt(
      { login: "admin", username: "Administrador" },
      key,
      {
        expiresIn: "1h",
        issuer: "cache-aside-api",
        subject: "abc",
        jti: "sessao-1",
      }
    );
    expect(() => tokens.decrypt(badSubject)).toThrow(UnauthorizedError);

    const zeroSubject = encrypt(
      { login: "admin", username: "Administrador" },
      key,
      {
        expiresIn: "1h",
        issuer: "cache-aside-api",
        subject: "0",
        jti: "sessao-1",
      }
    );
    expect(() => tokens.decrypt(zeroSubject)).toThrow(UnauthorizedError);

    const missingJti = encrypt(
      { login: "admin", username: "Administrador" },
      key,
      {
        expiresIn: "1h",
        issuer: "cache-aside-api",
        subject: "1",
      }
    );
    expect(() => tokens.decrypt(missingJti)).toThrow(UnauthorizedError);

    const emptyJti = encrypt(
      { login: "admin", username: "Administrador" },
      key,
      {
        expiresIn: "1h",
        issuer: "cache-aside-api",
        subject: "1",
        jti: "",
      }
    );
    expect(() => tokens.decrypt(emptyJti)).toThrow(UnauthorizedError);

    const missingLogin = encrypt({ username: "Administrador" }, key, {
      expiresIn: "1h",
      issuer: "cache-aside-api",
      subject: "1",
      jti: "sessao-1",
    });
    expect(() => tokens.decrypt(missingLogin)).toThrow(UnauthorizedError);
  });
});
