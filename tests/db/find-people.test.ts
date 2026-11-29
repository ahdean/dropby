/**
 * Finding people by phone number, and connection requests.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

let db: TestDb;
let alex: string, mika: string, sam: string, priya: string, hidden: string;

beforeAll(async () => {
  db = await TestDb.create();
  [alex, mika, sam, priya, hidden] = await db.createUsers("Alex", "Mika", "Sam", "Priya", "Hidden");
  const phones: [string, string][] = [
    [alex, "12025550100"],
    [mika, "12025550101"],
    [sam, "12025550102"],
    [priya, "12025550103"],
    [hidden, "12025550104"],
  ];
  for (const [id, phone] of phones) await db.admin(`update auth.users set phone = $2 where id = $1`, [id, phone]);
  await db.admin(`update public.profiles set findable = false where id = $1`, [hidden]);
});

afterAll(async () => {
  await db.close();
});

type Found = { phone: string; id: string; name: string; status: string };
const find = (who: string, phones: string[]) =>
  db.as<Found>(who, `select phone, id, name, status from public.find_people_by_phone($1::text[]) order by phone`, [phones]);
const request = async (who: string, target: string) =>
  (await db.as<{ r: string }>(who, `select public.request_connection($1) as r`, [target]))[0].r;
const requests = (who: string) =>
  db.as<{ id: string; name: string; direction: string }>(who, `select id, name, direction from public.get_connection_requests()`);
const connected = async (a: string, b: string) =>
  (await db.admin<{ c: boolean }>(`select private.are_connected($1, $2) as c`, [a, b]))[0].c;
const notes = (who: string, type: string) =>
  db.admin<{ actor_id: string; read_at: string | null }>(`select actor_id, read_at from public.notifications where user_id = $1 and type = $2`, [who, type]);

describe("finding people by phone number", () => {
  it("finds people on wheet from numbers in any format, never yourself", async () => {
    const found = await find(alex, ["(202) 555-0101", "+1 202 555 0102", "2025550100", "(415) 555-0199", "not a number"]);
    expect(found).toEqual([
      { phone: "12025550101", id: mika, name: "Mika", status: "none" },
      { phone: "12025550102", id: sam, name: "Sam", status: "none" },
    ]);
  });

  it("doesn't find people who switched it off, or anyone in a blocked pair", async () => {
    expect(await find(alex, ["2025550104"])).toEqual([]);
    await db.admin(`insert into public.user_blocks (blocker_id, blocked_id) values ($1, $2)`, [priya, alex]);
    expect(await find(alex, ["2025550103"])).toEqual([]);
    await db.admin(`delete from public.user_blocks where blocker_id = $1`, [priya]);
    expect(await find(alex, ["2025550103"])).toHaveLength(1);
  });

  it("is for signed-in people only, a few hundred numbers at a time, a few thousand a day", async () => {
    expect(await db.asError(null, `select * from public.find_people_by_phone(array['2025550101'])`)).toMatch(/permission denied/);
    const many = Array.from({ length: 501 }, (_, i) => `202555${String(1000 + i).padStart(4, "0")}`);
    expect(await db.asError(sam, `select * from public.find_people_by_phone($1::text[])`, [many])).toMatch(/at most 500/);
    await db.admin(`insert into private.phone_lookups (user_id, numbers) values ($1, 2999)`, [sam]);
    expect(await db.asError(sam, `select * from public.find_people_by_phone(array['2025550101', '2025550100'])`)).toMatch(/a lot of numbers/);
    // Nothing about the numbers themselves is kept.
    expect(await db.admin(`select * from private.phone_lookups where user_id = $1`, [sam])).toEqual([
      expect.objectContaining({ numbers: 2999 }),
    ]);
  });

  it("can't be read around: no table access to requests or lookups", async () => {
    expect(await db.asError(alex, `select * from public.connection_requests`)).toMatch(/permission denied/);
    expect(await db.asError(alex, `select * from private.phone_lookups`)).toMatch(/permission denied/);
    expect(await db.asError(alex, `update public.profiles set findable = false where id = $1`, [alex])).toBeNull();
    await db.admin(`update public.profiles set findable = true where id = $1`, [alex]);
  });
});

describe("connection requests", () => {
  it("asks, tells them, and connects once they accept", async () => {
    expect(await request(alex, mika)).toBe("requested");
    expect(await connected(alex, mika)).toBe(false);
    expect((await find(alex, ["2025550101"]))[0].status).toBe("requested");
    expect((await find(mika, ["2025550100"]))[0].status).toBe("incoming");
    expect(await requests(mika)).toEqual([{ id: alex, name: "Alex", direction: "incoming" }]);
    expect(await requests(alex)).toEqual([{ id: mika, name: "Mika", direction: "outgoing" }]);
    expect(await notes(mika, "connection_request")).toEqual([{ actor_id: alex, read_at: null }]);
    // Asking again changes nothing.
    expect(await request(alex, mika)).toBe("requested");
    expect(await notes(mika, "connection_request")).toHaveLength(1);

    const [{ ok }] = await db.as<{ ok: boolean }>(mika, `select public.answer_connection_request($1, true) as ok`, [alex]);
    expect(ok).toBe(true);
    expect(await connected(alex, mika)).toBe(true);
    expect(await requests(alex)).toEqual([]);
    expect(await notes(alex, "connected")).toEqual([expect.objectContaining({ actor_id: mika })]);
    expect((await notes(mika, "connection_request"))[0].read_at).not.toBeNull();
    expect((await find(alex, ["2025550101"]))[0].status).toBe("connected");
  });

  it("connects straight away when both asked", async () => {
    expect(await request(sam, priya)).toBe("requested");
    expect(await request(priya, sam)).toBe("connected");
    expect(await connected(sam, priya)).toBe(true);
    expect(await requests(sam)).toEqual([]);
  });

  it("declines quietly: the sender still sees it waiting, and asking again doesn't notify", async () => {
    expect(await request(sam, alex)).toBe("requested");
    await db.as(alex, `select public.answer_connection_request($1, false)`, [sam]);
    expect(await connected(sam, alex)).toBe(false);
    expect(await requests(alex)).toEqual([]);
    expect(await requests(sam)).toEqual([{ id: alex, name: "Alex", direction: "outgoing" }]);
    await db.admin(`update public.notifications set read_at = now() where user_id = $1`, [alex]);
    expect(await request(sam, alex)).toBe("requested");
    expect((await notes(alex, "connection_request")).filter((n) => !n.read_at)).toEqual([]);
    // Changing their mind later: asking back connects them.
    expect(await request(alex, sam)).toBe("connected");
  });

  it("can be cancelled by the sender, and never reveals a block", async () => {
    expect(await request(mika, priya)).toBe("requested");
    await db.as(mika, `select public.cancel_connection_request($1)`, [priya]);
    expect(await requests(priya)).toEqual([]);
    await db.admin(`insert into public.user_blocks (blocker_id, blocked_id) values ($1, $2)`, [hidden, mika]);
    expect(await request(mika, hidden)).toBe("requested");
    expect(await requests(hidden)).toEqual([]);
    expect(await notes(hidden, "connection_request")).toEqual([]);
    expect(await db.asError(mika, `select public.request_connection($1)`, [mika])).toMatch(/yourself/);
  });

  it("are cleared when two people connect some other way", async () => {
    const [x, y] = await db.createUsers("X", "Y");
    expect(await request(x, y)).toBe("requested");
    await db.connect(x, y);
    expect(await requests(y)).toEqual([]);
  });
});
