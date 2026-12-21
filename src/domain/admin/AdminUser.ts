export interface AdminUserProps {
  id: number;
  login: string;
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export class AdminUser {
  private constructor(private readonly props: AdminUserProps) {}

  static restore(props: AdminUserProps): AdminUser {
    return new AdminUser(props);
  }

  get id(): number {
    return this.props.id;
  }

  get login(): string {
    return this.props.login;
  }

  get username(): string {
    return this.props.username;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }
}
