"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { HERO_CHANGED, heroKey, nationwide } from "../HeroHealth";
import { Choice, ShareBar, Waiting, useData } from "./bits";
import { AVERAGE_HERO, SODIUM_GUIDELINE, cleanHero, loadBaseline, risks, withSodium, type HeroHealth as Hero } from "@/lib/health/risk";

const OUTS = [
  ["getdiabetes", "Getting diabetes"],
  ["ihd", "Dying of heart disease"],
  ["stroke", "Dying of a stroke"],
  ["colorectal", "Getting bowel cancer"],
  ["all", "Dying of anything"],
] as const;

/** Changes to try, each only if it would change what the hero eats now. */
function changes(h: Hero): { label: string; from: string; hero: Hero }[] {
  const n = (x: number) => Number(x.toFixed(1)).toString();
  const list: [boolean, string, string, Hero][] = [
    [h.processedMeat > 0, "No processed meat", `from ${n(h.processedMeat)} servings a week`, { ...h, processedMeat: 0 }],
    [h.redMeat > 0, "No red meat", `from ${n(h.redMeat)} servings a week`, { ...h, redMeat: 0 }],
    [h.sugaryDrinks > 0, "No sugary drinks", `from ${n(h.sugaryDrinks)} a day`, { ...h, sugaryDrinks: 0 }],
    [h.wholeGrains < 3, "3 servings of whole grains a day", `from ${n(h.wholeGrains)}`, { ...h, wholeGrains: 3 }],
    [h.fruitVeg < 5, "5 servings of fruit and vegetables a day", `from ${n(h.fruitVeg)}`, { ...h, fruitVeg: 5 }],
    [h.nuts < 7, "A handful of nuts a day", `from ${n(h.nuts)} a week`, { ...h, nuts: 7 }],
    [h.sodium > SODIUM_GUIDELINE, `Salt down to ${SODIUM_GUIDELINE} g of sodium a day`, `from ${n(h.sodium)} g`, withSodium(h, SODIUM_GUIDELINE)],
    [h.drinks > 0, "No alcohol", `from ${n(h.drinks)} drinks a week`, { ...h, drinks: 0 }],
  ];
  return list.filter((x) => x[0]).map(([, label, from, hero]) => ({ label, from, hero }));
}

const per1000 = (p: number) => (p * 1000 < 10 ? (p * 1000).toFixed(1) : Math.round(p * 1000).toString());

/** G. What the links would mean for the hero, as people in 1,000: a relative risk only matters as much as the risk it multiplies. */
export function HeroFood({ storageKey }: { storageKey: string }) {
  const key = heroKey(storageKey);
  const raw = useSyncExternalStore(
    (tell) => {
      window.addEventListener(HERO_CHANGED, tell);
      window.addEventListener("storage", tell);
      return () => {
        window.removeEventListener(HERO_CHANGED, tell);
        window.removeEventListener("storage", tell);
      };
    },
    () => {
      try {
        return window.localStorage.getItem(key) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const hero = useMemo(() => {
    try {
      return nationwide(raw ? cleanHero(JSON.parse(raw)) : AVERAGE_HERO);
    } catch {
      return AVERAGE_HERO;
    }
  }, [raw]);
  const b = useData(loadBaseline);
  const [out, setOut] = useState<(typeof OUTS)[number][0]>("getdiabetes");
  const rows = useMemo(() => {
    if (!b) return null;
    const risk = (h: Hero) => risks(b, h).find((r) => r.outcome.id === out)?.tenYears ?? 0;
    return { now: risk(hero), then: changes(hero).map((c) => ({ ...c, risk: risk(c.hero) })) };
  }, [b, hero, out]);
  if (!rows) return <Waiting data={b} />;
  const max = Math.max(rows.now, ...rows.then.map((r) => r.risk), 1e-9);
  const best = [...rows.then].sort((x, y) => x.risk - y.risk)[0];
  const name = OUTS.find((o) => o[0] === out)![1].toLowerCase();
  return (
    <div className="space-y-2">
      <p className="text-[14px] text-ink-dim">
        🧮 The same links put through your hero&apos;s own risks ({hero.sex === "F" ? "a woman" : "a man"} of {hero.age}, from the profile above). Out of 1,000 people just like them, how many would this happen to in ten years?
      </p>
      <Choice options={OUTS} value={out} onChange={setOut} label="What could happen" />
      <div className="space-y-2 border-2 border-black bg-panel p-2">
        <ShareBar label="Eating as now" value={rows.now} max={max} text={`${per1000(rows.now)} in 1,000`} />
        {rows.then.map((r) => {
          const less = rows.now - r.risk;
          const same = Math.abs(less) * 1000 < 0.05;
          return (
            <div key={r.label}>
              <ShareBar
                label={r.label}
                value={r.risk}
                max={max}
                colour={same ? "var(--color-ink-faint)" : less > 0 ? "var(--color-free)" : "var(--color-danger)"}
                text={same ? `${per1000(r.risk)}, no change` : `${per1000(r.risk)}, ${per1000(Math.abs(less))} ${less > 0 ? "fewer" : "more"}`}
              />
              <div className="text-[12px] text-ink-faint">{r.from}</div>
            </div>
          );
        })}
      </div>
      {best && rows.now - best.risk > 0.00005 && (
        <p className="text-[14px] text-ink-dim">
          The biggest change here is &ldquo;{best.label.toLowerCase()}&rdquo;: {Math.round(100 * (1 - best.risk / rows.now))}% lower risk of {name}, which is {per1000(rows.now - best.risk)} people in 1,000. About {Math.round(1 / (rows.now - best.risk)).toLocaleString("en-US")} people would have to do it for ten years for one fewer case, if
          the food is really the cause.
        </p>
      )}
      <ul className="list-disc space-y-1 pl-5 text-[14px] text-ink-dim">
        <li>Worked out by this tab, not reported by a paper. It treats each link as if the food caused all of it, which is generous for most foods. &ldquo;No change&rdquo; means the tab uses no link between the two.</li>
        <li>For meat and diabetes it still uses a 2017 review (processed meat 1.37 per 50 g). A larger 2024 review found 1.15, so those bars may show too big a change.</li>
        <li>&ldquo;No alcohol&rdquo; stretches links measured among drinkers down to none, except for dying of anything, which was measured against people who never drank.</li>
      </ul>
    </div>
  );
}
