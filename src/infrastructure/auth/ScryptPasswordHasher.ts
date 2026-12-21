import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { PasswordHasher } from "../../application/auth/PasswordHasher";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export class ScryptPasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
    return `scrypt$${salt}$${derived.toString("hex")}`;
  }

  async verify(password: string, passwordHash: string): Promise<boolean> {
    const [scheme, salt, hash] = passwordHash.split("$");
    if (scheme !== "scrypt" || !salt || !hash) {
      return false;
    }

    const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
    const expected = Buffer.from(hash, "hex");
    if (derived.length !== expected.length) {
      return false;
    }

    return timingSafeEqual(derived, expected);
  }
}
