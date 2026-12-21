import { DomainError } from "../shared/DomainError";

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super("Login ou senha inválidos");
    this.name = "InvalidCredentialsError";
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = "Não autenticado") {
    super(message);
    this.name = "UnauthorizedError";
  }
}
