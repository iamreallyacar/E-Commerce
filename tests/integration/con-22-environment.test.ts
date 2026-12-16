import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { database, disconnectDatabase, inTransaction, now, resetTestClock, setTestClock, settings } from "@/environment";
import { INTEGRATION_TEST_DATABASE_URL } from "../support/integration-database";

const PROBE_TABLE = "con22_transaction_probe";
const TIME_LIMIT_MS = 5_000;
const SHORT_TIME_LIMIT_MS = 200;

async function probeNotes(): Promise<string[]> {
  const rows = await database().$queryRawUnsafe<{ note: string }[]>(`SELECT note FROM ${PROBE_TABLE} ORDER BY note`);
  return rows.map((row) => row.note);
}

describe("CON-22 Any component → Environment", () => {
  beforeAll(async () => {
    await database().$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS ${PROBE_TABLE} (note text NOT NULL)`);
    await database().$executeRawUnsafe(`TRUNCATE ${PROBE_TABLE}`);
  });

  afterEach(() => {
    resetTestClock();
  });

  afterAll(async () => {
    await database().$executeRawUnsafe(`DROP TABLE IF EXISTS ${PROBE_TABLE}`);
    await disconnectDatabase();
  });

  it("asking for DATABASE_URL returns its checked value", () => {
    expect(settings().databaseUrl).toBe(INTEGRATION_TEST_DATABASE_URL);
  });

  it("asking for the database returns a client on the database DATABASE_URL names", async () => {
    const expectedName = new URL(INTEGRATION_TEST_DATABASE_URL).pathname.slice(1);
    const rows = await database().$queryRawUnsafe<{ name: string }[]>("SELECT current_database() AS name");
    expect(rows[0]?.name).toBe(expectedName);
  });

  it("asking for a new transaction returns one whose writes are kept when its work succeeds", async () => {
    await inTransaction(async (transaction) => {
      await transaction.$executeRawUnsafe(`INSERT INTO ${PROBE_TABLE} (note) VALUES ('kept')`);
    }, { timeLimitMs: TIME_LIMIT_MS });
    expect(await probeNotes()).toContain("kept");
  });

  it("asking for a new transaction returns one whose writes are undone when it fails", async () => {
    const failure = new Error("the work failed on purpose");
    await expect(
      inTransaction(async (transaction) => {
        await transaction.$executeRawUnsafe(`INSERT INTO ${PROBE_TABLE} (note) VALUES ('undone')`);
        throw failure;
      }, { timeLimitMs: TIME_LIMIT_MS }),
    ).rejects.toBe(failure);
    expect(await probeNotes()).not.toContain("undone");
  });

  it("a transaction still running at its time limit is ended and its writes undone", async () => {
    await expect(
      inTransaction(async (transaction) => {
        await transaction.$executeRawUnsafe(`INSERT INTO ${PROBE_TABLE} (note) VALUES ('too slow')`);
        await new Promise((resolve) => setTimeout(resolve, SHORT_TIME_LIMIT_MS * 3));
      }, { timeLimitMs: SHORT_TIME_LIMIT_MS }),
    ).rejects.toThrow();
    expect(await probeNotes()).not.toContain("too slow");
  });

  it("asking for the time returns the current time", () => {
    const before = Date.now();
    const time = now().getTime();
    expect(time).toBeGreaterThanOrEqual(before);
    expect(time).toBeLessThanOrEqual(Date.now());
  });

  it("moving the test clock makes now() return the moved time, and resetting it returns to the real clock", () => {
    const target = new Date("2030-01-02T03:04:05.000Z");
    setTestClock(target);
    expect(now().toISOString()).toBe(target.toISOString());

    resetTestClock();
    const before = Date.now();
    const current = now().getTime();
    expect(current).toBeGreaterThanOrEqual(before);
    expect(current).toBeLessThanOrEqual(Date.now());
  });
});
