/**
 * Adventures: a game between two connected friends, its shared state and log.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

let db: TestDb;
let alex: string, mika: string, stranger: string;

beforeAll(async () => {
  db = await TestDb.create();
  [alex, mika, stranger] = await db.createUsers("Alex", "Mika", "Sam");
  await db.connect(alex, mika);
});

afterAll(async () => {
  await db.close();
});

const start = async (by: string, partner: string) =>
  (await db.as<{ id: string }>(by, `insert into public.adventures (partner_id) values ($1) returning id`, [partner]))[0].id;

const save = (user: string, id: string, version: number, state: object) =>
  db.asError(user, `update public.adventures set state = $3::jsonb, version = $2 + 1 where id = $1 and version = $2`, [id, version, JSON.stringify(state)]);

describe("adventures", () => {
  it("are started with a connection, as an invitation the friend hears about", async () => {
    const id = await start(alex, mika);
    const [row] = await db.as<{ status: string; version: number }>(mika, `select status, version from public.adventures where id = $1`, [id]);
    expect(row).toEqual({ status: "invited", version: 0 });
    const notes = await db.as<{ type: string; actor_id: string }>(mika, `select type, actor_id from public.notifications where adventure_id = $1`, [id]);
    expect(notes).toEqual([{ type: "adventure", actor_id: alex }]);
  });

  it("can't be started with a stranger, or on someone else's behalf", async () => {
    expect(await db.asError(alex, `insert into public.adventures (partner_id) values ($1)`, [stranger])).toMatch(/row-level security/);
    expect(await db.asError(stranger, `insert into public.adventures (created_by, partner_id) values ($1, $2)`, [alex, mika])).toMatch(
      /row-level security/,
    );
    expect(await db.asError(alex, `insert into public.adventures (partner_id) values ($1)`, [alex])).toMatch(/row-level security|two_people/);
  });

  it("are seen only by their two players", async () => {
    const id = await start(alex, mika);
    expect(await db.as(stranger, `select 1 from public.adventures where id = $1`, [id])).toEqual([]);
    expect(await db.asError(null, `select 1 from public.adventures`)).toMatch(/permission denied/);
    await db.as(stranger, `update public.adventures set status = 'ended' where id = $1`, [id]);
    await db.as(stranger, `delete from public.adventures where id = $1`, [id]);
    const [row] = await db.admin<{ status: string }>(`select status from public.adventures where id = $1`, [id]);
    expect(row.status).toBe("invited");
  });

  it("are started only by the invited friend", async () => {
    const id = await start(alex, mika);
    expect(await db.asError(alex, `update public.adventures set status = 'active' where id = $1`, [id])).toMatch(/Only the invited friend/);
    expect(await db.asError(mika, `update public.adventures set status = 'active' where id = $1`, [id])).toBeNull();
    expect(await db.asError(mika, `update public.adventures set status = 'invited' where id = $1`, [id])).toMatch(/cannot go back/);
  });

  it("save one change at a time: a save from an old version is refused", async () => {
    const id = await start(alex, mika);
    expect(await save(alex, id, 0, { turn: 1 })).toBeNull();
    // Mika saves from version 0 too, but Alex got there first: nothing matches.
    await db.as(mika, `update public.adventures set state = '{"turn":2}'::jsonb, version = 1 where id = $1 and version = 0`, [id]);
    const [row] = await db.as<{ state: { turn: number }; version: number }>(alex, `select state, version from public.adventures where id = $1`, [id]);
    expect(row).toEqual({ state: { turn: 1 }, version: 1 });
    // Changing the state without moving the version on is refused outright.
    expect(await db.asError(mika, `update public.adventures set state = '{"turn":3}'::jsonb where id = $1`, [id])).toMatch(/Someone else saved first/);
    expect(await save(mika, id, 1, { turn: 2 })).toBeNull();
  });

  it("keep their players, and stay over once ended", async () => {
    const id = await start(alex, mika);
    expect(await db.asError(alex, `update public.adventures set partner_id = $2 where id = $1`, [id, stranger])).toMatch(/permission denied/);
    expect(await db.asError(alex, `update public.adventures set status = 'ended' where id = $1`, [id])).toBeNull();
    expect(await db.asError(mika, `update public.adventures set status = 'active' where id = $1`, [id])).toMatch(/over/);
  });

  it("can be deleted by either player", async () => {
    const id = await start(alex, mika);
    await db.as(mika, `delete from public.adventures where id = $1`, [id]);
    expect(await db.admin(`select 1 from public.adventures where id = $1`, [id])).toEqual([]);
  });
});

describe("the adventure log", () => {
  it("is written and read by the players, and tells the other one", async () => {
    const id = await start(alex, mika);
    expect(
      await db.asError(mika, `insert into public.adventure_log (adventure_id, kind, summary) values ($1, 'arena', 'Mika caught 9 critters.')`, [id]),
    ).toBeNull();
    const lines = await db.as<{ summary: string }>(alex, `select summary from public.adventure_log where adventure_id = $1`, [id]);
    expect(lines.map((l) => l.summary)).toEqual(["Mika caught 9 critters."]);
    const [note] = await db.as<{ actor_id: string; data: { preview: string } }>(
      alex,
      `select actor_id, data from public.notifications where adventure_id = $1 and type = 'adventure'`,
      [id],
    );
    expect(note.actor_id).toBe(mika);
    expect(note.data.preview).toBe("Mika caught 9 critters.");
  });

  it("is closed to everyone else, and can't be written in someone else's name", async () => {
    const id = await start(alex, mika);
    expect(await db.asError(stranger, `insert into public.adventure_log (adventure_id, kind, summary) values ($1, 'x', 'hi')`, [id])).toMatch(
      /row-level security/,
    );
    expect(
      await db.asError(alex, `insert into public.adventure_log (adventure_id, user_id, kind, summary) values ($1, $2, 'x', 'hi')`, [id, mika]),
    ).toMatch(/row-level security/);
    expect(await db.as(stranger, `select 1 from public.adventure_log where adventure_id = $1`, [id])).toEqual([]);
  });
});
