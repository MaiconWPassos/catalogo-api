import { AdminUser } from "../../domain/admin/AdminUser";

export interface AdminUserOutput {
  id: number;
  login: string;
  username: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoginOutput {
  token: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: AdminUserOutput;
}

export function toAdminUserOutput(user: AdminUser): AdminUserOutput {
  return {
    id: user.id,
    login: user.login,
    username: user.username,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
