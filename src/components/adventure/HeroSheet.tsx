"use client";

import { useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { HeroPortrait } from "./HeroPortrait";
import { ATTRIBUTES, ATTRIBUTE_IDS, ATTR_MAX, ATTR_TIER, ATTR_TIERS, inTier, tierOf, tiersToShow, type AttrTier } from "@/lib/adventure/attributes";
import { hero } from "@/lib/adventure/heroes";
import { xpToNext } from "@/lib/adventure/progression";
import { ARENA_SLOTS, BRANCHES, SKILLS, TIERS, activeSkills, arenaSkills, branchPoints, closedBy, cooldownOf, lasting, mastery, points, rank, reaching, skill, ultimateOf, whyNot, type BranchId, type SkillId } from "@/lib/adventure/skills";
import { prestige, prestigeName } from "@/lib/adventure/progression";
import type { PlayerState } from "@/lib/adventure/state";
import { ROADS } from "@/lib/adventure/story";

/**
 * What a player has practised: level and XP, the twelve attributes (with training
 * progress), and the skill tree. Tap a skill to read what it does; on your
 * own hero, the Learn button there spends a point on it (and on a skill your
 * choices have closed, Start over gives a branch's points back, all but one).
 */
export function HeroSheet({
  player,
  owner,
  mine,
  onLearn,
  onStartOver = () => {},
  onLoadout = () => {},
  busy,
}: {
  player: PlayerState;
  owner: string;
  mine: boolean;
  onLearn: (id: SkillId) => void;
  onStartOver?: (branch: BranchId) => void;
  /** Choose the active skills to take into the arena. */
  onLoadout?: (ids: SkillId[]) => void;
  busy: boolean;
}) {
  const h = hero(player.hero);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <HeroPortrait id={player.hero} size={64} />
        <div className="min-w-0 flex-1">
          <div className="font-display text-[12px] text-ink">{h ? `${owner === "Your" ? "You" : owner}, as ${h.name}` : `${owner} hasn't chosen who to be yet`}</div>
          <div className="text-ink-dim">
            Level {player.level} · {player.xp} / {xpToNext(player.level)} XP
            {prestige(player.level) > 0 && <PrestigeBadge n={prestige(player.level)} />}
          </div>
          <div className="mt-1 h-2 w-full max-w-xs border-2 border-black bg-panel-2" aria-hidden="true">
            <div className="h-full bg-join" style={{ width: `${Math.min(100, (player.xp / xpToNext(player.level)) * 100)}%` }} />
          </div>
          {player.road && (
            <div className="mt-1 text-[16px] text-ink-dim">
              {ROADS[player.road].emoji} <span className="text-ink">{ROADS[player.road].name}</span>: {ROADS[player.road].blurb}
            </div>
          )}
        </div>
      </div>

      <section aria-label="Attributes">
        <div className="label">Attributes</div>
        <div className="mb-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[14px] text-ink-faint">
          <span>Every 20 points fills a bar, and the next starts over it:</span>
          {tiersToShow(ATTRIBUTE_IDS.map((id) => player.attributes[id])).map((t, i, shown) => (
            <span key={t.name} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden="true">›</span>}
              <span className="inline-block h-3 w-5 border-2 border-black" style={tierFill(t)} aria-hidden="true" />
              {t.name}
              {i === shown.length - 1 && shown.length < ATTR_TIERS.length && <span aria-hidden="true">› …</span>}
            </span>
          ))}
        </div>
        <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
          {ATTRIBUTES.map((a) => {
            const value = player.attributes[a.id];
            const progress = player.training[a.id] ?? 0;
            const tier = tierOf(value);
            const t = ATTR_TIERS[tier];
            // Training toward the next point shows in the colour of the tier that point is in.
            const nextTier = tierOf(Math.min(ATTR_MAX, value + 1));
            const ghostAt = value >= ATTR_MAX ? null : value - nextTier * ATTR_TIER;
            return (
              <li
                key={a.id}
                className="flex items-center gap-2"
                title={`${a.blurb} ${t.name} tier (${inTier(value)} of ${ATTR_TIER}).${progress ? ` Training: ${progress}/100 toward the next point.` : ""}`}
              >
                <span className="w-5 shrink-0 text-center" aria-hidden="true">
                  {a.emoji}
                </span>
                <span className="w-28 shrink-0 truncate text-[17px] text-ink">{a.name}</span>
                <span className="relative h-3 flex-1 overflow-hidden border-2 border-black bg-panel-2" aria-hidden="true" style={tier > 0 ? tierFill(ATTR_TIERS[tier - 1]) : undefined}>
                  <span className="absolute inset-y-0 left-0 border-r-2 border-black/40" style={{ ...tierFill(t), width: `${(inTier(value) / ATTR_TIER) * 100}%` }} />
                  {progress > 0 && ghostAt !== null && (
                    <span
                      className="absolute inset-y-0 opacity-50"
                      style={{ ...tierFill(ATTR_TIERS[nextTier]), left: `${(ghostAt / ATTR_TIER) * 100}%`, width: `${(progress / 100 / ATTR_TIER) * 100}%` }}
                    />
                  )}
                </span>
                <span
                  className={`w-9 shrink-0 text-right ${tier > 0 ? "border-2 border-black px-0.5 text-center text-[15px] text-black" : "text-ink"}`}
                  style={tier > 0 ? { background: t.color, color: "#000" } : undefined}
                  aria-label={`${value}, ${t.name} tier`}
                >
                  {value}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-label="Skill tree">
        <div className="label flex flex-wrap items-baseline gap-2">
          Skill tree
          {mine && (
            <span className={`normal-case ${player.skillPoints > 0 ? "text-locked" : "text-ink-faint"}`}>
              · {player.skillPoints} skill point{player.skillPoints === 1 ? "" : "s"} to spend
            </span>
          )}
        </div>
        <p className="mb-2 text-[16px] text-ink-faint">
          One point each level. Each skill takes many points, each making it stronger: up to 15 low in the tree, down to 5 for an ultimate. Half are passive (∞, always on) and half active (⚡, a
          button in the arena; seven go into the arena with you). Each skill grows from the one below it. Choose carefully: each branch forks early (take one side and the other closes), a hero gets just
          one ultimate (the top skill of any branch), and starting a branch over costs a point. Tap a skill to see what it does.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {BRANCHES.map((branch) => (
            <Branch key={branch.id} branch={branch} player={player} mine={mine} busy={busy} onLearn={onLearn} onStartOver={onStartOver} />
          ))}
        </div>
      </section>

      <Loadout player={player} mine={mine} busy={busy} onLoadout={onLoadout} />
    </div>
  );
}

/** A tier's colour and pattern, as a CSS background. */
function tierFill(t: AttrTier): CSSProperties {
  switch (t.pattern) {
    case "plain":
      return { background: t.color };
    case "shine":
      return { background: `linear-gradient(180deg, rgba(255,255,255,0.45) 0 35%, transparent 35%), ${t.color}` };
    case "stripes":
      return { background: `repeating-linear-gradient(45deg, ${t.color} 0 4px, ${t.dark} 4px 7px)` };
    case "checks":
      return { background: `conic-gradient(${t.color} 25%, ${t.dark} 0 50%, ${t.color} 0 75%, ${t.dark} 0) 0 0 / 8px 8px` };
    case "dots":
      return { background: `radial-gradient(circle, #ffd8cf 1px, transparent 1.6px) 0 0 / 5px 5px, ${t.color}` };
    case "rainbow":
      return {
        background: `radial-gradient(circle, #ffffff 0.8px, transparent 1.4px) 0 0 / 6px 6px, linear-gradient(90deg, #ff5a5a, #ffa53a, #ffe14a, #5ad66a, #4ac8f0, #6a7af0, #c86af0)${t.name === "Prismatic" ? "" : `, ${t.color}`}`,
      };
    case "sparkle":
      return { background: `radial-gradient(circle, #ffffff 1px, transparent 1.6px) 0 0 / 7px 5px, radial-gradient(circle, ${t.dark} 1px, transparent 1.6px) 3px 2px / 7px 5px, ${t.color}` };
    case "waves":
      return { background: `repeating-radial-gradient(circle at 0 100%, ${t.color} 0 3px, ${t.dark} 3px 5px) 0 0 / 10px 10px` };
    case "glow":
      return { background: `linear-gradient(180deg, ${t.color}, ${t.dark} 55%, ${t.color})`, boxShadow: `inset 0 0 4px #ffffffaa` };
    case "stars":
      return { background: `radial-gradient(circle, ${t.dark} 1.2px, transparent 1.8px) 0 0 / 9px 6px, radial-gradient(circle, #ffffff 0.7px, transparent 1.2px) 4px 3px / 9px 6px, ${t.color}` };
    case "flame":
      return { background: `repeating-linear-gradient(115deg, ${t.color} 0 5px, ${t.dark} 5px 7px, #fff6c0 7px 8px)` };
    case "galaxy":
      return { background: `radial-gradient(circle, #ffffff 0.7px, transparent 1.2px) 0 0 / 5px 4px, radial-gradient(ellipse at 30% 50%, ${t.dark}, transparent 70%), ${t.color}` };
    default:
      return { background: t.color };
  }
}

/** Where a skill's tile sits in its branch's picture (out of 300 × 600). */
const cx = (lane: number) => 50 + lane * 100;
const cy = (tier: number) => (TIERS - tier) * 100 + 50;

function Branch({
  branch,
  player,
  mine,
  busy,
  onLearn,
  onStartOver,
}: {
  branch: (typeof BRANCHES)[number];
  player: PlayerState;
  mine: boolean;
  busy: boolean;
  onLearn: (id: SkillId) => void;
  onStartOver: (branch: BranchId) => void;
}) {
  const [chosen, setChosen] = useState<SkillId | null>(null);
  const skills = SKILLS.filter((s) => s.branch === branch.id);
  const learned = skills.reduce((n, s) => n + rank(player.skills, s.id), 0);
  const picked = chosen ? skill(chosen) : null;
  const reason = picked ? whyNot(picked, player) : null;
  const ultimate = ultimateOf(player.skills);
  // A skill closed by a choice: the branch to start over to open it again.
  const redo: BranchId | null = !picked
    ? null
    : closedBy(picked, player.skills)
      ? picked.branch
      : picked.tier === TIERS && ultimate && ultimate.id !== picked.id
        ? ultimate.branch
        : null;
  const redoPoints = redo ? branchPoints(player.skills, redo) : 0;
  return (
    <div className="slot p-2">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="font-display text-[9px] uppercase text-ink">{branch.name}</span>
        <span className="truncate text-[14px] text-ink-faint">
          {branch.blurb}
          {learned > 0 ? ` · ${learned} point${learned === 1 ? "" : "s"}` : ""}
        </span>
      </div>
      {player.road && ROADS[player.road].branch === branch.id && (
        <div className="mb-1 text-[14px] text-locked" title={`${ROADS[player.road].name} leans this way`}>
          {ROADS[player.road].emoji} your road leans this way
        </div>
      )}
      <div className="relative">
        {/* The lines between skills: lit once the lower one is learned. */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 300 600" preserveAspectRatio="none" aria-hidden="true">
          {skills.flatMap((s) =>
            (s.after ?? []).map((from) => {
              const f = skill(from);
              const shut = closedBy(f, player.skills) !== null || closedBy(s, player.skills) !== null;
              const lit = rank(player.skills, from) > 0 && !shut;
              return (
                <line
                  key={`${from}-${s.id}`}
                  x1={cx(f.lane)}
                  y1={cy(f.tier)}
                  x2={cx(s.lane)}
                  y2={cy(s.tier)}
                  stroke={lit ? "var(--color-join)" : "var(--color-ink-faint)"}
                  strokeOpacity={lit ? 1 : shut ? 0.15 : 0.45}
                  strokeWidth={lit ? 4 : 2}
                  strokeDasharray={shut ? "4 6" : undefined}
                  vectorEffect="non-scaling-stroke"
                />
              );
            }),
          )}
        </svg>
        <div className="relative grid grid-cols-3 gap-x-2 gap-y-2" style={{ gridTemplateRows: `repeat(${TIERS}, minmax(0, 1fr))` }}>
          {/* The fork: one side or the other. */}
          <div
            className="flex items-center justify-center font-display text-[9px] uppercase text-locked"
            style={{ gridColumn: 2, gridRow: TIERS - 1 }}
            title="Pick one side: the other closes"
          >
            ◀ or ▶
          </div>
          {skills.map((s) => {
            const r = rank(player.skills, s.id);
            const all = points(player.skills, s.id);
            const extra = mastery(player.skills, s.id);
            const why = whyNot(s, player);
            const open = mine && why === null;
            const shut = r === 0 && (closedBy(s, player.skills) !== null || (s.tier === TIERS && ultimate !== null && ultimate.id !== s.id));
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setChosen(chosen === s.id ? null : s.id)}
                aria-pressed={chosen === s.id}
                aria-label={`${s.name}${s.tier === TIERS ? " (ultimate)" : ""}, ${r} of ${s.maxRank}${extra ? `, mastery ${extra}` : ""}${prestige(all) ? `, ${prestigeName(prestige(all))} prestige` : ""}${shut ? ", closed" : ""}. ${s.description}`}
                style={{ gridColumn: s.lane + 1, gridRow: TIERS + 1 - s.tier }}
                className={`tile relative flex min-h-[58px] flex-col items-center justify-center gap-0 px-0.5 py-1 text-center ${
                  r > 0 ? "tile-join" : open ? "tile-locked" : shut ? "tile-dark opacity-35 grayscale" : "tile-dark opacity-75"
                } ${chosen === s.id ? "outline outline-2 outline-offset-1 outline-white" : ""}`}
              >
                {s.tier === TIERS && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 border-2 border-black bg-locked px-1 font-display text-[6px] uppercase leading-[10px] text-black">
                    Ultimate
                  </span>
                )}
                {shut && (
                  <span className="absolute right-0.5 top-0.5 text-[11px] leading-none" aria-hidden="true">
                    ✖
                  </span>
                )}
                <span className="text-[17px] leading-none" aria-hidden="true">
                  {s.emoji}
                </span>
                <span className="text-[12px] leading-tight">{s.name}</span>
                <span className="text-[11px] leading-tight opacity-80">
                  {s.kind === "active" ? "⚡" : "∞"} {r}/{s.maxRank}
                  {extra > 0 && ` ✦${extra}`}
                </span>
                {prestige(all) > 0 && (
                  <span className="absolute -right-1 -top-1">
                    <PrestigeBadge n={prestige(all)} small />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {picked && (
        <div className="mt-2 space-y-1 border-t-2 border-black/30 pt-2" aria-live="polite">
          <div className="text-ink">
            {picked.emoji} {picked.name}{" "}
            <span className="text-[14px] text-ink-dim">
              · {picked.kind === "active" ? `a button in the arena, every ${picked.cooldown}s` : "always on"} · level {picked.level}
              {picked.needs ? ` · ${picked.needs.attribute === "hardWorking" ? "Hard-working" : picked.needs.attribute[0].toUpperCase() + picked.needs.attribute.slice(1)} ${picked.needs.min}` : ""}
              {picked.maxRank > 1 ? ` · up to ${picked.maxRank} points` : ""}
            </span>
          </div>
          <div className="text-[16px] text-ink-dim">{picked.description}</div>
          {picked.kind === "active" && (
            <div className="text-[14px] text-ink-dim">
              Each point past the first: lasts 6% longer, reaches 3% further and recharges 3% sooner
              {rank(player.skills, picked.id) > 1 &&
                ` (now ${Math.round((lasting(player.skills, picked.id) - 1) * 100)}% longer, ${Math.round((reaching(player.skills, picked.id) - 1) * 100)}% further, every ${Math.round(cooldownOf(picked, player.skills) * 10) / 10}s)`}
              .
            </div>
          )}
          {mastery(player.skills, picked.id) > 0 && (
            <div className="text-[14px] text-ink-dim">
              ✦ Mastery {mastery(player.skills, picked.id)}:{" "}
              {picked.kind === "active" ? `recharges in ${Math.round(cooldownOf(picked, player.skills) * 10) / 10}s instead of ${picked.cooldown}s.` : `${Math.round(Math.min(0.6, 0.03 * mastery(player.skills, picked.id)) * 100)}% stronger.`}
              {prestige(points(player.skills, picked.id)) > 0 && ` ${prestigeName(prestige(points(player.skills, picked.id)))} prestige.`}
            </div>
          )}
          {picked.after && (
            <div className="text-[14px] text-ink-faint">
              Grows from {picked.after.map((id) => skill(id).name).join(picked.after.length > 1 ? " or " : "")}
              {picked.after.length > 1 ? " (whichever side you took)" : ""}.
            </div>
          )}
          {picked.rival && (
            <div className="text-[14px] text-locked">
              Pick one: learning {picked.name} closes {skill(picked.rival).name} and the skills above it.
            </div>
          )}
          {picked.tier === TIERS && <div className="text-[14px] text-locked">Ultimate: you get just one, from any branch.</div>}
          {mine &&
            (reason === null ? (
              <Button size="sm" variant="join" disabled={busy} onClick={() => onLearn(picked.id)}>
                {points(player.skills, picked.id) >= picked.maxRank ? "Master it further (1 point)" : rank(player.skills, picked.id) > 0 ? "Raise it (1 point)" : "Learn it (1 point)"}
              </Button>
            ) : (
              <div className="space-y-1">
                <div className="text-[14px] text-locked">{reason}</div>
                {redo && redoPoints > 0 && (
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={() => {
                      setChosen(null);
                      onStartOver(redo);
                    }}
                  >
                    ↺ Start {BRANCHES.find((b) => b.id === redo)!.name} over ({redoPoints - 1} of {redoPoints} point{redoPoints === 1 ? "" : "s"} back)
                  </Button>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

const PRESTIGE_COLOURS = ["#c8834a", "#c0c8d0", "#f2c94c", "#9fd8e8", "#d8f0ff"];

/** A prestige badge: a medal in the prestige's colour (and a number past the fifth). */
export function PrestigeBadge({ n, small = false }: { n: number; small?: boolean }) {
  const name = prestigeName(n);
  return (
    <span
      title={`${name} prestige`}
      aria-label={`${name} prestige`}
      className={`ml-1 inline-flex items-center gap-0.5 border-2 border-black font-display leading-none text-black ${small ? "px-0.5 py-0 text-[7px]" : "px-1 py-0.5 text-[8px]"}`}
      style={{ background: PRESTIGE_COLOURS[Math.min(n, PRESTIGE_COLOURS.length) - 1] }}
    >
      🏅{small ? (n > 1 ? n : "") : ` ${name}`}
    </span>
  );
}

/**
 * The active skills taken into the arena: up to seven, chosen here (on your
 * own hero). With none chosen, the highest ones go.
 */
function Loadout({ player, mine, busy, onLoadout }: { player: PlayerState; mine: boolean; busy: boolean; onLoadout: (ids: SkillId[]) => void }) {
  const learned = activeSkills(player.skills);
  if (learned.length === 0) return null;
  const taken = arenaSkills(player.skills, player.loadout).map((s) => s.id);
  const chosen = player.loadout.length > 0;
  const toggle = (id: SkillId) => {
    const next = taken.includes(id) ? taken.filter((x) => x !== id) : [...taken, id];
    if (next.length <= ARENA_SLOTS) onLoadout(next);
  };
  return (
    <section aria-label="Skills for the arena" className="space-y-1">
      <div className="label">
        Into the arena: {taken.length} of {ARENA_SLOTS} skills
      </div>
      <p className="text-[15px] text-ink-faint">
        {mine
          ? `Every passive skill is always on; up to ${ARENA_SLOTS} active skills go into the arena as buttons. ${chosen ? "Tap to swap them." : "Until you choose, your highest ones go: tap to choose your own."}`
          : `The active skills ${player.hero ? "this hero takes" : "they take"} into the arena.`}
      </p>
      <div className="flex flex-wrap gap-1">
        {learned.map((s) => {
          const on = taken.includes(s.id);
          const full = !on && taken.length >= ARENA_SLOTS;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              disabled={!mine || busy || full}
              title={full ? `Seven already: take one out first.` : s.description}
              onClick={() => toggle(s.id)}
              className={`flex items-center gap-1 border-2 px-2 py-1 text-[14px] text-ink ${on ? "border-locked bg-[var(--fill-locked)]" : "border-black bg-panel-2 opacity-80"} disabled:cursor-default`}
            >
              <span aria-hidden="true">{s.emoji}</span>
              {s.name}
              <span className="text-[12px] text-ink-faint">{rank(player.skills, s.id)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
