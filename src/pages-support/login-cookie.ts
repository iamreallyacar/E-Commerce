export const LOGIN_COOKIE_NAME = "hcs_login";

export interface LoginCookieOptions {
  httpOnly: true;
  sameSite: "lax";
  path: "/";
  secure: boolean;
  expires: Date;
}

/**
 * Secure whenever the store's address is https://, which the live demo's always is (SYS-53). A local
 * copy on http://localhost leaves it off, since Safari's engine drops Secure cookies there (Logins in
 * Design rules in ARCHITECTURE.md).
 */
export function loginCookieOptions(publicAddress: string, endsAt: Date): LoginCookieOptions {
  return { httpOnly: true, sameSite: "lax", path: "/", secure: publicAddress.startsWith("https://"), expires: endsAt };
}
