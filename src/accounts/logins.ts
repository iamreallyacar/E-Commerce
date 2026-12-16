import { createHash, randomBytes } from "node:crypto";
import { database, now } from "@/environment";
import type { Account } from "@/generated/prisma/client";
import { comparableEmail, isEmailShaped } from "./email";
import { hashPassword, isPasswordRight } from "./passwords";
import type { AccountView, Role } from "./types";

const LOGIN_LENGTH_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_BYTES = 32;
const STAND_IN_PASSWORD = "stand-in for an email no account has";

export type LogInOutcome =
  | { ok: true; account: AccountView; token: string; endsAt: Date }
  | { ok: false; refusal: "email-or-password-wrong" };

const REFUSED: LogInOutcome = { ok: false, refusal: "email-or-password-wrong" };

let standInHash: Promise<string> | undefined;

export function loginEnd(loggedInAt: Date): Date {
  return new Date(loggedInAt.getTime() + LOGIN_LENGTH_MS);
}

export async function logIn(email: string, password: string): Promise<LogInOutcome> {
  const comparable = comparableEmail(email);
  if (!isEmailShaped(comparable)) {
    return REFUSED;
  }
  const account = await database().account.findUnique({ where: { email: comparable } });
  if (account === null) {
    standInHash ??= hashPassword(STAND_IN_PASSWORD);
    await isPasswordRight(password, await standInHash);
    return REFUSED;
  }
  if (!(await isPasswordRight(password, account.passwordHash))) {
    return REFUSED;
  }
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  const endsAt = loginEnd(now());
  await database().login.create({ data: { tokenHash: tokenHash(token), accountId: account.id, endsAt } });
  return { ok: true, account: accountView(account), token, endsAt };
}

export async function accountForToken(token: string): Promise<AccountView | null> {
  const login = await database().login.findUnique({ where: { tokenHash: tokenHash(token) }, include: { account: true } });
  if (login === null || login.endsAt <= now()) {
    return null;
  }
  return accountView(login.account);
}

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function accountView(account: Account): AccountView {
  const savedAddress =
    account.savedPostcode !== null && account.savedPrefecture !== null && account.savedCity !== null && account.savedStreet !== null
      ? { postcode: account.savedPostcode, prefecture: account.savedPrefecture, city: account.savedCity, street: account.savedStreet, building: account.savedBuilding }
      : null;
  return { id: account.id, name: account.name, email: account.email, role: role(account), savedAddress };
}

function role(account: Account): Role {
  if (account.role === "customer" || account.role === "staff") {
    return account.role;
  }
  throw new Error(`Account ${account.id} has the role ${account.role}, which the account table's CHECK forbids`);
}
