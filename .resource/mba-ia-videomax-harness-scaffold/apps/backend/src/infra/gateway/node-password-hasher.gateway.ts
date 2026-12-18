import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { PasswordHasherGateway } from "@/domain/user/password-hasher.gateway";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;
const HASH_PREFIX = "scrypt";

export class NodePasswordHasherGateway implements PasswordHasherGateway {
  async hash(plaintext: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    const derived = (await scrypt(plaintext, salt, KEY_LENGTH)) as Buffer;
    return `${HASH_PREFIX}:${salt}:${derived.toString("hex")}`;
  }

  async verify(input: { plaintext: string; hash: string }): Promise<boolean> {
    const parsed = parseHash(input.hash);
    if (!parsed) return false;

    const derived = (await scrypt(input.plaintext, parsed.salt, KEY_LENGTH)) as Buffer;
    const expected = Buffer.from(parsed.digest, "hex");
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  }
}

function parseHash(hash: string): { salt: string; digest: string } | null {
  const [prefix, salt, digest] = hash.split(":");
  if (prefix !== HASH_PREFIX || !salt || !digest) return null;
  return { salt, digest };
}
