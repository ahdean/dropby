/**
 * Study sheets for the Wisdom Cards: one page for each deck (each set of
 * questions), with the formulas, terms, dates, tables and pictures that
 * help to learn it, like a cheat sheet for a test. They're shown at
 * /study/<deck> (components/study/StudySheet.tsx), linked from a card once
 * it's answered, beside the Wikipedia and course links.
 *
 * Each sheet is written in a little markup (in lib/adventure/study-sheets/,
 * a file a topic, each sheet a String.raw template so backslashes stay), one
 * item a line:
 *
 *   ## Title                 a new box, with a heading
 *   f: formula | note        a formula (formula markup below), with a note
 *   t: term :: what it is    a term and what it means
 *   - text                   a point
 *   > text                   a tip: a way to remember, or a trap to avoid
 *   | a | b | c              a table row (rows together make a table; the first is its header;
 *                            cells are split at " | ", so |x| in a cell is fine)
 *   pic: id | caption        one of the cards' pictures (wisdom-pics.ts)
 *   plot: f; g [x0,x1] [y0,y1] | caption   curves of y against x (plot expressions below)
 *   line: 1453 label; 1492 label | caption a timeline (the first word of each is its date)
 *   cycle: a → b → c | caption             steps round a circle
 *   flow: a → b → c | caption              steps one after another
 *   layers: a; b; c | caption              bands, top to bottom
 *   keys: C E G | caption                  a piano octave with those keys marked
 *   bars: label 12; label 30 | caption     a bar chart (the last word of each is its number)
 *   venn: A; B; A only; both; B only | caption
 *   anything else            a line of text
 *
 * In text, ⟦…⟧ is a formula and **…** is bold. In a formula: x^2, x^{n+1},
 * a_1, a_{ij}, {a // b} (a fraction), √{…} (a root over all of …),
 * [[a, b; c, d]] (a matrix), and \{ \} for braces; anything else is as
 * written (use Unicode: π, ∫, Σ, ≤, →…).
 *
 * A sheet's first line may start with "# ": a line under its title.
 */
import { PIC_IDS, type PicId } from "./wisdom-pics";
import type { DeckId } from "./wisdom";

export type Item =
  | { kind: "formula"; text: string; note?: string }
  | { kind: "term"; term: string; text: string }
  | { kind: "bullet"; text: string }
  | { kind: "tip"; text: string }
  | { kind: "text"; text: string }
  | { kind: "table"; rows: string[][] }
  | { kind: "pic"; id: PicId; caption?: string }
  | { kind: "plot"; curves: string[]; x: [number, number]; y?: [number, number]; caption?: string }
  | { kind: "timeline"; events: { when: string; what: string }[]; caption?: string }
  | { kind: "cycle"; steps: string[]; caption?: string }
  | { kind: "flow"; steps: string[]; caption?: string }
  | { kind: "layers"; bands: string[]; caption?: string }
  | { kind: "keys"; notes: string[]; caption?: string }
  | { kind: "bars"; bars: { label: string; value: number }[]; caption?: string }
  | { kind: "venn"; left: string; right: string; parts: [string, string, string]; caption?: string };

export interface Section {
  title: string;
  items: Item[];
}

export interface Sheet {
  /** The deck it's for (or a Health tab sheet's id). */
  deck: DeckId | string;
  /** A line under the title. */
  intro?: string;
  sections: Section[];
}

/** A line and what follows its last " | " (a caption or a note). */
function split(rest: string): [string, string | undefined] {
  const at = rest.lastIndexOf(" | ");
  return at < 0 ? [rest.trim(), undefined] : [rest.slice(0, at).trim(), rest.slice(at + 3).trim()];
}

const list = (s: string, by: RegExp) =>
  s
    .split(by)
    .map((x) => x.trim())
    .filter(Boolean);

/** Reads a sheet's markup; says what's wrong (with the line) when it can't. */
export function parseSheet(deck: DeckId | string, source: string): Sheet {
  const sheet: Sheet = { deck, sections: [] };
  let section: Section | null = null;
  const lines = source.split("\n");
  lines.forEach((raw, n) => {
    const line = raw.trim();
    if (!line) return;
    const fail = (why: string): never => {
      throw new Error(`${deck} line ${n + 1}: ${why}: ${line}`);
    };
    if (line.startsWith("# ")) {
      if (sheet.sections.length || section) fail("the intro goes first");
      sheet.intro = line.slice(2).trim();
      return;
    }
    if (line.startsWith("## ")) {
      section = { title: line.slice(3).trim(), items: [] };
      sheet.sections.push(section);
      return;
    }
    if (!section) return fail("a line before the first ## heading");
    const items: Item[] = section.items;
    const put = (item: Item) => items.push(item);
    const m = /^([a-z]+):\s(.*)$/.exec(line);
    const tag = m?.[1];
    const rest = m?.[2] ?? "";
    if (line.startsWith("- ")) return put({ kind: "bullet", text: line.slice(2).trim() });
    if (line.startsWith("> ")) return put({ kind: "tip", text: line.slice(2).trim() });
    if (line.startsWith("|")) {
      // Cells are split at a | with spaces round it (so |x| inside a cell stays whole); a cell may be empty, and a | at the end is optional.
      const parts = ` ${line} `.split(/(?<=\s)\|(?=\s)/).map((c) => c.trim());
      const cells = parts.slice(1, parts.length > 2 && parts[parts.length - 1] === "" && line.endsWith("|") ? -1 : undefined);
      if (!cells.some(Boolean)) fail("an empty table row");
      const last = items[items.length - 1];
      if (last?.kind === "table") last.rows.push(cells);
      else put({ kind: "table", rows: [cells] });
      return;
    }
    switch (tag) {
      case "f": {
        const [text, note] = split(rest);
        return put({ kind: "formula", text, note });
      }
      case "t": {
        const at = rest.indexOf(" :: ");
        if (at < 0) fail("a term needs ' :: '");
        return put({ kind: "term", term: rest.slice(0, at).trim(), text: rest.slice(at + 4).trim() });
      }
      case "pic": {
        const [id, caption] = split(rest);
        if (!(PIC_IDS as readonly string[]).includes(id)) fail(`no picture "${id}"`);
        return put({ kind: "pic", id: id as PicId, caption });
      }
      case "plot": {
        const [body, caption] = split(rest);
        const ranges = [...body.matchAll(/\[\s*(-?[\d.]+(?:pi)?)\s*,\s*(-?[\d.]+(?:pi)?)\s*\]/g)].map((r) => [num(r[1]), num(r[2])] as [number, number]);
        const curves = list(body.replace(/\[[^\]]*\]/g, ""), /;/);
        if (!curves.length) fail("a plot needs a curve");
        for (const c of curves) {
          try {
            compile(c);
          } catch (e) {
            fail(`can't read the curve "${c}" (${(e as Error).message})`);
          }
        }
        return put({ kind: "plot", curves, x: ranges[0] ?? [-5, 5], y: ranges[1], caption });
      }
      case "line": {
        const [body, caption] = split(rest);
        const events = list(body, /;/).map((e) => {
          const sp = e.indexOf(" ");
          if (sp < 0) fail(`a date and what happened: "${e}"`);
          return { when: e.slice(0, sp).replace(/_/g, " "), what: e.slice(sp + 1).trim() };
        });
        return put({ kind: "timeline", events, caption });
      }
      case "cycle":
      case "flow": {
        const [body, caption] = split(rest);
        const steps = list(body, /→/);
        if (steps.length < 2) fail("at least two steps, with →");
        return put({ kind: tag, steps, caption });
      }
      case "layers": {
        const [body, caption] = split(rest);
        return put({ kind: "layers", bands: list(body, /;/), caption });
      }
      case "keys": {
        const [body, caption] = split(rest);
        const notes = list(body, /\s+/);
        for (const nt of notes) if (!/^[A-G][#♯b♭]?$/.test(nt)) fail(`not a note: ${nt}`);
        return put({ kind: "keys", notes, caption });
      }
      case "bars": {
        const [body, caption] = split(rest);
        const bars = list(body, /;/).map((b) => {
          const sp = b.lastIndexOf(" ");
          const value = Number(b.slice(sp + 1).replace(/,/g, ""));
          if (sp < 0 || !Number.isFinite(value)) fail(`a label and a number: "${b}"`);
          return { label: b.slice(0, sp).trim(), value };
        });
        return put({ kind: "bars", bars, caption });
      }
      case "venn": {
        const [body, caption] = split(rest);
        const parts = list(body, /;/);
        if (parts.length !== 5) fail("a Venn needs five parts: A; B; A only; both; B only");
        return put({ kind: "venn", left: parts[0], right: parts[1], parts: [parts[2], parts[3], parts[4]], caption });
      }
      default:
        return put({ kind: "text", text: line });
    }
  });
  return sheet;
}

const num = (s: string) => (s.endsWith("pi") ? Number(s.slice(0, -2) || 1) * Math.PI : Number(s));

// --- Plot expressions: x, numbers, + − * / ^, brackets, and a few functions -------------------------

const FUNCS: Record<string, (v: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  sqrt: Math.sqrt,
  abs: Math.abs,
  floor: Math.floor,
  /** The logistic curve. */
  sig: (v) => 1 / (1 + Math.exp(-v)),
  relu: (v) => Math.max(0, v),
  tanh: Math.tanh,
  cosh: Math.cosh,
  sinh: Math.sinh,
  /** The standard normal curve. */
  npdf: (v) => Math.exp((-v * v) / 2) / Math.sqrt(2 * Math.PI),
  /** A step: 0 below 0, 1 from 0. */
  step: (v) => (v >= 0 ? 1 : 0),
};

type Fn = (x: number) => number;

/** Turns an expression in x (like "2x^2 - 3sin(x)") into a function. */
export function compile(src: string): Fn {
  const text = src.replace(/−/g, "-").replace(/·|×/g, "*").replace(/π/g, "pi");
  const tokens = text.match(/\d*\.?\d+|[a-z]+|[-+*/^()]/gi);
  if (!tokens || tokens.join("") !== text.replace(/\s+/g, "")) throw new Error("unexpected characters");
  // Multiplication without a sign: 2x, 3(x+1), (x+1)(x−1), x sin(x).
  const t: string[] = [];
  tokens.forEach((tok, i) => {
    const prev = tokens[i - 1];
    const ends = prev !== undefined && (/^[\d.]+$/.test(prev) || prev === ")" || /^[a-z]+$/i.test(prev) && !(prev in FUNCS));
    const starts = /^[\d.]+$/.test(tok) || tok === "(" || /^[a-z]+$/i.test(tok);
    if (ends && starts) t.push("*");
    t.push(tok);
  });
  let i = 0;
  const peek = () => t[i];
  const take = () => t[i++];
  function expr(): Fn {
    let left = term();
    while (peek() === "+" || peek() === "-") {
      const op = take();
      const a = left;
      const b = term();
      left = op === "+" ? (x) => a(x) + b(x) : (x) => a(x) - b(x);
    }
    return left;
  }
  function term(): Fn {
    let left = unary();
    while (peek() === "*" || peek() === "/") {
      const op = take();
      const a = left;
      const b = unary();
      left = op === "*" ? (x) => a(x) * b(x) : (x) => a(x) / b(x);
    }
    return left;
  }
  function unary(): Fn {
    if (peek() === "-") {
      take();
      const a = unary();
      return (x) => -a(x);
    }
    if (peek() === "+") take();
    return power();
  }
  function power(): Fn {
    const base = atom();
    if (peek() === "^") {
      take();
      const e = unary();
      return (x) => Math.pow(base(x), e(x));
    }
    return base;
  }
  function atom(): Fn {
    const tok = take();
    if (tok === undefined) throw new Error("ends too soon");
    if (tok === "(") {
      const e = expr();
      if (take() !== ")") throw new Error("a bracket isn't closed");
      return e;
    }
    if (/^[\d.]+$/.test(tok)) {
      const v = Number(tok);
      return () => v;
    }
    if (tok === "x") return (x) => x;
    if (tok === "pi") return () => Math.PI;
    if (tok === "e") return () => Math.E;
    const f = FUNCS[tok];
    if (f) {
      const arg = atom();
      return (x) => f(arg(x));
    }
    throw new Error(`what's "${tok}"?`);
  }
  const fn = expr();
  if (i < t.length) throw new Error(`unexpected "${t[i]}"`);
  return fn;
}

/** Where a deck's study sheet is. */
export const studyUrl = (deck: DeckId) => `/study/${deck}`;
