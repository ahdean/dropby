/**
 * The monthly cap on paid searches (service_usage, use_service).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

let db: TestDb;
let alex: string, mika: string;

beforeAll(async () => {
  db = await TestDb.create();
  [alex, mika] = await db.createUsers("Alex", "Mika");
});

afterAll(async () => {
  await db.close();
});

const use = async (user: string | null, limit: number) =>
  (await db.as<{ ok: boolean }>(user, `select public.use_service('google_places', $1) as ok`, [limit]))[0].ok;

describe("the monthly cap on paid searches", () => {
  it("counts each use, for everyone together, and says no once the limit is reached", async () => {
    expect(await use(alex, 3)).toBe(true);
    expect(await use(mika, 3)).toBe(true);
    expect(await use(alex, 3)).toBe(true);
    expect(await use(mika, 3)).toBe(false);
    expect(await use(alex, 3)).toBe(false);
    const [row] = await db.as<{ uses: number }>(alex, `select uses from public.service_usage where service = 'google_places'`);
    expect(row.uses).toBe(3);
  });

  it("starts again each month", async () => {
    await db.admin(`update public.service_usage set month = (month - interval '1 month')::date`);
    expect(await use(alex, 3)).toBe(true);
    const rows = await db.as<{ uses: number }>(alex, `select uses from public.service_usage order by month`);
    expect(rows.map((r) => r.uses)).toEqual([3, 1]);
  });

  it("is only for signed-in people, for known services, and can't be changed by hand", async () => {
    expect(await db.asError(null, `select public.use_service('google_places', 10)`)).toMatch(/permission denied/);
    expect(await db.asError(alex, `select public.use_service('something_else', 10)`)).toMatch(/service_usage_service_check/);
    expect(await use(alex, 0)).toBe(false);
    expect(await db.asError(alex, `update public.service_usage set uses = 0`)).toMatch(/permission denied/);
    expect(await db.asError(alex, `delete from public.service_usage`)).toMatch(/permission denied/);
  });
});
