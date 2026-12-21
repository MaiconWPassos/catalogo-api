import { UnauthorizedError } from "../../domain/admin/AdminUserErrors";
import { AuthSession, AuthSessionStore } from "./AuthSessionStore";
import { TokenService } from "./TokenService";

export class AuthenticateUseCase {
  constructor(
    private readonly tokens: TokenService,
    private readonly sessions: AuthSessionStore
  ) {}

  async execute(token: string): Promise<AuthSession> {
    const payload = this.tokens.decrypt(token);
    const session = await this.sessions.get(payload.jti);

    if (!session) {
      throw new UnauthorizedError();
    }

    return session;
  }
}
