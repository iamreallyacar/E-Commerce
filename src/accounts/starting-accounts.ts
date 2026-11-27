import type { DatabaseClient } from "@/environment";
import { comparableEmail } from "./email";
import { hashPassword } from "./passwords";
import type { Role, SavedAddress } from "./types";

// Starting accounts keep the fixed ids Demo gives them.
export interface StartingAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  savedAddress: SavedAddress | null;
}

/** Replaces every account with the starting ones and ends every login, inside Demo's reset (CON-17). */
export async function replaceWithStartingAccounts(transaction: DatabaseClient, accounts: StartingAccount[]): Promise<void> {
  // Logins first, since each refers to its account.
  await transaction.login.deleteMany();
  await transaction.account.deleteMany();
  const rows = await Promise.all(
    accounts.map(async (account) => ({
      id: account.id,
      name: account.name,
      email: comparableEmail(account.email),
      passwordHash: await hashPassword(account.password),
      role: account.role,
      savedPostcode: account.savedAddress?.postcode ?? null,
      savedPrefecture: account.savedAddress?.prefecture ?? null,
      savedCity: account.savedAddress?.city ?? null,
      savedStreet: account.savedAddress?.street ?? null,
      savedBuilding: account.savedAddress?.building ?? null,
    })),
  );
  await transaction.account.createMany({ data: rows });
}
