"use client";

import { useState } from "react";
import { Choice, EvidenceTable, TableKey, Waiting, useData } from "./bits";
import { EXPOSURES, loadEvidence, lower } from "@/lib/health/nutrition";

const OUTS = [
  ["cvd", "Cardiovascular disease"],
  ["t2d", "Type 2 diabetes"],
  ["death", "Death, any cause"],
] as const;

/** F. One food in place of another. */
export function Swaps() {
  const ev = useData(loadEvidence);
  const [out, setOut] = useState<(typeof OUTS)[number][0]>("cvd");
  if (!ev) return <Waiting data={ev} />;
  const swaps = ev.rows.filter((r) => r.swap && r.out === out);
  const rows = [...new Set(swaps.map((r) => r.swap![0]))].map((k) => ({ key: k, label: EXPOSURES[k] }));
  const cols = [...new Set(swaps.map((r) => r.swap![1]))].map((k) => ({ key: k, label: `→ ${lower(EXPOSURES[k])}` }));
  return (
    <div className="space-y-2">
      <p className="text-[14px] text-ink-dim">
        Eat less of one food and you eat more of another, so &ldquo;is it bad?&rdquo; really means &ldquo;compared with what?&rdquo;. Each number is the risk of eating the food on top in place of the one on the left, one serving a day. Tap a number for the study.
      </p>
      <Choice options={OUTS} value={out} onChange={setOut} label="Disease" />
      <TableKey />
      <EvidenceTable key={out} ev={ev} groups={[{ rows }]} cols={cols} get={(a, b) => swaps.find((r) => r.swap![0] === a && r.swap![1] === b)} corner="In place of" />
      <p className="text-[14px] text-ink-dim">🔭 These swaps are worked out from cohorts by a model: nobody was watched making them, and some rest on two or three cohorts.</p>
    </div>
  );
}
