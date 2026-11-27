const LOGIN_LENGTH_MS = 7 * 24 * 60 * 60 * 1000;

/** A login lasts 7 days from the moment of logging in, used or not (SYS-3). */
export function loginEnd(loggedInAt: Date): Date {
  return new Date(loggedInAt.getTime() + LOGIN_LENGTH_MS);
}
