import { AdminUser } from "./AdminUser";

export interface AdminUserRepository {
  findByLogin(login: string): Promise<AdminUser | null>;
  findById(id: number): Promise<AdminUser | null>;
}
