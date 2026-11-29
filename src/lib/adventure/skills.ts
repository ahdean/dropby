/**
 * The skill tree: four branches of four skills, each skill needing the one
 * before it, a level, and sometimes an attribute. Every level brings one
 * skill point, and points are few, so the tree decides what a hero can be.
 * Skills are used in the arena (see arena.ts for what each one does).
 *
 * Adding a skill: add it to SKILLS (with its branch, tier and needs) and give
 * it an effect in arena.ts.
 */
import type { AttributeId, Attributes } from "./attributes";

export type SkillId =
  | "quickFeet"
  | "dash"
  | "slipstream"
  | "blink"
  | "keenEye"
  | "lure"
  | "snare"
  | "net"
  | "ironWill"
  | "shout"
  | "shield"
  | "quake"
  | "kindred"
  | "rally"
  | "share"
  | "inspire";

export type BranchId = "swift" | "cunning" | "might" | "heart";

export const BRANCHES: { id: BranchId; name: string; blurb: string }[] = [
  { id: "swift", name: "Swift", blurb: "Speed and slipping past." },
  { id: "cunning", name: "Cunning", blurb: "Tricks and traps." },
  { id: "might", name: "Might", blurb: "Stand firm, stop rivals." },
  { id: "heart", name: "Heart", blurb: "Stronger together." },
];

export interface Skill {
  id: SkillId;
  name: string;
  emoji: string;
  branch: BranchId;
  /** 1 to 4: how far up its branch. */
  tier: number;
  /** "active": a button in the arena, with a wait before it can be used again. "passive": always on. */
  kind: "active" | "passive";
  /** Points it can take (a passive can be raised a few times). */
  maxRank: number;
  /** The skill before it in the branch. */
  after?: SkillId;
  level: number;
  /** An attribute needed, at least this high. */
  needs?: { attribute: AttributeId; min: number };
  /** Seconds before an active skill can be used again. */
  cooldown?: number;
  description: string;
}

export const SKILLS: readonly Skill[] = [
  { id: "quickFeet", name: "Quick Feet", emoji: "👟", branch: "swift", tier: 1, kind: "passive", maxRank: 3, level: 1, description: "Run 8% faster for each point." },
  { id: "dash", name: "Dash", emoji: "💨", branch: "swift", tier: 2, kind: "active", maxRank: 1, after: "quickFeet", level: 2, needs: { attribute: "fast", min: 5 }, cooldown: 7, description: "Twice as fast for a second and a half." },
  { id: "slipstream", name: "Slipstream", emoji: "🌬️", branch: "swift", tier: 3, kind: "passive", maxRank: 1, after: "dash", level: 4, description: "Each catch gives a burst of speed." },
  { id: "blink", name: "Blink", emoji: "✨", branch: "swift", tier: 4, kind: "active", maxRank: 1, after: "slipstream", level: 6, needs: { attribute: "clever", min: 8 }, cooldown: 9, description: "Jump a short way ahead in an instant." },

  { id: "keenEye", name: "Keen Eye", emoji: "👁️", branch: "cunning", tier: 1, kind: "passive", maxRank: 3, level: 1, description: "Catch critters from a little further away for each point." },
  { id: "lure", name: "Lure", emoji: "🧀", branch: "cunning", tier: 2, kind: "active", maxRank: 1, after: "keenEye", level: 2, needs: { attribute: "inventive", min: 5 }, cooldown: 12, description: "Nearby critters wander toward you for three seconds." },
  { id: "snare", name: "Snare", emoji: "🪤", branch: "cunning", tier: 3, kind: "active", maxRank: 1, after: "lure", level: 4, cooldown: 10, description: "Leave a trap: the first rival to step in is stunned." },
  { id: "net", name: "Net Throw", emoji: "🥅", branch: "cunning", tier: 4, kind: "active", maxRank: 1, after: "snare", level: 6, needs: { attribute: "inventive", min: 8 }, cooldown: 14, description: "Catch every critter close around you at once." },

  { id: "ironWill", name: "Iron Will", emoji: "🪨", branch: "might", tier: 1, kind: "passive", maxRank: 3, level: 1, description: "Stuns on you wear off 20% sooner for each point." },
  { id: "shout", name: "Shout", emoji: "📣", branch: "might", tier: 2, kind: "active", maxRank: 1, after: "ironWill", level: 2, needs: { attribute: "fearless", min: 5 }, cooldown: 10, description: "Stun rivals right next to you." },
  { id: "shield", name: "Shield", emoji: "🛡️", branch: "might", tier: 3, kind: "active", maxRank: 1, after: "shout", level: 4, cooldown: 14, description: "Nothing can stun you for four seconds." },
  { id: "quake", name: "Quake", emoji: "🌋", branch: "might", tier: 4, kind: "active", maxRank: 1, after: "shield", level: 6, needs: { attribute: "strong", min: 8 }, cooldown: 18, description: "Stun every rival in a wide ring around you." },

  { id: "kindred", name: "Kindred", emoji: "🤝", branch: "heart", tier: 1, kind: "passive", maxRank: 3, level: 1, description: "Run faster while your partner is near, more for each point." },
  { id: "rally", name: "Rally", emoji: "📯", branch: "heart", tier: 2, kind: "active", maxRank: 1, after: "kindred", level: 2, needs: { attribute: "compassion", min: 5 }, cooldown: 15, description: "You and your partner both speed up for three seconds." },
  { id: "share", name: "Share", emoji: "🎁", branch: "heart", tier: 3, kind: "passive", maxRank: 1, after: "rally", level: 4, description: "One catch in four also counts for your partner." },
  { id: "inspire", name: "Inspire", emoji: "🌟", branch: "heart", tier: 4, kind: "active", maxRank: 1, after: "share", level: 6, needs: { attribute: "selflessness", min: 8 }, cooldown: 20, description: "Your partner's skills are all ready again at once." },
];

export type SkillRanks = Partial<Record<SkillId, number>>;

export function skill(id: SkillId): Skill {
  return SKILLS.find((s) => s.id === id)!;
}

export function isSkillId(value: unknown): value is SkillId {
  return SKILLS.some((s) => s.id === value);
}

export function rank(skills: SkillRanks, id: SkillId): number {
  return skills[id] ?? 0;
}

/** Why a skill can't take another point now, or null if it can. */
export function whyNot(s: Skill, hero: { level: number; skillPoints: number; skills: SkillRanks; attributes: Attributes }): string | null {
  if (rank(hero.skills, s.id) >= s.maxRank) return "Already as high as it goes.";
  if (hero.skillPoints < 1) return "No skill points left: level up for more.";
  if (hero.level < s.level) return `Needs level ${s.level}.`;
  if (s.after && rank(hero.skills, s.after) < 1) return `Needs ${skill(s.after).name} first.`;
  if (s.needs && hero.attributes[s.needs.attribute] < s.needs.min) {
    const name = s.needs.attribute === "hardWorking" ? "Hard-working" : s.needs.attribute[0].toUpperCase() + s.needs.attribute.slice(1);
    return `Needs ${name} ${s.needs.min}.`;
  }
  return null;
}

/** The active skills a hero has learned, in tree order (their arena buttons). */
export function activeSkills(skills: SkillRanks): Skill[] {
  return SKILLS.filter((s) => s.kind === "active" && rank(skills, s.id) > 0);
}
