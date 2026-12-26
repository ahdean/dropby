/** Drawing a film (films.ts): what it will need, a moment of it, and what's said, sharp on top. */
import { COME_IN, playShot, shotAt, type Film } from "./films";
import { jobKey, type Job } from "./paint-jobs";
import { H, Stage, W, type Need, type Words } from "./stage";

/** Everything a film will need, in the order it needs it: run through without a canvas. */
export function scout(film: Film): { needs: (Need & { t: number })[]; jobs: (Job & { t: number })[]; words: (Words & { t: number })[] } {
  const needs = new Map<string, Need & { t: number }>();
  const jobs = new Map<string, Job & { t: number }>();
  const words: (Words & { t: number })[] = [];
  for (let t = 0; t < film.duration + 2; t += 1 / 12) {
    const s = new Stage(null, t);
    playShot(s, film.shots[shotAt(film, t)], t);
    for (const n of s.needs) {
      const key = `${n.look ? `${n.look.top}${n.look.hair}${n.look.topColour}${n.look.mouth}${n.look.eyes}${n.look.skin}` : "-"}/${n.id}/${n.frame}/${n.facing}/${n.quality}`;
      if (!needs.has(key)) needs.set(key, { ...n, t });
    }
    for (const j of s.jobs) if (!jobs.has(jobKey(j))) jobs.set(jobKey(j), { ...j, t });
    for (const w of s.words) words.push({ ...w, t });
  }
  return { needs: [...needs.values()], jobs: [...jobs.values()], words };
}

/** What's said, drawn sharp over the picture: `k` screen pixels to one of the view's. */
export function speak(ctx: CanvasRenderingContext2D, words: readonly Words[], k: number, dpr: number, font: string) {
  const size = Math.round(Math.max(8 * dpr, 12.5 * k));
  const line = Math.max(1, Math.round(1.6 * k));
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const w of words) {
    const big = w.kind === "bang" ? Math.round(size * 1.2) : w.kind === "zzz" ? Math.round(size * 1.1) : size;
    ctx.font = `${big}px ${font}`;
    ctx.globalAlpha = w.k;
    const wide = ctx.measureText(w.text).width;
    if (w.kind === "zzz" || w.kind === "hum") {
      const y = (w.kind === "hum" ? w.y - 16 : w.y) * k;
      ctx.lineWidth = line * 3;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#241a3a";
      ctx.strokeText(w.text, w.x * k, y);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(w.text, w.x * k, y);
      continue;
    }
    const [bw, bh] = [Math.round(wide + big * 1.5), Math.round(big * (w.kind === "bang" ? 2.3 : 2.1))];
    const edge = 6 * k;
    const x = Math.round(Math.min(W * k - bw - edge, Math.max(edge, w.x * k - bw / 2)));
    const y = Math.round(Math.max(edge, (w.y - 13) * k - bh));
    const step = line * 2;
    const slab = (g: number, c: string) => {
      ctx.fillStyle = c;
      ctx.fillRect(x - g + step, y - g, bw + 2 * g - 2 * step, bh + 2 * g);
      ctx.fillRect(x - g, y - g + step, bw + 2 * g, bh + 2 * g - 2 * step);
    };
    if (w.kind === "bang") {
      // spikes all round
      const spikes = (g: number, c: string) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        const n = 22;
        for (let i = 0; i < n * 2; i++) {
          const a = (i / (n * 2)) * Math.PI * 2;
          const r = i % 2 ? 0.98 : 1.22;
          ctx.lineTo(x + bw / 2 + Math.cos(a) * ((bw / 2) * r + g) * 1.08, y + bh / 2 + Math.sin(a) * ((bh / 2) * r * 1.12 + g));
        }
        ctx.fill();
      };
      spikes(line * 1.4, "#2a1a30");
      spikes(0, "#ffd94a");
      ctx.fillStyle = "#c8302c";
      ctx.fillText(w.text, x + bw / 2, y + bh / 2 + big * 0.06);
      continue;
    }
    ctx.globalAlpha = w.k * 0.22;
    ctx.fillStyle = "#1a1230";
    ctx.fillRect(x + step, y + bh + line, bw, step);
    ctx.globalAlpha = w.k;
    slab(line, "#2a1a30");
    slab(0, "#fffdf6");
    // the tail, in steps, down to whoever says it
    const tx = Math.round(Math.min(x + bw - step * 4, Math.max(x + step * 4, w.x * k)));
    for (const [c, g] of [["#2a1a30", line], ["#fffdf6", 0]] as const) {
      ctx.fillStyle = c;
      for (let i = 0; i < 4; i++) ctx.fillRect(tx - (4 - i) * line - g, y + bh + (i - (g ? 0 : 1)) * line, (4 - i) * line * 2 + 2 * g, line + (g ? 1 : 0) * line);
    }
    ctx.fillStyle = "#2a1a30";
    ctx.fillText(w.text, x + bw / 2, y + bh / 2 + big * 0.06);
  }
  ctx.globalAlpha = 1;
}

/** Draw a moment of a film: the picture, and what's said (returned, to be drawn sharp on top). */
export function drawFilm(ctx: CanvasRenderingContext2D, over: CanvasRenderingContext2D | null, film: Film, t: number, clock: number): Words[] {
  const i = shotAt(film, t);
  const shot = film.shots[i];
  const u = t - shot.from;
  const s = new Stage(ctx, clock);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#0d0b1a";
  ctx.fillRect(0, 0, W, H);
  if (i && shot.as === "melt" && u < COME_IN && over) {
    playShot(s, film.shots[i - 1], t);
    s.words.length = 0;
    const next = new Stage(over, clock);
    over.setTransform(1, 0, 0, 1, 0, 0);
    playShot(next, shot, t);
    ctx.globalAlpha = u / COME_IN;
    ctx.drawImage(over.canvas, 0, 0);
    ctx.globalAlpha = 1;
    return next.words;
  }
  playShot(s, shot, t);
  const next = film.shots[i + 1];
  const dark = Math.max(shot.as === "dark" || !i ? 1 - u / (COME_IN / 2) : 0, next?.as === "dark" ? 1 - (next.from - t) / (COME_IN / 2) : 0);
  if (dark > 0) {
    ctx.fillStyle = `rgba(13,11,26,${Math.min(1, dark)})`;
    ctx.fillRect(0, 0, W, H);
  }
  return s.words;
}
