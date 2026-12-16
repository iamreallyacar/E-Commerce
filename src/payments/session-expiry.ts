const MIN_EXPIRY_OFFSET_MS = (30 * 60 + 30) * 1000;

export function sessionExpiry(endsAt: Date, createdAt: Date): number {
  const minExpiryMs = createdAt.getTime() + MIN_EXPIRY_OFFSET_MS;
  return Math.ceil(Math.max(endsAt.getTime(), minExpiryMs) / 1000);
}
