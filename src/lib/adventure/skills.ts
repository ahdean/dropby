/**
 * The skill tree: four branches of twelve skills, six tiers high and three
 * lanes wide. Each skill grows from the one below it, needs a level, and
 * sometimes an attribute. The choices are hard ones:
 *
 *  - Each branch forks at tier 2: take the left skill or the right one, and
 *    the other side (and everything above it) closes. A short middle road
 *    opens from either.
 *  - A hero can have just one ultimate (a tier-6 skill), from any branch.
 *  - Changing your mind costs a point: starting a branch over gives back all
 *    the points in it but one.
 *
 * Every level brings one skill point. Skills are used in the arena (see
 * arena.ts for what each one does).
 *
 * Adding a skill: add it to SKILLS (with its branch, tier, lane and what it
 * grows from) and give it an effect in arena.ts.
 */
import type { AttributeId, Attributes } from "./attributes";

export type SkillId =
  // Swift
  | "quickFeet"
  | "dash"
  | "lightStep"
  | "slipstream"
  | "secondWind"
  | "sidestep"
  | "blink"
  | "pounce"
  | "tailwind"
  | "afterimage"
  | "whirlwind"
  | "timeSlip"
  // Cunning
  | "keenEye"
  | "lure"
  | "camouflage"
  | "snare"
  | "pitfall"
  | "decoy"
  | "net"
  | "cage"
  | "pickpocket"
  | "web"
  | "trappersLuck"
  | "grandLure"
  // Might
  | "ironWill"
  | "shout"
  | "sturdy"
  | "shield"
  | "charge"
  | "heavyStep"
  | "quake"
  | "bulwark"
  | "roar"
  | "boulder"
  | "strongArms"
  | "titan"
  // Heart
  | "kindred"
  | "rally"
  | "cheer"
  | "share"
  | "tether"
  | "mend"
  | "inspire"
  | "teamwork"
  | "guardian"
  | "doubleTeam"
  | "shepherd"
  | "together";

export type BranchId = "swift" | "cunning" | "might" | "heart";

export const BRANCHES: { id: BranchId; name: string; blurb: string }[] = [
  { id: "swift", name: "Swift", blurb: "Speed and slipping past." },
  { id: "cunning", name: "Cunning", blurb: "Tricks and traps." },
  { id: "might", name: "Might", blurb: "Stand firm, stop rivals." },
  { id: "heart", name: "Heart", blurb: "Stronger together." },
];

/** How high the tree goes, and the level each tier needs. */
export const TIERS = 6;
export const TIER_LEVELS = [0, 1, 2, 4, 6, 8, 10];

export interface Skill {
  id: SkillId;
  name: string;
  emoji: string;
  branch: BranchId;
  /** 1 to 6: how far up its branch. */
  tier: number;
  /** 0, 1 or 2: left, middle or right in its branch. */
  lane: number;
  /** "active": a button in the arena, with a wait before it can be used again. "passive": always on. */
  kind: "active" | "passive";
  /** Points it can take (some passives can be raised a few times). */
  maxRank: number;
  /** The skill it grows from (the middle road and the ultimate grow from either side of the fork, whichever you took). */
  after?: SkillId[];
  /** The other side of its branch's fork: learning one closes the other. */
  rival?: SkillId;
  level: number;
  /** An attribute needed, at least this high. */
  needs?: { attribute: AttributeId; min: number };
  /** Seconds before an active skill can be used again. */
  cooldown?: number;
  description: string;
}

type Def = Omit<Skill, "level" | "branch"> & { level?: number };
const branch = (id: BranchId, defs: Def[]): Skill[] => defs.map((d) => ({ ...d, branch: id, level: d.level ?? TIER_LEVELS[d.tier] }));

export const SKILLS: readonly Skill[] = [
  ...branch("swift", [
    { id: "quickFeet", name: "Quick Feet", emoji: "👟", tier: 1, lane: 1, kind: "passive", maxRank: 3, description: "Run 8% faster for each point." },
    { id: "dash", name: "Dash", emoji: "💨", tier: 2, lane: 0, kind: "active", maxRank: 1, after: ["quickFeet"], rival: "lightStep", needs: { attribute: "fast", min: 5 }, cooldown: 7, description: "Twice as fast for a second and a half." },
    { id: "lightStep", name: "Light Step", emoji: "🪶", tier: 2, lane: 2, kind: "passive", maxRank: 2, after: ["quickFeet"], rival: "dash", description: "Mud, streams and traps slow and stun you a third less for each point." },
    { id: "slipstream", name: "Slipstream", emoji: "🌬️", tier: 3, lane: 0, kind: "passive", maxRank: 1, after: ["dash"], description: "Each catch gives a burst of speed." },
    { id: "secondWind", name: "Second Wind", emoji: "😤", tier: 3, lane: 1, kind: "passive", maxRank: 1, after: ["dash", "lightStep"], description: "When a stun wears off, you get a burst of speed." },
    { id: "sidestep", name: "Sidestep", emoji: "↪️", tier: 3, lane: 2, kind: "active", maxRank: 1, after: ["lightStep"], cooldown: 10, description: "For three seconds, the next stun or trap misses you." },
    { id: "blink", name: "Blink", emoji: "✨", tier: 4, lane: 0, kind: "active", maxRank: 1, after: ["slipstream"], needs: { attribute: "clever", min: 8 }, cooldown: 9, description: "Jump a short way ahead in an instant." },
    { id: "pounce", name: "Pounce", emoji: "🐾", tier: 4, lane: 1, kind: "active", maxRank: 1, after: ["secondWind"], cooldown: 11, description: "Leap onto the nearest critter (not too far away) and catch it." },
    { id: "tailwind", name: "Tailwind", emoji: "🍃", tier: 4, lane: 2, kind: "passive", maxRank: 2, after: ["sidestep"], description: "Your partner runs 6% faster for each point." },
    { id: "afterimage", name: "Afterimage", emoji: "👥", tier: 5, lane: 0, kind: "active", maxRank: 1, after: ["blink"], cooldown: 16, description: "Leave a ghost of yourself for four seconds: it catches the critters it touches." },
    { id: "whirlwind", name: "Whirlwind", emoji: "🌪️", tier: 5, lane: 2, kind: "active", maxRank: 1, after: ["tailwind"], needs: { attribute: "fast", min: 9 }, cooldown: 14, description: "Spin: critters around you are pulled in, and rivals pushed away." },
    { id: "timeSlip", name: "Time Slip", emoji: "⏳", tier: 6, lane: 1, kind: "active", maxRank: 1, after: ["afterimage", "whirlwind"], needs: { attribute: "fast", min: 11 }, cooldown: 25, description: "Everyone else slows to half speed for three seconds." },
  ]),
  ...branch("cunning", [
    { id: "keenEye", name: "Keen Eye", emoji: "👁️", tier: 1, lane: 1, kind: "passive", maxRank: 3, description: "Catch critters from a little further away for each point (and see them in tall grass)." },
    { id: "lure", name: "Lure", emoji: "🧀", tier: 2, lane: 0, kind: "active", maxRank: 1, after: ["keenEye"], rival: "camouflage", needs: { attribute: "inventive", min: 5 }, cooldown: 12, description: "Nearby critters wander toward you for three seconds." },
    { id: "camouflage", name: "Camouflage", emoji: "🌿", tier: 2, lane: 2, kind: "active", maxRank: 1, after: ["keenEye"], rival: "lure", cooldown: 14, description: "Hidden for four seconds: critters don't run from you, and rivals' stuns miss." },
    { id: "snare", name: "Snare", emoji: "🪤", tier: 3, lane: 0, kind: "active", maxRank: 1, after: ["lure"], cooldown: 10, description: "Leave a trap: the first rival to step in is stunned." },
    { id: "pitfall", name: "Pitfall", emoji: "🕳️", tier: 3, lane: 1, kind: "active", maxRank: 1, after: ["lure", "camouflage"], cooldown: 12, description: "Dig a pit: critters that wander in fall in, and count as yours." },
    { id: "decoy", name: "Decoy", emoji: "🎭", tier: 3, lane: 2, kind: "active", maxRank: 1, after: ["camouflage"], cooldown: 12, description: "Drop a fake critter: rivals nearby chase it for three seconds." },
    { id: "net", name: "Net Throw", emoji: "🥅", tier: 4, lane: 0, kind: "active", maxRank: 1, after: ["snare"], needs: { attribute: "inventive", min: 8 }, cooldown: 14, description: "Catch every critter close around you at once." },
    { id: "cage", name: "Bait Cage", emoji: "🧺", tier: 4, lane: 1, kind: "active", maxRank: 1, after: ["pitfall"], cooldown: 18, description: "A baited cage: it draws critters in from around it and catches them for you." },
    { id: "pickpocket", name: "Pickpocket", emoji: "🫳", tier: 4, lane: 2, kind: "passive", maxRank: 1, after: ["decoy"], description: "When you stun a rival (or they step in your trap), you take one of their catches." },
    { id: "web", name: "Spider Web", emoji: "🕸️", tier: 5, lane: 0, kind: "active", maxRank: 1, after: ["net"], cooldown: 16, description: "A wide web: rivals crossing it slow to a crawl for six seconds." },
    { id: "trappersLuck", name: "Trapper's Luck", emoji: "🍀", tier: 5, lane: 2, kind: "passive", maxRank: 2, after: ["pickpocket"], description: "Your pits and cages hold one more critter, and your snares stun a second longer, for each point." },
    { id: "grandLure", name: "Grand Lure", emoji: "🎪", tier: 6, lane: 1, kind: "active", maxRank: 1, after: ["web", "trappersLuck"], needs: { attribute: "inventive", min: 11 }, cooldown: 30, description: "Every critter in the arena comes running to you for three seconds." },
  ]),
  ...branch("might", [
    { id: "ironWill", name: "Iron Will", emoji: "🪨", tier: 1, lane: 1, kind: "passive", maxRank: 3, description: "Stuns on you wear off 20% sooner for each point." },
    { id: "shout", name: "Shout", emoji: "📣", tier: 2, lane: 0, kind: "active", maxRank: 1, after: ["ironWill"], rival: "sturdy", needs: { attribute: "fearless", min: 5 }, cooldown: 10, description: "Stun rivals right next to you." },
    { id: "sturdy", name: "Sturdy", emoji: "🧱", tier: 2, lane: 2, kind: "passive", maxRank: 2, after: ["ironWill"], rival: "shout", description: "Pushes barely move you, and rivals who bump into you are slowed, more for each point." },
    { id: "shield", name: "Shield", emoji: "🛡️", tier: 3, lane: 0, kind: "active", maxRank: 1, after: ["shout"], cooldown: 14, description: "Nothing can stun you for four seconds." },
    { id: "charge", name: "Charge", emoji: "🐗", tier: 3, lane: 1, kind: "active", maxRank: 1, after: ["shout", "sturdy"], cooldown: 10, description: "Rush ahead for a second, knocking rivals aside and stunning them briefly." },
    { id: "heavyStep", name: "Heavy Step", emoji: "🦶", tier: 3, lane: 2, kind: "passive", maxRank: 1, after: ["sturdy"], description: "Critters close to you freeze in fright instead of running away." },
    { id: "quake", name: "Quake", emoji: "🌋", tier: 4, lane: 0, kind: "active", maxRank: 1, after: ["shield"], needs: { attribute: "strong", min: 8 }, cooldown: 18, description: "Stun every rival in a wide ring around you." },
    { id: "bulwark", name: "Bulwark", emoji: "🏰", tier: 4, lane: 1, kind: "active", maxRank: 1, after: ["charge"], cooldown: 16, description: "You and your partner can't be stunned for three seconds." },
    { id: "roar", name: "Roar", emoji: "🦁", tier: 4, lane: 2, kind: "active", maxRank: 1, after: ["heavyStep"], cooldown: 14, description: "Rivals near you are blown back, and critters near you freeze for a moment." },
    { id: "boulder", name: "Boulder Toss", emoji: "☄️", tier: 5, lane: 0, kind: "active", maxRank: 1, after: ["quake"], cooldown: 15, description: "Throw a boulder at the nearest rival ahead of you: they're stunned for a while." },
    { id: "strongArms", name: "Strong Arms", emoji: "💪", tier: 5, lane: 2, kind: "passive", maxRank: 2, after: ["roar"], description: "Each catch has a 15% chance for each point to count twice." },
    { id: "titan", name: "Titan", emoji: "🗿", tier: 6, lane: 1, kind: "active", maxRank: 1, after: ["boulder", "strongArms"], needs: { attribute: "strong", min: 11 }, cooldown: 28, description: "Grow huge for five seconds: catch from twice as far, and stun rivals you touch." },
  ]),
  ...branch("heart", [
    { id: "kindred", name: "Kindred", emoji: "🤝", tier: 1, lane: 1, kind: "passive", maxRank: 3, description: "Run faster while your partner is near, more for each point." },
    { id: "rally", name: "Rally", emoji: "📯", tier: 2, lane: 0, kind: "active", maxRank: 1, after: ["kindred"], rival: "cheer", needs: { attribute: "compassion", min: 5 }, cooldown: 15, description: "You and your partner both speed up for three seconds." },
    { id: "cheer", name: "Cheer", emoji: "🎉", tier: 2, lane: 2, kind: "passive", maxRank: 2, after: ["kindred"], rival: "rally", description: "Each catch your partner makes gives you a burst of speed, longer for each point." },
    { id: "share", name: "Share", emoji: "🎁", tier: 3, lane: 0, kind: "passive", maxRank: 1, after: ["rally"], description: "One catch in four also counts for your partner." },
    { id: "tether", name: "Tether", emoji: "🔗", tier: 3, lane: 1, kind: "active", maxRank: 1, after: ["rally", "cheer"], cooldown: 12, description: "Swap places with your partner." },
    { id: "mend", name: "Mend", emoji: "🩹", tier: 3, lane: 2, kind: "active", maxRank: 1, after: ["cheer"], cooldown: 14, description: "Shake off any stun on you and your partner at once." },
    { id: "inspire", name: "Inspire", emoji: "🌟", tier: 4, lane: 0, kind: "active", maxRank: 1, after: ["share"], needs: { attribute: "selflessness", min: 8 }, cooldown: 20, description: "Your partner's skills are all ready again at once." },
    { id: "teamwork", name: "Teamwork", emoji: "🫶", tier: 4, lane: 1, kind: "passive", maxRank: 1, after: ["tether"], description: "While you're near your partner, you both catch from further away." },
    { id: "guardian", name: "Guardian", emoji: "🦮", tier: 4, lane: 2, kind: "passive", maxRank: 1, after: ["mend"], description: "A rival who stuns your partner gets stunned right back." },
    { id: "doubleTeam", name: "Double Team", emoji: "👯", tier: 5, lane: 0, kind: "active", maxRank: 1, after: ["inspire"], cooldown: 20, description: "For five seconds, every catch you make counts for your partner too." },
    { id: "shepherd", name: "Shepherd", emoji: "🐑", tier: 5, lane: 2, kind: "active", maxRank: 1, after: ["guardian"], needs: { attribute: "compassion", min: 9 }, cooldown: 14, description: "Critters near you are herded toward your partner for three seconds." },
    { id: "together", name: "Together", emoji: "💞", tier: 6, lane: 1, kind: "active", maxRank: 1, after: ["doubleTeam", "shepherd"], needs: { attribute: "selflessness", min: 11 }, cooldown: 30, description: "For six seconds you and your partner run half as fast again and catch from twice as far." },
  ]),
];

export type SkillRanks = Partial<Record<SkillId, number>>;

export function skill(id: SkillId): Skill {
  return SKILLS.find((s) => s.id === id)!;
}

export function isSkillId(value: unknown): value is SkillId {
  return SKILLS.some((s) => s.id === value);
}

/** Points put into a skill, all of them (past its max rank too). */
export const points = (skills: SkillRanks, id: SkillId): number => skills[id] ?? 0;

/** A skill's rank as far as its effect goes: up to its max rank. */
export function rank(skills: SkillRanks, id: SkillId): number {
  return Math.min(points(skills, id), skill(id).maxRank);
}

/** Points past a skill's max rank: mastery. */
export const mastery = (skills: SkillRanks, id: SkillId) => Math.max(0, points(skills, id) - skill(id).maxRank);

/** How many points a skill can take in all (its max rank, then up to a hundred more of mastery). */
export const MASTERY_MAX = 100;

/**
 * A passive skill's strength: its rank, made stronger by mastery (3% more for
 * each mastery point, up to 60% more).
 */
export const power = (skills: SkillRanks, id: SkillId) => rank(skills, id) * (1 + Math.min(0.6, 0.03 * mastery(skills, id)));

/** An active skill's wait between uses: mastery makes it shorter (2% for each point, up to 40%). */
export const cooldownOf = (s: Skill, skills: SkillRanks) => (s.cooldown ?? 10) * (1 - Math.min(0.4, 0.02 * mastery(skills, s.id)));

const attributeName = (id: AttributeId) => (id === "hardWorking" ? "Hard-working" : id[0].toUpperCase() + id.slice(1));

/** "Dash or Light Step". */
const either = (ids: SkillId[]) => ids.map((id) => skill(id).name).join(" or ");

/**
 * The skill whose choice closed this one, or null if it's open: the other side
 * of its branch's fork, or the fork below it. (Skills already learned stay.)
 */
export function closedBy(s: Skill, skills: SkillRanks): SkillId | null {
  if (points(skills, s.id) > 0) return null;
  if (s.rival && points(skills, s.rival) > 0) return s.rival;
  if (!s.after) return null;
  let by: SkillId | null = null;
  for (const id of s.after) {
    const c = closedBy(skill(id), skills);
    if (!c) return null;
    by = c;
  }
  return by;
}

/** The ultimate (tier-6 skill) a hero has, if any: a hero gets just one. */
export const ultimateOf = (skills: SkillRanks): Skill | null => SKILLS.find((x) => x.tier === TIERS && points(skills, x.id) > 0) ?? null;

/** Points put into a branch, all of them. */
export const branchPoints = (skills: SkillRanks, branch: BranchId) => SKILLS.filter((x) => x.branch === branch).reduce((n, x) => n + points(skills, x.id), 0);

export const isBranchId = (value: unknown): value is BranchId => BRANCHES.some((b) => b.id === value);

/**
 * Start a branch over: its skills are forgotten and their points come back,
 * all but one (changing your mind costs a point).
 */
export function startOver(skills: SkillRanks, branch: BranchId): { skills: SkillRanks; refund: number } {
  const kept: SkillRanks = {};
  for (const [id, n] of Object.entries(skills) as [SkillId, number][]) if (skill(id).branch !== branch) kept[id] = n;
  return { skills: kept, refund: Math.max(0, branchPoints(skills, branch) - 1) };
}

/** Why a skill can't take another point now, or null if it can. */
export function whyNot(s: Skill, hero: { level: number; skillPoints: number; skills: SkillRanks; attributes: Attributes }): string | null {
  if (points(hero.skills, s.id) >= s.maxRank + MASTERY_MAX) return "Already as high as it goes.";
  const by = closedBy(s, hero.skills);
  if (by) return `Closed: you took ${skill(by).name} instead.`;
  const ultimate = ultimateOf(hero.skills);
  if (s.tier === TIERS && ultimate && ultimate.id !== s.id) return `You have an ultimate already (${ultimate.name}): a hero gets just one.`;
  if (hero.skillPoints < 1) return "No skill points left: level up for more.";
  if (hero.level < s.level) return `Needs level ${s.level}.`;
  if (s.after && !s.after.some((id) => rank(hero.skills, id) > 0)) return `Needs ${either(s.after)} first.`;
  if (s.needs && hero.attributes[s.needs.attribute] < s.needs.min) return `Needs ${attributeName(s.needs.attribute)} ${s.needs.min}.`;
  return null;
}

/** The active skills a hero has learned, in tree order (their arena buttons). */
export function activeSkills(skills: SkillRanks): Skill[] {
  return SKILLS.filter((s) => s.kind === "active" && rank(skills, s.id) > 0);
}

/**
 * A computer rival's skills: a few points spent up one branch (or two, at
 * higher levels), along whichever paths the dice choose, as a player might.
 */
export function randomBuild(random: () => number, level: number, attributes: Attributes): SkillRanks {
  const skills: SkillRanks = {};
  const branches = [BRANCHES[Math.floor(random() * 4)].id];
  if (level >= 6) branches.push(BRANCHES[Math.floor(random() * 4)].id);
  let spend = Math.max(1, Math.min(level, 1 + Math.floor(random() * level)));
  const hero = { level, skillPoints: spend, skills, attributes };
  while (spend > 0) {
    // (Rivals don't spend points on mastery.)
    const open = SKILLS.filter((s) => branches.includes(s.branch) && points(skills, s.id) < s.maxRank && whyNot(s, { ...hero, skillPoints: spend }) === null);
    if (open.length === 0) break;
    // Higher skills are a little more tempting than raising a passive again.
    const pick = open.sort((a, b) => b.tier - a.tier + (random() - 0.5) * 3)[0];
    skills[pick.id] = points(skills, pick.id) + 1;
    spend--;
  }
  return skills;
}
