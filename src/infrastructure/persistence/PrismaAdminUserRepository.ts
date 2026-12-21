import { AdminUser } from "../../domain/admin/AdminUser";
import { AdminUserRepository } from "../../domain/admin/AdminUserRepository";
import { toAdminUserDomain } from "./AdminUserMapper";
import { prisma } from "./prisma";

export class PrismaAdminUserRepository implements AdminUserRepository {
  async findByLogin(login: string): Promise<AdminUser | null> {
    const row = await prisma.adminUser.findUnique({
      where: { login },
    });
    return row ? toAdminUserDomain(row) : null;
  }

  async findById(id: number): Promise<AdminUser | null> {
    const row = await prisma.adminUser.findUnique({
      where: { id },
    });
    return row ? toAdminUserDomain(row) : null;
  }
}
