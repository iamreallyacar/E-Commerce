const LONGEST_EMAIL = 254;

export function comparableEmail(email: string): string {
  return email.trim().toLowerCase();
}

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
