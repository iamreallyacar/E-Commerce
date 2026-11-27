import { hash, verify } from "@node-rs/argon2";

// OWASP's baseline for argon2id, which the argon2id spike measured on Vercel (Spikes in ARCHITECTURE.md).
// algorithm 2 is Algorithm.Argon2id, whose const enum can't be read under isolatedModules.
const ARGON2_OPTIONS = { algorithm: 2, memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export function isPasswordRight(password: string, passwordHash: string): Promise<boolean> {
  return verify(passwordHash, password);
}
