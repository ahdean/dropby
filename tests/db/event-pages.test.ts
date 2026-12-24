/**
 * Event pages: their look (style), extra pictures, who can see them, covers
 * kept by name (the app's animated pictures) and GIFs, and what the invite
 * link's public preview shows for an event open to anyone.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDb } from "./harness";

let db: TestDb;
let alex: string, mika: string;

beforeAll(async () => {
  db = await TestDb.create();
  [alex, mika] = await db.createUsers("Alex", "Mika");
  await db.connect(alex, mika);
});

afterAll(async () => {
  await db.close();
});

const update = (user: string, id: string, column: string, value: unknown) =>
  db.asError(user, `update public.blocks set ${column} = $1 where id = $2`, [value, id]);

describe("event pages", () => {
  it("take a cover that is one of the app's pictures, or a GIF of the host's own", async () => {
    const event = await db.createBlock(alex, { type: "join" });
    expect(await update(alex, event, "picture_path", "preset:confetti-fall")).toBeNull();
    expect(await update(alex, event, "picture_path", `${alex}/1732650000000-a1b2.gif`)).toBeNull();
  });

  it("keep up to 8 extra pictures, each the host's own or an app picture", async () => {
    const event = await db.createBlock(alex, { type: "join" });
    expect(await update(alex, event, "gallery_paths", [`${alex}/1-a.jpg`, "preset:pizza", `${alex}/2-b.gif`])).toBeNull();
    expect(await update(alex, event, "gallery_paths", [`${mika}/1-a.jpg`])).toMatch(/blocks_gallery_own_folder/);
    expect(await update(alex, event, "gallery_paths", ["https://example.com/x.png"])).toMatch(/blocks_gallery_own_folder/);
    expect(await update(alex, event, "gallery_paths", [`${alex}/1-a.jpg|https://x`])).toMatch(/blocks_gallery_own_folder/);
    expect(await update(alex, event, "gallery_paths", Array(9).fill("preset:pizza"))).toMatch(/blocks_gallery_own_folder/);
    // Mika can't change Alex's event.
    await update(mika, event, "gallery_paths", []);
    const [row] = await db.admin<{ gallery_paths: string[] }>(`select gallery_paths from public.blocks where id = $1`, [event]);
    expect(row.gallery_paths).toHaveLength(3);
  });

  it("store a small look, and only known settings for who can see them", async () => {
    const event = await db.createBlock(alex, { type: "join" });
    expect(await update(alex, event, "style", { bg: "anim:confetti", font: "fancy", emoji: "🎉" })).toBeNull();
    expect(await update(alex, event, "style", [1, 2])).toMatch(/blocks_style_small/);
    expect(await update(alex, event, "visibility", "link")).toBeNull();
    expect(await update(alex, event, "visibility", "open")).toBeNull();
    expect(await update(alex, event, "visibility", "everyone")).toMatch(/blocks_visibility_known/);
    const [row] = await db.as<{ style: { font: string }; visibility: string }>(mika, `select style, visibility from public.blocks where id = $1`, [event]);
    expect(row).toMatchObject({ style: { font: "fancy" }, visibility: "open" });
  });

  it("show the place and how many are in on the public preview only when open to anyone", async () => {
    const open = await db.createBlock(alex, { type: "join", title: "Open party" });
    const closed = await db.createBlock(alex, { type: "join", title: "Private party" });
    for (const id of [open, closed]) await update(alex, id, "location", "Joe's Pizza, 7 Carmine St");
    await update(alex, open, "visibility", "open");
    await update(alex, open, "style", { bg: "gradient:dawn" });
    await update(alex, closed, "visibility", "link");
    await db.as(mika, `insert into public.rsvps (block_id, occurrence, status) values ($1, 0, 'in')`, [open]);
    const preview = async (block: string) => {
      const [invite] = await db.as<{ token: string }>(alex, `insert into public.invites (block_id) values ($1) returning token`, [block]);
      const [row] = await db.as<{ preview: { block: Record<string, unknown> } }>(null, `select public.get_invite_preview($1) as preview`, [invite.token]);
      return row.preview.block;
    };
    expect(await preview(open)).toMatchObject({ title: "Open party", location: "Joe's Pizza, 7 Carmine St", going: 1, visibility: "open", style: { bg: "gradient:dawn" } });
    const hidden = await preview(closed);
    expect(hidden).toMatchObject({ title: "Private party", has_location: true, location: null, going: null, visibility: "link" });
  });
});
