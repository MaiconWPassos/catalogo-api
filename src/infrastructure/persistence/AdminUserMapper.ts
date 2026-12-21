import { AdminUser } from "../../domain/admin/AdminUser";
import type { AdminUser as AdminUserRecord } from "../../../prisma/generated/client";

export function toAdminUserDomain(row: AdminUserRecord): AdminUser {
  return AdminUser.restore({
    id: row.id,
    login: row.login,
    username: row.username,
    passwordHash: row.password,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
