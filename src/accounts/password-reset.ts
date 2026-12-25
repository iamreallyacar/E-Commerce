import { createHash, randomBytes } from "node:crypto";
import { drainOutbox, enqueueEmailInTransaction } from "@/email";
import { database, inTransaction, now } from "@/environment";
import { comparableEmail, isEmailShaped } from "./email";
import { hashPassword } from "./passwords";

const RESET_TOKEN_BYTES = 32;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const RESET_COOLDOWN_MS = 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;
const RESET_TIME_LIMIT_MS = 5_000;

export type RequestPasswordResetOutcome = { ok: true };

export type CompletePasswordResetOutcome =
  | { ok: true }
  | { ok: false; refusal: "password-too-short" | "token-invalid-or-expired" };

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function requestPasswordReset(
  email: string,
  options?: { autoDrain?: boolean },
): Promise<RequestPasswordResetOutcome> {
  const comparable = comparableEmail(email);
  if (!isEmailShaped(comparable)) {
    return { ok: true };
  }

  const account = await database().account.findUnique({
    where: { email: comparable },
    select: { id: true, name: true, email: true, role: true, isSeededDemo: true },
  });

  if (account === null || account.role !== "customer" || account.isSeededDemo) {
    return { ok: true };
  }

  const currentTime = now();
  const cooldownCutoff = new Date(currentTime.getTime() - RESET_COOLDOWN_MS);
  const rawToken = randomBytes(RESET_TOKEN_BYTES).toString("base64url");
  const hash = tokenHash(rawToken);
  const expiresAt = new Date(currentTime.getTime() + RESET_TOKEN_TTL_MS);

  const created = await inTransaction(
    async (transaction) => {
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('pwreset:' || ${account.id}))`;
      const recentToken = await transaction.passwordResetToken.findFirst({
        where: {
          accountId: account.id,
          usedAt: null,
          createdAt: { gt: cooldownCutoff },
        },
        select: { tokenHash: true },
      });
      if (recentToken !== null) {
        return false;
      }
      await transaction.passwordResetToken.updateMany({
        where: { accountId: account.id, usedAt: null },
        data: { usedAt: currentTime },
      });
      await transaction.passwordResetToken.create({
        data: {
          tokenHash: hash,
          accountId: account.id,
          expiresAt,
          usedAt: null,
          createdAt: currentTime,
        },
      });
      await enqueueEmailInTransaction(transaction, {
        kind: "password_reset",
        recipientEmail: account.email,
        subject: "Reset your password — Hoshizora Camp Supply",
        bodyText: [
          `Hello ${account.name},`,
          "",
          "We received a request to reset your password for Hoshizora Camp Supply.",
          "Use the link below within 30 minutes to choose a new password. This link can only be used once.",
          "",
          "If you did not request a password reset, you can safely ignore this email.",
        ].join("\n"),
        links: [{ label: "Reset password", href: `/reset-password/${rawToken}` }],
        orderNumber: null,
      });
      return true;
    },
    { timeLimitMs: RESET_TIME_LIMIT_MS },
  );

  if (created && options?.autoDrain !== false) {
    await drainOutbox().catch((error: unknown) => {
      console.warn("Outbox drain failed after password reset request:", error instanceof Error ? error.message : String(error));
    });
  }

  return { ok: true };
}

export async function completePasswordReset(
  rawToken: string,
  newPassword: string,
): Promise<CompletePasswordResetOutcome> {
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, refusal: "password-too-short" };
  }
  const trimmedToken = rawToken.trim();
  if (trimmedToken.length === 0) {
    return { ok: false, refusal: "token-invalid-or-expired" };
  }

  const hash = tokenHash(trimmedToken);
  const currentTime = now();
  const candidate = await database().passwordResetToken.findFirst({
    where: {
      tokenHash: hash,
      usedAt: null,
      expiresAt: { gt: currentTime },
    },
    select: { tokenHash: true },
  });
  if (candidate === null) {
    return { ok: false, refusal: "token-invalid-or-expired" };
  }

  const nextPasswordHash = await hashPassword(newPassword);

  const updated = await inTransaction(
    async (transaction) => {
      const claimed = await transaction.$queryRaw<{ account_id: string }[]>`
        UPDATE password_reset_token
        SET used_at = ${currentTime}
        WHERE token_hash = ${hash}
          AND used_at IS NULL
          AND expires_at > ${currentTime}
        RETURNING account_id
      `;
      const row = claimed[0];
      if (row === undefined) {
        return false;
      }

      const account = await transaction.account.findUnique({
        where: { id: row.account_id },
        select: { id: true, role: true, isSeededDemo: true },
      });
      if (account === null || account.role !== "customer" || account.isSeededDemo) {
        return false;
      }

      await transaction.account.update({
        where: { id: account.id },
        data: { passwordHash: nextPasswordHash },
      });
      await transaction.login.deleteMany({
        where: { accountId: account.id },
      });
      await transaction.passwordResetToken.updateMany({
        where: { accountId: account.id, usedAt: null },
        data: { usedAt: currentTime },
      });
      return true;
    },
    { timeLimitMs: RESET_TIME_LIMIT_MS },
  );

  if (!updated) {
    return { ok: false, refusal: "token-invalid-or-expired" };
  }
  return { ok: true };
}
