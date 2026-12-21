export interface TokenPayload {
  adminUserId: number;
  login: string;
  username: string;
  jti: string;
}

export interface TokenService {
  issue(payload: TokenPayload): string;
  decrypt(token: string): TokenPayload;
}
