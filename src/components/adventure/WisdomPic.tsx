/**
 * Pictures for the Wisdom Cards: small diagrams drawn in SVG (dice, a bell
 * curve, a cell, a neuron, a Punnett square, a ROC curve and so on), shown
 * on the back of a card. Each is 200 × 120, black lines on paper, so they
 * read the same in every design.
 */
import type { ReactNode } from "react";
import type { PicId } from "@/lib/adventure/wisdom-pics";

/** Rounded for drawing: the server's and the browser's trig can differ in the
 * last digit, and a picture drawn on the server must match the browser's. */
const r2 = (v: number) => Math.round(v * 100) / 100;

const INK = "#222";
const PAPER = "#fdf8e8";
const BLUE = "#3f8fe0";
const RED = "#e0483c";
const GREEN = "#3fbf62";
const GOLD = "#f2c230";
const VIOLET = "#a46be0";
const GREY = "#9aa0a8";

const T = ({ x, y, children, size = 11, anchor = "middle", fill = INK }: { x: number; y: number; children: ReactNode; size?: number; anchor?: "start" | "middle" | "end"; fill?: string }) => (
  <text x={x} y={y} fontSize={size} textAnchor={anchor} fill={fill} fontFamily="inherit">
    {children}
  </text>
);

/** A die face with n pips. */
function Die({ x, y, n }: { x: number; y: number; n: number }) {
  const s = 46;
  const at: Record<number, [number, number][]> = {
    1: [[0.5, 0.5]],
    2: [
      [0.25, 0.25],
      [0.75, 0.75],
    ],
    3: [
      [0.25, 0.25],
      [0.5, 0.5],
      [0.75, 0.75],
    ],
    4: [
      [0.25, 0.25],
      [0.75, 0.25],
      [0.25, 0.75],
      [0.75, 0.75],
    ],
    5: [
      [0.25, 0.25],
      [0.75, 0.25],
      [0.5, 0.5],
      [0.25, 0.75],
      [0.75, 0.75],
    ],
    6: [
      [0.25, 0.22],
      [0.75, 0.22],
      [0.25, 0.5],
      [0.75, 0.5],
      [0.25, 0.78],
      [0.75, 0.78],
    ],
  };
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx={7} fill="#fff" stroke={INK} strokeWidth={2.5} />
      {at[n].map(([px, py], i) => (
        <circle key={i} cx={x + px * s} cy={y + py * s} r={4.2} fill={INK} />
      ))}
    </g>
  );
}

/** A bell curve path over [x0, x1], peak at mid. */
const bell = (x0: number, x1: number, base: number, h: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const z = (t - 0.5) * 6;
    pts.push(`${(x0 + (x1 - x0) * t).toFixed(1)},${(base - h * Math.exp(-z * z / 2)).toFixed(1)}`);
  }
  return pts.join(" ");
};

const PICS: Record<PicId, { title: string; draw: () => ReactNode }> = {
  dice: {
    title: "Two dice: 3 + 4 = 7",
    draw: () => (
      <>
        <Die x={40} y={30} n={3} />
        <Die x={114} y={30} n={4} />
        <T x={100} y={100}>6 of the 36 pairs make 7</T>
      </>
    ),
  },
  coin: {
    title: "A coin: heads or tails",
    draw: () => (
      <>
        <circle cx={70} cy={55} r={32} fill={GOLD} stroke={INK} strokeWidth={2.5} />
        <T x={70} y={63} size={24}>
          H
        </T>
        <circle cx={140} cy={55} r={32} fill={GOLD} stroke={INK} strokeWidth={2.5} />
        <T x={140} y={63} size={24}>
          T
        </T>
        <T x={105} y={108}>each ½</T>
      </>
    ),
  },
  cards: {
    title: "Thirteen hearts in 52 cards",
    draw: () => (
      <>
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${30 + i * 38} ${20 + (i % 2) * 6})`}>
            <rect width={40} height={58} rx={4} fill="#fff" stroke={INK} strokeWidth={2} />
            <T x={20} y={38} size={22} fill={i % 2 ? INK : RED}>
              {["♥", "♠", "♦", "♣"][i]}
            </T>
          </g>
        ))}
        <T x={100} y={105}>13 of 52 are hearts</T>
      </>
    ),
  },
  bell: {
    title: "A bell curve: the normal distribution",
    draw: () => (
      <>
        <polygon points={`66,98 ${bell(20, 180, 98, 76).split(" ").filter((_, i) => i >= 20 && i <= 40).join(" ")} 134,98`} fill={BLUE} opacity={0.35} />
        <polyline points={bell(20, 180, 98, 76)} fill="none" stroke={INK} strokeWidth={2.5} />
        <line x1={20} y1={98} x2={180} y2={98} stroke={INK} strokeWidth={2} />
        <line x1={100} y1={22} x2={100} y2={98} stroke={RED} strokeWidth={1.5} strokeDasharray="3 3" />
        <T x={100} y={113}>mean</T>
        <T x={100} y={84} size={10}>
          68%
        </T>
        <T x={57} y={113} size={9}>
          −1 SD
        </T>
        <T x={143} y={113} size={9}>
          +1 SD
        </T>
      </>
    ),
  },
  tails: {
    title: "A p-value: the area in the tails",
    draw: () => (
      <>
        <polygon points={`20,98 ${bell(20, 180, 98, 76).split(" ").filter((_, i) => i <= 12).join(" ")} 52,98`} fill={RED} opacity={0.5} />
        <polygon points={`148,98 ${bell(20, 180, 98, 76).split(" ").filter((_, i) => i >= 48).join(" ")} 180,98`} fill={RED} opacity={0.5} />
        <polyline points={bell(20, 180, 98, 76)} fill="none" stroke={INK} strokeWidth={2.5} />
        <line x1={20} y1={98} x2={180} y2={98} stroke={INK} strokeWidth={2} />
        <T x={100} y={113} size={10}>
          p = the red tails
        </T>
      </>
    ),
  },
  scatter: {
    title: "A scatter plot with a line of best fit",
    draw: () => (
      <>
        <line x1={25} y1={100} x2={185} y2={100} stroke={INK} strokeWidth={2} />
        <line x1={25} y1={100} x2={25} y2={12} stroke={INK} strokeWidth={2} />
        {[
          [40, 85],
          [52, 80],
          [62, 86],
          [75, 70],
          [88, 72],
          [98, 60],
          [110, 62],
          [122, 48],
          [134, 52],
          [148, 38],
          [160, 34],
          [172, 26],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3.5} fill={BLUE} stroke={INK} strokeWidth={1} />
        ))}
        <line x1={32} y1={92} x2={180} y2={24} stroke={RED} strokeWidth={2.5} />
        <T x={105} y={115}>r close to +1</T>
      </>
    ),
  },
  box: {
    title: "A box plot: median and quartiles",
    draw: () => (
      <>
        <line x1={20} y1={55} x2={60} y2={55} stroke={INK} strokeWidth={2} />
        <line x1={140} y1={55} x2={180} y2={55} stroke={INK} strokeWidth={2} />
        <line x1={20} y1={45} x2={20} y2={65} stroke={INK} strokeWidth={2} />
        <line x1={180} y1={45} x2={180} y2={65} stroke={INK} strokeWidth={2} />
        <rect x={60} y={35} width={80} height={40} fill={BLUE} opacity={0.4} stroke={INK} strokeWidth={2} />
        <line x1={95} y1={35} x2={95} y2={75} stroke={RED} strokeWidth={3} />
        <T x={95} y={28}>median</T>
        <T x={100} y={95}>the box: the middle 50% (IQR)</T>
      </>
    ),
  },
  rightTriangle: {
    title: "Pythagoras: a² + b² = c²",
    draw: () => (
      <>
        <polygon points="40,100 160,100 40,20" fill={GOLD} opacity={0.5} stroke={INK} strokeWidth={2.5} />
        <polyline points="40,88 52,88 52,100" fill="none" stroke={INK} strokeWidth={2} />
        <T x={100} y={115}>b</T>
        <T x={30} y={64}>a</T>
        <T x={108} y={56}>c</T>
        <T x={150} y={30} size={12}>
          a² + b² = c²
        </T>
      </>
    ),
  },
  triangleAngles: {
    title: "A triangle's angles add up to 180°",
    draw: () => (
      <>
        <polygon points="30,100 170,100 110,22" fill={GREEN} opacity={0.4} stroke={INK} strokeWidth={2.5} />
        <path d="M48,100 A18,18 0 0 0 42,88" fill="none" stroke={RED} strokeWidth={2} />
        <path d="M152,100 A18,18 0 0 1 160,87" fill="none" stroke={BLUE} strokeWidth={2} />
        <path d="M100,36 A16,16 0 0 0 120,36" fill="none" stroke={VIOLET} strokeWidth={2} />
        <T x={100} y={115}>a + b + c = 180°</T>
      </>
    ),
  },
  circle: {
    title: "A circle: area πr², circumference 2πr",
    draw: () => (
      <>
        <circle cx={80} cy={58} r={42} fill={BLUE} opacity={0.3} stroke={INK} strokeWidth={2.5} />
        <line x1={80} y1={58} x2={122} y2={58} stroke={RED} strokeWidth={2.5} />
        <circle cx={80} cy={58} r={3} fill={INK} />
        <T x={101} y={52}>r</T>
        <T x={165} y={48} size={12}>
          A = πr²
        </T>
        <T x={165} y={70} size={12}>
          C = 2πr
        </T>
      </>
    ),
  },
  cube: {
    title: "A cube: volume = side³",
    draw: () => (
      <>
        <polygon points="60,40 120,40 120,100 60,100" fill={GOLD} opacity={0.6} stroke={INK} strokeWidth={2.5} />
        <polygon points="60,40 85,18 145,18 120,40" fill={GOLD} opacity={0.9} stroke={INK} strokeWidth={2.5} />
        <polygon points="120,40 145,18 145,78 120,100" fill={GOLD} opacity={0.4} stroke={INK} strokeWidth={2.5} />
        <T x={90} y={114}>side × side × side</T>
      </>
    ),
  },
  tangent: {
    title: "A derivative: the slope of the tangent",
    draw: () => (
      <>
        <path d="M20,100 Q100,100 180,15" fill="none" stroke={INK} strokeWidth={2.5} />
        <line x1={60} y1={115} x2={170} y2={35} stroke={RED} strokeWidth={2} />
        <circle cx={120} cy={71} r={4} fill={RED} />
        <T x={78} y={30} size={10}>
          slope = rate of change
        </T>
      </>
    ),
  },
  area: {
    title: "An integral: the area under the curve",
    draw: () => (
      <>
        <path d="M50,100 L50,70 Q100,20 150,50 L150,100 Z" fill={GREEN} opacity={0.45} />
        <path d="M20,90 Q50,80 50,70 Q100,20 150,50 Q170,60 185,80" fill="none" stroke={INK} strokeWidth={2.5} />
        <line x1={15} y1={100} x2={190} y2={100} stroke={INK} strokeWidth={2} />
        <T x={50} y={114}>a</T>
        <T x={150} y={114}>b</T>
        <T x={100} y={82}>∫ f(x) dx</T>
      </>
    ),
  },
  sine: {
    title: "A sine wave",
    draw: () => {
      const pts = Array.from({ length: 81 }, (_, i) => `${r2(15 + i * 2.1)},${r2(60 - 36 * Math.sin((i / 80) * Math.PI * 4))}`).join(" ");
      return (
        <>
          <line x1={15} y1={60} x2={185} y2={60} stroke={GREY} strokeWidth={1.5} />
          <polyline points={pts} fill="none" stroke={BLUE} strokeWidth={2.5} />
          <line x1={57} y1={18} x2={141} y2={18} stroke={RED} strokeWidth={1.5} />
          <T x={99} y={14} size={10}>
            one wavelength
          </T>
          <T x={100} y={113} size={10}>
            amplitude: height of a peak
          </T>
        </>
      );
    },
  },
  atom: {
    title: "An atom: nucleus and electrons",
    draw: () => (
      <>
        <ellipse cx={100} cy={52} rx={50} ry={16} fill="none" stroke={INK} strokeWidth={1.5} />
        <ellipse cx={100} cy={52} rx={50} ry={16} fill="none" stroke={INK} strokeWidth={1.5} transform="rotate(60 100 52)" />
        <ellipse cx={100} cy={52} rx={50} ry={16} fill="none" stroke={INK} strokeWidth={1.5} transform="rotate(120 100 52)" />
        <circle cx={95} cy={49} r={6} fill={RED} stroke={INK} />
        <circle cx={105} cy={52} r={6} fill={GREY} stroke={INK} />
        <circle cx={98} cy={57} r={6} fill={RED} stroke={INK} />
        <circle cx={150} cy={52} r={5} fill={BLUE} stroke={INK} />
        <circle cx={75} cy={95} r={5} fill={BLUE} stroke={INK} />
        <circle cx={75} cy={9} r={5} fill={BLUE} stroke={INK} />
        <T x={100} y={114} size={10}>
          nucleus · electrons (blue)
        </T>
      </>
    ),
  },
  dna: {
    title: "DNA: a double helix of base pairs",
    draw: () => {
      const a: string[] = [];
      const b: string[] = [];
      const rungs: ReactNode[] = [];
      for (let i = 0; i <= 40; i++) {
        const x = r2(15 + i * 4.3);
        const s = r2(Math.sin((i / 40) * Math.PI * 3));
        a.push(`${x},${60 - 32 * s}`);
        b.push(`${x},${60 + 32 * s}`);
        if (i % 3 === 0) rungs.push(<line key={i} x1={x} y1={60 - 32 * s} x2={x} y2={60 + 32 * s} stroke={[RED, BLUE, GREEN, GOLD][i % 4]} strokeWidth={3} />);
      }
      return (
        <>
          {rungs}
          <polyline points={a.join(" ")} fill="none" stroke={INK} strokeWidth={3} />
          <polyline points={b.join(" ")} fill="none" stroke={VIOLET} strokeWidth={3} />
          <T x={100} y={114}>A pairs with T, G with C</T>
        </>
      );
    },
  },
  cell: {
    title: "An animal cell",
    draw: () => (
      <>
        <ellipse cx={100} cy={58} rx={88} ry={50} fill="#ffe6d8" stroke={INK} strokeWidth={2.5} />
        <circle cx={92} cy={56} r={20} fill={VIOLET} opacity={0.5} stroke={INK} strokeWidth={2} />
        <circle cx={92} cy={56} r={6} fill={VIOLET} stroke={INK} />
        <ellipse cx={150} cy={44} rx={16} ry={8} fill={RED} opacity={0.6} stroke={INK} />
        <path d="M138,44 q4,-5 8,0 q4,5 8,0 q4,-5 8,0" fill="none" stroke={INK} />
        <ellipse cx={45} cy={70} rx={14} ry={7} fill={RED} opacity={0.6} stroke={INK} />
        {[
          [130, 80],
          [140, 74],
          [60, 40],
          [112, 86],
          [70, 88],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={2} fill={INK} />
        ))}
        <T x={92} y={92} size={9}>
          nucleus
        </T>
        <T x={150} y={30} size={8}>
          mitochondrion
        </T>
      </>
    ),
  },
  plantCell: {
    title: "A plant cell: wall, chloroplasts, vacuole",
    draw: () => (
      <>
        <rect x={15} y={10} width={170} height={100} fill="#e6f5d8" stroke={INK} strokeWidth={4} />
        <rect x={22} y={17} width={156} height={86} fill="none" stroke={GREEN} strokeWidth={2} />
        <rect x={70} y={30} width={70} height={50} rx={10} fill={BLUE} opacity={0.25} stroke={INK} />
        <circle cx={45} cy={40} r={12} fill={VIOLET} opacity={0.5} stroke={INK} />
        {[
          [45, 80],
          [160, 35],
          [158, 85],
          [100, 95],
        ].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={10} ry={5} fill={GREEN} stroke={INK} />
        ))}
        <T x={105} y={60} size={9}>
          vacuole
        </T>
      </>
    ),
  },
  neuron: {
    title: "A neuron: dendrites, cell body, axon",
    draw: () => (
      <>
        {[
          [-30, -18],
          [-34, 6],
          [-24, 26],
          [-8, -30],
          [-6, 30],
        ].map(([dx, dy], i) => (
          <line key={i} x1={40} y1={60} x2={40 + dx} y2={60 + dy} stroke={INK} strokeWidth={2} />
        ))}
        <circle cx={40} cy={60} r={14} fill={VIOLET} opacity={0.6} stroke={INK} strokeWidth={2} />
        <line x1={54} y1={60} x2={170} y2={60} stroke={INK} strokeWidth={2.5} />
        {[70, 96, 122, 148].map((x) => (
          <rect key={x} x={x} y={53} width={20} height={14} rx={6} fill={GOLD} stroke={INK} />
        ))}
        {[-12, 0, 12].map((d) => (
          <line key={d} x1={170} y1={60} x2={188} y2={60 + d} stroke={INK} strokeWidth={2} />
        ))}
        <T x={40} y={108}>dendrites</T>
        <T x={120} y={92}>axon (myelin in gold)</T>
        <T x={120} y={40} size={10}>
          signal →
        </T>
      </>
    ),
  },
  synapse: {
    title: "A synapse: neurotransmitters cross the gap",
    draw: () => (
      <>
        <path d="M20,20 L90,20 Q110,60 90,100 L20,100 Z" fill={VIOLET} opacity={0.35} stroke={INK} strokeWidth={2} />
        <path d="M180,20 L125,20 Q110,60 125,100 L180,100 Z" fill={BLUE} opacity={0.3} stroke={INK} strokeWidth={2} />
        {[
          [60, 45],
          [70, 70],
          [50, 75],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={9} fill="#fff" stroke={INK} />
        ))}
        {[
          [106, 40],
          [112, 58],
          [104, 72],
          [114, 84],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={2.5} fill={RED} />
        ))}
        <T x={55} y={113}>sending</T>
        <T x={150} y={113}>receiving</T>
      </>
    ),
  },
  brain: {
    title: "The brain's lobes",
    draw: () => (
      <>
        <path d="M30,75 Q20,30 70,20 Q120,8 160,30 Q190,50 175,80 L40,85 Z" fill="#f4d0d8" stroke={INK} strokeWidth={2.5} />
        <path d="M95,15 Q90,50 100,80" fill="none" stroke={INK} strokeWidth={1.5} />
        <path d="M140,25 Q130,55 150,82" fill="none" stroke={INK} strokeWidth={1.5} />
        <path d="M45,70 Q90,60 130,72" fill="none" stroke={INK} strokeWidth={1.5} />
        <path d="M120,84 Q140,100 165,88 Q160,78 150,82" fill="#e8b8c4" stroke={INK} strokeWidth={2} />
        <T x={60} y={50} size={9}>
          frontal
        </T>
        <T x={118} y={45} size={9}>
          parietal
        </T>
        <line x1={168} y1={20} x2={162} y2={52} stroke={INK} />
        <T x={172} y={16} size={9}>
          occipital
        </T>
        <T x={85} y={80} size={9}>
          temporal
        </T>
        <T x={140} y={112} size={9}>
          cerebellum
        </T>
      </>
    ),
  },
  magnet: {
    title: "A magnet's field runs from north to south",
    draw: () => (
      <>
        {[18, 30, 42].map((r) => (
          <g key={r}>
            <path d={`M70,60 C70,${60 - r * 1.6} 130,${60 - r * 1.6} 130,60`} fill="none" stroke={GREY} strokeWidth={1.5} />
            <path d={`M70,60 C70,${60 + r * 1.6} 130,${60 + r * 1.6} 130,60`} fill="none" stroke={GREY} strokeWidth={1.5} />
          </g>
        ))}
        <rect x={50} y={48} width={50} height={24} fill={RED} stroke={INK} strokeWidth={2} />
        <rect x={100} y={48} width={50} height={24} fill={BLUE} stroke={INK} strokeWidth={2} />
        <T x={75} y={65} fill="#fff" size={13}>
          N
        </T>
        <T x={125} y={65} fill="#fff" size={13}>
          S
        </T>
      </>
    ),
  },
  circuit: {
    title: "A circuit: V = I × R",
    draw: () => (
      <>
        <rect x={30} y={22} width={140} height={76} fill="none" stroke={INK} strokeWidth={2.5} />
        <rect x={20} y={48} width={20} height={24} fill={PAPER} />
        <line x1={22} y1={52} x2={38} y2={52} stroke={INK} strokeWidth={3} />
        <line x1={26} y1={60} x2={34} y2={60} stroke={INK} strokeWidth={3} />
        <line x1={22} y1={68} x2={38} y2={68} stroke={INK} strokeWidth={3} />
        <polyline points="80,22 85,14 95,30 105,14 115,30 120,22" fill={PAPER} stroke={INK} strokeWidth={2.5} />
        <circle cx={170} cy={60} r={12} fill={GOLD} stroke={INK} strokeWidth={2} />
        <T x={100} y={66}>V = I R</T>
        <T x={100} y={112} size={10}>
          battery · resistor · bulb
        </T>
      </>
    ),
  },
  wave: {
    title: "A wave: wavelength and amplitude",
    draw: () => {
      const pts = Array.from({ length: 81 }, (_, i) => `${r2(15 + i * 2.1)},${r2(62 - 30 * Math.sin((i / 80) * Math.PI * 4))}`).join(" ");
      return (
        <>
          <line x1={15} y1={62} x2={185} y2={62} stroke={GREY} strokeWidth={1.5} strokeDasharray="4 3" />
          <polyline points={pts} fill="none" stroke={BLUE} strokeWidth={2.5} />
          <line x1={36} y1={32} x2={36} y2={62} stroke={RED} strokeWidth={2} />
          <T x={46} y={22} size={10}>
            amplitude
          </T>
          <line x1={36} y1={104} x2={120} y2={104} stroke={GREEN} strokeWidth={2} />
          <T x={78} y={116} size={10}>
            wavelength
          </T>
        </>
      );
    },
  },
  planets: {
    title: "The planets in order from the Sun",
    draw: () => (
      <>
        <circle cx={-10} cy={60} r={38} fill={GOLD} stroke={INK} strokeWidth={2} />
        {[
          [36, 3, GREY],
          [50, 5, "#e8c89a"],
          [66, 5.5, BLUE],
          [80, 4, RED],
          [104, 13, "#d9b38c"],
          [134, 11, "#e8d6a0"],
          [158, 8, "#9fe0e8"],
          [180, 8, "#5a7ae0"],
        ].map(([x, r, c], i) => (
          <circle key={i} cx={x as number} cy={60} r={r as number} fill={c as string} stroke={INK} strokeWidth={1.5} />
        ))}
        <ellipse cx={134} cy={60} rx={18} ry={4} fill="none" stroke={INK} strokeWidth={1.5} />
        <T x={110} y={104} size={10}>
          Mercury → Neptune
        </T>
      </>
    ),
  },
  eclipse: {
    title: "A solar eclipse: the Moon between the Sun and Earth",
    draw: () => (
      <>
        <circle cx={30} cy={60} r={26} fill={GOLD} stroke={INK} strokeWidth={2} />
        <polygon points="112,52 168,40 168,80 112,68" fill={INK} opacity={0.2} />
        <circle cx={112} cy={60} r={8} fill={GREY} stroke={INK} strokeWidth={2} />
        <circle cx={172} cy={60} r={20} fill={BLUE} stroke={INK} strokeWidth={2} />
        <T x={30} y={104}>Sun</T>
        <T x={112} y={104}>Moon</T>
        <T x={172} y={104}>Earth</T>
      </>
    ),
  },
  earthLayers: {
    title: "Inside the Earth",
    draw: () => (
      <>
        <circle cx={64} cy={60} r={52} fill="#8a5a3a" stroke={INK} strokeWidth={2.5} />
        <circle cx={64} cy={60} r={48} fill={RED} opacity={0.8} />
        <circle cx={64} cy={60} r={28} fill={GOLD} />
        <circle cx={64} cy={60} r={13} fill="#fff6c8" stroke={INK} />
        <T x={124} y={20} size={10} anchor="start">
          crust
        </T>
        <T x={124} y={42} size={10} anchor="start">
          mantle
        </T>
        <T x={124} y={66} size={10} anchor="start">
          outer core
        </T>
        <T x={124} y={76} size={8} anchor="start" fill={RED}>
          (liquid)
        </T>
        <T x={124} y={96} size={10} anchor="start">
          inner core
        </T>
        <T x={124} y={106} size={8} anchor="start" fill={RED}>
          (solid)
        </T>
      </>
    ),
  },
  globe: {
    title: "The Equator and the Prime Meridian",
    draw: () => (
      <>
        <circle cx={100} cy={60} r={50} fill={BLUE} opacity={0.35} stroke={INK} strokeWidth={2.5} />
        <ellipse cx={100} cy={60} rx={50} ry={10} fill="none" stroke={RED} strokeWidth={2.5} />
        <ellipse cx={100} cy={60} rx={14} ry={50} fill="none" stroke={GREEN} strokeWidth={2.5} />
        <T x={152} y={80} size={9} fill={RED} anchor="start">
          Equator
        </T>
        <T x={100} y={118} size={10} fill={GREEN}>
          Prime Meridian 0°
        </T>
      </>
    ),
  },
  venn: {
    title: "A and B overlapping: P(A and B)",
    draw: () => (
      <>
        <rect x={10} y={8} width={180} height={104} fill="none" stroke={INK} strokeWidth={1.5} />
        <circle cx={80} cy={60} r={38} fill={BLUE} opacity={0.4} stroke={INK} strokeWidth={2} />
        <circle cx={120} cy={60} r={38} fill={RED} opacity={0.4} stroke={INK} strokeWidth={2} />
        <T x={60} y={64}>A</T>
        <T x={140} y={64}>B</T>
        <T x={100} y={64} size={9}>
          both
        </T>
      </>
    ),
  },
  punnett: {
    title: "A Punnett square: Bb × Bb",
    draw: () => (
      <>
        {[0, 1].map((r) =>
          [0, 1].map((c) => {
            const g = `${r === 0 ? "B" : "b"}${c === 0 ? "B" : "b"}`;
            const kids = g === "bb" ? "bb" : g === "bB" ? "Bb" : g;
            return (
              <g key={`${r}${c}`}>
                <rect x={50 + c * 40} y={30 + r * 40} width={40} height={40} fill={kids === "bb" ? BLUE : "#a0703a"} opacity={0.5} stroke={INK} strokeWidth={2} />
                <T x={70 + c * 40} y={55 + r * 40} size={13}>
                  {kids}
                </T>
              </g>
            );
          }),
        )}
        <T x={70} y={24}>B</T>
        <T x={110} y={24}>b</T>
        <T x={40} y={55}>B</T>
        <T x={40} y={95}>b</T>
        <T x={164} y={60} size={10}>
          3 brown
        </T>
        <T x={164} y={74} size={10}>
          : 1 blue
        </T>
      </>
    ),
  },
  twoByTwo: {
    title: "A 2 × 2 table: exposure and disease",
    draw: () => (
      <>
        {[0, 1].map((r) =>
          [0, 1].map((c) => (
            <g key={`${r}${c}`}>
              <rect x={80 + c * 50} y={30 + r * 36} width={50} height={36} fill={r === c ? GREEN : GOLD} opacity={0.35} stroke={INK} strokeWidth={2} />
              <T x={105 + c * 50} y={53 + r * 36} size={14}>
                {["a", "b", "c", "d"][r * 2 + c]}
              </T>
            </g>
          )),
        )}
        <T x={105} y={24} size={10}>
          ill
        </T>
        <T x={155} y={24} size={10}>
          well
        </T>
        <T x={76} y={52} size={10} anchor="end">
          exposed
        </T>
        <T x={76} y={88} size={10} anchor="end">
          not exposed
        </T>
        <T x={100} y={116} size={10}>
          odds ratio = (a × d) ÷ (b × c)
        </T>
      </>
    ),
  },
  sir: {
    title: "An epidemic: susceptible, infectious, recovered",
    draw: () => {
      const s: string[] = [];
      const i: string[] = [];
      const r: string[] = [];
      let S = 0.99;
      let I = 0.01;
      let R = 0;
      for (let t = 0; t <= 80; t++) {
        const x = 20 + t * 2;
        s.push(`${x},${100 - S * 84}`);
        i.push(`${x},${100 - I * 84}`);
        r.push(`${x},${100 - R * 84}`);
        for (let k = 0; k < 4; k++) {
          const inf = 0.3 * S * I * 0.25;
          const rec = 0.1 * I * 0.25;
          S -= inf;
          I += inf - rec;
          R += rec;
        }
      }
      return (
        <>
          <line x1={20} y1={100} x2={182} y2={100} stroke={INK} strokeWidth={2} />
          <polyline points={s.join(" ")} fill="none" stroke={BLUE} strokeWidth={2.5} />
          <polyline points={i.join(" ")} fill="none" stroke={RED} strokeWidth={2.5} />
          <polyline points={r.join(" ")} fill="none" stroke={GREEN} strokeWidth={2.5} />
          <T x={40} y={114} fill={BLUE} size={10}>
            S
          </T>
          <T x={100} y={114} fill={RED} size={10}>
            I
          </T>
          <T x={160} y={114} fill={GREEN} size={10}>
            R
          </T>
        </>
      );
    },
  },
  spread: {
    title: "R₀ = 3: each case infects three more",
    draw: () => (
      <>
        <circle cx={100} cy={18} r={8} fill={RED} stroke={INK} />
        {[-50, 0, 50].map((dx) => (
          <g key={dx}>
            <line x1={100} y1={26} x2={100 + dx} y2={52} stroke={INK} />
            <circle cx={100 + dx} cy={58} r={7} fill={RED} stroke={INK} />
            {[-14, 0, 14].map((d2) => (
              <g key={d2}>
                <line x1={100 + dx} y1={65} x2={100 + dx + d2} y2={88} stroke={INK} />
                <circle cx={100 + dx + d2} cy={94} r={5} fill={RED} opacity={0.7} stroke={INK} />
              </g>
            ))}
          </g>
        ))}
        <T x={100} y={116} size={10}>
          1 → 3 → 9 → 27…
        </T>
      </>
    ),
  },
  herd: {
    title: "Herd immunity: the immune shield the rest",
    draw: () => (
      <>
        {Array.from({ length: 40 }, (_, k) => {
          const x = 22 + (k % 10) * 17;
          const y = 18 + Math.floor(k / 10) * 22;
          const immune = ![3, 17, 26, 34].includes(k);
          return <circle key={k} cx={x} cy={y} r={6} fill={immune ? BLUE : GOLD} stroke={INK} />;
        })}
        <T x={100} y={112} size={9}>
          blue: immune · gold: protected
        </T>
      </>
    ),
  },
  confusion: {
    title: "True and false positives and negatives",
    draw: () => (
      <>
        {[
          ["TP", GREEN],
          ["FP", RED],
          ["FN", RED],
          ["TN", GREEN],
        ].map(([label, c], k) => (
          <g key={label}>
            <rect x={80 + (k % 2) * 50} y={28 + Math.floor(k / 2) * 36} width={50} height={36} fill={c} opacity={0.35} stroke={INK} strokeWidth={2} />
            <T x={105 + (k % 2) * 50} y={51 + Math.floor(k / 2) * 36} size={13}>
              {label}
            </T>
          </g>
        ))}
        <T x={105} y={22} size={10}>
          really +
        </T>
        <T x={155} y={22} size={10}>
          really −
        </T>
        <T x={76} y={50} size={10} anchor="end">
          test +
        </T>
        <T x={76} y={86} size={10} anchor="end">
          test −
        </T>
        <T x={100} y={116} size={9}>
          sensitivity = TP ÷ (TP + FN)
        </T>
      </>
    ),
  },
  roc: {
    title: "A ROC curve",
    draw: () => (
      <>
        <rect x={40} y={10} width={100} height={90} fill="none" stroke={INK} strokeWidth={2} />
        <line x1={40} y1={100} x2={140} y2={10} stroke={GREY} strokeDasharray="4 3" strokeWidth={1.5} />
        <path d="M40,100 C45,40 70,18 140,10" fill="none" stroke={RED} strokeWidth={2.5} />
        <T x={90} y={114} size={9}>
          false positive rate
        </T>
        <T x={34} y={55} size={9} anchor="end">
          true +
        </T>
        <T x={168} y={40} size={9}>
          good
        </T>
        <T x={168} y={80} size={9}>
          coin-flip
        </T>
      </>
    ),
  },
  neuralNet: {
    title: "A neural network: layers of connected units",
    draw: () => {
      const layers = [3, 4, 4, 2];
      const pos = layers.map((n, l) => Array.from({ length: n }, (_, k) => [30 + l * 46, 60 + (k - (n - 1) / 2) * 24]));
      return (
        <>
          {pos.slice(0, -1).flatMap((layer, l) =>
            layer.flatMap(([x1, y1], a) => pos[l + 1].map(([x2, y2], b) => <line key={`${l}-${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={GREY} strokeWidth={1} />)),
          )}
          {pos.flatMap((layer, l) => layer.map(([x, y], k) => <circle key={`${l}-${k}`} cx={x} cy={y} r={8} fill={[BLUE, VIOLET, VIOLET, GREEN][l]} stroke={INK} strokeWidth={1.5} />))}
          <T x={30} y={116} size={9}>
            input
          </T>
          <T x={99} y={116} size={9}>
            hidden layers
          </T>
          <T x={168} y={116} size={9}>
            output
          </T>
        </>
      );
    },
  },
  attention: {
    title: "Attention: 'it' looks back at 'animal'",
    draw: () => {
      const words = ["The", "animal", "was", "tired;", "it", "slept"];
      const x = (k: number) => 19 + k * 32.4;
      return (
        <>
          {words.map((w, k) => (
            <g key={w}>
              <rect x={x(k) - 15.5} y={78} width={31} height={20} fill={k === 4 ? GOLD : k === 1 ? GREEN : "#fff"} stroke={INK} />
              <T x={x(k)} y={92} size={9}>
                {w}
              </T>
            </g>
          ))}
          <path d={`M${x(4)},78 Q${(x(4) + x(1)) / 2},8 ${x(1)},78`} fill="none" stroke={RED} strokeWidth={4} />
          <path d={`M${x(4)},78 Q${(x(4) + x(3)) / 2},50 ${x(3)},78`} fill="none" stroke={RED} strokeWidth={1.5} />
          <path d={`M${x(4)},78 Q${(x(4) + x(0)) / 2},24 ${x(0)},78`} fill="none" stroke={RED} strokeWidth={0.7} />
          <T x={100} y={114} size={9}>
            thicker line: more attention
          </T>
        </>
      );
    },
  },
  tokens: {
    title: "Text split into tokens",
    draw: () => (
      <>
        {[
          ["un", BLUE],
          ["believ", GREEN],
          ["able", GOLD],
          ["!", VIOLET],
        ].map(([t, c], k) => (
          <g key={t}>
            <rect x={[20, 58, 120, 166][k]} y={42} width={[36, 60, 44, 20][k]} height={30} fill={c} opacity={0.5} stroke={INK} strokeWidth={2} />
            <T x={[38, 88, 142, 176][k]} y={62} size={13}>
              {t}
            </T>
          </g>
        ))}
        <T x={100} y={100} size={10}>
          each token becomes a number
        </T>
      </>
    ),
  },
  overfit: {
    title: "Overfitting: a curve that chases every point",
    draw: () => {
      const pts = [
        [25, 80],
        [45, 62],
        [65, 74],
        [85, 52],
        [105, 60],
        [125, 40],
        [145, 50],
        [165, 30],
      ];
      return (
        <>
          <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={RED} strokeWidth={2} />
          <line x1={20} y1={82} x2={175} y2={30} stroke={GREEN} strokeWidth={2.5} />
          {pts.map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r={4} fill={BLUE} stroke={INK} />
          ))}
          <T x={100} y={104} size={10} fill={RED}>
            red: overfit (memorises noise)
          </T>
          <T x={100} y={116} size={10} fill={GREEN}>
            green: generalises
          </T>
        </>
      );
    },
  },
  descent: {
    title: "Gradient descent: small steps downhill",
    draw: () => (
      <>
        <path d="M15,20 Q100,170 185,20" fill="none" stroke={INK} strokeWidth={2.5} />
        {[
          [30, 40],
          [48, 62],
          [64, 76],
          [80, 85],
          [94, 89],
        ].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r={5} fill={RED} opacity={0.4 + k * 0.12} stroke={INK} />
        ))}
        <T x={150} y={100} size={10}>
          lowest error
        </T>
      </>
    ),
  },
  antibody: {
    title: "An antibody: a Y that grabs one antigen",
    draw: () => (
      <>
        <line x1={100} y1={110} x2={100} y2={60} stroke={BLUE} strokeWidth={10} strokeLinecap="round" />
        <line x1={100} y1={62} x2={66} y2={24} stroke={BLUE} strokeWidth={10} strokeLinecap="round" />
        <line x1={100} y1={62} x2={134} y2={24} stroke={BLUE} strokeWidth={10} strokeLinecap="round" />
        <polygon points="60,6 72,14 64,24 52,16" fill={RED} stroke={INK} />
        <polygon points="140,6 150,16 140,24 128,14" fill={RED} stroke={INK} />
        <T x={160} y={60} size={10}>
          antigen
        </T>
        <T x={40} y={90} size={10}>
          antibody
        </T>
      </>
    ),
  },
  survival: {
    title: "A Kaplan–Meier survival curve",
    draw: () => (
      <>
        <line x1={30} y1={100} x2={185} y2={100} stroke={INK} strokeWidth={2} />
        <line x1={30} y1={100} x2={30} y2={12} stroke={INK} strokeWidth={2} />
        <polyline points="30,18 55,18 55,30 80,30 80,38 100,38 100,52 130,52 130,60 160,60 160,72 180,72" fill="none" stroke={BLUE} strokeWidth={2.5} />
        <polyline points="30,18 45,18 45,36 65,36 65,56 90,56 90,70 120,70 120,84 180,84" fill="none" stroke={RED} strokeWidth={2.5} />
        <line x1={115} y1={48} x2={115} y2={56} stroke={BLUE} strokeWidth={2} />
        <T x={105} y={114} size={9}>
          time → (ticks: censored)
        </T>
      </>
    ),
  },
  forest: {
    title: "A forest plot: studies and their pooled result",
    draw: () => (
      <>
        <line x1={100} y1={10} x2={100} y2={100} stroke={GREY} strokeWidth={1.5} strokeDasharray="4 3" />
        {[
          [60, 110, 20],
          [50, 90, 36],
          [70, 120, 52],
          [40, 100, 68],
        ].map(([a, b, y], k) => (
          <g key={k}>
            <line x1={a} y1={y} x2={b} y2={y} stroke={INK} strokeWidth={2} />
            <rect x={(a + b) / 2 - 4} y={y - 4} width={8} height={8} fill={INK} />
          </g>
        ))}
        <polygon points="66,88 80,82 94,88 80,94" fill={RED} stroke={INK} />
        <T x={150} y={92} size={9}>
          pooled
        </T>
        <T x={100} y={114} size={9}>
          left of the line: it helps
        </T>
      </>
    ),
  },
  staff: {
    title: "A staff with a treble clef",
    draw: () => (
      <>
        {[0, 1, 2, 3, 4].map((k) => (
          <line key={k} x1={15} y1={30 + k * 12} x2={185} y2={30 + k * 12} stroke={INK} strokeWidth={1.5} />
        ))}
        <T x={32} y={86} size={58}>
          𝄞
        </T>
        {[
          [80, 78],
          [105, 72],
          [130, 66],
          [155, 60],
        ].map(([x, y], k) => (
          <g key={k}>
            <ellipse cx={x} cy={y} rx={7} ry={5} fill={INK} transform={`rotate(-20 ${x} ${y})`} />
            <line x1={x + 6} y1={y} x2={x + 6} y2={y - 30} stroke={INK} strokeWidth={1.5} />
          </g>
        ))}
        <T x={100} y={114} size={10}>
          five lines, four spaces
        </T>
      </>
    ),
  },
  piano: {
    title: "A piano octave: C to C",
    draw: () => (
      <>
        {Array.from({ length: 8 }, (_, k) => (
          <rect key={k} x={20 + k * 20} y={20} width={20} height={80} fill="#fff" stroke={INK} strokeWidth={1.5} />
        ))}
        {[0, 1, 3, 4, 5].map((k) => (
          <rect key={k} x={33 + k * 20} y={20} width={13} height={48} fill={INK} />
        ))}
        {"CDEFGABC".split("").map((n, k) => (
          <T key={k} x={30 + k * 20} y={94} size={10}>
            {n}
          </T>
        ))}
        <T x={100} y={114} size={10}>
          12 keys to an octave
        </T>
      </>
    ),
  },
  filmStrip: {
    title: "A film strip: 24 frames a second",
    draw: () => (
      <>
        <rect x={10} y={22} width={180} height={76} fill={INK} />
        {Array.from({ length: 12 }, (_, k) => (
          <g key={k}>
            <rect x={16 + k * 15} y={27} width={8} height={6} fill={PAPER} />
            <rect x={16 + k * 15} y={87} width={8} height={6} fill={PAPER} />
          </g>
        ))}
        {[0, 1, 2, 3].map((k) => (
          <g key={k}>
            <rect x={18 + k * 44} y={40} width={38} height={40} fill="#cfe4ff" />
            <circle cx={30 + k * 44 + k * 4} cy={60} r={6} fill={GOLD} stroke={INK} />
          </g>
        ))}
        <T x={100} y={114} size={10}>
          still frames, shown fast
        </T>
      </>
    ),
  },
  masks: {
    title: "Comedy and tragedy",
    draw: () => (
      <>
        <ellipse cx={70} cy={56} rx={34} ry={40} fill={GOLD} stroke={INK} strokeWidth={2.5} />
        <path d="M54,46 q6,-6 12,0" fill="none" stroke={INK} strokeWidth={3} />
        <path d="M76,46 q6,-6 12,0" fill="none" stroke={INK} strokeWidth={3} />
        <path d="M52,68 q18,20 36,0" fill={INK} />
        <ellipse cx={135} cy={60} rx={34} ry={40} fill={GREY} stroke={INK} strokeWidth={2.5} />
        <path d="M119,50 q6,6 12,0" fill="none" stroke={INK} strokeWidth={3} />
        <path d="M141,50 q6,6 12,0" fill="none" stroke={INK} strokeWidth={3} />
        <path d="M117,86 q18,-18 36,0" fill={INK} />
      </>
    ),
  },
  iamb: {
    title: "Iambic pentameter: da-DUM × 5",
    draw: () => (
      <>
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={k}>
            <T x={26 + k * 36} y={30} size={8} fill={GREY}>
              da
            </T>
            <T x={44 + k * 36} y={30} size={10} fill={RED}>
              DUM
            </T>
            <circle cx={26 + k * 36} cy={48} r={4} fill={GREY} />
            <circle cx={44 + k * 36} cy={48} r={8} fill={RED} />
          </g>
        ))}
        <T x={100} y={84} size={10}>
          shall I com-PARE thee TO
        </T>
        <T x={100} y={100} size={10}>
          a SUM-mer&apos;s DAY?
        </T>
      </>
    ),
  },
  halfLife: {
    title: "Half-life: half left after each one",
    draw: () => {
      const pts = Array.from({ length: 41 }, (_, i) => `${25 + i * 4},${r2(100 - 84 * Math.pow(0.5, i / 10))}`).join(" ");
      return (
        <>
          <line x1={25} y1={100} x2={190} y2={100} stroke={INK} strokeWidth={2} />
          <line x1={25} y1={100} x2={25} y2={12} stroke={INK} strokeWidth={2} />
          <polyline points={pts} fill="none" stroke={RED} strokeWidth={2.5} />
          {[1, 2, 3].map((k) => (
            <line key={k} x1={25 + k * 40} y1={100} x2={25 + k * 40} y2={r2(100 - 84 * Math.pow(0.5, k))} stroke={GREY} strokeDasharray="3 3" />
          ))}
          <T x={118} y={36} size={9}>
            100% → 50% → 25% → 12.5%
          </T>
        </>
      );
    },
  },
  benzene: {
    title: "A benzene ring: six carbons",
    draw: () => {
      const p = Array.from({ length: 6 }, (_, k) => [r2(100 + 38 * Math.cos((k * Math.PI) / 3 - Math.PI / 6)), r2(58 + 38 * Math.sin((k * Math.PI) / 3 - Math.PI / 6))]);
      return (
        <>
          <polygon points={p.map((q) => q.join(",")).join(" ")} fill="none" stroke={INK} strokeWidth={3} />
          <circle cx={100} cy={58} r={24} fill="none" stroke={INK} strokeWidth={2} />
          {p.map(([x, y], k) => (
            <T key={k} x={100 + (x - 100) * 1.35} y={58 + (y - 58) * 1.35 + 4} size={11}>
              C
            </T>
          ))}
        </>
      );
    },
  },
  ph: {
    title: "The pH scale",
    draw: () => (
      <>
        {Array.from({ length: 15 }, (_, k) => {
          const hue = (k / 14) * 260;
          return <rect key={k} x={12 + k * 12} y={40} width={12} height={30} fill={`hsl(${hue} 75% 55%)`} stroke={INK} strokeWidth={0.5} />;
        })}
        <T x={18} y={84} size={10}>
          0
        </T>
        <T x={102} y={84} size={10}>
          7
        </T>
        <T x={186} y={84} size={10}>
          14
        </T>
        <T x={40} y={30} size={10}>
          acid
        </T>
        <T x={102} y={30} size={10}>
          neutral
        </T>
        <T x={166} y={30} size={10}>
          alkaline
        </T>
      </>
    ),
  },
  heart: {
    title: "The heart's four chambers",
    draw: () => (
      <>
        <path d="M100,104 C40,70 20,40 45,20 C65,6 90,14 100,32 C110,14 135,6 155,20 C180,40 160,70 100,104 Z" fill="#f08a8a" stroke={INK} strokeWidth={2.5} />
        <line x1={100} y1={32} x2={100} y2={100} stroke={INK} strokeWidth={2} />
        <line x1={40} y1={50} x2={160} y2={50} stroke={INK} strokeWidth={1.5} />
        <T x={72} y={42} size={11}>
          RA
        </T>
        <T x={128} y={42} size={11}>
          LA
        </T>
        <T x={76} y={72} size={11}>
          RV
        </T>
        <T x={124} y={72} size={11}>
          LV
        </T>
        <T x={100} y={117} size={8}>
          A: atrium · V: ventricle
        </T>
      </>
    ),
  },
};

/** A Wisdom Card's picture, framed like a page in a book. */
export function WisdomPic({ id, className = "", caption }: { id: PicId; className?: string; caption?: string }) {
  const pic = PICS[id];
  return (
    <figure className={`mx-auto w-full max-w-[260px] ${className}`}>
      <svg viewBox="0 0 200 120" role="img" aria-label={pic.title} className="block w-full border-2 border-black" style={{ background: PAPER }}>
        {pic.draw()}
      </svg>
      <figcaption className="mt-0.5 text-center text-[13px] text-ink-faint">{caption ?? pic.title}</figcaption>
    </figure>
  );
}
