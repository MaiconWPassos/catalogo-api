import { decrypt, encrypt, keys } from "@exortek/paseto";
import { TokenPayload, TokenService } from "../../application/auth/TokenService";
import { UnauthorizedError } from "../../domain/admin/AdminUserErrors";

const ISSUER = "cache-aside-api";

export class PasetoTokenService implements TokenService {
  private readonly key;

  constructor(
    localKey: Buffer,
    private readonly ttlSeconds: number
  ) {
    this.key = keys.local(localKey);
  }

  issue(payload: TokenPayload): string {
    return encrypt(
      {
        login: payload.login,
        username: payload.username,
      },
      this.key,
      {
        expiresIn: `${this.ttlSeconds}s`,
        issuer: ISSUER,
        subject: String(payload.adminUserId),
        jti: payload.jti,
      }
    );
  }

  decrypt(token: string): TokenPayload {
    try {
      const payload = decrypt(token, this.key, { issuer: ISSUER });
      const claims = payload as Record<string, unknown>;
      const adminUserId = Number(claims.sub);
      const jti = claims.jti;
      const login = claims.login;
      const username = claims.username;

      if (
        !Number.isInteger(adminUserId) ||
        adminUserId <= 0 ||
        typeof jti !== "string" ||
        jti.length === 0 ||
        typeof login !== "string" ||
        typeof username !== "string"
      ) {
        throw new UnauthorizedError();
      }

      return { adminUserId, login, username, jti };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError();
    }
  }
}
