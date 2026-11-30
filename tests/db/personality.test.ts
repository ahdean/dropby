/**
 * The owl's and the alpaca's answers: each person's own, shared only with
 * the friends they're on an adventure with, and only if they say so.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

let db: TestDb;
let alex: string, mika: string, sam: string;

beforeAll(async () => {
  db = await TestDb.create();
  [alex, mika, sam] = await db.createUsers("Alex", "Mika", "Sam");
  await db.admin(`insert into public.adventures (created_by, partner_id, status) values ($1, $2, 'active')`, [alex, mika]);
});

afterAll(async () => {
  await db.close();
});

const read = (who: string, whose: string) => db.as<{ answers: unknown; shared: boolean }>(who, `select answers, shared from public.personalities where user_id = $1`, [whose]);

describe("the owl's and the alpaca's answers", () => {
  it("are each person's own to write and read", async () => {
    await db.as(alex, `insert into public.personalities (answers) values ($1::jsonb)`, [JSON.stringify({ owl: { trolley: 0 } })]);
    expect(await read(alex, alex)).toEqual([{ answers: { owl: { trolley: 0 } }, shared: false }]);
    await db.as(alex, `update public.personalities set answers = $1::jsonb where user_id = $2`, [JSON.stringify({ owl: { trolley: 2 } }), alex]);
    expect((await read(alex, alex))[0].answers).toEqual({ owl: { trolley: 2 } });
    // Nobody writes anyone else's.
    expect(await db.asError(mika, `insert into public.personalities (user_id, answers) values ($1, '{}'::jsonb)`, [alex])).toMatch(/row-level security|duplicate/);
    await db.as(mika, `update public.personalities set answers = '{}'::jsonb where user_id = $1`, [alex]);
    expect((await read(alex, alex))[0].answers).toEqual({ owl: { trolley: 2 } });
  });

  it("are private until shared, then seen by adventure friends only", async () => {
    expect(await read(mika, alex)).toEqual([]);
    await db.as(alex, `update public.personalities set shared = true where user_id = $1`, [alex]);
    expect(await read(mika, alex)).toHaveLength(1);
    expect(await read(sam, alex)).toEqual([]); // not on an adventure with Alex
    expect(await db.asError(null, `select * from public.personalities`)).toMatch(/permission denied/);
  });

  it("stay a sensible size", async () => {
    const huge = JSON.stringify({ owl: Object.fromEntries(Array.from({ length: 2000 }, (_, i) => [`q${i}`, 1])) });
    expect(await db.asError(sam, `insert into public.personalities (answers) values ($1::jsonb)`, [huge])).toMatch(/check constraint/);
  });
});
