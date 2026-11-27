// SYS-40's email row.
const LONGEST_EMAIL = 254;

/** The email as Accounts stores and compares it, ignoring capitals and spaces at both ends (SYS-2). */
export function comparableEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** SYS-40's email rule, on a comparable email: no spaces, one @, text before it and a dotted domain after. */
export function isEmailShaped(comparable: string): boolean {
  if (comparable.length > LONGEST_EMAIL || /\s/.test(comparable)) {
    return false;
  }
  const parts = comparable.split("@");
  if (parts.length !== 2) {
    return false;
  }
  const [beforeAt = "", domain = ""] = parts;
  return beforeAt.length > 0 && domain.includes(".");
}
