"use client";

import type { Organ, Sex } from "@/lib/health/risk";

/** A relative risk's colour: lower than average green, about average grey, then gold, orange, red as it climbs. */
export function riskColour(rr: number): string {
  if (rr < 0.8) return "#40e081";
  if (rr < 1.25) return "#868da3";
  if (rr < 2) return "#ffc93a";
  if (rr < 4) return "#ff9f43";
  return "#ff7272";
}

/** Each organ's shape on the figure (a 120 × 260 picture, the hero facing us, so their left is on our right). */
const SHAPES: Record<Exclude<Organ, "body" | "skin">, (sex: Sex) => React.ReactNode> = {
  brain: () => <ellipse cx={60} cy={24} rx={15} ry={11} />,
  lungs: () => (
    <>
      <rect x={38} y={66} width={18} height={34} rx={7} />
      <rect x={64} y={66} width={18} height={34} rx={7} />
    </>
  ),
  heart: () => <path d="M63 84 q5 -6 10 0 q3 5 -10 16 q-13 -11 -10 -16 q5 -6 10 0 z" />,
  breast: (sex) =>
    sex === "F" ? (
      <>
        <circle cx={47} cy={72} r={7} />
        <circle cx={73} cy={72} r={7} />
      </>
    ) : null,
  liver: () => <path d="M36 104 h30 q2 8 -8 12 h-20 q-4 -6 -2 -12 z" />,
  pancreas: () => <rect x={52} y={118} width={26} height={6} rx={3} />,
  kidneys: () => (
    <>
      <ellipse cx={45} cy={128} rx={5} ry={8} />
      <ellipse cx={75} cy={128} rx={5} ry={8} />
    </>
  ),
  bowel: () => <rect x={42} y={138} width={36} height={22} rx={8} />,
  prostate: (sex) => (sex === "M" ? <circle cx={60} cy={170} r={5} /> : null),
  ovaries: (sex) =>
    sex === "F" ? (
      <>
        <circle cx={49} cy={166} r={4} />
        <circle cx={71} cy={166} r={4} />
      </>
    ) : null,
};

/**
 * The hero's body, each organ coloured by the highest relative risk of the outcomes on it (the outline by the whole body's:
 * dying of any cause, accidents, melanoma). Tap an organ to see its risks.
 */
export function BodyFigure({ sex, organs, picked, onPick }: { sex: Sex; organs: Partial<Record<Organ, number>>; picked?: Organ | null; onPick: (organ: Organ) => void }) {
  const fill = (o: Organ) => riskColour(organs[o] ?? 1);
  const body = Math.max(organs.body ?? 1, organs.skin ?? 1);
  return (
    <svg viewBox="0 0 120 260" className="h-auto w-full max-w-[220px]" role="img" aria-label="Your hero's body, each organ coloured by how its risks compare with an average person's">
      {/* The body: tap it for the whole body's risks. */}
      <g onClick={() => onPick(organs.skin !== undefined && (organs.skin ?? 1) > (organs.body ?? 1) ? "skin" : "body")} className="cursor-pointer">
        <circle cx={60} cy={26} r={20} className="fill-panel-2" stroke={riskColour(body)} strokeWidth={picked === "body" || picked === "skin" ? 3 : 2} />
        <rect x={54} y={44} width={12} height={10} className="fill-panel-2" />
        <path
          d={sex === "F" ? "M30 56 h60 q6 0 6 8 l-4 60 q-2 10 4 40 l-4 18 h-64 l-4 -18 q6 -30 4 -40 l-4 -60 q0 -8 6 -8 z" : "M28 56 h64 q6 0 6 8 l-6 60 q-2 10 0 40 l-4 18 h-60 l-4 -18 q2 -30 0 -40 l-6 -60 q0 -8 6 -8 z"}
          className="fill-panel-2"
          stroke={riskColour(body)}
          strokeWidth={picked === "body" || picked === "skin" ? 3 : 2}
        />
        {/* Arms and legs. */}
        <rect x={12} y={60} width={14} height={92} rx={6} className="fill-panel-2" stroke={riskColour(body)} strokeWidth={2} />
        <rect x={94} y={60} width={14} height={92} rx={6} className="fill-panel-2" stroke={riskColour(body)} strokeWidth={2} />
        <rect x={36} y={182} width={20} height={74} rx={7} className="fill-panel-2" stroke={riskColour(body)} strokeWidth={2} />
        <rect x={64} y={182} width={20} height={74} rx={7} className="fill-panel-2" stroke={riskColour(body)} strokeWidth={2} />
      </g>
      {(Object.keys(SHAPES) as (keyof typeof SHAPES)[]).map((o) => {
        if (organs[o] === undefined) return null;
        const shape = SHAPES[o](sex);
        if (!shape) return null;
        return (
          <g
            key={o}
            fill={fill(o)}
            stroke={picked === o ? "var(--color-ink)" : "var(--color-edge-lo)"}
            strokeWidth={picked === o ? 2 : 0.8}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onPick(o);
            }}
          >
            <title>{o}</title>
            {shape}
          </g>
        );
      })}
    </svg>
  );
}
