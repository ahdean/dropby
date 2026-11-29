"use client";

import { HeroPortrait } from "./HeroPortrait";
import { ATTRIBUTES, ATTR_MAX } from "@/lib/adventure/attributes";
import { hero } from "@/lib/adventure/heroes";
import { xpToNext } from "@/lib/adventure/progression";
import { BRANCHES, SKILLS, rank, whyNot, type SkillId } from "@/lib/adventure/skills";
import type { PlayerState } from "@/lib/adventure/state";
import { ROADS } from "@/lib/adventure/story";

/**
 * A hero's page: level and XP, the twelve attributes (with training
 * progress), and the skill tree. On your own hero, tapping a skill you can
 * learn spends a point on it.
 */
export function HeroSheet({
  player,
  owner,
  mine,
  onLearn,
  busy,
}: {
  player: PlayerState;
  owner: string;
  mine: boolean;
  onLearn: (id: SkillId) => void;
  busy: boolean;
}) {
  const h = hero(player.hero);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <HeroPortrait id={player.hero} size={64} />
        <div className="min-w-0 flex-1">
          <div className="font-display text-[12px] text-ink">{h ? `${owner}'s ${h.name}` : `${owner} hasn't chosen a hero yet`}</div>
          <div className="text-ink-dim">
            Level {player.level} · {player.xp} / {xpToNext(player.level)} XP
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
        <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
          {ATTRIBUTES.map((a) => {
            const value = player.attributes[a.id];
            const progress = player.training[a.id] ?? 0;
            return (
              <li key={a.id} className="flex items-center gap-2" title={`${a.blurb}${progress ? ` Training: ${progress}/100 toward the next point.` : ""}`}>
                <span className="w-5 shrink-0 text-center" aria-hidden="true">
                  {a.emoji}
                </span>
                <span className="w-28 shrink-0 truncate text-[17px] text-ink">{a.name}</span>
                <span className="relative h-3 flex-1 border-2 border-black bg-panel-2" aria-hidden="true">
                  <span className="absolute inset-y-0 left-0 bg-free" style={{ width: `${(value / ATTR_MAX) * 100}%` }} />
                  {progress > 0 && (
                    <span className="absolute inset-y-0 bg-free opacity-40" style={{ left: `${(value / ATTR_MAX) * 100}%`, width: `${(progress / 100 / ATTR_MAX) * 100}%` }} />
                  )}
                </span>
                <span className="w-6 shrink-0 text-right text-ink">{value}</span>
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
        <p className="mb-2 text-[16px] text-ink-faint">One point each level. Each skill needs the one below it; some need a level or an attribute.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {BRANCHES.map((branch) => (
            <div key={branch.id} className="slot flex flex-col-reverse gap-1 p-1">
              {/* tier 1 at the bottom, growing upward like a tree */}
              {SKILLS.filter((s) => s.branch === branch.id).map((s, i) => {
                const r = rank(player.skills, s.id);
                const reason = whyNot(s, player);
                const learnable = mine && reason === null && !busy;
                return (
                  <div key={s.id} className="flex flex-col items-center">
                    {i > 0 && <span className={`h-2 w-[3px] ${r > 0 ? "bg-join" : "bg-ink-faint opacity-40"}`} aria-hidden="true" />}
                    <button
                      type="button"
                      disabled={!learnable}
                      onClick={() => onLearn(s.id)}
                      title={`${s.name}: ${s.description}${s.cooldown ? ` (every ${s.cooldown}s)` : ""}${reason && mine ? `\n${reason}` : ""}`}
                      aria-label={`${s.name}, ${r} of ${s.maxRank}. ${s.description}${reason && mine ? ` ${reason}` : ""}`}
                      className={`tile flex w-full flex-col items-center gap-0 px-1 py-1 text-center ${
                        r > 0 ? "tile-join" : learnable ? "tile-locked" : "tile-dark opacity-70"
                      }`}
                    >
                      <span className="text-[18px] leading-none" aria-hidden="true">
                        {s.emoji}
                      </span>
                      <span className="text-[14px] leading-tight">{s.name}</span>
                      <span className="text-[12px] leading-tight opacity-80">
                        {s.kind === "active" ? "button" : "always on"} · {r}/{s.maxRank}
                      </span>
                    </button>
                  </div>
                );
              })}
              <div className="pb-1 text-center font-display text-[8px] uppercase text-ink-dim">
                {branch.name}
                {player.road && ROADS[player.road].branch === branch.id && (
                  <span className="block normal-case text-locked" title={`${ROADS[player.road].name} leans this way`}>
                    {ROADS[player.road].emoji} your road
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
