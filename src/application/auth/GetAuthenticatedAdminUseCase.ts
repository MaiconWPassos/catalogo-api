import { UnauthorizedError } from "../../domain/admin/AdminUserErrors";
import { AdminUserRepository } from "../../domain/admin/AdminUserRepository";
import { AdminUserOutput, toAdminUserOutput } from "./AuthOutput";

export class GetAuthenticatedAdminUseCase {
  constructor(private readonly admins: AdminUserRepository) {}

  async execute(adminUserId: number): Promise<AdminUserOutput> {
    const admin = await this.admins.findById(adminUserId);
    if (!admin) {
      throw new UnauthorizedError();
    }

    return toAdminUserOutput(admin);
  }
}
