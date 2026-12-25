/** Colours: each material's six tones, from its own colour and the light it stands in. */
export type RGB = [number, number, number];
export type Ramp = [RGB, RGB, RGB, RGB, RGB, RGB];

export const rgb = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export const hexOf = (c: RGB) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
export const mixC = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mix = (a: string, b: string, t: number) => hexOf(mixC(rgb(a), rgb(b), t));
const times = (a: RGB, b: RGB): RGB => [(a[0] * b[0]) / 255, (a[1] * b[1]) / 255, (a[2] * b[2]) / 255];
const bright = (c: RGB) => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255;

/** The light a person stands in: what it does to lit and shaded parts, and a coloured edge light. */
export interface LightP {
  lit: string;
  shade: string;
  /** A rim of coloured light down the shaded side. */
  rim?: string;
  /** And down the lit side. */
  rim2?: string;
}

const LINE_INK: RGB = [44, 24, 48];

/** A colour in shade: partly through the light's violet filter, partly just darker and richer, so greens and yellows don't go grey. */
function inShade(c: RGB, filter: RGB): RGB {
  const l = bright(filter);
  const grey = bright(c) * 255;
  const rich = c.map((v) => Math.max(0, (grey + (v - grey) * 1.16) * l)) as RGB;
  return mixC(times(c, filter), rich, 0.52);
}

/** Cloth, leather, hair…: shade is the colour through a violet filter, lines are its darkest. */
export function ramp(hex: string, light: LightP, o: { shine?: number; contrast?: number } = {}): Ramp {
  const raw = rgb(hex);
  const base = times(raw, rgb(light.lit));
  const b = bright(base);
  const k = o.contrast ?? 1;
  // dark colours need lighter lights, light ones gentler shades, to keep their shape
  const filter = mixC(rgb(light.shade), [255, 255, 255], Math.max(0, b - 0.62) * 0.5);
  const shaded = mixC(base, inShade(base, filter), k);
  const deep = mixC(shaded, inShade(shaded, filter), k * 0.95);
  const up = b < 0.3 ? 0.17 : 0.24;
  const warm: RGB = [255, 246, 226];
  const lite = mixC(base, warm, up * k);
  const shine = mixC(base, [255, 252, 244], Math.min(0.85, (o.shine ?? 0.46) * (b < 0.3 ? 0.8 : 1)));
  const line = mixC(times(deep, mixC(filter, [255, 255, 255], 0.1)), LINE_INK, 0.52);
  return [line, deep, shaded, base, lite, shine];
}

/** Hair: its lights are a brighter, richer hair colour rather than a paler one; black hair shines cool. */
export function hairRamp(hex: string, light: LightP): Ramp {
  const out = ramp(hex, light, { shine: 0.55 });
  const base = out[3];
  const b = bright(base);
  const most = Math.max(...base);
  const sat = most ? (most - Math.min(...base)) / most : 0;
  const cool: RGB = [150, 160, 214];
  const rich = base.map((v) => Math.min(255, v * (1.34 + 0.5 * (1 - b)) + 12)) as RGB;
  const glow = b < 0.24 && sat < 0.36 ? mixC(base, cool, 0.46) : mixC(rich, [255, 240, 206], 0.12 + 0.2 * b);
  out[4] = b > 0.72 ? mixC(base, [255, 255, 250], 0.62) : mixC(base, glow, 0.7);
  out[5] = mixC(out[4], [255, 252, 244], b < 0.24 ? 0.42 : 0.5);
  return out;
}

/** Skin: warm shades (from its own shade colour), a red-brown line. */
export function skinRamp(hex: string, shade: string, light: LightP): Ramp {
  const lit = rgb(light.lit);
  const tint = mixC(rgb(light.shade), [236, 214, 220], 0.62);
  const base = times(rgb(hex), lit);
  const sh = times(mixC(rgb(shade), rgb(hex), 0.12), mixC(tint, [255, 255, 255], 0.55));
  const deep = times(sh, mixC(tint, [226, 190, 196], 0.5));
  const line = mixC(times(deep, [150, 108, 118]), [58, 22, 34], 0.42);
  // (dark skin shines warm, not grey)
  const b = bright(base);
  const glow: RGB = [255, 214 + 30 * b, 168 + 60 * b];
  return [line, deep, sh, base, mixC(base, glow, 0.13 + 0.18 * b), mixC(base, [255, 250, 240], 0.34 + 0.34 * b)];
}

export const LIGHTS: Record<string, LightP> = {
  day: { lit: "#ffffff", shade: "#b69cc6" },
  golden: { lit: "#fff4dc", shade: "#b98a9e", rim: "#ffd27a" },
  forest: { lit: "#f6fbea", shade: "#8fa9a8", rim: "#d8f0a0" },
  moon: { lit: "#dfe6ff", shade: "#7f88c4", rim: "#c8dcff" },
  neon: { lit: "#f6ecff", shade: "#8a6fc6", rim: "#25e8f0", rim2: "#ff3fa4" },
  sunset: { lit: "#ffe9dc", shade: "#a878b4", rim: "#ff8a5a" },
};
