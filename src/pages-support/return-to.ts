const STORE_ORIGIN_PLACEHOLDER = "http://store.invalid";

export function safeReturnPath(raw: string | string[] | undefined): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//") || /[\r\n\\]/.test(raw)) {
    return "/";
  }
  try {
    const parsed = new URL(raw, STORE_ORIGIN_PLACEHOLDER);
    if (parsed.origin !== STORE_ORIGIN_PLACEHOLDER) {
      return "/";
    }
    return raw;
  } catch {
    return "/";
  }
}
