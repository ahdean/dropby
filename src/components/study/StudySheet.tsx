"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Item, Section, Sheet } from "@/lib/adventure/study-markup";
import { WisdomPic } from "@/components/adventure/WisdomPic";
import { Formula, Rich } from "./Formula";
import { Bars, Cycle, Flow, Keys, Layers, Plot, Timeline, Venn } from "./Diagrams";

/** The page's width (CSS pixels at 100%): four columns, like a landscape sheet of paper. */
const PAGE_W = 1280;
const MAX_ZOOM = 4;

export interface SheetMeta {
  title: string;
  emoji: string;
  blurb: string;
  topic: string;
  /** The sheet's colour, and a darker one for text. */
  accent: string;
  accentDark: string;
  /** The topic's three decks (each with its sheet), and which is this one. */
  levels: { href: string; name: string; here: boolean }[];
  questions: number;
  /** In place of "This sheet covers the N questions…" (for sheets that aren't a deck's). */
  about?: string;
  /** Wikipedia articles behind the deck's cards, and free courses. */
  articles: { name: string; url: string; site?: string }[];
  courses: { by: string; name: string; url: string }[];
  /** Back to the game. */
  back: string;
  /** The back link's words (Wisdom Cards' by default). */
  backLabel?: string;
}

/** Maths markup or symbols, which a table cell sets in the maths font. */
const MATHY = /[\^=√∫∑Σ∂≈≤≥±×÷]|_\{|[A-Za-z)]_\w|\/\/|\[\[/;

/** A table cell: the maths font for a formula, the sheet's own font for words. */
function Cell({ text }: { text: string }) {
  return <Formula text={text} className={MATHY.test(text) ? "" : "fx-plain"} />;
}

function ItemView({ item }: { item: Item }) {
  switch (item.kind) {
    case "formula":
      return (
        <div className="py-[2px] leading-snug">
          <Formula text={item.text} className="text-[14px] text-[#0b1f3a]" />
          {item.note && (
            <span className="ml-1.5 text-[11px] text-[#57606a]">
              <Rich text={item.note} />
            </span>
          )}
        </div>
      );
    case "term":
      return (
        <div className="py-[1px] leading-snug">
          <strong className="text-[var(--sheet-accent-dark)]">{item.term}</strong> <span className="text-[#57606a]">—</span> <Rich text={item.text} />
        </div>
      );
    case "bullet":
      return (
        <div className="flex gap-1 py-[1px] leading-snug">
          <span className="text-[var(--sheet-accent-dark)]">•</span>
          <span>
            <Rich text={item.text} />
          </span>
        </div>
      );
    case "tip":
      return (
        <div className="my-[2px] rounded border-l-[3px] border-[#c89212] bg-[#fff7dc] px-1.5 py-[1px] leading-snug">
          💡 <Rich text={item.text} />
        </div>
      );
    case "text":
      return (
        <p className="py-[1px] leading-snug">
          <Rich text={item.text} />
        </p>
      );
    case "table":
      return (
        <table className={`my-1 w-full border-collapse text-[11.5px] leading-tight ${item.rows[0].length >= 4 ? "study-wide" : ""}`}>
          <thead>
            <tr>
              {item.rows[0].map((c, i) => (
                <th key={i} className="border border-[#d0d7de] bg-[color-mix(in_srgb,var(--sheet-accent)_18%,white)] px-1 py-[2px] text-left font-semibold">
                  <Cell text={c} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {item.rows.slice(1).map((row, r) => (
              <tr key={r} className={r % 2 ? "bg-[#f6f8fa]" : ""}>
                {Array.from({ length: Math.max(row.length, item.rows[0].length) }, (_, i) => row[i] ?? "").map((c, i) => (
                  <td key={i} className="border border-[#d0d7de] px-1 py-[2px] align-top">
                    <Cell text={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    case "pic":
      return (
        <div className="study-pic my-1">
          <WisdomPic id={item.id} caption={item.caption} className="!max-w-[220px]" />
        </div>
      );
    case "plot":
      return <Plot curves={item.curves} x={item.x} y={item.y} caption={item.caption} />;
    case "timeline":
      return <Timeline events={item.events} caption={item.caption} />;
    case "cycle":
      return <Cycle steps={item.steps} caption={item.caption} />;
    case "flow":
      return <Flow steps={item.steps} caption={item.caption} />;
    case "layers":
      return <Layers bands={item.bands} caption={item.caption} />;
    case "keys":
      return <Keys notes={item.notes} caption={item.caption} />;
    case "bars":
      return <Bars bars={item.bars} caption={item.caption} />;
    case "venn":
      return <Venn left={item.left} right={item.right} parts={item.parts} caption={item.caption} />;
  }
}

function SectionBox({ section }: { section: Section }) {
  return (
    <section className="study-box mb-2.5 overflow-hidden rounded-md border-[1.5px] border-[var(--sheet-accent)] bg-white">
      <h2 className="bg-[var(--sheet-accent)] px-2 py-[3px] text-[12.5px] font-bold uppercase tracking-wide text-white">{section.title}</h2>
      <div className="px-2 py-1.5">
        {section.items.map((item, i) => (
          <ItemView key={i} item={item} />
        ))}
      </div>
    </section>
  );
}

interface View {
  s: number;
  x: number;
  y: number;
}

/**
 * A study sheet: one page, like a cheat sheet for a test, that you can zoom
 * into (pinch, the mouse wheel with Ctrl or ⌘ held, a double tap, or the
 * buttons) and move about (drag, or scroll). "Reading view" lays it out to
 * scroll on a phone instead; "Print" prints it on one landscape page.
 */
export function StudySheet({ sheet, meta }: { sheet: Sheet; meta: SheetMeta }) {
  const box = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View | null>(null);
  const viewRef = useRef<View | null>(null);
  const [reading, setReading] = useState(false);
  /** Whether the reader has zoomed or moved (if not, the page keeps fitting the window). */
  const touched = useRef(false);

  const apply = useCallback((v: View) => {
    viewRef.current = v;
    setView(v);
  }, []);

  /** Keeps some of the page on screen. */
  const clamp = useCallback((v: View): View => {
    const el = box.current;
    const pg = page.current;
    if (!el || !pg) return v;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    const w = PAGE_W * v.s;
    const h = pg.offsetHeight * v.s;
    const m = 24;
    const x = w + 2 * m <= vw ? (vw - w) / 2 : Math.min(m, Math.max(vw - w - m, v.x));
    const y = h + 2 * m <= vh ? m : Math.min(m, Math.max(vh - h - m, v.y));
    return { s: v.s, x, y };
  }, []);

  const fitWidth = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const s = Math.min(1, (el.clientWidth - 16) / PAGE_W);
    apply(clamp({ s, x: 0, y: 8 }));
  }, [apply, clamp]);

  const fitPage = useCallback(() => {
    const el = box.current;
    const pg = page.current;
    if (!el || !pg) return;
    const s = Math.min(1, (el.clientWidth - 16) / PAGE_W, (el.clientHeight - 16) / pg.offsetHeight);
    apply(clamp({ s, x: 0, y: 8 }));
  }, [apply, clamp]);

  // Fit the page to the window at first, and again when the window changes size (until the reader zooms).
  useEffect(() => {
    if (reading) return;
    fitWidth();
    const ro = new ResizeObserver(() => {
      if (!touched.current) fitWidth();
      else if (viewRef.current) apply(clamp(viewRef.current));
    });
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [reading, fitWidth, apply, clamp]);

  const zoomAt = useCallback(
    (factor: number, px: number, py: number) => {
      const v = viewRef.current;
      const el = box.current;
      if (!v || !el) return;
      const minS = Math.min(0.15, (el.clientWidth - 16) / PAGE_W);
      const s = Math.max(minS, Math.min(MAX_ZOOM, v.s * factor));
      touched.current = true;
      apply(clamp({ s, x: px - ((px - v.x) * s) / v.s, y: py - ((py - v.y) * s) / v.s }));
    },
    [apply, clamp],
  );

  // The wheel: with Ctrl or ⌘ (a pinch on a trackpad), zoom where the pointer is; otherwise move about.
  useEffect(() => {
    const el = box.current;
    if (!el || reading) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
      else {
        const v = viewRef.current;
        if (!v) return;
        touched.current = true;
        apply(clamp({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [reading, zoomAt, apply, clamp]);

  // Keys: + and − zoom, 0 fits the page.
  useEffect(() => {
    if (reading) return;
    const onKey = (e: KeyboardEvent) => {
      const el = box.current;
      if (!el || e.ctrlKey || e.metaKey) return;
      if (e.key === "+" || e.key === "=") zoomAt(1.25, el.clientWidth / 2, el.clientHeight / 2);
      else if (e.key === "-") zoomAt(0.8, el.clientWidth / 2, el.clientHeight / 2);
      else if (e.key === "0") fitWidth();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reading, zoomAt, fitWidth]);

  // Fingers and the mouse: drag to move, two fingers to zoom, a double tap to zoom in (or back out).
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ start: View; x: number; y: number; dist?: number; moved: boolean } | null>(null);
  const lastTap = useRef(0);
  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const v = viewRef.current;
    if (!v) return;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { start: v, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.hypot(a.x - b.x, a.y - b.y), moved: true };
    } else gesture.current = { start: v, x: p.x, y: p.y, moved: false };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) return;
    if (g.dist !== undefined && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const el = box.current!;
      const minS = Math.min(0.15, (el.clientWidth - 16) / PAGE_W);
      const s = Math.max(minS, Math.min(MAX_ZOOM, (g.start.s * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(1, g.dist)));
      touched.current = true;
      apply(clamp({ s, x: mid.x - ((g.x - g.start.x) * s) / g.start.s, y: mid.y - ((g.y - g.start.y) * s) / g.start.s }));
      return;
    }
    if (!g.moved && Math.hypot(p.x - g.x, p.y - g.y) < 5) return;
    if (!g.moved) {
      g.moved = true;
      // Only now hold on to the pointer, so taps on links still work.
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    touched.current = true;
    apply(clamp({ ...g.start, x: g.start.x + p.x - g.x, y: g.start.y + p.y - g.y }));
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 1 && g?.dist !== undefined) {
      // One finger left after a pinch: carry on moving from here.
      const [rest] = [...pointers.current.values()];
      if (viewRef.current) gesture.current = { start: viewRef.current, x: rest.x, y: rest.y, moved: true };
      return;
    }
    if (pointers.current.size === 0) {
      gesture.current = null;
      if (g && !g.moved) {
        const now = e.timeStamp;
        if (now - lastTap.current < 320) {
          lastTap.current = 0;
          const el = box.current!;
          const fit = Math.min(1, (el.clientWidth - 16) / PAGE_W);
          const p = local(e);
          if ((viewRef.current?.s ?? 1) > fit * 1.6) fitWidth();
          else zoomAt(2.2, p.x, p.y);
        } else lastTap.current = now;
      }
    }
  };

  const style = { "--sheet-accent": meta.accent, "--sheet-accent-dark": meta.accentDark } as React.CSSProperties;
  const zoomBtn = "grid h-8 min-w-8 place-items-center rounded border border-[#8c959f] bg-white px-2 text-[15px] text-[#1f2328] hover:bg-[#f3f4f6]";

  const content = (
    <>
      <header className="mb-2.5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b-[3px] border-[var(--sheet-accent)] pb-1.5">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sheet-accent-dark)]">Study sheet · {meta.topic}</div>
          <h1 className="text-[26px] font-bold leading-tight text-[#0b1f3a]">
            {meta.emoji} {meta.title}
          </h1>
          <p className="text-[13.5px] text-[#424a53]">{sheet.intro ?? meta.blurb}</p>
        </div>
        <nav className="flex flex-wrap gap-1 text-[12px]" aria-label="The topic's other sheets">
          {meta.levels.map((l) => (
            <a key={l.href} href={l.href} aria-current={l.here ? "page" : undefined} className={`whitespace-nowrap rounded border px-2 py-0.5 ${l.here ? "border-[var(--sheet-accent)] bg-[var(--sheet-accent)] text-white" : "border-[#d0d7de] text-[#424a53] hover:bg-[#f3f4f6]"}`}>
              {l.name}
            </a>
          ))}
        </nav>
      </header>
      <div className="study-columns">
        {sheet.sections.map((s, i) => (
          <SectionBox key={i} section={s} />
        ))}
        <section className="study-box mb-2.5 rounded-md border border-dashed border-[#8c959f] bg-[#f6f8fa] px-2 py-1.5 text-[11.5px] leading-snug">
          <h2 className="mb-0.5 text-[12px] font-bold uppercase tracking-wide text-[#424a53]">Sources and further reading</h2>
          <p className="text-[#57606a]">
            {meta.about ?? `This sheet covers the ${meta.questions} questions in ${meta.title}, and more besides.`}
            {meta.articles.length + meta.courses.length > 0 && " Read further:"}
          </p>
          <ul className="mt-0.5">
            {meta.articles.map((a) => (
              <li key={a.url}>
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-[#0969da] underline">
                  {a.name}
                </a>
                <span className="text-[#8c959f]"> · {a.site ?? "Wikipedia"}</span>
              </li>
            ))}
            {meta.courses.map((c) => (
              <li key={c.url}>
                🎓{" "}
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-[#0969da] underline">
                  {c.by}: {c.name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );

  return (
    <div className="study fixed inset-0 flex flex-col bg-[#dfe3e8] text-[12.5px] text-[#1f2328]" style={style}>
      <div className="study-toolbar flex flex-wrap items-center gap-1.5 border-b border-[#c5cbd3] bg-[#f6f8fa] px-2 py-1.5">
        <a href={meta.back} className="rounded px-1.5 py-1 text-[14px] text-[#0969da] hover:bg-white">
          ← {meta.backLabel ?? "Wisdom Cards"}
        </a>
        <span className="mr-auto truncate text-[14px] font-semibold">
          {meta.emoji} {meta.title}
        </span>
        {!reading && (
          <>
            <button type="button" className={zoomBtn} onClick={() => box.current && zoomAt(0.8, box.current.clientWidth / 2, box.current.clientHeight / 2)} aria-label="Zoom out">
              −
            </button>
            <span className="w-11 text-center text-[13px] tabular-nums text-[#57606a]">{view ? Math.round(view.s * 100) : 100}%</span>
            <button type="button" className={zoomBtn} onClick={() => box.current && zoomAt(1.25, box.current.clientWidth / 2, box.current.clientHeight / 2)} aria-label="Zoom in">
              +
            </button>
            <button
              type="button"
              className={zoomBtn}
              onClick={() => {
                touched.current = false;
                fitWidth();
              }}
              title="Fit the width"
            >
              ↔ Fit
            </button>
            <button
              type="button"
              className={zoomBtn}
              onClick={() => {
                touched.current = true;
                fitPage();
              }}
              title="See the whole page"
            >
              ⤢ Page
            </button>
          </>
        )}
        <button type="button" className={zoomBtn} onClick={() => setReading((r) => !r)} aria-pressed={reading} title={reading ? "Back to the page you can zoom" : "Lay it out to scroll, at a size to read"}>
          {reading ? "🔍 Zoom view" : "📖 Reading view"}
        </button>
        <button type="button" className={zoomBtn} onClick={() => window.print()} title="Print it on one page">
          🖨 Print
        </button>
      </div>
      {reading ? (
        <div className="study-viewport study-reading flex-1 overflow-y-auto px-3 py-3">
          <div className="study-page mx-auto max-w-[1280px] rounded bg-[#fffef9] p-4 shadow">{content}</div>
        </div>
      ) : (
        <div ref={box} className="study-viewport relative flex-1 cursor-grab overflow-hidden active:cursor-grabbing" style={{ touchAction: "none" }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div
            ref={page}
            className="study-page study-fixed absolute left-0 top-0 origin-top-left rounded bg-[#fffef9] p-5 shadow-lg"
            style={{ width: PAGE_W, transform: view ? `translate(${view.x}px, ${view.y}px) scale(${view.s})` : undefined, visibility: view ? "visible" : "hidden" }}
          >
            {content}
          </div>
          <p className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded bg-white/85 px-2 py-0.5 text-[12px] text-[#57606a]">Drag to move · pinch, Ctrl + scroll or double-tap to zoom</p>
        </div>
      )}
    </div>
  );
}
