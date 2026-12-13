/**
 * Turning a painting into pixel art: something is painted large (four
 * canvas pixels to a dot), then each dot takes the colour of its patch, if
 * the patch is mostly painted, and a dark outline goes round the shape. The
 * result is `dots` + 2 pixels square.
 *
 * - "average" (for emoji): each dot is its patch's average colour, stepped
 *   like an old palette.
 * - "main" (for drawn critters): each dot is its patch's commonest colour,
 *   so the colours stay exactly as painted and edges stay crisp.
 */
export const OUTLINE = "#1a120c";

export function toPixels(paint: (c: CanvasRenderingContext2D, size: number) => void, dots: number, mode: "average" | "main"): HTMLCanvasElement {
  const big = 4;
  const n = dots * big;
  const src = document.createElement("canvas");
  src.width = n;
  src.height = n;
  const s = src.getContext("2d", { willReadFrequently: true })!;
  paint(s, n);
  const data = s.getImageData(0, 0, n, n).data;
  const cells: ([number, number, number] | null)[] = [];
  for (let cy = 0; cy < dots; cy++)
    for (let cx = 0; cx < dots; cx++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let painted = 0;
      const counts = new Map<number, number>();
      let best: [number, number, number] | null = null;
      let bestN = 0;
      for (let y = 0; y < big; y++)
        for (let x = 0; x < big; x++) {
          const i = ((cy * big + y) * n + cx * big + x) * 4;
          const al = data[i + 3] / 255;
          r += data[i] * al;
          g += data[i + 1] * al;
          b += data[i + 2] * al;
          a += al;
          if (mode === "main" && data[i + 3] >= 140) {
            painted++;
            const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
            const k = (counts.get(key) ?? 0) + 1;
            counts.set(key, k);
            if (k > bestN) {
              bestN = k;
              best = [data[i], data[i + 1], data[i + 2]];
            }
          }
        }
      if (mode === "main") cells.push(painted / (big * big) > 0.45 ? best : null);
      else cells.push(a / (big * big) > 0.45 ? [r / a, g / a, b / a] : null);
    }
  const out = document.createElement("canvas");
  out.width = dots + 2;
  out.height = dots + 2;
  const o = out.getContext("2d")!;
  const step = (v: number) => (mode === "average" ? Math.min(255, Math.round(v / 24) * 24) : Math.round(v));
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < dots && y < dots ? cells[y * dots + x] : null);
  for (let y = -1; y <= dots; y++)
    for (let x = -1; x <= dots; x++) {
      const p = at(x, y);
      if (p) o.fillStyle = `rgb(${step(p[0])},${step(p[1])},${step(p[2])})`;
      else if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) o.fillStyle = OUTLINE;
      else continue;
      o.fillRect(x + 1, y + 1, 1, 1);
    }
  return out;
}
