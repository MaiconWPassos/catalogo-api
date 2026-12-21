import { AuthSessionStore } from "./AuthSessionStore";

export class LogoutUseCase {
  constructor(private readonly sessions: AuthSessionStore) {}

  async execute(jti: string): Promise<void> {
    await this.sessions.delete(jti);
  }
}
