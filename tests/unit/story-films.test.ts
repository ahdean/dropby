import { describe, expect, it } from "vitest";
import { EXAMPLES } from "@/lib/adventure/looks";
import { MOTION } from "@/lib/adventure/motions";
import { SCENES } from "@/lib/adventure/story";
import { hasStoryArt } from "@/components/adventure/StoryArt";
import { drawFilm, scout } from "@/components/adventure/film/draw";
import { beats, FILMS, glide, go, on, shotAt, type Film } from "@/components/adventure/film/films";
import { PLACES, W, H, type PlaceId } from "@/components/adventure/film/places";
import { run } from "@/components/adventure/film/paint-jobs";

const cast = { first: EXAMPLES[0].look, second: null };
const films: [string, Film][] = Object.entries(FILMS).map(([id, make]) => [id, make(cast)]);

describe("the story's films", () => {
  it("has one for every scene of Chapter 1, with captions that fit", () => {
    const chapterOne = SCENES.filter((s) => s.chapter.startsWith("Chapter 1"));
    expect(chapterOne.length).toBeGreaterThan(10);
    for (const s of chapterOne) expect(hasStoryArt(s.id), s.id).toBe(true);
    expect(hasStoryArt("fog")).toBe(false);
    for (const [id, film] of films) {
      expect(film.duration, id).toBeGreaterThanOrEqual(12);
      expect(film.duration, id).toBeLessThanOrEqual(35);
      let last = -1;
      for (const c of film.captions) {
        expect(c.from, `${id}: ${c.text}`).toBeGreaterThanOrEqual(last);
        expect(c.to, `${id}: ${c.text}`).toBeLessThanOrEqual(film.duration);
        // One line, short enough for a phone.
        expect(c.text.length, `${id}: ${c.text}`).toBeLessThanOrEqual(28);
        expect(c.text).not.toContain("\n");
        last = c.to;
      }
    }
  });

  it("plays its shots one after another, each long enough to take in", () => {
    for (const [id, film] of films) {
      expect(film.shots[0].from, id).toBe(0);
      film.shots.forEach((s, i) => {
        const end = film.shots[i + 1]?.from ?? film.duration;
        expect(end - s.from, `${id} shot ${i}`).toBeGreaterThanOrEqual(2.5);
        expect(shotAt(film, s.from), `${id} shot ${i}`).toBe(i);
        expect(shotAt(film, end - 0.01), `${id} shot ${i}`).toBe(i);
      });
    }
  });

  it("knows beforehand every picture it will need, and says little at a time, inside the picture", () => {
    for (const [id, film] of films) {
      const { needs, jobs, words } = scout(film);
      expect(needs.length, id).toBeGreaterThan(5);
      // (few enough to be made while it plays)
      expect(needs.length, id).toBeLessThan(150);
      for (const n of needs) {
        expect(n.frame, `${id} ${n.id}`).toBeLessThan(MOTION[n.id].frames);
        expect(n.facing, `${id} ${n.id}`).toBeLessThanOrEqual(4);
      }
      expect(jobs.length, id).toBeGreaterThan(0);
      for (const w of words) {
        expect(w.text.length, `${id}: ${w.text}`).toBeLessThanOrEqual(22);
        expect(w.x, `${id}: ${w.text} at ${w.t}`).toBeGreaterThan(0);
        expect(w.x, `${id}: ${w.text} at ${w.t}`).toBeLessThan(W);
        expect(w.y, `${id}: ${w.text} at ${w.t}`).toBeGreaterThan(20);
      }
      // two people never talk over each other
      for (const t of new Set(words.map((w) => w.t))) expect(words.filter((w) => w.t === t && w.kind === "say" && w.k > 0.99).length, `${id} at ${t}`).toBeLessThanOrEqual(1);
    }
    expect(typeof drawFilm).toBe("function");
  });

  it("moves people at the speed they walk, and the camera gently", () => {
    expect(go(1, [0, 0], [2, 10])).toBe(5);
    expect(go(9, [0, 0], [2, 10])).toBe(10);
    expect(glide(0.5, [0, 0], [2, 10])).toBeLessThan(2.5);
    expect(glide(1, [0, 0], [2, 10])).toBeCloseTo(5);
    const there = on(1, "walk", [0, 0], [2, 212], [3, 212], [4, 106]);
    expect(there).toMatchObject({ x: 106, do: "walk", face: 2 });
    expect(there.at).toBeCloseTo(1); // one stride for each stride's length
    expect(on(2.5, "walk", [0, 0], [2, 212], [3, 212], [4, 106])).toEqual({ x: 212 });
    expect(on(3.5, "walk", [0, 0], [2, 212], [3, 212], [4, 106]).face).toBe(6);
    expect(beats(3, [0, { do: "sit", mood: "sad" }], [2, { do: "sitTalk" }], [5, { do: "sitCheer" }])).toMatchObject({ do: "sitTalk", mood: "sad", t: 1 });
  });

  it("paints every place right across the view, wherever the camera goes in it", () => {
    for (const id of Object.keys(PLACES) as PlaceId[]) {
      const place = PLACES[id](id === "campLit" ? "night" : "day");
      expect(place.w, id).toBeGreaterThanOrEqual(W);
      for (const cx of [0, place.w - W])
        for (const cy of [0, place.h - H])
          for (let x = 4; x < W; x += 24)
            for (const y of [6, 150, H - 4]) {
              const there = place.layers.some((l) => l.pics[0].at(x - (l.x - Math.round(cx * l.depth)), y - (l.y - Math.round(cy * l.depth))) !== 0);
              expect(there, `${id} at ${x}, ${y} from ${cx}, ${cy}`).toBe(true);
            }
    }
  }, 60_000);

  it("paints the boats, the goose and the small things", () => {
    for (const prop of ["rook", "gran", "goose", "fish", "shell", "phone", "log"] as const) {
      const { layers } = run({ prop, time: "sunset" });
      expect(layers[0].pics).toHaveLength({ rook: 6, gran: 6, goose: 4, fish: 1, shell: 1, phone: 1, log: 2 }[prop]);
      for (const p of layers[0].pics) expect(p.px.some((c) => c !== 0), prop).toBe(true);
    }
  });
});
