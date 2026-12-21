import { randomUUID } from "node:crypto";
import { InvalidCredentialsError } from "../../domain/admin/AdminUserErrors";
import { AdminUserRepository } from "../../domain/admin/AdminUserRepository";
import { AuthSessionStore } from "./AuthSessionStore";
import { LoginOutput, toAdminUserOutput } from "./AuthOutput";
import { PasswordHasher } from "./PasswordHasher";
import { TokenService } from "./TokenService";

export interface LoginInput {
  login: string;
  password: string;
}

export class LoginUseCase {
  constructor(
    private readonly admins: AdminUserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly sessions: AuthSessionStore,
    private readonly ttlSeconds: number
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const admin = await this.admins.findByLogin(input.login);
    if (!admin) {
      throw new InvalidCredentialsError();
    }

    const passwordMatches = await this.hasher.verify(
      input.password,
      admin.passwordHash
    );
    if (!passwordMatches) {
      throw new InvalidCredentialsError();
    }

    const jti = randomUUID();
    const token = this.tokens.issue({
      adminUserId: admin.id,
      login: admin.login,
      username: admin.username,
      jti,
    });

    await this.sessions.save(
      {
        jti,
        adminUserId: admin.id,
        login: admin.login,
        username: admin.username,
      },
      this.ttlSeconds
    );

    return {
      token,
      tokenType: "Bearer",
      expiresIn: this.ttlSeconds,
      user: toAdminUserOutput(admin),
    };
  }
}
