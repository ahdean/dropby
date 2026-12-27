"use client";

import { useEffect, useMemo, useState } from "react";
import { Axis, Choice, EvidenceRows, MarkKey, SIDE_COLOUR, Waiting, link, pos, triangle, useData } from "./bits";
import { CurveChart, CurveNotes } from "./DoseCurves";
import { TraitGaps } from "./WhyHard";
import {
  CONTRASTS,
  DESIGNS,
  EXPOSURES,
  FOODS,
  OUTCOMES,
  TRIAL_KINDS,
  eValue,
  eValueLimit,
  loadEvidence,
  loadFood,
  lower,
  num,
  pubmed,
  rowKey,
  rowName,
  side,
  type Effect,
  type Food,
  type FoodFile,
  type Row,
  type TrialResult,
} from "@/lib/health/nutrition";

/** B and the deep dive: one food, its checked results as a label, then every study PubMed has on it. */
export function FoodPage({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  const food = FOODS.find((f) => f.id === id) ?? FOODS[0];
  const groups = [...new Set(FOODS.map((f) => f.group))];
  return (
    <div className="space-y-4">
      <label className="flex flex-wrap items-center gap-2 text-[15px] text-ink">
        Food or diet
        <select value={food.id} onChange={(e) => onPick(e.target.value)} className="min-w-0 border-2 border-black bg-panel px-1 py-1 text-[16px] text-ink">
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {FOODS.filter((f) => f.group === g).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.emoji} {f.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div>
        <h4 className="text-[19px] text-ink">
          {food.emoji} {food.label}
        </h4>
        <p className="text-[15px] text-ink-dim">
          <span className="text-ink">In short (our reading):</span> {food.reading}
        </p>
      </div>
      <Label key={food.id} food={food} />
      <DeepDive key={`dive-${food.id}`} food={food} />
    </div>
  );
}

/** The checked results, laid out like the label on a packet. */
function Label({ food }: { food: Food }) {
  const ev = useData(loadEvidence);
  if (!ev) return <Waiting data={ev} />;
  const several = food.exps.length > 1;
  const mine = ev.rows.filter((r) => food.exps.includes(r.exp) && !r.swap);
  const ratios = mine.filter((r) => r.m !== "MD");
  const cohorts = ratios.filter((r) => r.design === "cohorts" && !r.alternate);
  const parts: [string, Row[]][] = [
    [`${DESIGNS.cohorts.icon} Cohorts: disease in people who have more of it`, cohorts],
    ["🔭 Other reviews of the same questions", ratios.filter((r) => r.design === "cohorts" && r.alternate)],
    [`${DESIGNS.genetic.icon} Genes that change how much people have`, ratios.filter((r) => r.design === "genetic")],
    ["🧪 Trials that counted disease", ratios.filter((r) => r.design === "trial" || r.design === "trials")],
  ];
  const measures = mine.filter((r) => r.m === "MD");
  const swaps = ev.rows.filter((r) => r.swap && (food.exps.includes(r.swap[0]) || food.exps.includes(r.swap[1])));
  const curves = ev.curves.filter((c) => food.exps.includes(c.exp));
  const label = (r: Row) => (several ? `${EXPOSURES[r.exp]}: ${lower(OUTCOMES[r.out])}` : OUTCOMES[r.out]);
  return (
    <div className="space-y-4">
      <section className="border-2 border-black bg-panel p-2">
        <h4 className="border-b-8 border-[var(--color-ink)] pb-1 text-[20px] text-ink">Evidence facts</h4>
        <p className="py-1 text-[13px] text-ink-dim">Each number is exactly as its paper printed it, and was checked against the paper. Tap one for who was studied, how, and what could bias it.</p>
        {parts
          .filter(([, l]) => l.length)
          .map(([name, l]) => (
            <div key={name} className="border-t-2 border-black py-1">
              <h5 className="px-1 text-[14px] text-ink-dim">{name}</h5>
              <EvidenceRows rows={l} ev={ev} label={label} />
            </div>
          ))}
        {ratios.length > 0 && <Axis />}
        {ratios.length > 0 && <MarkKey designs={ratios.map((r) => r.design)} />}
        {measures.length > 0 && (
          <div className="border-t-2 border-black py-1">
            <h5 className="px-1 text-[14px] text-ink-dim">🧪 Trials that measured weight, cholesterol, blood pressure or the like</h5>
            <EvidenceRows rows={measures} ev={ev} label={label} />
          </div>
        )}
        {!ratios.some((r) => r.design === "trial" || r.design === "trials") && <p className="px-1 text-[13px] text-ink-faint">We found no pooled or major trial of this that counted disease.</p>}
      </section>

      {curves.length > 0 && (
        <section className="space-y-2">
          <h4 className="text-[16px] text-ink">How much of it?</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {curves.map((c) => (
              <CurveChart key={c.name + c.out} curve={c} title={`${c.name} and ${lower(OUTCOMES[c.out])}`} />
            ))}
          </div>
          <CurveNotes />
        </section>
      )}

      {swaps.length > 0 && (
        <section className="space-y-1">
          <h4 className="text-[16px] text-ink">Compared with what?</h4>
          <p className="text-[14px] text-ink-dim">One serving a day of the second food in place of the first (worked out from cohorts by a model, not watched).</p>
          <EvidenceRows rows={swaps} ev={ev} label={(r) => `${rowName(r)}: ${lower(OUTCOMES[r.out])}`} />
        </section>
      )}

      {cohorts.length > 0 && <Explain rows={cohorts} label={label} />}

      {food.eaters && (
        <section className="space-y-1">
          <h4 className="text-[16px] text-ink">Who eats it</h4>
          <TraitGaps group={food.eaters} />
        </section>
      )}
    </div>
  );
}

/** E-values: how strong a left-out habit would have to be to explain each cohort link away. */
function Explain({ rows, label }: { rows: Row[]; label: (r: Row) => string }) {
  return (
    <section className="space-y-1">
      <h4 className="text-[16px] text-ink">Could something else explain it?</h4>
      <p className="text-[14px] text-ink-dim">
        🧮 Worked out here (E-values): a habit the studies missed would need to be linked with both the food and the disease by at least this risk ratio to explain the link away. For scale, smoking multiplies the risk of dying by 2.8. The nearer to 1, the easier it is
        to explain away.
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4 px-1 text-[14px] tabular-nums">
        <span />
        <span className="text-right text-[12px] text-ink-faint">the estimate</span>
        <span className="text-right text-[12px] text-ink-faint">its interval</span>
        {rows.map((r) => (
          <div key={rowKey(r)} className="contents">
            <span className="min-w-0 text-ink-dim">
              {label(r)} <span className="text-[12px] text-ink-faint">{r.per}</span>
            </span>
            <span className="text-right text-ink">{eValue(num(r.v)).toFixed(2)}</span>
            <span className="text-right text-ink-dim">{side(r) === "unclear" ? "1, already unclear" : eValueLimit(num(r.lo), num(r.hi)).toFixed(2)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

type Kind = "reviews" | "cohorts" | "trials" | "genes";
interface Item {
  id: number;
  who: string;
  year: number;
  title: string;
  journal: string;
  effects: Effect[];
  results: TrialResult[];
  about: string;
  kinds: string[];
}
const people = (n: number | null) => (n ? `${n.toLocaleString("en-US")} people` : "");
const long = (weeks: number | null) => (!weeks ? "" : weeks < 104 ? `${weeks} weeks` : `${(weeks / 52).toFixed(weeks % 52 ? 1 : 0)} years`);
const join = (...l: string[]) => l.filter(Boolean).join(" · ");
const KIND_NAMES: Record<Kind, string> = { reviews: "Reviews", cohorts: "Cohort studies", trials: "Trials", genes: "Genetic studies" };
const PAGE = 15;

function items(f: FoodFile, kind: Kind): Item[] {
  if (kind === "reviews") return f.reviews.map(([id, who, year, title, journal, effects, about]) => ({ id, who, year, title, journal, effects, results: [], about, kinds: [] }));
  if (kind === "cohorts") return f.cohorts.map(([id, who, year, title, journal, n, years, effects, about]) => ({ id, who, year, title, journal, effects, about: join(about, people(n), years ? `${years} years` : ""), results: [], kinds: [] }));
  if (kind === "trials") return f.trials.map(([id, who, year, title, journal, n, weeks, kinds, about, results = []]) => ({ id, who, year, title, journal, effects: [], results, about: join(about, people(n), long(weeks), kinds.length ? `measured ${kinds.map((k) => TRIAL_KINDS[k]).join(", ")}` : ""), kinds }));
  return f.genes.map(([id, who, year, title, journal]) => ({ id, who, year, title, journal, effects: [], results: [], about: "", kinds: [] }));
}

function Paper({ p }: { p: Item }) {
  return (
    <li className="border-t border-line py-1.5 text-[14px]">
      <a href={pubmed(p.id)} target="_blank" rel="noopener noreferrer" className={`text-ink ${link}`}>
        {p.title}
      </a>
      <div className="text-[13px] text-ink-faint">
        {p.who} {p.year || ""}, {p.journal}
        {p.about && <span className="text-ink-dim"> · {p.about}</span>}
      </div>
      {p.effects.map((e, i) => (
        <div key={i} className="text-[13px] tabular-nums text-ink-dim" title={e[6]}>
          <span className="mr-1 inline-block h-2 w-2" style={{ background: SIDE_COLOUR[side({ lo: e[4], hi: e[5] })] }} aria-hidden="true" />
          {OUTCOMES[e[0]] ?? e[0]}: {e[2]} {e[3]} ({e[4]} to {e[5]}), {CONTRASTS[e[1]]}
        </div>
      ))}
      {p.results.map((r, i) => (
        <div key={i} className="text-[13px] tabular-nums text-ink-dim">
          <TrialMark result={r} /> {OUTCOMES[r[0]] ?? r[0]}: {r[2]} {r[3]} ({r[4]} to {r[5]}), {r[6]}
        </div>
      ))}
    </li>
  );
}

/** A trial's triangle: up if its diet had more of the food, down if less, hollow if its people were already ill. */
function TrialMark({ result: r }: { result: Pick<TrialResult, 1 | 4 | 5 | 7> }) {
  const colour = SIDE_COLOUR[side({ lo: r[4], hi: r[5] })];
  return (
    <svg viewBox="0 0 14 14" className="inline-block h-3.5 w-3.5 align-[-2px]" aria-hidden="true">
      <path d={triangle(7, 7, 5, r[1] === "less")} fill={r[7] ? "var(--color-panel)" : colour} stroke={colour} strokeWidth={r[7] ? 2 : 0} />
    </svg>
  );
}

/** Everything PubMed has on the food: each published estimate as a dot, and every paper listed. */
function DeepDive({ food }: { food: Food }) {
  const [f, setF] = useState<FoodFile | null | undefined>(undefined);
  const [kind, setKind] = useState<Kind>("reviews");
  const [out, setOut] = useState("");
  const [find, setFind] = useState("");
  const [shown, setShown] = useState(PAGE);
  useEffect(() => {
    let live = true;
    void loadFood(food.id).then((d) => {
      if (live) setF(d);
    });
    return () => {
      live = false;
    };
  }, [food.id]);
  const list = useMemo(() => {
    if (!f) return [];
    const words = find.toLowerCase().split(/\s+/).filter(Boolean);
    return items(f, kind).filter(
      (p) => (!out || (kind === "trials" ? p.kinds.includes(out) : p.effects.some((e) => e[0] === out))) && words.every((w) => `${p.title} ${p.who} ${p.year} ${p.journal} ${p.about}`.toLowerCase().includes(w)),
    );
  }, [f, kind, out, find]);
  if (!f) return <Waiting data={f} />;
  const outs = kind === "trials" ? [...new Set(f.trials.flatMap((t) => t[7]))].map((k) => [k, TRIAL_KINDS[k]] as const) : [...new Set(items(f, kind).flatMap((p) => p.effects.map((e) => e[0])))].map((k) => [k, OUTCOMES[k] ?? k] as const);
  const total = f.reviews.length + f.cohorts.length + f.trials.length + f.genes.length;
  const pick = (k: Kind) => {
    setKind(k);
    setOut("");
    setShown(PAGE);
  };
  return (
    <section className="space-y-3">
      <div>
        <h4 className="text-[17px] text-ink">Every study we found: {total.toLocaleString("en-US")}</h4>
        <p className="text-[14px] text-ink-dim">
          All the papers in PubMed whose titles name this food and which are a review of cohorts or trials, a cohort study, a randomised trial of four weeks or more, or a genetic study (searched December 27, 2026). Left out: {f.left.china.toLocaleString("en-US")} from China (the first author works there, or everyone studied lives there), {f.left.short.toLocaleString("en-US")} trials
          that were shorter or don&apos;t give a length, {f.left.other.toLocaleString("en-US")} papers on animals, pregnancy, infants, workers or drugs, or that are only plans, and {f.left.retracted} retracted.{f.added > 0 && ` Added by hand: ${f.added} major ${f.added === 1 ? "trial" : "trials"} the search missed.`}
        </p>
        <p className="text-[14px] text-ink-dim">
          ⚠️ The results and descriptions below were read from the abstracts by a program, not checked one by one. In a hand check of 100 results picked at random, all 100 numbers matched the paper and 88 were fully right (food, disease and direction too). The label above
          is the checked part.
        </p>
      </div>
      <Spread f={f} />
      <div className="space-y-2">
        <Choice options={(Object.keys(KIND_NAMES) as Kind[]).filter((k) => f[k].length).map((k) => [k, `${KIND_NAMES[k]} (${f[k].length})`] as const)} value={kind} onChange={pick} label="Kind of study" />
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={find}
            onChange={(e) => {
              setFind(e.target.value);
              setShown(PAGE);
            }}
            placeholder="Search: stroke, Japan, 2024…"
            aria-label="Search these studies"
            className="min-w-0 flex-1 border-2 border-black bg-panel px-2 py-1 text-[15px] text-ink"
          />
          {outs.length > 0 && (
            <select
              value={out}
              onChange={(e) => {
                setOut(e.target.value);
                setShown(PAGE);
              }}
              aria-label={kind === "trials" ? "What it measured" : "Disease"}
              className="min-w-0 border-2 border-black bg-panel px-1 py-1 text-[15px] text-ink"
            >
              <option value="">{kind === "trials" ? "Measured anything" : "Any disease"}</option>
              {outs.map(([k, name]) => (
                <option key={k} value={k}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
        <p className="text-[13px] text-ink-faint">{list.length.toLocaleString("en-US")} papers, newest first</p>
        <ul>
          {list.slice(0, shown).map((p) => (
            <Paper key={p.id} p={p} />
          ))}
        </ul>
        {list.length > shown && (
          <button type="button" onClick={() => setShown(shown + 3 * PAGE)} className="btn btn-sm tile tile-dark">
            Show more ({(list.length - shown).toLocaleString("en-US")} left)
          </button>
        )}
      </div>
    </section>
  );
}

type Mark = { x: number; row: number; side: "lower" | "higher" | "unclear"; p: Item } & ({ e: Effect; r?: undefined } | { r: TrialResult; e?: undefined });
const TICKS: [number[], number[]] = [
  [0.25, 0.5, 1, 2, 4],
  [0.1, 0.25, 0.5, 1, 2, 4, 10],
];

/** Stacked where they'd overlap: the first level with room. */
function stack<T extends { x: number }>(list: T[], gap: number): (T & { row: number })[] {
  const ends: number[] = [];
  return [...list]
    .sort((a, b) => a.x - b.x)
    .map((d) => {
      let row = ends.findIndex((end) => d.x - end >= gap);
      if (row < 0) row = ends.length;
      ends[row] = d.x;
      return { ...d, row };
    });
}

/** Every single study's published estimate for one disease, before anyone pools them: how much they agree. Cohorts are circles,
 * and the randomised trials that counted the disease are triangles in a band of their own underneath. */
function Spread({ f }: { f: FoodFile }) {
  const cohorts = useMemo(() => items(f, "cohorts").flatMap((p) => p.effects.filter((e) => e[1] !== "rev" && ["RR", "HR", "OR", "IRR"].includes(e[2])).map((e) => ({ e, p }))), [f]);
  const trials = useMemo(() => items(f, "trials").flatMap((p) => p.results.map((r) => ({ r, p }))), [f]);
  /** [disease, cohort results, trial results], for each with something worth drawing. */
  const outs = useMemo(() => {
    const n = new Map<string, [number, number]>();
    const count = (o: string, i: 0 | 1) => {
      const c = n.get(o) ?? [0, 0];
      c[i]++;
      n.set(o, c);
    };
    for (const { e } of cohorts) count(e[0], 0);
    for (const { r } of trials) count(r[0], 1);
    return [...n]
      .filter(([, [c, t]]) => c >= 5 || t > 0)
      .map(([o, [c, t]]) => [o, c, t] as const)
      .sort((a, b) => b[1] - a[1] || b[2] - a[2]);
  }, [cohorts, trials]);
  const [picked, setPicked] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const out = outs.some(([o]) => o === picked) ? picked : outs[0]?.[0];
  const { dots, tris, ticks } = useMemo(() => {
    const c = cohorts.filter(({ e }) => e[0] === out);
    const t = trials.filter(({ r }) => r[0] === out);
    const wide = [...c.map(({ e }) => num(e[3])), ...t.map(({ r }) => num(r[3]))].some((v) => v < 0.25 || v > 4);
    const ticks = TICKS[wide ? 1 : 0];
    const x = (v: string) => pos(num(v), ticks[0], ticks[ticks.length - 1]);
    return {
      ticks,
      dots: stack(c.map(({ e, p }) => ({ x: x(e[3]), side: side({ lo: e[4], hi: e[5] }), e, p })), 2.6),
      tris: stack(t.map(({ r, p }) => ({ x: x(r[3]), side: side({ lo: r[4], hi: r[5] }), r, p })), 3.6),
    };
  }, [cohorts, trials, out]);
  if (!out) return null;
  const W = 400;
  const step = 11;
  const triStep = 14;
  const [dotRows, triRows] = [dots, tris].map((l) => l.reduce((m, d) => Math.max(m, d.row + 1), 0));
  const top = 16 + dotRows * step;
  const bottom = top + (triRows ? 24 + triRows * triStep : 4);
  const H = bottom + 34;
  const px = (x: number) => 8 + (x * (W - 16)) / 100;
  const tick = (t: number) => px(pos(t, ticks[0], ticks[ticks.length - 1]));
  const marks: Mark[] = [...dots, ...tris];
  const n = (list: readonly { side: Mark["side"] }[], s: Mark["side"]) => list.filter((d) => d.side === s).length;
  const says = (list: readonly { side: Mark["side"] }[]) => `${n(list, "lower")} lower risk, ${n(list, "higher")} higher risk, ${n(list, "unclear")} with intervals that include no difference`;
  const chosen = at === null ? null : marks[at];
  const less = tris.some((d) => d.r[1] === "less");
  const more = tris.some((d) => d.r[1] === "more");
  const ill = tris.some((d) => d.r[7]);
  const elsewhere = tris.length ? [] : outs.filter(([, , k]) => k > 0);
  const pick = (o: string) => {
    setPicked(o);
    setAt(null);
  };
  return (
    <div className="space-y-2 border-2 border-black bg-panel p-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h5 className="text-[16px] text-ink">Study by study: cohorts ● and randomised trials ▲</h5>
        <select value={out} onChange={(e) => pick(e.target.value)} aria-label="Disease" className="border-2 border-black bg-panel px-1 py-0.5 text-[15px] text-ink">
          {outs.map(([o, c, t]) => (
            <option key={o} value={o}>
              {OUTCOMES[o] ?? o} ({[c > 0 && `${c} ●`, t > 0 && `${t} ▲`].filter(Boolean).join(", ")})
            </option>
          ))}
        </select>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full max-w-[34rem]" role="img" aria-label={`${dots.length} cohort estimates: ${says(dots)}. ${tris.length} trial estimates${tris.length ? `: ${says(tris)}` : ""}.`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={tick(t)} x2={tick(t)} y1={0} y2={bottom} stroke={t === 1 ? "var(--color-ink-faint)" : "var(--color-line)"} />
            <text x={tick(t)} y={bottom + 14} textAnchor="middle" className="fill-[var(--color-ink-faint)] text-[13px]">
              {t}
            </text>
          </g>
        ))}
        <text x={8} y={H - 2} className="fill-[var(--color-ink-faint)] text-[13px]">
          ← lower risk
        </text>
        <text x={W - 8} y={H - 2} textAnchor="end" className="fill-[var(--color-ink-faint)] text-[13px]">
          higher risk →
        </text>
        {triRows > 0 && (
          <>
            {dotRows > 0 && <line x1={0} x2={W} y1={top + 4} y2={top + 4} stroke="var(--color-ink-faint)" strokeDasharray="3 3" />}
            <text x={2} y={top + 17} className="fill-[var(--color-ink-dim)] text-[12px]">
              Trials
            </text>
            {dotRows > 0 && (
              <text x={2} y={11} className="fill-[var(--color-ink-dim)] text-[12px]">
                Cohorts
              </text>
            )}
          </>
        )}
        {marks.map((d, i) => {
          const on = at === i;
          const colour = SIDE_COLOUR[d.side];
          const cy = d.r ? top + 22 + triStep / 2 + d.row * triStep : top - 5 - d.row * step;
          return (
            <g key={i} className="cursor-pointer" onPointerEnter={() => setAt(i)} onClick={() => setAt(i)}>
              {d.r ? (
                <>
                  <circle cx={px(d.x)} cy={cy} r={8} fill="transparent" />
                  <path d={triangle(px(d.x), cy, on ? 7 : 5.5, d.r[1] === "less")} fill={d.r[7] ? "var(--color-panel)" : colour} stroke={d.r[7] ? colour : on ? "var(--color-ink)" : "var(--color-panel)"} strokeWidth={d.r[7] ? 2 : 1.5} />
                </>
              ) : (
                <circle cx={px(d.x)} cy={cy} r={on ? 6 : 4.5} fill={colour} stroke={on ? "var(--color-ink)" : "var(--color-panel)"} strokeWidth={1.5} />
              )}
            </g>
          );
        })}
      </svg>
      <div className="space-y-0.5 text-[13px] text-ink-dim">
        {([["●", "cohort results", dots], ["▲", "trial results", tris]] as const).map(
          ([mark, name, list]) =>
            list.length > 0 && (
              <p key={name} className="flex flex-wrap gap-x-3">
                <span className="text-ink">
                  {mark} {list.length} {list.length === 1 ? name.slice(0, -1) : name}:
                </span>
                {(["lower", "higher", "unclear"] as const).map((s) => (
                  <span key={s}>
                    <span className="mr-1 inline-block h-2.5 w-2.5" style={{ background: SIDE_COLOUR[s] }} />
                    {n(list, s)} {s === "unclear" ? "include no difference" : `${s} risk`}
                  </span>
                ))}
              </p>
            ),
        )}
        {tris.length > 0 && (
          <ul className="space-y-0.5">
            {more && less && <li>▲ given more of it, ▼ given less of it.</li>}
            {less && !more && (
              <li>
                ▼ These trials had people eat <span className="text-ink">less</span> of it, so a mark on the left means less of it is better: the opposite way round from the cohorts.
              </li>
            )}
            {less && more && <li>For ▼, a mark on the left means less of it is better: the opposite way round from the cohorts.</li>}
            {ill && (
              <li>
                {less && !more ? "▽" : "△"} Hollow: people who already had the disease (or, for deaths, were already ill with heart disease or cancer).
              </li>
            )}
          </ul>
        )}
      </div>
      {elsewhere.length > 0 && (
        <p className="flex flex-wrap items-center gap-1 text-[13px] text-ink-dim">
          No trial here counted this. ▲ Trials counted:
          {elsewhere.map(([o]) => (
            <button key={o} type="button" onClick={() => pick(o)} className={`text-ink ${link}`}>
              {lower(OUTCOMES[o] ?? o)}
            </button>
          ))}
        </p>
      )}
      {!trials.length && <p className="text-[13px] text-ink-dim">No trial of this food that we found gave a number for a disease, so there are no triangles.</p>}
      {chosen ? (
        <ul aria-live="polite">
          <Paper p={{ ...chosen.p, effects: chosen.e ? [chosen.e] : [], results: chosen.r ? [chosen.r] : [] }} />
          {chosen.e && <li className="text-[13px] text-ink-faint">{chosen.e[6]}</li>}
        </ul>
      ) : (
        <p className="text-[13px] text-ink-faint">Point at a mark, or tap it, for the study.</p>
      )}
      <p className="text-[13px] text-ink-faint">
        ● Cohorts were read from abstracts by a program; {tris.length ? "▲ trials were picked and checked by hand, one main result each. " : ""}Only studies whose abstract gives a number are here, and abstracts leave out dull results more often, so the true picture is
        probably nearer to 1. Marks mix amounts (per serving, highest against lowest), and studies of the same people can appear twice. Don&apos;t average them by eye.
      </p>
    </div>
  );
}
