export const LOGIN_COOKIE_NAME = "hcs_login";

export interface LoginCookieOptions {
  httpOnly: true;
  sameSite: "lax";
  path: "/";
  secure: boolean;
  expires: Date;
}

export function loginCookieOptions(publicAddress: string, endsAt: Date): LoginCookieOptions {
  return { httpOnly: true, sameSite: "lax", path: "/", secure: publicAddress.startsWith("https://"), expires: endsAt };
}
