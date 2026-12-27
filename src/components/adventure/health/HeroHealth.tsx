"use client";

import { useEffect, useMemo, useState } from "react";
import { BodyFigure, riskColour } from "./BodyFigure";
import { SheetLinks } from "./SheetLinks";
import { Button } from "@/components/ui/Button";
import { SHOW_STATE_ESTIMATES, habitCosts, healthyLife, healthyTwin, heroBurden, loadBurden, type Burden } from "@/lib/health/burden";
import { AIR_US, AVERAGE_HERO, DRUGS, JOBS, SODIUM_GUIDELINE, US_SODIUM, bmiOf, cleanHero, diabetesState, lifeExpectancy, loadBaseline, randomHero, risks, saltSlope, typicalHero, withSodium, type Baseline, type HeroHealth as Hero, type Organ, type Outcome, type Risk } from "@/lib/health/risk";

const CM_PER_IN = 2.54;
const KG_PER_LB = 0.45359237;

/** A chance as a percentage, to a sensible number of figures ("0.045%", "1.2%", "34%"). */
export function pctText(p: number): string {
  const x = 100 * p;
  // (None on the record means fewer than 10 deaths in the whole country that year: suppressed.)
  if (x < 0.01) return "<0.01%";
  if (x < 1) return `${x.toPrecision(2)}%`;
  if (x < 10) return `${x.toFixed(1)}%`;
  return `${Math.round(x)}%`;
}
/** 🕯️ dying of it, 🎗️ getting a cancer, 🩺 getting a condition that lasts. */
const icon = (o: Outcome) => (o.kind === "cancer" ? "🎗️" : o.kind === "onset" ? "🩺" : "🕯️");
const timesText = (rr: number) => `×${rr >= 10 ? rr.toFixed(0) : rr.toFixed(rr >= 1 ? 1 : 2)}`;

/** Where the made-up profile is kept on this device, and the event sent when it changes. */
export const heroKey = (storageKey: string) => `wheet:hero-health:${storageKey}`;
export const HERO_CHANGED = "wheet:hero-health";

function load(key: string): Hero {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? cleanHero(JSON.parse(raw)) : AVERAGE_HERO;
  } catch {
    return AVERAGE_HERO;
  }
}

/** A relative risk's bar: a log scale from ¼ to ×8, with 1 (the average person) in the middle. */
function RiskBar({ rr }: { rr: number }) {
  const x = (v: number) => Math.min(100, Math.max(0, 50 + (50 * Math.log(v)) / Math.log(8)));
  const a = x(Math.min(rr, 1));
  const b = x(Math.max(rr, 1));
  return (
    <span className="relative block h-3 w-full" aria-hidden="true">
      <span className="absolute inset-y-0 left-1/2 w-px bg-ink-faint" />
      <span className="absolute inset-y-0.5" style={{ left: `${a}%`, width: `${Math.max(1, b - a)}%`, background: riskColour(rr) }} />
    </span>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-0.5 text-[13px] text-ink-faint">
      {label}
      {children}
    </label>
  );
}

const input = "w-full min-w-0 border-2 border-black bg-panel px-1 py-0.5 text-[15px] text-ink";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="mt-2 min-w-0">
      <legend className="text-[13px] text-ink">{title}</legend>
      <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">{children}</div>
    </fieldset>
  );
}

/**
 * The hero's health (🔭 observational): a made-up profile, kept on this device only, and what it means for their risks —
 * a body coloured by risk, each leading cause of death and common cancer this year, over ten years and over a lifetime
 * against the average person of the same age and sex, and, for any of them, what makes up the difference and where the
 * numbers come from.
 */
/** The hero as the tab uses them: with the state estimates hidden, living in the country as a whole. */
export const nationwide = (h: Hero): Hero => (SHOW_STATE_ESTIMATES || !h.place ? h : { ...h, place: "" });

export function HeroHealth({ storageKey }: { storageKey: string }) {
  const key = heroKey(storageKey);
  // With the state estimates hidden (burden.ts SHOW_STATE_ESTIMATES), a hero always lives in "the United States as a whole".
  const [hero, setHero] = useState<Hero>(() => (typeof window === "undefined" ? AVERAGE_HERO : nationwide(load(key))));
  const [baseline, setBaseline] = useState<Baseline | null>(null);
  const [burden, setBurden] = useState<Burden | null>(null);
  const [picked, setPicked] = useState<string>("ihd");
  const [organ, setOrgan] = useState<Organ | null>(null);
  useEffect(() => {
    let live = true;
    void loadBaseline().then((b) => {
      if (live) setBaseline(b);
    });
    void loadBurden().then((b) => {
      if (live) setBurden(b);
    });
    return () => {
      live = false;
    };
  }, []);

  const set = (next: Hero) => {
    const h = nationwide(cleanHero(next));
    setHero(h);
    try {
      window.localStorage.setItem(key, JSON.stringify(h));
      window.dispatchEvent(new Event(HERO_CHANGED));
    } catch {
      // Storage may be off: the profile just won't be kept.
    }
  };

  const all = useMemo(() => (baseline ? risks(baseline, hero) : []), [baseline, hero]);
  const states = useMemo(() => Object.keys(baseline?.places?.deaths ?? {}).sort(), [baseline]);
  const life = useMemo(() => (baseline ? lifeExpectancy(baseline, hero) : null), [baseline, hero]);
  const organs = useMemo(() => {
    const out: Partial<Record<Organ, number>> = {};
    for (const r of all) out[r.outcome.organ] = Math.max(out[r.outcome.organ] ?? 0, r.rr);
    return out;
  }, [all]);
  const shown = useMemo(() => {
    const list = organ ? all.filter((r) => r.outcome.organ === organ) : all;
    return [...list].sort((a, b) => (a.outcome.id === "all" ? -1 : b.outcome.id === "all" ? 1 : b.lifetime - a.lifetime));
  }, [all, organ]);
  const chosen = all.find((r) => r.outcome.id === picked) ?? shown[0];

  const bmi = bmiOf(hero);
  const feet = Math.floor(hero.heightCm / CM_PER_IN / 12);
  const inches = Math.round(hero.heightCm / CM_PER_IN - feet * 12);
  const pounds = Math.round(hero.weightKg / KG_PER_LB);

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-[17px] text-ink">🔭 Your hero&apos;s health and risks</h3>
        <p className="text-[14px] text-ink-dim">
          Make your hero up: their age, body, habits, family and genes. This is your hero&apos;s health, not yours; it stays on this device and isn&apos;t sent anywhere. The risks are from observational studies (no one can be assigned an age, a
          gene or a smoking habit), set against what happens to people in the United States.
        </p>
      </div>

      <details open className="border-2 border-black bg-panel p-2">
        <summary className="cursor-pointer text-[15px] text-ink">✏️ Your hero</summary>
        <Group title="Body and habits">
          <Field label="Age">
            <input type="number" className={input} min={18} max={99} value={hero.age} onChange={(e) => set({ ...hero, age: Number(e.target.value) })} />
          </Field>
          <Field label="Sex">
            <select className={input} value={hero.sex} onChange={(e) => set({ ...hero, sex: e.target.value === "M" ? "M" : "F" })}>
              <option value="F">Female</option>
              <option value="M">Male</option>
            </select>
          </Field>
          <Field label="Height (ft, in)">
            <span className="flex min-w-0 gap-1">
              <input type="number" className={input} min={4} max={7} value={feet} onChange={(e) => set({ ...hero, heightCm: (Number(e.target.value) * 12 + inches) * CM_PER_IN })} aria-label="Feet" />
              <input type="number" className={input} min={0} max={11} value={inches} onChange={(e) => set({ ...hero, heightCm: (feet * 12 + Number(e.target.value)) * CM_PER_IN })} aria-label="Inches" />
            </span>
          </Field>
          <Field label={`Weight (lb) · BMI ${bmi.toFixed(1)}`}>
            <input type="number" className={input} min={70} max={550} value={pounds} onChange={(e) => set({ ...hero, weightKg: Number(e.target.value) * KG_PER_LB })} />
          </Field>
          <Field label="Smoking">
            <select className={input} value={hero.smoking} onChange={(e) => set({ ...hero, smoking: e.target.value as Hero["smoking"] })}>
              <option value="never">Never smoked</option>
              <option value="former">Used to smoke</option>
              <option value="current">Smokes</option>
            </select>
          </Field>
          <Field label="Drinks a week">
            <input type="number" className={input} min={0} max={100} value={hero.drinks} onChange={(e) => set({ ...hero, drinks: Number(e.target.value) })} />
          </Field>
          <Field label="Exercise (min a week)">
            <input type="number" className={input} min={0} max={2000} step={10} value={hero.exercise} onChange={(e) => set({ ...hero, exercise: Number(e.target.value) })} />
          </Field>
          <Field label="Drugs (used regularly)">
            <select className={input} value={hero.drugs} onChange={(e) => set({ ...hero, drugs: e.target.value })}>
              <option value="none">None of these</option>
              {DRUGS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Blood pressure (top number)">
            <input type="number" className={input} min={80} max={220} step={0.1} value={hero.systolic} onChange={(e) => set({ ...hero, systolic: Number(e.target.value) })} />
          </Field>
          <Field label="Cholesterol (total, mg/dL)">
            <input type="number" className={input} min={100} max={400} value={hero.cholesterol} onChange={(e) => set({ ...hero, cholesterol: Number(e.target.value) })} />
          </Field>
        </Group>
        <Group title="🍽️ Food">
          <Field label="Fruit and veg (a day)">
            <input type="number" className={input} min={0} max={30} value={hero.fruitVeg} onChange={(e) => set({ ...hero, fruitVeg: Number(e.target.value) })} />
          </Field>
          <Field label="Whole grains (a day)">
            <input type="number" className={input} min={0} max={20} value={hero.wholeGrains} onChange={(e) => set({ ...hero, wholeGrains: Number(e.target.value) })} />
          </Field>
          <Field label="Nuts (handfuls a week)">
            <input type="number" className={input} min={0} max={50} value={hero.nuts} onChange={(e) => set({ ...hero, nuts: Number(e.target.value) })} />
          </Field>
          <Field label="Sugary drinks (a day)">
            <input type="number" className={input} min={0} max={20} step={0.5} value={hero.sugaryDrinks} onChange={(e) => set({ ...hero, sugaryDrinks: Number(e.target.value) })} />
          </Field>
          <Field label="Processed meat (a week)">
            <input type="number" className={input} min={0} max={50} value={hero.processedMeat} onChange={(e) => set({ ...hero, processedMeat: Number(e.target.value) })} />
          </Field>
          <Field label="Red meat (a week)">
            <input type="number" className={input} min={0} max={50} value={hero.redMeat} onChange={(e) => set({ ...hero, redMeat: Number(e.target.value) })} />
          </Field>
          <Field label="Salt (g of sodium a day)">
            <input type="number" className={input} min={0.5} max={10} step={0.1} value={hero.sodium} onChange={(e) => set(withSodium(hero, Math.min(10, Math.max(0.5, Number(e.target.value)))))} />
          </Field>
        </Group>
        <p className="mt-1 text-[12px] text-ink-faint">
          A serving of fruit or veg is a piece or half a cup (80 g); of whole grains, a slice of wholemeal bread or half a cup of oats or brown rice (30 g); a handful of nuts or peanuts, 28 g; a sugary drink, a glass or small can
          of soda, sweet tea or an energy drink (250 mL); processed meat, two slices of ham, a hot dog or three rashers of bacon (50 g); red meat, a burger, a pork chop or a small steak (100 g). Sodium: a teaspoon of salt has 2.3
          g; US adults eat {US_SODIUM.F} (women) to {US_SODIUM.M} (men), WHO&apos;s limit is {SODIUM_GUIDELINE}. Changing it moves their blood pressure by what 34 randomised trials found (about {saltSlope(hero.systolic).toFixed(1)}{" "}
          mmHg a gram for them), and that&apos;s how it changes their risks. Drinks: 0 counts as never having drunk (Zhao 2023&apos;s comparison group); people who used to drink have their own, higher figure in
          that study, which the form can&apos;t take yet.
        </p>
        <Group title={SHOW_STATE_ESTIMATES ? "📍 Where they live and work" : "📍 Their air and work"}>
          {SHOW_STATE_ESTIMATES && (
            <Field label="Where they live">
              <select className={input} value={hero.place} onChange={(e) => set({ ...hero, place: e.target.value, pm25: baseline?.air?.states[e.target.value] ?? baseline?.air?.us ?? AIR_US })}>
                <option value="">The United States as a whole</option>
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Air: PM2.5 (µg/m³)">
            <input type="number" className={input} min={0} max={60} step={0.1} value={hero.pm25} onChange={(e) => set({ ...hero, pm25: Number(e.target.value) })} />
          </Field>
          <Field label="What they do">
            <select className={input} value={hero.job} onChange={(e) => set({ ...hero, job: e.target.value })}>
              {JOBS.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name}
                </option>
              ))}
            </select>
          </Field>
        </Group>
        <p className="mt-1 text-[12px] text-ink-faint">
          Drugs means regular or problem use, as in the studies (cannabis isn&apos;t in: large studies haven&apos;t clearly tied it to these causes of death). PM2.5 is the year&apos;s average of fine particles in the air where they
          live{SHOW_STATE_ESTIMATES ? ": picking a state sets it to that state's for 2019" : ""} (the whole country&apos;s, 2019: {(baseline?.air?.us ?? AIR_US).toFixed(1)}; WHO&apos;s guideline: 5; see your state&apos;s at{" "}
          <a href="https://www.epa.gov/outdoor-air-quality-data" target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
            EPA ↗
          </a>
          ).
          {SHOW_STATE_ESTIMATES &&
            " A state's own death and cancer rates come partly from how its people live: so your hero's habits count as their own, and the state adds only the part of its difference its people's smoking, weight, exercise and the rest (CDC's BRFSS survey) don't explain, shown as \"Where they live\" in each risk."}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-ink-dim">
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={hero.diabetes} onChange={(e) => set({ ...hero, diabetes: e.target.checked })} /> Has diabetes
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={hero.family.heart} onChange={(e) => set({ ...hero, family: { ...hero.family, heart: e.target.checked } })} /> A parent had early heart disease
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={hero.family.colorectal} onChange={(e) => set({ ...hero, family: { ...hero.family, colorectal: e.target.checked } })} /> A parent or sibling had bowel cancer
          </label>
          {hero.sex === "F" ? (
            <>
              <label className="flex items-center gap-1">
                Relatives with breast cancer
                <select className="border-2 border-black bg-panel px-1 text-ink" value={hero.family.breast} onChange={(e) => set({ ...hero, family: { ...hero.family, breast: Number(e.target.value) } })}>
                  {[0, 1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n === 3 ? "3+" : n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={hero.genes.brca1} onChange={(e) => set({ ...hero, genes: { brca1: e.target.checked, brca2: false } })} /> Carries a BRCA1 mutation
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={hero.genes.brca2} onChange={(e) => set({ ...hero, genes: { brca1: false, brca2: e.target.checked } })} /> Carries a BRCA2 mutation
              </label>
            </>
          ) : (
            <label className="flex items-center gap-1">
              Father or brothers with prostate cancer
              <select className="border-2 border-black bg-panel px-1 text-ink" value={hero.family.prostate} onChange={(e) => set({ ...hero, family: { ...hero.family, prostate: Number(e.target.value) } })}>
                {[0, 1, 2].map((n) => (
                  <option key={n} value={n}>
                    {n === 2 ? "2+" : n}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="dark" onClick={() => set(randomHero())}>
            🎲 A random hero
          </Button>
          <Button
            size="sm"
            variant="dark"
            onClick={() =>
              set({ ...typicalHero(hero.sex, hero.age), pm25: baseline?.air?.us ?? AIR_US })
            }
          >
            ↺ Typical values
          </Button>
        </div>
      </details>

      {!baseline || !life ? (
        <p className="text-[15px] text-ink-faint">Working out the risks…</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,200px)_1fr]">
            <div className="flex flex-col items-center gap-2">
              <BodyFigure
                sex={hero.sex}
                organs={organs}
                picked={organ}
                onPick={(o) => {
                  setOrgan(organ === o ? null : o);
                  const first = all.find((r) => r.outcome.organ === o);
                  if (first) setPicked(first.outcome.id);
                }}
              />
              <div className="flex flex-wrap justify-center gap-x-2 text-[11px] text-ink-faint">
                {(
                  [
                    [0.5, "lower"],
                    [1, "about average"],
                    [1.5, "higher"],
                    [3, "much higher"],
                    [5, "far higher"],
                  ] as const
                ).map(([rr, label]) => (
                  <span key={label} className="flex items-center gap-1">
                    <span className="inline-block h-2.5 w-2.5" style={{ background: riskColour(rr) }} />
                    {label}
                  </span>
                ))}
              </div>
              <div className="w-full border-2 border-black bg-panel p-2 text-center text-[14px]">
                <div className="text-ink">
                  ⏳ {life.hero.toFixed(1)} more years (to {Math.round(hero.age + life.hero)})
                </div>
                <div className="text-ink-faint">
                  An average {hero.sex === "F" ? "woman" : "man"} of {hero.age}: {life.average.toFixed(1)} ({life.hero >= life.average ? "+" : ""}
                  {(life.hero - life.average).toFixed(1)})
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-[12px] text-ink-faint">
                <span>{organ ? `${organ[0].toUpperCase()}${organ.slice(1)}: ` : ""}chance this year · over their life (an average person&apos;s)</span>
                {organ && (
                  <button type="button" className="underline decoration-dotted" onClick={() => setOrgan(null)}>
                    Show all
                  </button>
                )}
              </div>
              {shown.map((r) => (
                <button
                  key={r.outcome.id}
                  type="button"
                  onClick={() => setPicked(r.outcome.id)}
                  className={`grid w-full grid-cols-[minmax(0,1fr)_5rem_3.5rem] items-center gap-x-2 px-1 py-0.5 text-left text-[13px] ${chosen?.outcome.id === r.outcome.id ? "bg-panel-3" : "hover:bg-panel-2"}`}
                  aria-pressed={chosen?.outcome.id === r.outcome.id}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-ink">
                      {icon(r.outcome)} {r.outcome.name}
                    </span>
                    <span className="block truncate text-[12px] text-ink-faint">
                      {pctText(r.year)} this year · {r.outcome.id === "all" ? `${pctText(r.tenYears)} in 10 years (${pctText(r.avgTenYears)})` : `${pctText(r.lifetime)} lifetime (${pctText(r.avgLifetime)})`}
                    </span>
                  </span>
                  <RiskBar rr={r.rr} />
                  <span className="text-right tabular-nums" style={{ color: riskColour(r.rr) }}>
                    {timesText(r.rr)}
                  </span>
                </button>
              ))}
              <div className="grid grid-cols-[minmax(0,1fr)_5rem_3.5rem] gap-x-2 px-1 text-[10px] text-ink-faint">
                <span>🕯️ dying of it · 🎗️ 🩺 getting it</span>
                <span className="flex justify-between">
                  <span>¼</span>
                  <span>×1</span>
                  <span>×8</span>
                </span>
                <span className="text-right">vs average</span>
              </div>
            </div>
          </div>

          {chosen && <RiskDetail risk={chosen} hero={hero} baseline={baseline} />}

          {burden && <HealthyYears hero={hero} baseline={baseline} burden={burden} />}

          <details className="text-[14px] text-ink-dim">
            <summary className="cursor-pointer text-ink">What these numbers mean</summary>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <b>Absolute risk</b>: the chance something happens to your hero over a stretch of time: this year, the next ten years, or the rest of their life (to 100). The yearly chance is also called the <b>incidence rate</b>{" "}
                (for getting a disease) or the <b>hazard</b>; the chance over a stretch is the <b>cumulative incidence</b>.
              </li>
              <li>
                <b>Relative risk</b> (×): how many times an average person&apos;s yearly chance theirs is. ×2 is double; ×0.5 is half. Over time it&apos;s often a <b>hazard ratio</b>.
              </li>
              <li>
                <b>Odds ratio</b>: the odds (chance it happens ÷ chance it doesn&apos;t) against an average person&apos;s odds. For rare things it&apos;s almost the same as the relative risk; for common ones it&apos;s bigger.
              </li>
              <li>
                <b>Penetrance</b>: for a gene, the chance a carrier gets the disease by a given age (BRCA1: about 72% for breast cancer by 80).
              </li>
              <li>
                <b>Food and drugs</b>: the food studies compare people who eat more and less of something, who differ in other ways too, so they may overstate it. Salt is the exception: its effect on blood pressure is from randomised
                trials (🧪). Sugary drinks count through getting diabetes, and red meat through bowel cancer and getting diabetes; their harm through weight gain is in your hero&apos;s weight. Meat&apos;s hazard ratios for
                getting diabetes are Li 2024&apos;s: 1.15 (95% CI 1.11–1.20) per 50 g a day of processed meat and 1.10 (1.06–1.15) per 100 g a day of red meat that isn&apos;t processed; each further amount is assumed to
                multiply the risk by the same again, up to 100 g and 200 g a day. The drug studies compare regular or problem users with everyone of
                the same age and sex; users smoke and drink more than most, so setting those too counts some of it twice, and most of the people studied were under 50.
              </li>
              <li>
                <b>Getting diabetes</b>: a hero without diabetes can get it. Its yearly chance is the US rate of new cases at their age (CDC), raised or lowered by their weight, exercise, smoking, sugary drinks and food; from then
                on their risks carry the chance they have it by each age. Tick &ldquo;Has diabetes&rdquo; if they have it now.
              </li>
              <li>
                <SheetLinks ids={["healthratios", "healthmodel", "healthmeasures", "healthlife", "healthgenes", "healthexposures", "healthevidence"]} label="More on each, on a study sheet:" />
              </li>
              <li>
                <b>Competing risks</b>: lifetime chances allow for dying of something else first. A healthier hero lives longer, so their lifetime chance of diseases of old age (like Alzheimer&apos;s) can go up.
              </li>
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

function RiskDetail({ risk: r, hero, baseline }: { risk: Risk; hero: Hero; baseline: Baseline }) {
  const carrier = hero.sex === "F" && (hero.genes.brca1 || hero.genes.brca2) && (r.outcome.id === "breast" || r.outcome.id === "ovary");
  return (
    <div className="space-y-2 border-2 border-black bg-panel-2 p-3 text-[14px]">
      <div>
        <div className="text-[16px] text-ink">
          {icon(r.outcome)} {r.outcome.name} <span className="text-[12px] text-ink-faint">· 🔭 observational</span>
        </div>
        <p className="text-ink-dim">{r.outcome.about}</p>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {(
          [
            ["This year", r.year, r.avgYear],
            ["Next 10 years", r.tenYears, r.avgTenYears],
            ["Lifetime", r.lifetime, r.avgLifetime],
          ] as const
        ).map(([label, mine, avg]) =>
          r.outcome.id === "all" && label === "Lifetime" ? (
            <div key={label} className="border-2 border-black bg-panel p-1">
              <div className="text-[12px] text-ink-faint">Lifetime</div>
              <div className="text-ink">Certain</div>
              <div className="text-[12px] text-ink-faint">for everyone</div>
            </div>
          ) : (
            <div key={label} className="border-2 border-black bg-panel p-1">
              <div className="text-[12px] text-ink-faint">{label}</div>
              <div className="text-[17px] text-ink">{pctText(mine)}</div>
              <div className="text-[12px] text-ink-faint">average {pctText(avg)}</div>
            </div>
          ),
        )}
      </div>
      <p className="text-ink-dim">
        Relative risk <b style={{ color: riskColour(r.rr) }}>{timesText(r.rr)}</b> an average {hero.sex === "F" ? "woman" : "man"} of {hero.age}&apos;s this year; odds ratio {r.oddsRatio.toFixed(2)}.
        {carrier ? " For a BRCA carrier the yearly chance is the carriers' own (from 9,856 carriers followed over time), not the average person's raised." : ""}
      </p>
      {r.outcome.kind === "onset" && <DiabetesYears hero={hero} baseline={baseline} />}
      {r.effects.length > 0 && (
        <div>
          <div className="text-ink">What makes up {timesText(r.rr)}</div>
          <ul className="mt-1 space-y-1">
            {r.effects.map((e) => (
              <li key={e.factor} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-2">
                <span className="tabular-nums" style={{ color: riskColour(e.rr) }}>
                  {timesText(e.rr)}
                </span>
                <span className="min-w-0">
                  <span className="text-ink">{e.factor}</span>: {e.value}.{" "}
                  <a href={e.source.url} target="_blank" rel="noopener noreferrer" className="text-[12px] text-ink-faint underline decoration-dotted">
                    {e.source.label} ↗
                  </a>
                </span>
              </li>
            ))}
            {carrier && (
              <li className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-2">
                <span className="tabular-nums" style={{ color: riskColour(5) }}>
                  gene
                </span>
                <span>
                  <span className="text-ink">{hero.genes.brca1 ? "BRCA1" : "BRCA2"}</span>: the carriers&apos; own yearly rates.{" "}
                  <a href="https://pubmed.ncbi.nlm.nih.gov/28632866/" target="_blank" rel="noopener noreferrer" className="text-[12px] text-ink-faint underline decoration-dotted">
                    Kuchenbaecker et al., JAMA 2017 ↗
                  </a>
                </span>
              </li>
            )}
          </ul>
          <p className="mt-1 text-[12px] text-ink-faint">
            Each factor is set against the average person of the same age and sex (so a habit most people share counts for little), and they&apos;re multiplied together as if each acted on its own. In real people they overlap
            (smokers drink more, heavier people exercise less), so the total can overstate it. How US adults are spread across each factor is from survey data: NHIS 2019 (smoking), NHANES 2017–2020 (weight, blood
            pressure, cholesterol, exercise, drinking) and NCI&apos;s published usual intakes (food). Weight&apos;s heart disease and stroke risk leaves out its part through blood pressure (Lu 2014), as the hero&apos;s
            blood pressure is counted on its own; its smaller part through cholesterol is still counted twice. Assumptions where no figure exists: family history is set against no family history (how common each kind is
            isn&apos;t known well enough here to set it against the average person, so these risks run a little high for everyone); fruit and vegetables&apos; spread across people adds NCI&apos;s two spreads slice by
            slice (as if people who eat more of one eat more of the other).
          </p>
        </div>
      )}
      <p className="text-[12px] text-ink-faint">
        The average person&apos;s chances: {r.outcome.kind === "death" ? baseline.deaths.source : r.outcome.kind === "onset" ? "CDC National Diabetes Statistics Report 2020 (new cases, 2017–2018)" : baseline.cancers.source}. Risks over time assume your hero&apos;s habits stay as they are and that the death rates of 2019 hold,
        allowing for dying of something else first. Relative risks from observational studies can be biased: people who differ in one habit differ in others too (confounding), and habits are mostly self-reported.
      </p>
    </div>
  );
}

/** The chance the hero has diabetes at each later age, and what it does to their other risks. */
function DiabetesYears({ hero, baseline }: { hero: Hero; baseline: Baseline }) {
  const ages = [10, 20, 30, 40].map((d) => hero.age + d).filter((a) => a <= 100);
  return (
    <div className="space-y-1">
      <div className="text-ink">The chance they have it by then</div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {ages.map((a) => (
          <div key={a} className="border-2 border-black bg-panel p-1">
            <div className="text-[12px] text-ink-faint">At {a}</div>
            <div className="text-[16px] text-ink">{pctText(diabetesState(baseline, hero, a + 0.5).hero)}</div>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-ink-faint">
        Each year, those without it get it at their yearly chance, and those with it die 1.8 times as often (ERFC 2011). In those later years, diabetes raises heart disease and stroke (×2.0) and dying of any cause (×1.8) in
        proportion to the chance they have it, and counts its years lived with illness, so it shows in your hero&apos;s lifetime risks, life expectancy and healthy years. Their weight, exercise, smoking and food already carry
        what those do through diabetes in their own relative risks, so there it&apos;s set against someone like them: what&apos;s added is whether they have it now and, for sugary drinks, the extra chance of getting it.
      </p>
    </div>
  );
}

/**
 * The hero's healthy years: how many of the years they can expect are healthy ones (healthy life expectancy), against the
 * average person of their age and sex and a healthy twin; what each habit costs them in healthy years; and this year's
 * healthy years lost (DALYs) by cause.
 */
function HealthyYears({ hero, baseline, burden }: { hero: Hero; baseline: Baseline; burden: Burden }) {
  const mine = useMemo(() => healthyLife(baseline, burden, hero), [baseline, burden, hero]);
  const avg = useMemo(() => healthyLife(baseline, burden, hero, true), [baseline, burden, hero]);
  const twin = useMemo(() => healthyLife(baseline, burden, healthyTwin(hero)), [baseline, burden, hero]);
  const costs = useMemo(() => habitCosts(baseline, burden, hero), [baseline, burden, hero]);
  const year = useMemo(() => heroBurden(baseline, burden, hero), [baseline, burden, hero]);
  const one = (x: number) => x.toFixed(1);
  const widest = Math.max(twin.life, mine.life, avg.life, 1);
  const bar = (label: string, l: { life: number; healthy: number }, strong = false) => (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)_5.5rem] items-center gap-x-2 text-[13px]">
      <span className={strong ? "text-ink" : "text-ink-faint"}>{label}</span>
      <span className="flex h-3" aria-hidden="true">
        <span style={{ width: `${(100 * l.healthy) / widest}%`, background: "#40e081" }} />
        <span style={{ width: `${(100 * (l.life - l.healthy)) / widest}%`, background: "#ffc93a" }} />
      </span>
      <span className="text-right tabular-nums text-ink-dim">
        {one(l.healthy)} <span className="text-ink-faint">of {one(l.life)}</span>
      </span>
    </div>
  );
  const topYear = Math.max(...year.byCause.map((r) => Math.max(r.hero, r.average)), 1e-9);
  return (
    <div className="space-y-3 border-2 border-black bg-panel p-3 text-[14px]">
      <div>
        <div className="text-[16px] text-ink">🕰️ Healthy years</div>
        <p className="text-ink-dim">
          Of the {one(mine.life)} years your hero can expect, about {one(mine.healthy)} in good health (healthy life expectancy): the rest lived with illness or disability, weighted by how much each takes.
        </p>
      </div>
      <div className="space-y-1">
        {bar("Your hero", mine, true)}
        {bar(`Average ${hero.sex === "F" ? "woman" : "man"}`, avg)}
        {bar("Healthy twin", twin)}
        <div className="flex flex-wrap gap-x-3 text-[11px] text-ink-faint">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5" style={{ background: "#40e081" }} /> healthy years
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5" style={{ background: "#ffc93a" }} /> years with illness
          </span>
          <span>
            Healthy twin: same age, sex, height and home; never smoked, BMI 22.5, 115 mmHg, 170 mg/dL, 300 minutes&apos; exercise a week, no alcohol, diabetes, processed or red meat, sugary drinks or drugs, at least 10
            servings of fruit and veg and 3 of whole grains a day, 5 handfuls of nuts a week, and no more than 2 g of sodium a day.
          </span>
        </div>
      </div>

      <div>
        <div className="text-ink">What their habits cost</div>
        {costs.length ? (
          <ul className="mt-1 space-y-1">
            {costs.map((c) => (
              <li key={c.factor} className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-x-2 text-[13px]">
                <span className="min-w-0">
                  <span className="text-ink">{c.factor}</span> <span className="text-ink-faint">(with {c.instead})</span>
                </span>
                <span className="text-right tabular-nums" style={{ color: riskColour(c.healthy > 3 ? 5 : c.healthy > 1 ? 3 : 1.5) }}>
                  +{one(c.healthy)} healthy yrs
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-dim">Nothing to gain: your hero&apos;s habits are already healthy ones.</p>
        )}
        {costs.length > 0 && (
          <p className="mt-1 text-[12px] text-ink-faint">
            Each with only that one thing changed, from today. These follow from observational studies (people who already live that way), so they&apos;re what the studies&apos; associations imply, not proven gains; and
            they overlap, so they don&apos;t add up.
          </p>
        )}
        <p className="mt-1 text-[12px] text-ink-faint">
          The healthy years your hero would gain with each changed and everything else the same: their share of the burden of disease, the &ldquo;potential&rdquo; burden a habit adds. Changing several adds up to less than the sum,
          since each removes some of the same risk.
        </p>
      </div>

      <div>
        <div className="text-ink">Healthy years lost this year (DALYs)</div>
        <p className="text-[12px] text-ink-faint">
          {year.total.toFixed(3)} for your hero against {year.average.toFixed(3)} for an average {hero.sex === "F" ? "woman" : "man"} of {hero.age}: each cause&apos;s DALYs a year per person at that age, times your hero&apos;s relative
          risk for it.
        </p>
        <div className="mt-1 space-y-0.5">
          {year.byCause
            .filter((r) => r.hero > 0.0005 || r.average > 0.0005)
            .slice(0, 10)
            .map((r) => (
              <div key={r.id} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_3.5rem] items-center gap-x-2 text-[13px]">
                <span className="truncate text-ink">{r.name}</span>
                <span className="relative block h-3" aria-hidden="true">
                  <span className="absolute inset-y-0 left-0" style={{ width: `${(100 * r.hero) / topYear}%`, background: riskColour(r.average > 0 ? r.hero / r.average : 1) }} />
                  <span className="absolute inset-y-0 w-0.5 bg-ink" style={{ left: `${(100 * r.average) / topYear}%` }} title="An average person's" />
                </span>
                <span className="text-right tabular-nums text-ink-dim">{r.hero.toFixed(3)}</span>
              </div>
            ))}
          <div className="text-[11px] text-ink-faint">The bar is your hero&apos;s; the line, an average person&apos;s. &ldquo;Everything else&rdquo; is every other cause on WHO&apos;s list, at the average.</div>
        </div>
      </div>

      <p className="text-[12px] text-ink-faint">
        From {burden.source}, with your hero&apos;s relative risks (above) applied to the causes they cover, and assumed to raise years lived with illness as much as deaths. DALYs measure a year&apos;s burden; over a lifetime,
        healthy years are the fairer measure (adding one person&apos;s DALYs over a whole life misleads, since a longer life gathers more years of illness).
      </p>
    </div>
  );
}
