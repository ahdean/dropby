"use client";

import { useMemo, useState } from "react";
import { Choice, Cite, ShareBar, Waiting, link, pos, useData } from "./bits";
import { TrialsVsCohorts } from "./TrialsCheck";
import {
  attenuation,
  confounded,
  daysNeeded,
  eValue,
  lead,
  leftOver,
  loadEvidence,
  loadNhanes,
  seen,
  seenByTenths,
  type Evidence,
  type Nhanes,
  type Shape,
} from "@/lib/health/nutrition";
import { DIET_US } from "@/lib/health/survey-data";

const EATERS = "var(--color-ink)";
const SELECT = "min-w-0 border-2 border-black bg-panel px-1 py-0.5 text-[15px] text-ink";
/** Its food in evidence.json, for the groups in the survey file that go by another name. */
const EXP: Record<string, string> = { fries: "potatofried" };

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={`why-${id}`} className="scroll-mt-4 space-y-3 border-t-2 border-black pt-3">
      <h3 className="text-[19px] leading-tight text-ink">{title}</h3>
      {children}
    </section>
  );
}
function Demo({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 border-2 border-black bg-panel p-2 sm:p-3">
      <h4 className="text-[16px] text-ink">{title}</h4>
      {children}
    </div>
  );
}
const P = ({ children }: { children: React.ReactNode }) => <p className="max-w-[46rem] text-[15px] leading-snug text-ink-dim">{children}</p>;
const Note = ({ children }: { children: React.ReactNode }) => <p className="max-w-[46rem] text-[13px] text-ink-faint">{children}</p>;
const List = ({ children }: { children: React.ReactNode }) => <ul className="max-w-[46rem] list-disc space-y-1.5 pl-5 text-[15px] leading-snug text-ink-dim">{children}</ul>;
const B = ({ children }: { children: React.ReactNode }) => <span className="text-ink">{children}</span>;

function FoodSelect({ d, value, onChange, label = "Food" }: { d: Nhanes; value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-[14px] text-ink-dim">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={SELECT}>
        {Object.entries(d.groups).map(([k, g]) => (
          <option key={k} value={k}>
            {g.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Slider({ label, value, min, max, step, onChange, text }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; text: string }) {
  return (
    <label className="block text-[14px] text-ink-dim">
      <span className="flex justify-between gap-2">
        <span>{label}</span>
        <span className="whitespace-nowrap tabular-nums text-ink">{text}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--color-locked)]" />
    </label>
  );
}

/** What people who eat a food are like, against people who don't: a pair of dots a trait. */
export function TraitGaps({ group }: { group: string }) {
  const d = useData(loadNhanes);
  if (!d) return <Waiting data={d} />;
  const g = d.groups[group];
  if (!g) return null;
  return (
    <div className="space-y-1.5">
      <p className="flex flex-wrap gap-x-4 text-[13px] text-ink-dim">
        <span>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full" style={{ background: EATERS }} />
          ate it ({Math.round(g.ate[0])}% of US adults, on either of two days)
        </span>
        <span>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full border-2 border-ink-dim bg-panel" />
          didn&apos;t
        </span>
      </p>
      {Object.entries(d.traits).map(([k, name]) => {
        const [a, b] = [g.who[k][0][0], g.who[k][1][0]];
        return (
          <div key={k} className="grid grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-x-3 text-[14px] sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_7.5rem]">
            <span className="col-span-2 text-ink-dim sm:col-span-1">{name}</span>
            <span className="relative block h-5" aria-hidden="true">
              <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
              <span className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-faint" style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(a - b)}%` }} />
              <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink-dim bg-panel" style={{ left: `${b}%` }} />
              <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[var(--color-panel)]" style={{ left: `${a}%`, background: EATERS }} />
            </span>
            <span className="whitespace-nowrap text-right tabular-nums text-ink">
              {Math.round(a)}% <span className="text-ink-faint">against {Math.round(b)}%</span>
            </span>
          </div>
        );
      })}
      <Note>
        US adults, {d.source} ({d.n.toLocaleString("en-US")} people), evened out for age. Worked out here. Two days aren&apos;t what someone usually eats, which blurs these gaps too.
      </Note>
    </div>
  );
}

/** Smoking and not exercising, and what each does to the risk of dying: the best-measured habits there are. */
const SMOKE_RR = 2.8;
const INACTIVE_RR = 1 / 0.69;

function Harmless({ d, ev }: { d: Nhanes; ev: Evidence }) {
  const [food, setFood] = useState("nuts");
  const [removed, setRemoved] = useState(0);
  const g = d.groups[food];
  const share = (k: string, i: 0 | 1) => g.who[k][i][0] / 100;
  const smoke = confounded(share("smoke", 0), share("smoke", 1), SMOKE_RR);
  const lazy = confounded(1 - share("active", 0), 1 - share("active", 1), INACTIVE_RR);
  const both = leftOver(smoke * lazy, removed / 100);
  const real = lead(ev.rows, EXP[food] ?? food, "death");
  const [a, b] = [0.6, 1.67];
  const bar = (label: string, v: number, text: string) => (
    <div className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-x-3 text-[14px] sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_6.5rem]">
      <span className="col-span-2 text-ink-dim sm:col-span-1">{label}</span>
      <span className="relative block h-5" aria-hidden="true">
        <span className="absolute inset-y-0 w-px bg-ink-faint" style={{ left: `${pos(1, a, b)}%` }} />
        <span className="absolute inset-y-1" style={{ left: `${pos(Math.min(v, 1), a, b)}%`, width: `${Math.max(0.6, pos(Math.max(v, 1), a, b) - pos(Math.min(v, 1), a, b))}%`, background: v < 0.995 ? "var(--color-free)" : v > 1.005 ? "var(--color-danger)" : "var(--color-ink-faint)" }} />
      </span>
      <span className="text-right tabular-nums text-ink">{text}</span>
    </div>
  );
  return (
    <Demo title="Make a harmless food look good">
      <P>
        Suppose the food does nothing at all. The people who eat it still smoke less, or exercise more. This is the false risk ratio for dying that those two habits would make on their own.
      </P>
      <FoodSelect d={d} value={food} onChange={setFood} />
      <Slider label="How much of it the study manages to adjust away" value={removed} min={0} max={100} step={5} onChange={setRemoved} text={`${removed}%`} />
      <div className="space-y-1">
        {bar("From smoking alone", leftOver(smoke, removed / 100), leftOver(smoke, removed / 100).toFixed(2))}
        {bar("From exercise alone", leftOver(lazy, removed / 100), leftOver(lazy, removed / 100).toFixed(2))}
        {bar("Both together", both, both.toFixed(2))}
        {real && bar(`What a review reports, ${real.per}`, Number(real.v), `${real.m} ${real.v}`)}
      </div>
      <Note>
        🧮 Worked out here, with the shares above. Smoking multiplies the risk of dying by 2.8 (men, against never smoking; <Cite id={23343064}>Thun 2013</Cite>) and no exercise by 1.45 (1 ÷ 0.69, against meeting the guidelines; <Cite id={25844730}>Arem 2015</Cite>). It
        assumes the two habits are unrelated and counts former smokers as non-smokers. Reviews pool studies that did adjust for both, so compare it with a high setting. It leaves out everything else that differs: money, schooling, weight, doctors&apos; visits and the
        rest of the diet.
      </Note>
    </Demo>
  );
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

function Packages({ d }: { d: Nhanes }) {
  const [food, setFood] = useState("wholegrain");
  const g = d.groups[food];
  const rows = Object.entries(g.with)
    .map(([k, [a, b]]) => ({ k, a, b }))
    .sort((x, y) => y.a - y.b - (x.a - x.b));
  return (
    <Demo title="What else they eat">
      <FoodSelect d={d} value={food} onChange={setFood} label="People who ate" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-x-4 gap-y-0.5 text-[14px] tabular-nums">
        <span className="text-[12px] text-ink-faint">also ate</span>
        <span className="text-right text-[12px] text-ink-faint">they did</span>
        <span className="text-right text-[12px] text-ink-faint">others did</span>
        <span className="text-right text-[12px] text-ink-faint">gap</span>
        {rows.map(({ k, a, b }) => (
          <div key={k} className="contents">
            <span className="text-ink-dim">{d.groups[k].label}</span>
            <span className="text-right text-ink">{Math.round(a)}%</span>
            <span className="text-right text-ink-dim">{Math.round(b)}%</span>
            <span className="text-right text-ink">
              {signed(Math.round(a) - Math.round(b))}
            </span>
          </div>
        ))}
      </div>
      <Note>🧮 US adults, {d.source}, on either of two days, evened out for age. Worked out here.</Note>
    </Demo>
  );
}

function Days({ d }: { d: Nhanes }) {
  const [r, setR] = useState<"0.9" | "0.8">("0.9");
  const rows = Object.values(d.days)
    .map((x) => ({ ...x, n: Math.max(1, Math.ceil(daysNeeded(x.icc, Number(r)))) }))
    .sort((a, b) => a.n - b.n);
  const max = rows[rows.length - 1].n;
  return (
    <Demo title="How many days would you have to write down?">
      <P>If you eat fish twice a week, most single days say you never do. These are the days of perfect records it takes to know what someone usually eats.</P>
      <Choice
        options={[
          ["0.9", "Know it well (r = 0.9)"],
          ["0.8", "Know it fairly well (r = 0.8)"],
        ]}
        value={r}
        onChange={setR}
        label="How well"
      />
      <div className="space-y-0.5">
        {rows.map((x) => (
          <ShareBar key={x.label} label={x.label} value={x.n} max={max} text={`${x.n} ${x.n === 1 ? "day" : "days"}`} colour={x.food ? "var(--color-ink-dim)" : "var(--color-locked)"} />
        ))}
      </div>
      <Note>
        🧮 Worked out here from how alike two recalled days are for the same person ({d.source}), with the usual formula, days = r² ÷ (1 − r²) × (1 − ICC) ÷ ICC. Grey: foods; amber: nutrients per calorie, and energy. Most big studies have one questionnaire, or a day
        or two of recall.
      </Note>
    </Demo>
  );
}

function Blur({ d }: { d: Nhanes }) {
  const [food, setFood] = useState("redmeat");
  const [days, setDays] = useState(2);
  const [truth, setTruth] = useState(1.5);
  const f = attenuation(d.days[food].icc, days);
  const got = seen(truth, f);
  return (
    <Demo title="What the mistakes do to the answer">
      <label className="flex flex-wrap items-center gap-2 text-[14px] text-ink-dim">
        Food
        <select value={food} onChange={(e) => setFood(e.target.value)} className={SELECT}>
          {Object.entries(d.days)
            .filter(([, x]) => x.food)
            .map(([k, x]) => (
              <option key={k} value={k}>
                {x.label}
              </option>
            ))}
        </select>
      </label>
      <Slider label="Days each person writes down" value={days} min={1} max={30} step={1} onChange={setDays} text={String(days)} />
      <Slider label="The true risk ratio" value={truth} min={1.1} max={3} step={0.1} onChange={setTruth} text={truth.toFixed(1)} />
      <div className="flex flex-wrap gap-x-8 gap-y-1">
        <div>
          <div className="text-[13px] text-ink-faint">The truth</div>
          <div className="text-[26px] tabular-nums leading-tight text-ink">{truth.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-[13px] text-ink-faint">What the study sees</div>
          <div className="text-[26px] tabular-nums leading-tight text-ink">{got.toFixed(2)}</div>
        </div>
        <div>
          <div className="text-[13px] text-ink-faint">Of the link, left</div>
          <div className="text-[26px] tabular-nums leading-tight text-ink">{Math.round(100 * f)}%</div>
        </div>
      </div>
      <Note>🧮 Worked out here, for random day-to-day error only (seen = truth to the power λ, where λ = days × ICC ÷ (1 + (days − 1) × ICC)). People also shade their answers, which this leaves out.</Note>
    </Demo>
  );
}

const SHAPES: [Shape, string][] = [
  ["straight", "Each serving adds risk"],
  ["threshold", "Safe up to a point"],
  ["jcurve", "A little is best"],
];
const QUALITY = [
  ["0.7", "Good (like coffee)"],
  ["0.3", "Middling (like nuts)"],
  ["0.12", "Poor (like fish)"],
] as const;

function SeenCurve() {
  const [shape, setShape] = useState<Shape>("threshold");
  const [icc, setIcc] = useState<(typeof QUALITY)[number][0]>("0.12");
  const truth = useMemo(() => seenByTenths(shape, 1), [shape]);
  const got = useMemo(() => seenByTenths(shape, Number(icc)), [shape, icc]);
  const W = 360;
  const H = 210;
  const [lo, hi] = [0.7, 2];
  const x = (i: number) => 34 + (i * (W - 34 - 60)) / 9;
  // Rounded, so the server and the browser (whose logarithms can differ in the last digit) draw the same.
  const y = (v: number) => Math.round((12 + (H - 48) * (1 - Math.log(v / lo) / Math.log(hi / lo))) * 100) / 100;
  const line = (l: number[]) => `M${l.map((v, i) => `${x(i)},${y(v)}`).join("L")}`;
  // Labels at the lines' ends, kept apart.
  const [yt, yg] = [y(truth[9]), y(got[9])];
  const gap = Math.abs(yt - yg) < 16 ? (16 - Math.abs(yt - yg)) / 2 : 0;
  const up = yt <= yg ? -1 : 1;
  return (
    <Demo title="Simulated: the curve that's true, and the curve a study draws">
      <Choice options={SHAPES} value={shape} onChange={setShape} label="The true curve" />
      <Choice options={QUALITY} value={icc} onChange={setIcc} label="How well diet is measured" />
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full max-w-[36rem]" role="img" aria-label={`Simulated risk by tenths of intake. True: ${truth.map((v) => v.toFixed(2)).join(", ")}. As a study sees it: ${got.map((v) => v.toFixed(2)).join(", ")}`}>
        {[0.7, 1, 1.4, 2].map((v) => (
          <g key={v}>
            <line x1={34} x2={W - 60} y1={y(v)} y2={y(v)} stroke={v === 1 ? "var(--color-ink-faint)" : "var(--color-line)"} />
            <text x={29} y={y(v) + 4} textAnchor="end" className="fill-[var(--color-ink-faint)] text-[12px]">
              {v}
            </text>
          </g>
        ))}
        <path d={line(truth)} fill="none" stroke="var(--color-ink-faint)" strokeWidth={2} strokeDasharray="5 4" />
        <path d={line(got)} fill="none" stroke="var(--color-locked)" strokeWidth={2.5} />
        {got.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={4} fill="var(--color-locked)" stroke="var(--color-panel)" strokeWidth={1.5}>
            <title>{`Tenth ${i + 1}: true ${truth[i].toFixed(2)}, seen ${v.toFixed(2)}`}</title>
          </circle>
        ))}
        <text x={x(9) + 8} y={yt + 4 + up * gap} className="fill-[var(--color-ink-dim)] text-[12px]">
          the truth
        </text>
        <text x={x(9) + 8} y={yg + 4 - up * gap} className="fill-[var(--color-ink)] text-[12px]">
          as seen
        </text>
        <text x={34} y={H - 16} className="fill-[var(--color-ink-faint)] text-[12px]">
          say they eat least
        </text>
        <text x={W - 60} y={H - 16} textAnchor="end" className="fill-[var(--color-ink-faint)] text-[12px]">
          most
        </text>
        <text x={34} y={H - 2} className="fill-[var(--color-ink-faint)] text-[11px]">
          simulated: 20,000 made-up people in ten equal groups
        </text>
      </svg>
      <P>
        With poor measurement every shape turns into much the same gentle slope. A safe amount disappears, and so does a &ldquo;little is best&rdquo;. <Cite id={21823979}>Rhomberg 2011</Cite> shows the same for exposures of every kind.
      </P>
    </Demo>
  );
}

/** How much cured meat US adults usually eat, laid along the diabetes curve's amounts. */
function WhoEatsThatMuch({ ev }: { ev: Evidence }) {
  const curve = ev.curves.find((c) => c.exp === "procmeat");
  if (!curve) return null;
  const max = curve.p[curve.p.length - 1][0];
  const G = 28.3495;
  const rows = (["M", "F"] as const).map((s) => ({ s, p: DIET_US.curedMeat[s][1].map((v) => v * G) }));
  return (
    <Demo title="Hardly anyone eats the amounts at the end of the curve">
      <P>
        Processed meat&apos;s curve for diabetes runs to {max} g a day. This is what US adults of 31 to 50 usually eat: the box holds the middle half of people, the line runs from the lowest 5% to the highest 5%.
      </P>
      <div className="space-y-2">
        {rows.map(({ s, p: [, p5, , p25, p50, p75, , p95] }) => (
          <div key={s} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-2 text-[14px]">
            <span className="text-ink-dim">{s === "M" ? "Men" : "Women"}</span>
            <span className="relative block h-7" title={`Half eat under ${Math.round(p50)} g a day; one in twenty over ${Math.round(p95)} g`}>
              <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
              <span className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-dim" style={{ left: `${(100 * p5) / max}%`, width: `${(100 * (p95 - p5)) / max}%` }} />
              <span className="absolute inset-y-1 border-2 border-black" style={{ left: `${(100 * p25) / max}%`, width: `${(100 * (p75 - p25)) / max}%`, background: "var(--color-locked)" }} />
              <span className="absolute inset-y-1 w-0.5 bg-ink" style={{ left: `${(100 * p50) / max}%` }} />
            </span>
            <span />
            <span className="text-[13px] tabular-nums text-ink">
              half eat under {Math.round(p50)} g, 1 in 20 over {Math.round(p95)} g
            </span>
          </div>
        ))}
        <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2 text-[12px] text-ink-faint" aria-hidden="true">
          <span />
          <span className="relative block h-4 border-t border-ink-faint">
            {curve.p
              .filter((p) => p[0] % 40 === 0 || p[0] === max)
              .map((p) => (
                <span key={p[0]} className={`absolute whitespace-nowrap ${p[0] === max ? "-translate-x-full" : p[0] ? "-translate-x-1/2" : ""}`} style={{ left: `${(100 * p[0]) / max}%` }}>
                  {p[0]}
                  {p[0] === max ? " g" : ""}
                </span>
              ))}
          </span>
        </div>
      </div>
      <Note>
        Usual intakes of cured meat, National Cancer Institute from NHANES 2007–2010, turned from ounces into grams here. The curve: <Cite id={Number(curve.pmid)}>{`${curve.author} ${curve.year}`}</Cite>, which pools studies from countries that eat more and less.
      </Note>
    </Demo>
  );
}

const PARTS: [string, string][] = [
  ["kinds", "Trials or watching"],
  ["confound", "Confounding"],
  ["package", "Foods come together"],
  ["measure", "Measuring diet"],
  ["who", "Who is studied"],
  ["first", "Which came first"],
  ["publish", "What gets published"],
  ["amount", "How much?"],
  ["believe", "What to believe"],
];

/** Why the effect of one food, and of an amount of it, is so hard to know: with real numbers and demos to move. */
export function WhyHard() {
  const d = useData(loadNhanes);
  const ev = useData(loadEvidence);
  const [who, setWho] = useState("nuts");
  const vegDeath = ev && lead(ev.rows, "veg", "death");
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <P>
          Few people doubt that what you eat matters. Showing what <B>one food</B> does, and <B>how much of it</B>, is far harder. The effects are small, nobody lives on one food, and almost everything known about people&apos;s diets is what they said they ate. This page
          goes through each problem with real numbers. The boxed parts can be moved.
        </P>
        <nav aria-label="On this page" className="flex flex-wrap gap-x-3 gap-y-1 text-[14px]">
          {PARTS.map(([id, name], i) => (
            <a key={id} href={`#why-${id}`} className={`text-ink-dim ${link}`}>
              {i + 1}. {name}
            </a>
          ))}
        </nav>
      </div>

      <Section id="kinds" title="1. Two ways to find out, and what each can't do">
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="border-2 border-black bg-panel p-2 text-[14px] text-ink-dim">
            <div className="text-[16px] text-ink">🔭 Cohorts watch</div>
            Ask many thousands of people what they eat, wait years, and count who falls ill. <B>Good at:</B> real diseases, real amounts, whole lives. <B>Can&apos;t:</B> tell what the food did from what its eaters are like. Nobody was assigned to anything.
          </div>
          <div className="border-2 border-black bg-panel p-2 text-[14px] text-ink-dim">
            <div className="text-[16px] text-ink">🧪 Trials decide by chance</div>
            Chance picks who eats what, so the groups start out alike in every way, even ones nobody thought of. <B>Good at:</B> cause. <B>Can&apos;t:</B> easily last decades, keep people on a diet, or hide a steak from the person eating it.
          </div>
          <div className="border-2 border-black bg-panel p-2 text-[14px] text-ink-dim">
            <div className="text-[16px] text-ink">🧬 Genes stand in</div>
            Some genes make people drink less alcohol or milk, and which ones you get is chance. <B>Good at:</B> avoiding both habits and early illness. <B>Can&apos;t:</B> cover most foods, or rule out that the gene does something else.
          </div>
        </div>
        <P>Three famous trials show why a trial isn&apos;t always the last word:</P>
        <List>
          <li>
            <B>Big and long, but a small change.</B> The Women&apos;s Health Initiative asked 48,835 women to eat less fat for eight years. Fat fell by 8.2% of their calories. Heart disease didn&apos;t: hazard ratio 0.97 (0.90 to 1.06). Was fat harmless, or was the change
            too small? <Cite id={16467234}>Howard 2006</Cite>
          </li>
          <li>
            <B>A clear answer, with faults.</B> PREDIMED gave 7,447 people a Mediterranean diet with free olive oil or nuts, or low-fat advice. Heart attacks, strokes and heart deaths fell: 0.69 (0.53 to 0.91) with oil, 0.72 (0.54 to 0.95) with nuts. It was taken back and
            published again in 2018 because some people hadn&apos;t been assigned by chance; leaving them out gave a similar answer. It tested a whole diet, not one food. <Cite id={29897866}>Estruch 2018</Cite>
          </li>
          <li>
            <B>Perfect control, no diseases.</B> Twenty people lived in a clinic and ate ultra-processed food for two weeks and unprocessed for two. They ate 508 kcal a day more on the ultra-processed diet. No one can live in a clinic until they have a heart attack.{" "}
            <Cite id={31105044}>Hall 2019</Cite>
          </li>
        </List>
        <P>
          <B>So do trials and cohorts agree?</B> More often than people think, when they ask the same question:
        </P>
        <TrialsVsCohorts />
      </Section>

      <Section id="confound" title="2. Confounding: the people are different, not just the food">
        <P>
          A confounder is anything that goes with both the food and the disease. If nut eaters smoke less, nuts will look good for the heart even if they do nothing. This is the biggest problem in the field, because hardly any habit is as tied to money, schooling and
          caring about your health as what you eat.
        </P>
        {d ? (
          <Demo title="Who eats it?">
            <FoodSelect d={d} value={who} onChange={setWho} />
            <TraitGaps group={who} />
          </Demo>
        ) : (
          <Waiting data={d} />
        )}
        {d && ev && <Harmless d={d} ev={ev} />}
        <P>
          <B>&ldquo;But they adjusted for that.&rdquo;</B> Studies do, and it helps. It can&apos;t finish the job:
        </P>
        <List>
          <li>
            <B>You can only adjust for what you measured, as well as you measured it.</B> &ldquo;Smoker, yes or no&rdquo; doesn&apos;t separate two cigarettes from forty. What&apos;s left over still leaks into the food. Simulations show this alone can make links as large as the
            ones usually reported. <Cite id={17615092}>Fewell 2007</Cite>
          </li>
          <li>
            <B>Raw vegetables protect the heart, and cooked ones don&apos;t?</B> In 399,586 British adults, the most raw vegetables went with less cardiovascular disease (0.89, 0.83 to 0.95) and the most cooked with none less (1.00, 0.91 to 1.09). Adjusting had already cut
            the strength of the raw link by 82%. The authors think what remained is mostly, or all, other habits. <Cite id={35265657}>Feng 2022</Cite>
          </li>
          <li>
            <B>Even dummy pills look like they save lives.</B> People who take their placebo faithfully die less than people who don&apos;t: odds ratio 0.56 (0.43 to 0.74). In one trial 15.1% of faithful placebo takers died in five years, and 28.3% of the rest. The pill was
            empty, so the difference is the kind of person. <Cite id={16790458}>Simpson 2006</Cite>, <Cite id={6999345}>Coronary Drug Project 1980</Cite>
          </li>
          <li>
            <B>Check with an outcome it can&apos;t cause.</B> After adjusting, more television went with heart deaths (1.09) and nearly as much with accidental deaths (1.06, 0.98 to 1.15). Television hardly causes accidents, so most of the first link is probably other things
            too. Food studies rarely run this check. <Cite id={31959721}>Hamer 2020</Cite>
          </li>
          <li>
            <B>It has fooled everyone before.</B> People with more vitamin C in their blood have much less heart disease. Trials gave people vitamin C, and nothing happened. <Cite id={15158637}>Lawlor 2004</Cite> called them &ldquo;those confounded vitamins&rdquo;.
          </li>
          <li>
            <B>Adjusting can also overdo it.</B> If sugary drinks cause diabetes by adding weight, adjusting for weight removes a real part of their effect. Studies choose differently, and so get different answers.
          </li>
        </List>
        {vegDeath && (
          <P>
            <B>How strong would the missing thing have to be?</B> For a link the size of vegetables and death, {vegDeath.m} {vegDeath.v}, a habit linked with both by a risk ratio of {eValue(Number(vegDeath.v)).toFixed(2)} would be enough (its E-value,{" "}
            <Cite id={28693043}>VanderWeele 2017</Cite>, worked out here). Smoking&apos;s link with death is 2.80. Most foods&apos; links are this small, which is why they&apos;re so easily made by something else.
          </P>
        )}
      </Section>

      <Section id="package" title="3. Foods come in packages">
        <P>
          Nobody adds one food and changes nothing else. People who eat whole-grain bread also eat more fruit, nuts and fish, and fewer fries. Studies try to separate them, but when foods travel together there are few people who eat one without the others, and the answer
          rests on those few.
        </P>
        {d && <Packages d={d} />}
        <P>
          <B>Compared with what?</B> People&apos;s total calories don&apos;t change much, so eating less of one food means eating more of another. &ldquo;Less red meat&rdquo; could mean more beans or more white bread. Most studies hold calories fixed, which quietly compares the
          food with a mixture of everything else in that country&apos;s diet. That&apos;s one reason butter looks harmless on its own and worse than olive oil when the two are set against each other. <Cite id={33300036}>Ibsen 2021</Cite>,{" "}
          <Cite id={36223891}>Tomova 2022</Cite>
        </P>
      </Section>

      <Section id="measure" title="4. Measuring what people eat">
        <P>Smoking is easy to ask about. Food isn&apos;t: it changes daily, comes mixed together, is easy to forget, and people know which answers sound good. There are four separate questions, and each goes wrong in its own way.</P>
        <h4 className="text-[17px] text-ink">Do you eat it at all, and how often?</h4>
        {d && <Days d={d} />}
        <P>
          The other tool is a questionnaire about the past year: &ldquo;how often do you eat spinach?&rdquo;. Set against weeks of careful diaries, the match runs from 0.17 for some nuts to 0.95 for bananas, where 1 is perfect. Average: 0.63.{" "}
          <Cite id={8320406}>Feskanich 1993</Cite>
        </P>
        <h4 className="text-[17px] text-ink">How much?</h4>
        <List>
          <li>
            Shown photographs of portions, only 51.6% of people came within a quarter of what they had really served themselves the day before. Curry sauce was guessed 29.8% too low and margarine 34.0% too high. <Cite id={36452397}>Shinozaki 2022</Cite>
          </li>
          <li>
            Many questionnaires don&apos;t ask, and give everyone the same portion. That costs less than you&apos;d think, since how often explains about 84% of the differences between people. <Cite id={12566492}>Noethlings 2003</Cite> But it means the grams in &ldquo;per 50 g a
            day&rdquo; are often times-a-week multiplied by a standard portion.
          </li>
        </List>
        <h4 className="text-[17px] text-ink">What kind?</h4>
        <List>
          <li>
            <B>Whole grain</B> has at least five definitions. By the strictest, US adults eat 0.53 ounces a day; by the loosest, 1.05. <Cite id={36446403}>Du 2022</Cite>
          </li>
          <li>
            <B>Coffee</B>: Norwegian men who drank it filtered died less than non-drinkers (0.85, 0.82 to 0.90); with unfiltered coffee the difference was small and unclear (0.96, 0.91 to 1.01). Most studies never ask. <Cite id={32320635}>Tverdal 2020</Cite>
          </li>
          <li>
            <B>A drink</B> is anything from 8 to 20 g of alcohol, depending on the country. <Cite id={27073140}>Kalinowski 2016</Cite>
          </li>
          <li>
            <B>Potatoes</B> can be boiled or fried, <B>dairy</B> can be skimmed milk or cheese, and <B>red meat</B> can be a lean steak or a burger with a bun, fries and a cola.
          </li>
        </List>
        <h4 className="text-[17px] text-ink">Do people tell the truth?</h4>
        <List>
          <li>
            Not about calories. Checked against a chemical measure of what the body burned, men left out 31 to 36% of their calories on a questionnaire and women 34 to 38%; on a day&apos;s recall, 12 to 14% and 16 to 20%. <Cite id={12835280}>Subar 2003</Cite>
          </li>
          <li>
            It isn&apos;t the same for everyone: heavier people leave out more. <Cite id={24918187}>Freedman 2014</Cite> In US surveys, 67.3% of women and 58.7% of men reported too few calories to be physically plausible. <Cite id={24130784}>Archer 2013</Cite>
          </li>
          <li>
            People say they eat more fruit and vegetables than they do, and less meat and dairy. <Cite id={8320406}>Feskanich 1993</Cite>
          </li>
        </List>
        {d && <Blur d={d} />}
        <List>
          <li>
            <B>Mostly it hides things.</B> With the usual questionnaire a true risk ratio of 2 for protein would look like 1.1 or less, or about 1.3 when counted as a share of calories. <Cite id={12835281}>Kipnis 2003</Cite>
          </li>
          <li>
            <B>The tool can change the answer.</B> In the same women, saturated fat went with breast cancer when diet came from a food diary (1.22, 1.06 to 1.40), and not clearly when it came from a questionnaire (1.10, 0.94 to 1.29).{" "}
            <Cite id={12885485}>Bingham 2003</Cite>
          </li>
          <li>
            <B>It can also exaggerate.</B> When the people at higher risk are the ones who misreport, the error can strengthen a link or turn it round. <Cite id={17299500}>Heitmann 2007</Cite>
          </li>
          <li>
            <B>Some things can be measured.</B> Salt and protein show up in urine. For most foods there&apos;s no such test.
          </li>
          <li>
            <B>In fairness:</B> the best questionnaires rank people reasonably well once calories are allowed for, with an average match of about 0.63 against diaries. They&apos;re better at &ldquo;who eats more?&rdquo; than at &ldquo;how much?&rdquo;.{" "}
            <Cite id={28338828}>Yuan 2017</Cite>
          </li>
        </List>
      </Section>

      <Section id="who" title="5. Who is in the study">
        <List>
          <li>
            <B>Volunteers are healthier.</B> UK Biobank invited 9.2 million people and 5.5% came. In their early seventies the men who came were dying at a rate 46.2% lower than other men their age, and the women 55.5% lower. <Cite id={28641372}>Fry 2017</Cite>
          </li>
          <li>
            <B>Many famous cohorts are one kind of person.</B> Nurses, doctors and dentists answer questions carefully and have similar incomes, which reduces confounding. It also leaves out most people.
          </li>
          <li>
            <B>&ldquo;A lot&rdquo; differs by place.</B> The top fifth for a food in one country can eat less of it than the middle in another, so results don&apos;t always travel.
          </li>
          <li>
            <B>In fairness:</B> an odd sample spoils averages more than it spoils links. Smoking&apos;s link with cardiovascular death was 2.04 in UK Biobank and 1.99 in surveys of the general population. <Cite id={32051121}>Batty 2020</Cite>
          </li>
        </List>
      </Section>

      <Section id="first" title="6. Which came first?">
        <List>
          <li>
            <B>Diet drinks.</B> 54% of Americans who had one on either of two days are obese, against 40% of those who didn&apos;t (from the survey above). People gaining weight switch to diet drinks, so the drink can follow the risk. In trials, people given them in place of sugary drinks lose a little weight.
          </li>
          <li>
            <B>Alcohol.</B> Some non-drinkers stopped because they were ill. Compared with them, light drinkers look healthy: risk of dying 0.86 (0.83 to 0.90). Correct for that and it&apos;s 0.97 (0.88 to 1.07). <Cite id={26997174}>Stockwell 2016</Cite> Genes point the same
            way: people of European descent with a gene that makes them drink less (17.2% less) had less heart disease, not more (odds ratio 0.90, 0.84 to 0.96), however much they drank. <Cite id={25011450}>Holmes 2014</Cite>
          </li>
          <li>
            <B>Illness changes appetite years before it&apos;s found.</B> Studies often leave out the first few years, which helps only if the illness is quick to show itself.
          </li>
        </List>
      </Section>

      <Section id="publish" title="7. Which results you get to see">
        <List>
          <li>
            <B>Everything is linked with cancer.</B> Of 50 ingredients picked at random from a cookbook, 40 had studies on cancer. Of 264 results, 72% claimed more or less risk. In the pooled studies the average was close to nothing: 0.96 (middle half 0.85 to 1.10).{" "}
            <Cite id={23193004}>Schoenfeld 2013</Cite>
          </li>
          <li>
            <B>One survey can say anything.</B> Red meat and death, analysed 1,208 reasonable ways in one US survey: 64% of the answers were below 1 and 36% were 1 or above. Only 48 were statistically significant: 40 said meat lowers deaths, 8 said it raises them.{" "}
            <Cite id={38354868}>Wang 2024</Cite>
          </li>
          <li>
            <B>Who pays.</B> Among articles on soft drinks, juice and milk, those paid for wholly by industry were far more likely to reach a favourable conclusion (odds ratio 7.61, 1.27 to 45.73). <Cite id={17214504}>Lesser 2007</Cite> A later review of the whole field found a
            smaller difference that could be chance (1.31, 0.99 to 1.72). <Cite id={27802480}>Chartres 2016</Cite>
          </li>
        </List>
      </Section>

      <Section id="amount" title="8. How much? The hardest question of all">
        <P>
          &ldquo;Is it good for you?&rdquo; needs a direction. &ldquo;How much should I eat?&rdquo; needs a curve: how risk changes with each extra bite. Every problem above gets worse here.
        </P>
        <List>
          <li>
            <B>The amounts themselves are guesses.</B> A questionnaire can say who eats more. It&apos;s far less sure whether that&apos;s 30 g or 60 g. So a limit like &ldquo;no more than 50 g a day&rdquo; is much less certain than the direction behind it.
          </li>
          <li>
            <B>&ldquo;Highest against lowest&rdquo; isn&apos;t an amount.</B> Many reviews compare each study&apos;s top group with its bottom one. The top group might be two servings a week in one study and two a day in another.
          </li>
          <li>
            <B>&ldquo;Per serving&rdquo; assumes a straight line.</B> It says the fifth serving does the same as the first. The published curves often say otherwise: whole grains and fruit do most of their work early.
          </li>
          <li>
            <B>The ends of the curve are nearly empty.</B> Few people eat none, and few eat a great deal, so the curve is least certain exactly where people ask about it.
          </li>
          <li>
            <B>Error irons out the bends.</B> A real safe amount, or a real best amount, can vanish:
          </li>
        </List>
        <SeenCurve />
        {ev && <WhoEatsThatMuch ev={ev} />}
        <List>
          <li>
            <B>An honest best guess can be very wide.</B> One team worked out the amount of red meat with the lowest risk: 0 g a day, with an uncertainty range from 0 to 200 g, which covers what nearly everyone eats. <Cite id={36216940}>Lescinsky 2022</Cite>
          </li>
          <li>
            <B>It depends on the disease.</B> For alcohol, cohorts draw a dip for heart disease and a straight climb for blood pressure and irregular heartbeat. No one amount is best for both.
          </li>
          <li>
            <B>Trials rarely test more than one amount.</B> They compare &ldquo;some&rdquo; with &ldquo;none&rdquo;, so most dose curves come from cohorts alone.
          </li>
          <li>
            <B>Salt is the exception.</B> It can be measured in urine and tested in weeks, so 85 trials at many doses could be lined up. Blood pressure falls in step with salt over the whole range, with no sign of levelling off. <Cite id={33586450}>Filippini 2021</Cite>
          </li>
        </List>
      </Section>

      <Section id="believe" title="9. So what can you believe?">
        <P>
          Not nothing. Doubting each study isn&apos;t the same as knowing that food doesn&apos;t matter: poor measurement hides real effects as well as making false ones. A link deserves more trust when different kinds of study, with different weaknesses, point the same way.
        </P>
        <List>
          <li>
            <B>Salt</B>: measured in urine, tested at many doses, and a large trial of a salt substitute cut strokes and deaths.
          </li>
          <li>
            <B>A Mediterranean-style diet</B>: cohorts and trials agree on less cardiovascular disease.
          </li>
          <li>
            <B>Nuts, and unsaturated fat in place of saturated</B>: trials show lower LDL cholesterol, a known cause of heart disease, in line with the cohorts.
          </li>
          <li>
            <B>Sugary drinks</B>: more diabetes in cohorts, and trials show weight falls when they&apos;re replaced.
          </li>
          <li>
            <B>Least sure</B>: any single food&apos;s small link (0.9 to 1.1) with a disease, any exact amount, and any &ldquo;superfood&rdquo;.
          </li>
        </List>
        <h4 className="text-[17px] text-ink">Questions to ask of a food headline</h4>
        <ol className="max-w-[46rem] list-decimal space-y-1 pl-6 text-[15px] text-ink-dim">
          <li>Were people assigned to eat it, or watched?</li>
          <li>Was it a disease, or a marker in the blood?</li>
          <li>Compared with what? What did they eat instead?</li>
          <li>Who eats this food, and how else do they differ?</li>
          <li>How was diet measured, and how many times?</li>
          <li>Is it one study, or all of them pooled?</li>
          <li>How big is the change in real risk, out of 1,000 people?</li>
          <li>How much of it, and does anyone eat that much?</li>
          <li>Do trials or genes agree?</li>
        </ol>
      </Section>
    </div>
  );
}
