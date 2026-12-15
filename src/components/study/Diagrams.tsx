/**
 * The study sheets' pictures, drawn from a line of the sheet's markup
 * (lib/adventure/study.ts): plots of curves, timelines, cycles, steps,
 * layers, a piano octave, bar charts and Venn diagrams. Black ink on the
 * sheet's paper, with a few colours.
 */
import { compile } from "@/lib/adventure/study-markup";
import { Formula, Rich } from "./Formula";

const INK = "#1f2328";
const COLORS = ["#2f6fd0", "#d0483c", "#2f9a52", "#c89212", "#8a4fd0"];

function Caption({ text }: { text?: string }) {
  return text ? (
    <figcaption className="mt-0.5 text-center text-[11px] italic text-[#57606a]">
      <Rich text={text} />
    </figcaption>
  ) : null;
}

/** Tick marks at round steps across a range. */
function ticks(a: number, b: number): number[] {
  const span = b - a;
  const raw = span / 6;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? pow * 10;
  const out: number[] = [];
  for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/** How a curve's expression reads in its key: x^2 → x², 2*x → 2x. */
const pretty = (e: string) =>
  e
    .replace(/\*/g, "·")
    .replace(/\bsig\b/g, "σ")
    .replace(/\bnpdf\b/g, "φ")
    .replace(/-/g, "−");

export function Plot({ curves, x, y, caption }: { curves: string[]; x: [number, number]; y?: [number, number]; caption?: string }) {
  const W = 260;
  const H = 160;
  const pad = { l: 26, r: 8, t: 8, b: 18 };
  const fns = curves.map((c) => compile(c));
  const N = 240;
  const samples = fns.map((f) =>
    Array.from({ length: N + 1 }, (_, i) => {
      const xv = x[0] + ((x[1] - x[0]) * i) / N;
      const yv = f(xv);
      return [xv, Number.isFinite(yv) ? yv : NaN] as [number, number];
    }),
  );
  const all = samples.flat().map((p) => p[1]).filter(Number.isFinite);
  // An automatic range is rounded to 4 figures, so the server's and the
  // browser's maths (which can differ in the last digit) draw the same axes.
  const nice = (v: number) => Number(v.toPrecision(4));
  const lo = y ? y[0] : nice(Math.min(0, ...all));
  const hi = y ? y[1] : nice(Math.max(0, ...all));
  const yr: [number, number] = [lo, hi - lo < 1e-9 ? lo + 1 : hi];
  const px = (v: number) => pad.l + ((v - x[0]) / (x[1] - x[0])) * (W - pad.l - pad.r);
  const py = (v: number) => H - pad.b - ((v - yr[0]) / (yr[1] - yr[0])) * (H - pad.t - pad.b);
  const x0 = px(Math.max(x[0], Math.min(x[1], 0)));
  const y0 = py(Math.max(yr[0], Math.min(yr[1], 0)));
  return (
    <figure className="my-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={caption ?? curves.join(", ")}>
        <defs>
          <clipPath id={`clip-${curves.join("").replace(/[^a-z0-9]/gi, "")}`}>
            <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} />
          </clipPath>
        </defs>
        {ticks(x[0], x[1]).map((t) => (
          <g key={`x${t}`}>
            <line x1={px(t)} x2={px(t)} y1={pad.t} y2={H - pad.b} stroke="#e3e6ea" />
            <text x={px(t)} y={H - 5} fontSize={8} textAnchor="middle" fill="#57606a">
              {Math.abs(t - Math.PI) < 1e-6 ? "π" : Math.abs(t + Math.PI) < 1e-6 ? "−π" : String(t).replace("-", "−")}
            </text>
          </g>
        ))}
        {ticks(yr[0], yr[1]).map((t) => (
          <g key={`y${t}`}>
            <line x1={pad.l} x2={W - pad.r} y1={py(t)} y2={py(t)} stroke="#e3e6ea" />
            <text x={pad.l - 3} y={py(t) + 3} fontSize={8} textAnchor="end" fill="#57606a">
              {String(t).replace("-", "−")}
            </text>
          </g>
        ))}
        <line x1={pad.l} x2={W - pad.r} y1={y0} y2={y0} stroke={INK} strokeWidth={1} />
        <line x1={x0} x2={x0} y1={pad.t} y2={H - pad.b} stroke={INK} strokeWidth={1} />
        <g clipPath={`url(#clip-${curves.join("").replace(/[^a-z0-9]/gi, "")})`}>
          {samples.map((pts, k) => {
            let d = "";
            let pen = false;
            for (const [xv, yv] of pts) {
              // Lift the pen over gaps and jumps off the chart (like tan x at 90°).
              if (!Number.isFinite(yv) || yv > yr[1] + (yr[1] - yr[0]) * 4 || yv < yr[0] - (yr[1] - yr[0]) * 4) {
                pen = false;
                continue;
              }
              d += `${pen ? "L" : "M"}${px(xv).toFixed(1)},${py(yv).toFixed(1)}`;
              pen = true;
            }
            return <path key={k} d={d} fill="none" stroke={COLORS[k % COLORS.length]} strokeWidth={1.8} />;
          })}
        </g>
      </svg>
      <div className="flex flex-wrap justify-center gap-x-3 text-[10.5px]">
        {curves.map((c, k) => (
          <span key={c} style={{ color: COLORS[k % COLORS.length] }}>
            ━ <Formula text={`y = ${pretty(c)}`} />
          </span>
        ))}
      </div>
      <Caption text={caption} />
    </figure>
  );
}

export function Timeline({ events, caption }: { events: { when: string; what: string }[]; caption?: string }) {
  return (
    <figure className="my-1">
      <ol className="relative ml-1 border-l-2 border-[#8c959f] pl-2.5">
        {events.map((e, i) => (
          <li key={i} className="relative py-[1px] leading-snug">
            <span className="absolute -left-[15px] top-[5px] h-2 w-2 rounded-full border border-[#1f2328] bg-[var(--sheet-accent)]" />
            <span className="mr-1.5 font-semibold tabular-nums text-[var(--sheet-accent-dark)]">{e.when}</span>
            <Rich text={e.what} />
          </li>
        ))}
      </ol>
      <Caption text={caption} />
    </figure>
  );
}

/** Breaks a label into lines of about `n` characters. */
function wrap(s: string, n: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur && (cur + " " + w).length > n) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function Cycle({ steps, caption }: { steps: string[]; caption?: string }) {
  const W = 260;
  const H = 190;
  const cx = W / 2;
  const cy = H / 2;
  const r = 66;
  // A point on the ring at a fraction of the way round. Rounded, because the
  // server's and the browser's trig can differ in the last digit, which would
  // make hydration complain.
  const ring = (turn: number) => {
    const a = -Math.PI / 2 + turn * Math.PI * 2;
    return [Math.round((cx + Math.cos(a) * r * 1.45) * 100) / 100, Math.round((cy + Math.sin(a) * r) * 100) / 100] as [number, number];
  };
  const at = (i: number) => ring(i / steps.length);
  return (
    <figure className="my-1">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={steps.join(" → ")}>
        <defs>
          <marker id="cyc-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#57606a" />
          </marker>
        </defs>
        <ellipse cx={cx} cy={cy} rx={r * 1.45} ry={r} fill="none" stroke="#d0d7de" strokeWidth={6} />
        {steps.map((_, i) => {
          // An arrow along the ring between each step and the next.
          const p0 = ring((i + 0.3) / steps.length);
          const p1 = ring((i + 0.7) / steps.length);
          return <path key={`a${i}`} d={`M${p0[0]},${p0[1]} A${r * 1.45},${r} 0 0 1 ${p1[0]},${p1[1]}`} fill="none" stroke="#57606a" strokeWidth={1.4} markerEnd="url(#cyc-arrow)" />;
        })}
        {steps.map((s, i) => {
          const [x, yv] = at(i);
          const lines = wrap(s, steps.length > 6 ? 12 : 15);
          const w = Math.min(96, Math.max(...lines.map((l) => l.length)) * 4.6 + 10);
          const h = lines.length * 10 + 6;
          return (
            <g key={i}>
              <rect x={x - w / 2} y={yv - h / 2} width={w} height={h} rx={4} fill="#fff" stroke="var(--sheet-accent-dark)" strokeWidth={1} />
              {lines.map((l, k) => (
                <text key={k} x={x} y={yv - h / 2 + 11 + k * 10} fontSize={8.6} textAnchor="middle" fill={INK}>
                  {l}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
      <Caption text={caption} />
    </figure>
  );
}

export function Flow({ steps, caption }: { steps: string[]; caption?: string }) {
  return (
    <figure className="my-1">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
        {steps.map((s, i) => (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && <span className="text-[#57606a]">→</span>}
            <span className="rounded border border-[var(--sheet-accent-dark)] bg-white px-1.5 py-[1px] leading-snug">
              <Rich text={s} />
            </span>
          </span>
        ))}
      </div>
      <Caption text={caption} />
    </figure>
  );
}

export function Layers({ bands, caption }: { bands: string[]; caption?: string }) {
  return (
    <figure className="my-1 overflow-hidden rounded border border-[#8c959f]">
      {bands.map((b, i) => (
        <div key={i} className="px-2 py-[2px] leading-snug" style={{ background: `color-mix(in srgb, var(--sheet-accent) ${12 + (i / Math.max(1, bands.length - 1)) * 45}%, white)` }}>
          <Rich text={b} />
        </div>
      ))}
      <Caption text={caption} />
    </figure>
  );
}

const WHITE = ["C", "D", "E", "F", "G", "A", "B"];
const BLACK: Record<string, number> = { "C#": 0, "D#": 1, "F#": 3, "G#": 4, "A#": 5 };
/** A note's name with sharps: D♭ → C#. */
function canon(n: string): string {
  const s = n.replace("♯", "#").replace("♭", "b");
  const flats: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#", Cb: "B", Fb: "E" };
  return flats[s] ?? s;
}

export function Keys({ notes, caption }: { notes: string[]; caption?: string }) {
  const marked = new Set(notes.map(canon));
  const kw = 26;
  const W = kw * 7;
  return (
    <figure className="my-1">
      <svg viewBox={`-1 -1 ${W + 2} 82`} className="mx-auto block w-[85%]" role="img" aria-label={`Piano keys: ${notes.join(" ")}`}>
        {WHITE.map((n, i) => (
          <g key={n}>
            <rect x={i * kw} y={0} width={kw} height={78} fill={marked.has(n) ? "color-mix(in srgb, var(--sheet-accent) 45%, white)" : "#fff"} stroke={INK} />
            <text x={i * kw + kw / 2} y={72} fontSize={9} textAnchor="middle" fill={INK} fontWeight={marked.has(n) ? 700 : 400}>
              {n}
            </text>
          </g>
        ))}
        {Object.entries(BLACK).map(([n, i]) => (
          <g key={n}>
            <rect x={(i + 1) * kw - 8} y={0} width={16} height={48} fill={marked.has(n) ? "var(--sheet-accent-dark)" : INK} stroke={INK} />
            {marked.has(n) && (
              <text x={(i + 1) * kw} y={42} fontSize={7} textAnchor="middle" fill="#fff">
                {n.replace("#", "♯")}
              </text>
            )}
          </g>
        ))}
      </svg>
      <Caption text={caption} />
    </figure>
  );
}

export function Bars({ bars, caption }: { bars: { label: string; value: number }[]; caption?: string }) {
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 1e-9);
  return (
    <figure className="my-1 space-y-[2px]">
      {bars.map((b, i) => (
        <div key={i} className="grid grid-cols-[38%_1fr] items-center gap-1.5 leading-tight">
          <span className="text-right">
            <Rich text={b.label} />
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 rounded-sm" style={{ width: `${(Math.abs(b.value) / max) * 78}%`, background: "var(--sheet-accent)" }} />
            <span className="tabular-nums text-[10.5px] text-[#57606a]">{b.value.toLocaleString("en")}</span>
          </span>
        </div>
      ))}
      <Caption text={caption} />
    </figure>
  );
}

export function Venn({ left, right, parts, caption }: { left: string; right: string; parts: [string, string, string]; caption?: string }) {
  const lines = (s: string, x: number, y: number, n = 11) =>
    wrap(s, n).map((l, k, all) => (
      <text key={k} x={x} y={y + (k - (all.length - 1) / 2) * 10} fontSize={8.6} textAnchor="middle" fill={INK}>
        {l}
      </text>
    ));
  return (
    <figure className="my-1">
      <svg viewBox="0 0 260 140" className="block w-full" role="img" aria-label={`${left} and ${right}`}>
        <circle cx={100} cy={74} r={56} fill="color-mix(in srgb, #2f6fd0 16%, transparent)" stroke="#2f6fd0" strokeWidth={1.5} />
        <circle cx={160} cy={74} r={56} fill="color-mix(in srgb, #d0483c 16%, transparent)" stroke="#d0483c" strokeWidth={1.5} />
        <text x={70} y={12} fontSize={10} fontWeight={700} textAnchor="middle" fill="#2f6fd0">
          {left}
        </text>
        <text x={190} y={12} fontSize={10} fontWeight={700} textAnchor="middle" fill="#d0483c">
          {right}
        </text>
        {lines(parts[0], 72, 76, 10)}
        {lines(parts[1], 130, 76, 8)}
        {lines(parts[2], 188, 76, 10)}
      </svg>
      <Caption text={caption} />
    </figure>
  );
}
