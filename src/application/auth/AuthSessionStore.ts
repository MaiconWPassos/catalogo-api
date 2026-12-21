export interface AuthSession {
  jti: string;
  adminUserId: number;
  login: string;
  username: string;
}

export interface AuthSessionStore {
  save(session: AuthSession, ttlSeconds: number): Promise<void>;
  get(jti: string): Promise<AuthSession | null>;
  delete(jti: string): Promise<void>;
}
