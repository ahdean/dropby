"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { COLORS, MAX_STYLES, STYLE_COST, STYLE_SIZE, STYLE_STARTS, type CustomStyle } from "@/lib/adventure/home";
import type { Action, AdventureState } from "@/lib/adventure/state";
import { describeCost, shortfall } from "@/lib/adventure/village";

/** The 24 colours to choose from. */
export function ColourPicker({ label, value, onPick }: { label: string; value: number; onPick: (i: number) => void }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-1">
        {COLORS.map((c, i) => (
          <button
            key={c.name}
            type="button"
            title={c.name}
            aria-label={c.name}
            aria-pressed={value === i}
            onClick={() => onPick(i)}
            className={`h-7 w-7 border-2 ${value === i ? "border-locked outline outline-2 outline-white" : "border-black"}`}
            style={{ background: c.hex }}
          />
        ))}
      </div>
    </div>
  );
}

const hexOf = (colors: readonly number[], cell: string) => COLORS[colors[Number(cell)]]?.hex ?? COLORS[0].hex;

/** A pattern as a little picture, repeated `repeat` times each way. */
export function PatternSwatch({ colors, cells, size = 36, repeat = 2 }: { colors: readonly number[]; cells: string; size?: number; repeat?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${STYLE_SIZE * repeat} ${STYLE_SIZE * repeat}`} shapeRendering="crispEdges" className="block border border-black/40" aria-hidden="true">
      <defs>
        <pattern id={`p${id}`} width={STYLE_SIZE} height={STYLE_SIZE} patternUnits="userSpaceOnUse">
          {[...cells].map((c, i) => (
            <rect key={i} x={i % STYLE_SIZE} y={Math.floor(i / STYLE_SIZE)} width={1} height={1} fill={hexOf(colors, c)} />
          ))}
        </pattern>
      </defs>
      <rect width={STYLE_SIZE * repeat} height={STYLE_SIZE * repeat} fill={`url(#p${id})`} />
    </svg>
  );
}

/** The village's own patterns of one kind, to choose from, and a way to the workbench. */
export function OwnPatterns({ state, kind, chosen, onChoose, onDesign }: { state: AdventureState; kind: "wall" | "floor"; chosen: number | null; onChoose: (slot: number | null) => void; onDesign: (slot: number | null) => void }) {
  const list = state.village.styles.map((p, slot) => ({ p, slot })).filter(({ p }) => p.kind === kind);
  return (
    <div className="space-y-1">
      <div className="label">Your own {kind === "wall" ? "wallpapers" : "floors"} (from the workbench)</div>
      <div className="flex flex-wrap gap-1">
        {list.map(({ p, slot }) => (
          <button
            key={slot}
            type="button"
            title={p.name}
            aria-pressed={chosen === slot}
            onClick={() => onChoose(chosen === slot ? null : slot)}
            className={`flex w-[68px] flex-col items-center border-2 p-1 ${chosen === slot ? "border-locked" : "border-black"}`}
          >
            <PatternSwatch colors={p.colors} cells={p.cells} />
            <span className="w-full truncate text-[12px] leading-tight text-ink">{p.name}</span>
          </button>
        ))}
        <button type="button" onClick={() => onDesign(null)} className="flex w-[68px] flex-col items-center justify-center border-2 border-dashed border-black p-1 text-[12px] leading-tight text-ink">
          <span className="text-[22px]" aria-hidden="true">
            🛠️
          </span>
          Make one
        </button>
      </div>
      {chosen !== null && state.village.styles[chosen]?.kind === kind && (
        <button type="button" className="text-[15px] text-join-lo underline" onClick={() => onDesign(chosen)}>
          ✏️ Change “{state.village.styles[chosen].name}” at the workbench
        </button>
      )}
    </div>
  );
}

/** Is there a workbench anywhere in the village (patterns are made at one)? */
export const hasWorkbench = (state: AdventureState) => Object.values(state.village.lots).some((l) => l.items.some((p) => p.item === "workbench"));

/**
 * The workbench: design a wall or floor pattern, 8 × 8 dots in three
 * colours. Start from a pattern (stripes, checks, herringbone…), pick the
 * colours, then tap or drag over the dots to paint them; the preview shows
 * it repeating as it will on a wall or floor. Patterns are kept for the
 * whole village, so they can go in any building.
 */
export function Workbench({
  state,
  kind,
  slot,
  onAct,
  busy,
  onClose,
  onSaved,
}: {
  state: AdventureState;
  kind: "wall" | "floor";
  /** The pattern to change, or null for a new one. */
  slot: number | null;
  onAct: (action: Action) => Promise<string | null>;
  busy: boolean;
  onClose: () => void;
  /** The pattern's place in the village's list, once saved. */
  onSaved: (slot: number) => void;
}) {
  const existing: CustomStyle | null = slot !== null ? (state.village.styles[slot] ?? null) : null;
  const count = state.village.styles.filter((p) => p.kind === kind).length;
  const [name, setName] = useState(existing?.name ?? `My ${kind === "wall" ? "wallpaper" : "floor"} ${count + 1}`);
  const [colors, setColors] = useState<[number, number, number]>(existing?.colors ?? (kind === "wall" ? [0, 11, 1] : [16, 17, 2]));
  const [cells, setCells] = useState(existing?.cells ?? STYLE_STARTS[kind === "wall" ? 1 : 4].cells);
  const [pen, setPen] = useState<0 | 1 | 2>(1);
  const [painting, setPainting] = useState(false);
  const bench = hasWorkbench(state);
  const full = !existing && state.village.styles.length >= MAX_STYLES;
  const short = existing ? null : shortfall(STYLE_COST, state.village, state.coins);

  const paint = (i: number) => setCells((c) => (c[i] === String(pen) ? c : c.slice(0, i) + pen + c.slice(i + 1)));
  const save = async () => {
    const at = slot ?? state.village.styles.length;
    const err = await onAct({ type: "style", style: { kind, name, colors, cells }, ...(slot !== null ? { slot } : {}) });
    if (!err) onSaved(at);
  };

  return (
    <section className="slot space-y-3 px-3 py-3" aria-label="Workbench">
      <div className="flex items-center gap-2">
        <span className="text-[22px]" aria-hidden="true">
          🛠️
        </span>
        <div className="text-ink">
          The workbench: {existing ? `change “${existing.name}”` : `a new ${kind === "wall" ? "wallpaper" : "floor"}`}
        </div>
        <Button size="sm" variant="dark" onClick={onClose} className="ml-auto">
          Close
        </Button>
      </div>
      {!bench && <p className="text-[15px] text-[#c0392b]">Patterns are made at a workbench: put one in any building first (Things → Exercise).</p>}

      <div>
        <div className="label">Start from</div>
        <div className="flex flex-wrap gap-1">
          {STYLE_STARTS.map((st) => (
            <button key={st.name} type="button" title={st.name} onClick={() => setCells(st.cells)} className="flex w-[60px] flex-col items-center border-2 border-black p-1">
              <PatternSwatch colors={colors} cells={st.cells} size={30} />
              <span className="text-[11px] leading-tight text-ink">{st.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-4">
        {/* The dots: tap or drag to paint with the chosen colour. */}
        <div
          className="grid touch-none select-none border-2 border-black"
          style={{ gridTemplateColumns: `repeat(${STYLE_SIZE}, 28px)` }}
          onPointerUp={() => setPainting(false)}
          onPointerLeave={() => setPainting(false)}
          role="grid"
          aria-label="The pattern's dots"
        >
          {[...cells].map((c, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Dot ${(i % STYLE_SIZE) + 1}, ${Math.floor(i / STYLE_SIZE) + 1}: colour ${Number(c) + 1}`}
              onPointerDown={(e) => {
                // Let the drag reach the other dots (a touch would otherwise stay with this one).
                if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                setPainting(true);
                paint(i);
              }}
              onPointerEnter={() => painting && paint(i)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && paint(i)}
              className="h-7 w-7 border border-black/15"
              style={{ background: hexOf(colors, c) }}
            />
          ))}
        </div>
        <div className="space-y-2">
          <div className="label">How it repeats</div>
          <PatternSwatch colors={colors} cells={cells} size={128} repeat={3} />
        </div>
      </div>

      <div className="space-y-2">
        <div className="label">Paint with</div>
        <div className="flex gap-2">
          {colors.map((c, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={pen === i}
              onClick={() => setPen(i as 0 | 1 | 2)}
              className={`flex items-center gap-1.5 border-2 px-2 py-1 text-[14px] text-ink ${pen === i ? "border-locked bg-[var(--fill-locked)]" : "border-black"}`}
            >
              <span className="block h-5 w-5 border border-black" style={{ background: COLORS[c].hex }} aria-hidden="true" />
              Colour {i + 1}
            </button>
          ))}
        </div>
        <ColourPicker label={`Colour ${pen + 1}`} value={colors[pen]} onPick={(v) => setColors((cs) => cs.map((x, i) => (i === pen ? v : x)) as [number, number, number])} />
      </div>

      <label className="block">
        <span className="label">Name</span>
        <input value={name} maxLength={24} onChange={(e) => setName(e.target.value)} className="field mt-1 w-full max-w-xs" />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="join" onClick={save} disabled={busy || !bench || full || !name.trim() || Boolean(short)}>
          {existing ? "Save changes" : `Make it (${describeCost(STYLE_COST)})`}
        </Button>
        <span className="text-[15px] text-ink-faint">
          {full ? `The village keeps ${MAX_STYLES} patterns at most: change one instead.` : short ? `Short of ${short}.` : existing ? "Every wall or floor with this pattern changes too." : "Kept for the whole village, for any building."}
        </span>
      </div>
    </section>
  );
}
