import { describe, it } from "vitest";

// Cases only: their code is filled in after module design decides the signatures (see TESTING.md).
describe("CON-3 Pages → Accounts", () => {
  it.todo("login with the demo customer's email and password returns the account with a login token ending 7 days later, and no password or hash");
  it.todo("login with the demo customer's email and a wrong password is refused as email or password wrong");
  it.todo("looking up the token from a login returns the demo customer's name, email, role and saved address");
  it.todo("looking up an unknown token is refused as token unknown or ended");
  // Added in slice 3, since the cases above leave SYS-2's and SYS-3's rules unchecked until milestone 2's system tests.
  it.todo("login with the demo customer's email in capitals and with spaces at both ends, and the right password, returns the demo customer");
  it.todo("login with \"jo@\", and with nobody@example.com and the demo customer's password, is refused as email or password wrong");
  it.todo("looking up a token whose stored end has been moved into the past is refused as token unknown or ended");
});
