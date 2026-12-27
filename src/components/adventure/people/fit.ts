/**
 * How a top sits on someone, for everything that's drawn on it: its cut, its
 * width at every height, its materials.
 */
import type { Fabric, TopP } from "@/lib/adventure/looks";
import { lerp, smoothstep, type P } from "./canvas";
import type { Rig } from "./rig";

export interface Outfit {
  p: TopP;
  fabric: Fabric;
  /** Half the width of the garment at a height. */
  gw: (y: number, side?: number) => number;
  hem: number;
  /** Its front stays shut, half open or open. */
  outer: boolean;
  /** Extra width of the sleeves. */
  room: number;
  /** How far the cloth stands above the shoulder: the same for the body and the sleeve, so they meet. */
  lift: number;
  mat: number;
  sleeveMat: number;
  waistband: number;
  /** The rig as cloth sees it that hangs over the legs (a dress, a long coat), if they're in its way. */
  over?: Rig;
  /** All of it as chosen (`p` leaves out what isn't seen from behind). */
  worn: TopP;
}

export const has = (o: Outfit, x: NonNullable<TopP["extras"]>[number]) => o.p.extras?.includes(x) ?? false;
export const isDress = (o: Outfit) => ["dress", "midi", "maxi"].includes(o.p.len);

export const armless = (o: Outfit) => ["none", "straps", "offShoulder"].includes(o.p.sleeves);

/** Places on and round the neck, given straight on (u from the middle): those at the sides of the neck stay there, those lower down lie on the front. */
export const around = (R: Rig) => (u: number, y: number): P => {
  const [p, q] = [R.T(u, y), R.C(u, y)];
  const f = smoothstep((y - R.m.neck + 9) / 13);
  return [lerp(p[0], q[0], f), lerp(p[1], q[1], f)];
};
