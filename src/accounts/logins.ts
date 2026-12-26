import { createHash, randomBytes, randomUUID } from "node:crypto";
import { database, inTransaction, now } from "@/environment";
import { Prisma, type Account } from "@/generated/prisma/client";
import { comparableEmail, isEmailShaped } from "./email";
import { hashPassword, isPasswordRight } from "./passwords";
import type { AccountView, Role, SavedAddress } from "./types";

const LOGIN_LENGTH_MS = 7 * 24 * 60 * 60 * 1000;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 10;
const MIN_PASSWORD_LENGTH = 8;
const TOKEN_BYTES = 32;
const STAND_IN_PASSWORD = "stand-in for an email no account has";

export type LogInOutcome =
  | { ok: true; account: AccountView; token: string; endsAt: Date }
  | { ok: false; refusal: "email-or-password-wrong" }
  | { ok: false; refusal: "too-many-attempts"; retryAfterMinutes: number };

export type RegisterOutcome =
  | { ok: true; account: AccountView; token: string; endsAt: Date }
  | { ok: false; refusal: "name-missing" | "email-invalid" | "password-too-short" | "email-in-use" };

export type UpdateProfileOutcome =
  | { ok: true; account: AccountView }
  | { ok: false; refusal: "name-missing" | "account-not-found" };

const REFUSED: LogInOutcome = { ok: false, refusal: "email-or-password-wrong" };

let standInHash: Promise<string> | undefined;

export function loginEnd(loggedInAt: Date): Date {
  return new Date(loggedInAt.getTime() + LOGIN_LENGTH_MS);
}

export async function registerCustomer(name: string, email: string, password: string): Promise<RegisterOutcome> {
  const trimmedName = name.trim();
  if (trimmedName === "") {
    return { ok: false, refusal: "name-missing" };
  }
  const comparable = comparableEmail(email);
  if (!isEmailShaped(comparable)) {
    return { ok: false, refusal: "email-invalid" };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, refusal: "password-too-short" };
  }
  const passwordHash = await hashPassword(password);
  const currentTime = now();
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  const endsAt = loginEnd(currentTime);
  let account: Account;
  try {
    account = await inTransaction(
      async (transaction) => {
        const created = await transaction.account.create({
          data: {
            id: `acct-${randomUUID()}`,
            name: trimmedName,
            email: comparable,
            passwordHash,
            role: "customer",
          },
        });
        await transaction.login.create({
          data: { tokenHash: tokenHash(token), accountId: created.id, endsAt },
        });
        return created;
      },
      { timeLimitMs: 5_000 },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, refusal: "email-in-use" };
    }
    throw error;
  }
  return { ok: true, account: accountView(account), token, endsAt };
}

export async function logIn(email: string, password: string, connection = "default"): Promise<LogInOutcome> {
  const comparable = comparableEmail(email);
  if (!isEmailShaped(comparable)) {
    return REFUSED;
  }
  const currentTime = now();
  const reservation = await reserveLoginAttempt(comparable, connection, currentTime);
  if (reservation.alreadyLocked) {
    return {
      ok: false,
      refusal: "too-many-attempts",
      retryAfterMinutes: minutesRemaining(reservation.lockedUntil, currentTime),
    };
  }
  const account = await database().account.findUnique({ where: { email: comparable } });
  if (account === null) {
    standInHash ??= hashPassword(STAND_IN_PASSWORD);
    await isPasswordRight(password, await standInHash);
    if (reservation.lockedUntil !== null && reservation.lockedUntil > currentTime) {
      return {
        ok: false,
        refusal: "too-many-attempts",
        retryAfterMinutes: minutesRemaining(reservation.lockedUntil, currentTime),
      };
    }
    return REFUSED;
  }
  if (!(await isPasswordRight(password, account.passwordHash))) {
    if (reservation.lockedUntil !== null && reservation.lockedUntil > currentTime) {
      return {
        ok: false,
        refusal: "too-many-attempts",
        retryAfterMinutes: minutesRemaining(reservation.lockedUntil, currentTime),
      };
    }
    return REFUSED;
  }
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  const endsAt = loginEnd(currentTime);
  const createdSession = await inTransaction(
    async (transaction) => {
      const freshRows = await transaction.$queryRaw<{ password_hash: string }[]>`
        SELECT password_hash
        FROM account
        WHERE id = ${account.id}
        FOR UPDATE
      `;
      const fresh = freshRows[0];
      if (fresh === undefined || fresh.password_hash !== account.passwordHash) {
        return false;
      }
      await transaction.loginLockout.deleteMany({ where: { email: comparable, connection } });
      await transaction.login.create({
        data: { tokenHash: tokenHash(token), accountId: account.id, endsAt },
      });
      return true;
    },
    { timeLimitMs: 5_000 },
  );
  if (!createdSession) {
    return REFUSED;
  }
  return { ok: true, account: accountView(account), token, endsAt };
}

export async function logOut(token: string): Promise<void> {
  await database().login.deleteMany({ where: { tokenHash: tokenHash(token) } });
}

export async function accountForToken(token: string): Promise<AccountView | null> {
  const login = await database().login.findUnique({ where: { tokenHash: tokenHash(token) }, include: { account: true } });
  if (login === null || login.endsAt <= now()) {
    return null;
  }
  return accountView(login.account);
}

export async function updateProfile(accountId: string, name: string, savedAddress: SavedAddress | null): Promise<UpdateProfileOutcome> {
  const trimmedName = name.trim();
  if (trimmedName === "") {
    return { ok: false, refusal: "name-missing" };
  }
  try {
    const account = await database().account.update({
      where: { id: accountId },
      data: {
        name: trimmedName,
        savedPostcode: savedAddress?.postcode ?? null,
        savedPrefecture: savedAddress?.prefecture ?? null,
        savedCity: savedAddress?.city ?? null,
        savedStreet: savedAddress?.street ?? null,
        savedBuilding: savedAddress?.building ?? null,
      },
    });
    return { ok: true, account: accountView(account) };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { ok: false, refusal: "account-not-found" };
    }
    throw error;
  }
}

async function reserveLoginAttempt(
  email: string,
  connection: string,
  currentTime: Date,
): Promise<{ alreadyLocked: true; lockedUntil: Date } | { alreadyLocked: false; lockedUntil: Date | null }> {
  const lockUntil = new Date(currentTime.getTime() + LOCKOUT_DURATION_MS);
  const windowCutoff = new Date(currentTime.getTime() - LOCKOUT_WINDOW_MS);
  return inTransaction(
    async (transaction) => {
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('login:' || ${email} || ':' || ${connection}))`;
      const existing = await transaction.loginLockout.findUnique({
        where: { email_connection: { email, connection } },
      });
      if (existing?.lockedUntil !== null && existing?.lockedUntil !== undefined && existing.lockedUntil > currentTime) {
        return { alreadyLocked: true as const, lockedUntil: existing.lockedUntil };
      }
      const rows = await transaction.$queryRaw<{ lockedUntil: Date | null }[]>`
        INSERT INTO "login_lockout" ("email", "connection", "failed_count", "window_start", "locked_until")
        VALUES (${email}, ${connection}, 1, ${currentTime}, NULL)
        ON CONFLICT ("email", "connection") DO UPDATE SET
          "failed_count" = CASE
            WHEN ("login_lockout"."locked_until" IS NOT NULL AND "login_lockout"."locked_until" <= ${currentTime})
              OR "login_lockout"."window_start" <= ${windowCutoff}
            THEN 1
            ELSE "login_lockout"."failed_count" + 1
          END,
          "window_start" = CASE
            WHEN ("login_lockout"."locked_until" IS NOT NULL AND "login_lockout"."locked_until" <= ${currentTime})
              OR "login_lockout"."window_start" <= ${windowCutoff}
            THEN ${currentTime}
            ELSE "login_lockout"."window_start"
          END,
          "locked_until" = CASE
            WHEN ("login_lockout"."locked_until" IS NOT NULL AND "login_lockout"."locked_until" > ${currentTime})
            THEN "login_lockout"."locked_until"
            WHEN ("login_lockout"."locked_until" IS NOT NULL AND "login_lockout"."locked_until" <= ${currentTime})
              OR "login_lockout"."window_start" <= ${windowCutoff}
            THEN NULL
            WHEN "login_lockout"."failed_count" + 1 >= ${MAX_FAILED_ATTEMPTS}
            THEN ${lockUntil}
            ELSE NULL
          END
        RETURNING "locked_until" AS "lockedUntil"
      `;
      return { alreadyLocked: false as const, lockedUntil: rows[0]?.lockedUntil ?? null };
    },
    { timeLimitMs: 5_000 },
  );
}

function minutesRemaining(lockedUntil: Date, currentTime: Date): number {
  return Math.max(1, Math.ceil((lockedUntil.getTime() - currentTime.getTime()) / (60 * 1000)));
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
