"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import {
  COLS,
  MAPS,
  MAX_TOWER_LEVEL,
  MONSTERS,
  ROWS,
  TOWERS,
  ROUND_TOWERS,
  build,
  createDefense,
  defenseScore,
  sell,
  startWave,
  step,
  towerStats,
  upgrade,
  upgradeCost,
  learnPerk,
  perkCost,
  PATH_LEVEL,
  TOWER_PATHS,
  type TowerDef,
  waveGoing,
  whyNotBuild,
  type Cell,
  type Defense,
  type TDMap,
  type Tower,
  type TowerKind,
} from "@/lib/adventure/defense";

const CELL = 20;
const W = COLS * CELL;
const H = ROWS * CELL;

const TOWER_COLOR: Record<TowerKind, string> = {
  pebble: "#d8c49a",
  arrow: "#a8743f",
  frost: "#9fd8f0",
  shock: "#f2d14c",
  fire: "#f08a2a",
  cannon: "#4a4a55",
  gust: "#e8f0f4",
  barracks: "#4a78c2",
  ballista: "#8a5a3a",
  dart: "#c8b8e8",
  harpoon: "#3a7a8a",
  sunbeam: "#ffe27a",
  storm: "#6a6aa8",
  vortex: "#8ad8d0",
  venom: "#7ac85a",
  mortar: "#b84a2a",
  lodge: "#8a6a3a",
  totem: "#a89a7a",
  goldmine: "#e8c23a",
};

/** Each map's ground: two shades of grass, water and its ripples, and whether rocks are walls. */
const GROUND: Record<string, { grass: [string, string]; water: [string, string]; tree: [string, string]; walls?: boolean }> = {
  meadow: { grass: ["#86bf5f", "#7db556"], water: ["#4f8fd0", "#8cc4ef"], tree: ["#2f6a2a", "#3a7a32"] },
  river: { grass: ["#8cc466", "#82bb5c"], water: ["#3f86cc", "#9fd0f4"], tree: ["#2f6a2a", "#3a7a32"] },
  pass: { grass: ["#a4aa76", "#9aa06e"], water: ["#5a8ac0", "#9fc0e0"], tree: ["#3a5a3a", "#4a6a42"] },
  marsh: { grass: ["#6f7d4e", "#677548"], water: ["#3a5a50", "#6a8a7a"], tree: ["#3a3a2a", "#4a4232"] },
  keep: { grass: ["#8a9a6a", "#829262"], water: ["#4f8fd0", "#8cc4ef"], tree: ["#2f6a2a", "#3a7a32"], walls: true },
  frost: { grass: ["#dfe9ee", "#d3e0e7"], water: ["#9cc9e6", "#e8f6ff"], tree: ["#3d6a5a", "#4a7a6a"] },
  ruins: { grass: ["#d9c08a", "#cfb57e"], water: ["#4f9fb0", "#9fd8e0"], tree: ["#6a7a3a", "#7a8a42"], walls: true },
  twin: { grass: ["#8cc466", "#82bb5c"], water: ["#3a7ac0", "#8cc4ef"], tree: ["#2f6a2a", "#3a7a32"] },
  spider: { grass: ["#5f7a4a", "#577244"], water: ["#3a5a50", "#6a8a7a"], tree: ["#1f3a22", "#2a4a2a"] },
  volcano: { grass: ["#6a5a52", "#62524a"], water: ["#d0461e", "#ffb02e"], tree: ["#3a2a22", "#4a3a2a"] },
  sky: { grass: ["#e8f0f8", "#dde8f2"], water: ["#86bdf0", "#c8e4ff"], tree: ["#9ab8d0", "#aac8de"] },
  caves: { grass: ["#5a5470", "#524c68"], water: ["#3a4a7a", "#8a9ae0"], tree: ["#3a3450", "#4a4260"], walls: true },
  sunken: { grass: ["#b8b09a", "#aea690"], water: ["#2f7a8a", "#7ac0c8"], tree: ["#4a6a4a", "#5a7a52"] },
  peak: { grass: ["#9a9aa0", "#909096"], water: ["#5a8ac0", "#9fc0e0"], tree: ["#4a5a5a", "#5a6a6a"], walls: true },
  lastgate: { grass: ["#8a8a6a", "#828262"], water: ["#4f8fd0", "#8cc4ef"], tree: ["#2f5a2a", "#3a6a32"], walls: true },
};

/** What the page around the board shows (a copy, refreshed from the game a few times a second). */
type Hud = {
  map: number;
  waves: number;
  gold: number;
  lives: number;
  wave: number;
  going: boolean;
  over: Defense["over"];
  kills: number;
  held: number;
  towers: Pick<Tower, "id" | "kind" | "level" | "spent" | "path" | "perks">[];
};
const hudOf = (d: Defense): Hud => ({
  map: MAPS.indexOf(d.map),
  waves: d.map.waves,
  gold: d.gold,
  lives: d.lives,
  wave: d.wave,
  going: waveGoing(d),
  over: d.over,
  kills: d.kills,
  held: defenseScore(d).waves,
  towers: d.towers.map(({ id, kind, level, spent, path, perks }) => ({ id, kind, level, spent, path, perks: [...perks] })),
});

function draw(ctx: CanvasRenderingContext2D, d: Defense, hover: Cell | null, picked: TowerKind | null, selected: number | null) {
  ctx.imageSmoothingEnabled = false;
  const map = d.map;
  const look = GROUND[map.id] ?? GROUND.meadow;
  const { start: START, goal: GOAL, waypoints: WAYPOINTS } = map;
  // The ground.
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const ch = map.grid[y][x];
      const px = x * CELL;
      const py = y * CELL;
      ctx.fillStyle = look.grass[(x + y) % 2];
      ctx.fillRect(px, py, CELL, CELL);
      if (ch === "~") {
        ctx.fillStyle = look.water[0];
        ctx.fillRect(px, py, CELL, CELL);
        ctx.fillStyle = look.water[1];
        ctx.fillRect(px + 3 + ((d.t * 4 + y) % 6), py + 6, 6, 1);
        ctx.fillRect(px + 9 - ((d.t * 4 + x) % 6), py + 13, 6, 1);
      } else if (ch === "#" && look.walls) {
        // A stretch of the keep's wall: stone blocks.
        ctx.fillStyle = "#5a5560";
        ctx.fillRect(px, py, CELL, CELL);
        ctx.fillStyle = "#8a8590";
        for (let r = 0; r < 4; r++)
          for (let bx = r % 2 ? -5 : 0; bx < CELL; bx += 10) ctx.fillRect(px + Math.max(0, bx) + 1, py + r * 5 + 1, Math.min(bx + 10, CELL) - Math.max(0, bx) - 2, 3);
      } else if (ch === "#") {
        // A boulder (round, so it doesn't look like a tower).
        ctx.fillStyle = "#4a4a52";
        ctx.beginPath();
        ctx.ellipse(px + 10, py + 11, 9, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7a7a84";
        ctx.beginPath();
        ctx.ellipse(px + 9, py + 10, 7, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#9a9aa4";
        ctx.fillRect(px + 6, py + 7, 4, 2);
      } else if (ch === "T") {
        ctx.fillStyle = "#4a3420";
        ctx.fillRect(px + 8, py + 12, 4, 7);
        ctx.fillStyle = look.tree[(x * 7 + y) % 3 ? 0 : 1];
        ctx.beginPath();
        ctx.arc(px + 10, py + 9, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  // The way the monsters will go, as things stand.
  ctx.fillStyle = "rgba(255, 244, 184, 0.55)";
  for (const c of d.route) ctx.fillRect(c.x * CELL + CELL / 2 - 1.5, c.y * CELL + CELL / 2 - 1.5, 3, 3);
  // Entrance, waypoints, gate.
  ctx.fillStyle = "#2b2321";
  ctx.fillRect(START.x * CELL, START.y * CELL + 2, CELL, CELL - 4);
  ctx.fillStyle = "#5a3a6a";
  ctx.fillRect(START.x * CELL + 3, START.y * CELL + 5, CELL - 6, CELL - 8);
  ctx.fillStyle = "#7a4a22";
  ctx.fillRect(GOAL.x * CELL + 2, GOAL.y * CELL, CELL - 4, CELL);
  ctx.fillStyle = "#d6453a";
  ctx.fillRect(GOAL.x * CELL + 7, GOAL.y * CELL + 7, 6, 5);
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "center";
  WAYPOINTS.forEach((w, i) => {
    ctx.fillStyle = "#3a2a1a";
    ctx.fillRect(w.x * CELL + 6, w.y * CELL + 3, 2, 15);
    ctx.fillStyle = "#d6453a";
    ctx.fillRect(w.x * CELL + 8, w.y * CELL + 3, 9, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(i + 1), w.x * CELL + 12.5, w.y * CELL + 9.5);
  });
  // Towers.
  ctx.font = "12px sans-serif";
  for (const t of d.towers) {
    const px = t.x * CELL;
    const py = t.y * CELL;
    ctx.fillStyle = "#2b2321";
    ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
    ctx.fillStyle = TOWER_COLOR[t.kind];
    ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
    if (t.path !== null) {
      // Turned into one of its kinds: a gold rim.
      ctx.strokeStyle = t.path === 0 ? "#ffd84d" : "#9fe8ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, CELL - 4, CELL - 4);
    }
    ctx.fillText(t.path !== null ? TOWER_PATHS[t.kind][t.path].emoji : TOWERS[t.kind].emoji, px + CELL / 2, py + CELL / 2 + 4);
    for (let i = 1; i < t.level; i++) {
      ctx.fillStyle = i >= PATH_LEVEL - 1 ? "#ff8a4d" : "#ffd84d";
      ctx.fillRect(px + 2 + (i - 1) * 3, py + 2, 2, 3);
    }
    t.perks.forEach((p, i) => {
      ctx.fillStyle = ["#e2453c", "#5cbf4a", "#3f8fe0"][p] ?? "#ffffff";
      ctx.fillRect(px + CELL - 5, py + 4 + i * 4, 3, 3);
    });
  }
  const sel = d.towers.find((t) => t.id === selected);
  if (sel) {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc((sel.x + 0.5) * CELL, (sel.y + 0.5) * CELL, towerStats(sel).range * CELL, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#ffd84d";
    ctx.strokeRect(sel.x * CELL + 0.5, sel.y * CELL + 0.5, CELL - 1, CELL - 1);
  }
  // Where a tower would go.
  if (hover && picked) {
    const ok = !whyNotBuild(d, picked, hover.x, hover.y);
    ctx.fillStyle = ok ? "rgba(76, 175, 80, 0.45)" : "rgba(214, 69, 58, 0.45)";
    ctx.fillRect(hover.x * CELL, hover.y * CELL, CELL, CELL);
    ctx.strokeStyle = ok ? "rgba(255,255,255,0.6)" : "rgba(214,69,58,0.6)";
    ctx.beginPath();
    ctx.arc((hover.x + 0.5) * CELL, (hover.y + 0.5) * CELL, TOWERS[picked].range * CELL, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Soldiers.
  for (const s of d.soldiers) {
    if (s.downUntil) continue;
    const px = s.x * CELL;
    const py = s.y * CELL;
    ctx.fillStyle = "#2b2321";
    ctx.fillRect(px - 4, py - 6, 8, 11);
    ctx.fillStyle = "#4a78c2";
    ctx.fillRect(px - 3, py - 2, 6, 6);
    ctx.fillStyle = "#c8ccd4";
    ctx.fillRect(px - 3, py - 5, 6, 3);
    const t = d.towers.find((x) => x.id === s.tower);
    const max = t ? towerStats(t).soldiers!.hp : 50;
    ctx.fillStyle = "#2b2321";
    ctx.fillRect(px - 5, py - 9, 10, 2);
    ctx.fillStyle = "#6bbf59";
    ctx.fillRect(px - 5, py - 9, 10 * Math.max(0, s.hp / max), 2);
  }
  // Monsters.
  for (const m of d.monsters) {
    const def = MONSTERS[m.kind];
    const px = m.x * CELL;
    const py = m.y * CELL - (def.flies ? 5 : 0);
    const r = def.size * CELL;
    if (def.flies) {
      // A shadow on the ground, and flapping wings.
      ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
      ctx.beginPath();
      ctx.ellipse(px, py + 8, r, r / 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const flap = Math.sin(d.t * 18 + m.id) * 3;
      ctx.fillStyle = "#e8f4fc";
      ctx.beginPath();
      ctx.moveTo(px - 2, py);
      ctx.lineTo(px - r - 6, py - 4 - flap);
      ctx.lineTo(px - r - 2, py + 2);
      ctx.moveTo(px + 2, py);
      ctx.lineTo(px + r + 6, py - 4 - flap);
      ctx.lineTo(px + r + 2, py + 2);
      ctx.fill();
    }
    ctx.fillStyle = "#2b2321";
    ctx.beginPath();
    ctx.arc(px, py, r + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = m.burnUntil > d.t && Math.floor(d.t * 10) % 2 ? "#f08a2a" : def.color;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
    if (m.kind === "ironclad") {
      // Armour plates.
      ctx.fillStyle = "#c8ccd4";
      ctx.fillRect(px - r + 2, py - 1, 2 * r - 4, 3);
      ctx.fillRect(px - 1, py - r + 2, 3, 2 * r - 4);
    } else if (m.kind === "healer") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px - 1, py - 4, 3, 9);
      ctx.fillRect(px - 4, py - 1, 9, 3);
    } else if (m.kind === "splitter") {
      ctx.strokeStyle = "#5a2a6a";
      ctx.beginPath();
      ctx.moveTo(px, py - r);
      ctx.lineTo(px - 2, py - 1);
      ctx.lineTo(px + 2, py + 1);
      ctx.lineTo(px, py + r);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - r / 2 - 1, py - 2, 2, 2);
    ctx.fillRect(px + r / 2 - 1, py - 2, 2, 2);
    if (m.slowUntil > d.t) {
      ctx.strokeStyle = "#9fd8f0";
      ctx.beginPath();
      ctx.arc(px, py, r + 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (m.stunUntil > d.t) {
      ctx.fillStyle = "#ffd84d";
      ctx.fillText("✦", px, py - r - 3);
    }
    ctx.fillStyle = "#2b2321";
    ctx.fillRect(px - 7, py - r - 5, 14, 2);
    ctx.fillStyle = m.hp / m.maxHp > 0.4 ? "#6bbf59" : "#d6453a";
    ctx.fillRect(px - 7, py - r - 5, 14 * Math.max(0, m.hp / m.maxHp), 2);
  }
  // Shots and blasts.
  for (const e of d.effects) {
    const fx = e.from.x * CELL;
    const fy = e.from.y * CELL;
    const tx = e.to.x * CELL;
    const ty = e.to.y * CELL;
    if (e.kind === "heal") {
      ctx.strokeStyle = "rgba(107, 224, 160, 0.7)";
      ctx.beginPath();
      ctx.arc(tx, ty, (e.radius ?? 1) * CELL, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    if (e.kind === "vortex") {
      ctx.strokeStyle = "rgba(138, 216, 208, 0.35)";
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(tx, ty, (e.radius ?? 1) * CELL, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    if (e.kind === "beam") {
      ctx.strokeStyle = "rgba(255, 226, 122, 0.75)";
      ctx.lineWidth = Math.max(3, (e.radius ?? 0.4) * CELL);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.lineWidth = 1;
      continue;
    }
    if (e.kind === "boom") {
      ctx.fillStyle = "rgba(240, 138, 42, 0.45)";
      ctx.beginPath();
      ctx.arc(tx, ty, (e.radius ?? 1) * CELL, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.strokeStyle = e.kind === "chain" ? "#c8c8ff" : e.kind === "poison" ? "#7ac85a" : e.kind === "frost" ? "#bfe6ff" : e.kind === "zap" ? "#ffe14d" : e.kind === "fire" ? "#ff8a3a" : e.kind === "gust" ? "#ffffff" : e.kind === "bolt" ? "#5a3a1a" : "#fff4d6";
    ctx.lineWidth = e.kind === "gust" || e.kind === "bolt" ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    if (e.kind === "zap" || e.kind === "chain") {
      ctx.lineTo((fx + tx) / 2 + 4, (fy + ty) / 2 - 4);
      ctx.lineTo((fx + tx) / 2 - 4, (fy + ty) / 2 + 4);
    }
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

const newSeed = () => Math.floor(Math.random() * 1e9);

/** A small picture of a map, for choosing one. */
function MiniMap({ map }: { map: TDMap }) {
  const look = GROUND[map.id] ?? GROUND.meadow;
  const colour = (ch: string) => (ch === "~" ? look.water[0] : ch === "#" ? (look.walls ? "#5a5560" : "#6a6a74") : ch === "T" ? look.tree[0] : ch === "S" ? "#2b2321" : ch === "E" ? "#d6453a" : /\d/.test(ch) ? "#ffd84d" : look.grass[0]);
  return (
    <svg viewBox={`0 0 ${COLS} ${ROWS}`} className="h-[60px] w-24 shrink-0 border-2 border-black" shapeRendering="crispEdges" aria-hidden="true">
      <rect width={COLS} height={ROWS} fill={look.grass[0]} />
      {map.grid.flatMap((row, y) => [...row].map((ch, x) => (ch === "." ? null : <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={colour(ch)} />)))}
    </svg>
  );
}

/**
 * Tower defense: build a maze of towers on the grass so the monsters take
 * the long way (through waypoints 1, 2 and 3) and get defeated before they
 * reach the gate. Gold from defeated monsters pays for more towers.
 */
export function DefenseGame({
  opened,
  onDone,
  onBack,
  note,
  busy,
}: {
  /** How many maps past the first are open. */
  opened: number;
  onDone: (score: number, map: number, won: boolean) => void;
  onBack: () => void;
  note: string | null;
  busy: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Defense | null>(null);
  const hover = useRef<Cell | null>(null);
  const reported = useRef(false);
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [picked, setPicked] = useState<TowerKind | null>("pebble");
  const [selected, setSelected] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const pickedRef = useRef(picked);
  const selectedRef = useRef(selected);
  useEffect(() => {
    pickedRef.current = picked;
    selectedRef.current = selected;
  }, [picked, selected]);

  // The game loop: move on (unless paused), draw, and now and then refresh the numbers above.
  useEffect(() => {
    if (!round) return;
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const frame = (now: number) => {
      const d = game.current;
      const ctx = canvas.current?.getContext("2d");
      if (!d || !ctx) return;
      let dt = Math.min(0.1, (now - last) / 1000) * speed;
      last = now;
      if (!paused) {
        while (dt > 0) {
          step(d, Math.min(0.05, dt));
          dt -= 0.05;
        }
      }
      draw(ctx, d, hover.current, pickedRef.current, selectedRef.current);
      if (now - lastHud > 120) {
        lastHud = now;
        setHud(hudOf(d));
      }
      if (d.over && !reported.current) {
        reported.current = true;
        setHud(hudOf(d));
        onDone(defenseScore(d).score, MAPS.indexOf(d.map), d.over === "won");
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [round, speed, paused, onDone]);

  // Switching away pauses the game.
  useEffect(() => {
    if (!round) return;
    const onHide = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [round]);

  const begin = (mapIndex: number) => {
    game.current = createDefense(newSeed(), mapIndex);
    reported.current = false;
    setSelected(null);
    setMessage(null);
    setPaused(false);
    setHud(hudOf(game.current));
    setRound((r) => r + 1);
  };

  const cellAt = (e: ReactPointerEvent<HTMLCanvasElement>): Cell | null => {
    const el = canvas.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  };

  const tap = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = game.current;
    const c = cellAt(e);
    if (!d || !c || d.over) return;
    const tower = d.towers.find((t) => t.x === c.x && t.y === c.y);
    if (tower) {
      setSelected(tower.id);
      setPicked(null);
      setMessage(null);
      return;
    }
    if (picked) {
      const why = whyNotBuild(d, picked, c.x, c.y);
      if (why) setMessage(why);
      else {
        build(d, picked, c.x, c.y);
        setMessage(null);
        setHud(hudOf(d));
      }
      return;
    }
    setSelected(null);
  };

  const sel = hud && selected !== null ? hud.towers.find((t) => t.id === selected) : undefined;
  const st = sel ? towerStats(sel) : null;
  /** Do something to the game, then refresh the page around it. */
  const withGame = (fn: (g: Defense) => unknown) => {
    const g = game.current;
    if (!g) return;
    fn(g);
    setHud(hudOf(g));
  };

  const back = (
    <Button size="sm" variant="dark" icon="left" onClick={onBack}>
      Training
    </Button>
  );

  // First, choose a map.
  if (!round || !hud) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          {back}
          <span className="ml-auto text-[16px] text-ink-dim">🏰 Tower Defense</span>
        </div>
        <p className="text-ink-dim">
          Monsters walk from the cave through the numbered flags, in order, to your gate, always the shortest way round your towers. Build a maze so they take the long way,
          past your towers. Defeated monsters drop gold for more towers. Tap a tower to raise it: at level 4 it turns into one of two kinds of its own, goes on to level 6, and can learn three abilities, so gold can go into a few strong towers. Hold the gate to the last wave to open the next map.
        </p>
        <ul className="grid gap-2" aria-label="Maps">
          {MAPS.map((m, i) => {
            const locked = i > opened;
            const heading = i === 0 || MAPS[i - 1].round !== m.round;
            return (
              <li key={m.id}>
                {heading && (
                  <p className="mt-1 mb-1 font-display text-[11px] text-ink">
                    Round {m.round}
                    <span className="ml-2 font-sans text-[14px] text-ink-dim">
                      {ROUND_TOWERS[m.round].map((k) => TOWERS[k].emoji).join(" ")}
                      {m.round === 2 ? " · ten new towers" : ""}
                    </span>
                  </p>
                )}
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => begin(i)}
                  className={`slot flex w-full items-center gap-3 px-3 py-2 text-left ${locked ? "opacity-60" : "hover:bg-panel-3"}`}
                >
                  <MiniMap map={m} />
                  <span className="min-w-0">
                    <span className="block text-ink">
                      {m.emoji} {m.name}{" "}
                      <span className="text-[15px] text-ink-dim">
                        · {m.waves} waves{m.worth > 1 ? ` · score ×${m.worth}` : ""}
                      </span>
                    </span>
                    <span className="block text-[15px] text-ink-dim">{locked ? `🔒 Win on the ${MAPS[i - 1].name} to open it.` : m.blurb}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const map = MAPS[hud.map];
  const next = hud.map + 1 < MAPS.length && hud.map + 1 <= opened ? hud.map + 1 : null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {back}
        <span className="text-ink">
          {map.emoji} ❤️ {hud.lives} · 🪙 {hud.gold} · Wave {hud.wave}/{hud.waves}
        </span>
        {!hud.over && (
          <span className="ml-auto flex flex-wrap gap-1">
            <Button size="sm" variant="join" disabled={hud.wave >= hud.waves} onClick={() => withGame(startWave)}>
              {hud.going ? "Next wave now (+5)" : hud.wave === 0 ? "▶ First wave" : "▶ Next wave"}
            </Button>
            <Button size="sm" variant="dark" onClick={() => setSpeed((s) => (s >= 3 ? 1 : s + 1))}>
              ×{speed}
            </Button>
            <Button size="sm" variant="dark" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
              {paused ? "▶" : "❚❚"}
            </Button>
          </span>
        )}
      </div>

      <div className="relative mx-auto w-full max-w-[720px]">
        <canvas
          ref={canvas}
          width={W}
          height={H}
          className="pixelated block w-full touch-none border-2 border-black bg-[#7db556]"
          onPointerMove={(e) => (hover.current = cellAt(e))}
          onPointerLeave={() => (hover.current = null)}
          onPointerUp={tap}
          aria-label="Tower defense"
        />
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-auto bg-black/65 p-4 text-center">
            <p className="font-display text-[12px] text-white">{hud.over === "won" ? "You held the gate!" : "The gate fell."}</p>
            <p className="text-white">
              {hud.held} of {hud.waves} waves held · {hud.kills} monsters · {busy ? "Saving…" : (note ?? "")}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {next !== null && (
                <Button variant="join" icon="right" onClick={() => begin(next)}>
                  {MAPS[next].emoji} {MAPS[next].name}
                </Button>
              )}
              <Button variant={next !== null ? "dark" : "join"} onClick={() => begin(hud.map)}>
                Play again
              </Button>
              <Button variant="dark" onClick={() => setRound(0)}>
                Maps
              </Button>
            </div>
          </div>
        )}
      </div>

      {!hud.over && (
        <>
          <p className="min-h-[1.4em] text-center text-[16px] text-ink-dim" role="status">
            {message ?? (picked ? `Tap the grass to build a ${TOWERS[picked].name.toLowerCase()} tower (${TOWERS[picked].cost} gold).` : sel ? "" : "Pick a tower below, or tap one of yours.")}
          </p>
          {sel && st && hud && (
            <TowerPanel
              tower={sel}
              stats={st}
              gold={hud.gold}
              onUpgrade={(pick) => withGame((g) => upgrade(g, sel.id, pick))}
              onPerk={(i) => withGame((g) => learnPerk(g, sel.id, i))}
              onSell={() => {
                withGame((g) => sell(g, sel.id));
                setSelected(null);
              }}
            />
          )}
          <ul className={`grid grid-cols-5 gap-1 ${map.round === 2 ? "sm:grid-cols-10" : "sm:grid-cols-9"}`} aria-label="Towers">
            {ROUND_TOWERS[map.round].map((kind) => {
              const def = TOWERS[kind];
              const active = picked === kind;
              const afford = (hud?.gold ?? 0) >= def.cost;
              return (
                <li key={kind}>
                  <button
                    type="button"
                    onClick={() => {
                      setPicked(active ? null : kind);
                      setSelected(null);
                      setMessage(null);
                    }}
                    aria-pressed={active}
                    title={def.blurb}
                    className={`tile flex w-full flex-col items-center px-1 py-1 ${active ? "tile-locked" : "tile-dark"} ${afford ? "" : "opacity-60"}`}
                  >
                    <span className="text-[20px] leading-none" aria-hidden="true">
                      {def.emoji}
                    </span>
                    <span className="text-[13px] leading-tight text-ink">{def.name}</span>
                    <span className="text-[12px] leading-tight text-ink-faint">🪙 {def.cost}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {picked && <p className="text-center text-[15px] text-ink-faint">{TOWERS[picked].blurb}</p>}
        </>
      )}
    </div>
  );
}

/** What a tower's numbers come to, in a few words. */
function statLine(st: TowerDef): string {
  const parts: string[] = [];
  if (st.soldiers) parts.push(`${st.soldiers.count} soldiers · ${Math.round(st.soldiers.hp)} hp`);
  if (st.aura) parts.push(`slows ${Math.round(st.aura * 100)}%${st.auraDamage ? ` · ${Math.round(st.auraDamage * 10) / 10}/s to all` : ""}`);
  if (st.boost) parts.push(`+${Math.round(st.boost * 100)}% next door${st.haste ? `, ${Math.round(st.haste * 100)}% quicker` : ""}`);
  if (st.damage && st.every < 99) parts.push(`${Math.round(st.damage * 10) / 10} damage${st.targets && st.targets > 1 ? ` ×${st.targets}` : ""} every ${st.every.toFixed(2)}s`);
  if (!st.boost || st.damage) parts.push(`reach ${st.range.toFixed(1)}`);
  if (st.goldPerWave) parts.push(`+${st.goldPerWave} gold a wave`);
  return parts.join(" · ");
}

/**
 * A tower picked: its level and numbers, raising it (at level 3, a choice
 * of its two kinds, each with what it does), its kind's three abilities once
 * it has turned, and selling it.
 */
function TowerPanel({ tower, stats, gold, onUpgrade, onPerk, onSell }: { tower: Pick<Tower, "kind" | "level" | "spent" | "path" | "perks">; stats: TowerDef; gold: number; onUpgrade: (pick?: 0 | 1) => void; onPerk: (i: number) => void; onSell: () => void }) {
  const def = TOWERS[tower.kind];
  const kinds = TOWER_PATHS[tower.kind];
  const kind = tower.path !== null ? kinds[tower.path] : null;
  const next = tower.level + 1;
  return (
    <div className="slot space-y-2 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-ink">
          {kind ? `${kind.emoji} ${kind.name}` : `${def.emoji} ${def.name}`} · level {tower.level}/{MAX_TOWER_LEVEL}
        </span>
        <span className="text-[15px] text-ink-dim">{statLine(stats)}</span>
        <span className="ml-auto flex gap-1">
          {tower.level < MAX_TOWER_LEVEL && next !== PATH_LEVEL && (
            <Button size="sm" variant="join" disabled={gold < upgradeCost(tower.kind, next)} onClick={() => onUpgrade()}>
              Raise to {next} ({upgradeCost(tower.kind, next)})
            </Button>
          )}
          <Button size="sm" variant="dark" onClick={onSell}>
            Sell (+{Math.floor(tower.spent * 0.7)})
          </Button>
        </span>
      </div>
      {next === PATH_LEVEL && (
        <div className="space-y-1">
          <p className="text-[14px] text-ink-dim">Level {PATH_LEVEL}: turn it into one of two kinds ({upgradeCost(tower.kind, PATH_LEVEL)} gold). Each can go on to level {MAX_TOWER_LEVEL} and learn three abilities.</p>
          <div className="grid gap-1 sm:grid-cols-2">
            {kinds.map((k, i) => (
              <button key={k.name} type="button" disabled={gold < upgradeCost(tower.kind, PATH_LEVEL)} onClick={() => onUpgrade(i as 0 | 1)} className="tile tile-dark px-2 py-1 text-left disabled:opacity-55">
                <span className="block text-ink">
                  {k.emoji} {k.name}
                </span>
                <span className="block text-[13px] text-ink-dim">{k.blurb}</span>
                <span className="block text-[12px] text-ink-faint">Then: {k.perks.map((p) => `${p.emoji} ${p.name}`).join(" · ")}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {kind && (
        <div className="grid gap-1 sm:grid-cols-3" aria-label="Abilities">
          {kind.perks.map((p, i) => {
            const have = tower.perks.includes(i);
            const cost = perkCost(tower.kind, i);
            return (
              <button key={p.name} type="button" disabled={have || gold < cost} onClick={() => onPerk(i)} className={`tile px-2 py-1 text-left ${have ? "tile-locked" : "tile-dark"} disabled:opacity-80`}>
                <span className="block text-[14px] text-ink">
                  {p.emoji} {p.name} {have ? "✓" : <span className="text-ink-faint">({cost})</span>}
                </span>
                <span className="block text-[12px] text-ink-dim">{p.blurb}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
