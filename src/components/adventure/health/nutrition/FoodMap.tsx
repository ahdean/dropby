"use client";

import { useMemo } from "react";
import { EvidenceTable, TableKey, Waiting, useData } from "./bits";
import { EXPOSURES, FOODS, OUTCOMES, lead, loadEvidence } from "@/lib/health/nutrition";

const GROUPS: { name: string; exps: string[] }[] = [
  { name: "Plants", exps: ["wholegrain", "refined", "whiterice", "veg", "fruit", "potato", "potatofried", "nuts", "legumes", "soy", "chocolate"] },
  { name: "Animal foods", exps: ["eggs", "dairy", "fish", "poultry", "redmeat", "procmeat"] },
  { name: "Drinks", exps: ["ssb", "asb", "coffee", "tea", "alcohol"] },
  { name: "Fats and fibre", exps: ["butter", "oliveoil", "satfat", "transfat", "fibre"] },
];
const COLS = ["death", "cvd", "chd", "stroke", "t2d", "htn", "cancer", "crc", "breast", "obese"].map((key) => ({ key, label: OUTCOMES[key] }));

/** A. Every food against every disease, one lead review a cell. */
export function FoodMap({ onFood }: { onFood: (id: string) => void }) {
  const ev = useData(loadEvidence);
  const groups = useMemo(() => GROUPS.map((g) => ({ name: g.name, rows: g.exps.map((e) => ({ key: e, label: EXPOSURES[e], food: FOODS.find((f) => f.exps.includes(e))?.id })) })), []);
  const small = useMemo(() => {
    if (!ev) return null;
    const cells = GROUPS.flatMap((g) => g.exps.flatMap((e) => COLS.map((c) => lead(ev.rows, e, c.key)))).filter((r) => r !== undefined);
    return { all: cells.length, near: cells.filter((r) => Number(r.v) >= 0.85 && Number(r.v) <= 1.18).length };
  }, [ev]);
  if (!ev || !small) return <Waiting data={ev} />;
  return (
    <div className="space-y-2">
      <p className="text-[14px] text-ink-dim">
        🔭 Cohort studies: people&apos;s diets were written down, then who fell ill was counted. Each number is a relative risk, where 1 means no difference. Tap one for the paper&apos;s words, who was studied and what could bias it. Tap a food for everything about it.
      </p>
      <TableKey />
      <EvidenceTable ev={ev} groups={groups} cols={COLS} get={(e, o) => lead(ev.rows, e, o)} onFood={onFood} />
      <ul className="list-disc space-y-1 pl-5 text-[14px] text-ink-dim">
        <li>
          Most links are small: {small.near} of these {small.all} lie between 0.85 and 1.18 (counted here). People&apos;s other habits and mistakes in reporting food can make links of that size.
        </li>
        <li>Compare along a row, not down a column: a serving is 30 g of grain, 50 g of processed meat and 200 g of dairy.</li>
        <li>
          Six cells use another amount than the rest of their row, because that&apos;s how their paper printed it: whole grains and stroke (90 g a day), fibre and heart disease (7 g), poultry and stroke (a serving a week), potatoes and diabetes (3 servings a
          week), poultry and colorectal cancer (50 g), and alcohol and breast cancer (10 g a day; its others are 100 g a week).
        </li>
        <li>A dash means we found no number we could check, not that there&apos;s no effect. A colour shows which side of 1 the interval is on, not how good the evidence is.</li>
      </ul>
    </div>
  );
}
