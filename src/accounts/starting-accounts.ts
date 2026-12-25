import { now, type DatabaseClient } from "@/environment";
import { comparableEmail } from "./email";
import { hashPassword } from "./passwords";
import type { Role, SavedAddress } from "./types";

const LOCKOUT_RETENTION_MS = 15 * 60 * 1000;

export interface StartingAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  savedAddress: SavedAddress | null;
}

export async function replaceWithStartingAccounts(transaction: DatabaseClient, accounts: StartingAccount[]): Promise<void> {
  const currentTime = now();
  const staleCutoff = new Date(currentTime.getTime() - LOCKOUT_RETENTION_MS);
  await transaction.loginLockout.deleteMany({
    where: {
      OR: [
        { lockedUntil: { lte: currentTime } },
        { lockedUntil: null, windowStart: { lte: staleCutoff } },
      ],
    },
  });
  await transaction.passwordResetToken.deleteMany();
  await transaction.login.deleteMany();
  await transaction.account.deleteMany();
  const rows = await Promise.all(
    accounts.map(async (account) => ({
      id: account.id,
      name: account.name,
      email: comparableEmail(account.email),
      passwordHash: await hashPassword(account.password),
      role: account.role,
      isSeededDemo: true,
      savedPostcode: account.savedAddress?.postcode ?? null,
      savedPrefecture: account.savedAddress?.prefecture ?? null,
      savedCity: account.savedAddress?.city ?? null,
      savedStreet: account.savedAddress?.street ?? null,
      savedBuilding: account.savedAddress?.building ?? null,
    })),
  );
  await transaction.account.createMany({ data: rows });
}
