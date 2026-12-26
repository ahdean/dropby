/**
 * What the story's films need painted, by name: whole places (places.ts) and
 * the things that move about in them. Done by a worker (paint-worker.ts).
 */
import { lightOf, Pic, type Time } from "./paint";
import { PLACES, type Layer, type PlaceId } from "./places";
import { boat, fish, goose, phone, seatLog, shell } from "./things";

export type PropName = "rook" | "gran" | "goose" | "fish" | "shell" | "phone" | "log";
export type Job = { place: PlaceId; time: Time } | { prop: PropName; time: Time };
export const jobKey = (j: Job) => ("place" in j ? `${j.place}/${j.time}` : `${j.prop}/${j.time}`);

export interface Done {
  /** The layers of a place, or the pictures of a thing (a boat's: its back, then its hull, for each fill of the sail). */
  layers: Layer[];
  w: number;
  h: number;
  stars?: [number, number, number][];
}

/** Where a boat's middle is in its pictures, and the water's line; and how high its seats are. */
export const HULL = { rook: { x: 138, y: 248, seat: 30, long: 236 }, gran: { x: 164, y: 284, seat: 30, long: 288 } } as const;

export function run(job: Job): Done {
  if ("place" in job) {
    const p = PLACES[job.place](job.time);
    return { layers: p.layers, w: p.w, h: p.h, stars: p.stars };
  }
  const l = lightOf(job.time);
  const pics: Pic[] = (() => {
    switch (job.prop) {
      case "rook":
      case "gran":
        return [0, 4, 7].flatMap((puff) => {
          const b = boat(l, job.prop as "rook" | "gran", puff);
          return [b.back, b.hull];
        });
      case "goose": return ([0, 1, 2, 3] as const).map((i) => goose(l, i));
      case "fish": return [fish(l)];
      case "shell": return [shell(l)];
      case "phone": return [phone(l)];
      case "log": return [5, 6].map((seed) => {
        const p = new Pic(136, 58);
        seatLog(p, l, 68, 49, 104, seed);
        return p;
      });
    }
  })();
  return { layers: [{ pics, x: 0, y: 0, depth: 1 }], w: pics[0].w, h: pics[0].h };
}
