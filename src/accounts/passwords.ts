import { hash, verify } from "@node-rs/argon2";

const ARGON2_OPTIONS = { algorithm: 2, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export function isPasswordRight(password: string, passwordHash: string): Promise<boolean> {
  return verify(passwordHash, password);
}
