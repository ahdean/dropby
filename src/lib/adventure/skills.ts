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
 * Every level brings one skill point. Each skill takes many points, more
 * low in the tree than high up (15 for a first-tier skill, down to 5 for an
 * ultimate; ten on average), each one making it stronger. Half the skills
 * are passive (always on) and half active (a button in the arena, with a
 * wait between uses); a hero takes up to seven active skills into the arena
 * (ARENA_SLOTS, chosen on the hero sheet). Skills are used in the arena (see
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
/** The points each tier's skills can take: lower skills can be raised further than higher ones (ten on average). */
export const TIER_RANKS = [0, 15, 13, 11, 9, 7, 5];
/** How many active skills a hero can take into the arena. */
export const ARENA_SLOTS = 7;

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
  /** Points it can take, each making it stronger (TIER_RANKS: more low in the tree). */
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

type Def = Omit<Skill, "level" | "branch" | "maxRank"> & { level?: number };
const branch = (id: BranchId, defs: Def[]): Skill[] => defs.map((d) => ({ ...d, branch: id, maxRank: TIER_RANKS[d.tier], level: d.level ?? TIER_LEVELS[d.tier] }));

export const SKILLS: readonly Skill[] = [
  ...branch("swift", [
    { id: "quickFeet", name: "Quick Feet", emoji: "👟", tier: 1, lane: 1, kind: "passive", description: "Run 2% faster for each point." },
    { id: "dash", name: "Dash", emoji: "💨", tier: 2, lane: 0, kind: "active", after: ["quickFeet"], rival: "lightStep", needs: { attribute: "fast", min: 5 }, cooldown: 7, description: "Twice as fast for a second and a half." },
    { id: "lightStep", name: "Light Step", emoji: "🪶", tier: 2, lane: 2, kind: "passive", after: ["quickFeet"], rival: "dash", description: "Mud, streams and traps slow and stun you 5% less for each point." },
    { id: "slipstream", name: "Slipstream", emoji: "🌬️", tier: 3, lane: 0, kind: "passive", after: ["dash"], description: "Each catch gives a burst of speed." },
    { id: "secondWind", name: "Second Wind", emoji: "😤", tier: 3, lane: 1, kind: "passive", after: ["dash", "lightStep"], description: "When a stun wears off, you get a burst of speed." },
    { id: "sidestep", name: "Sidestep", emoji: "↪️", tier: 3, lane: 2, kind: "passive", after: ["lightStep"], description: "Each point gives a 3% chance that a stun or trap misses you." },
    { id: "blink", name: "Blink", emoji: "✨", tier: 4, lane: 0, kind: "active", after: ["slipstream"], needs: { attribute: "clever", min: 8 }, cooldown: 9, description: "Jump a short way ahead in an instant." },
    { id: "pounce", name: "Pounce", emoji: "🐾", tier: 4, lane: 1, kind: "active", after: ["secondWind"], cooldown: 11, description: "Leap onto the nearest critter (not too far away) and catch it." },
    { id: "tailwind", name: "Tailwind", emoji: "🍃", tier: 4, lane: 2, kind: "passive", after: ["sidestep"], description: "Your partner runs 1.5% faster for each point." },
    { id: "afterimage", name: "Afterimage", emoji: "👥", tier: 5, lane: 0, kind: "active", after: ["blink"], cooldown: 16, description: "Leave a ghost of yourself for four seconds: it catches the critters it touches." },
    { id: "whirlwind", name: "Whirlwind", emoji: "🌪️", tier: 5, lane: 2, kind: "active", after: ["tailwind"], needs: { attribute: "fast", min: 9 }, cooldown: 14, description: "Spin: critters around you are pulled in, and rivals pushed away." },
    { id: "timeSlip", name: "Time Slip", emoji: "⏳", tier: 6, lane: 1, kind: "active", after: ["afterimage", "whirlwind"], needs: { attribute: "fast", min: 11 }, cooldown: 25, description: "Everyone else slows to half speed for three seconds." },
  ]),
  ...branch("cunning", [
    { id: "keenEye", name: "Keen Eye", emoji: "👁️", tier: 1, lane: 1, kind: "passive", description: "Catch critters from a little further away for each point (and see them in tall grass)." },
    { id: "lure", name: "Lure", emoji: "🧀", tier: 2, lane: 0, kind: "active", after: ["keenEye"], rival: "camouflage", needs: { attribute: "inventive", min: 5 }, cooldown: 12, description: "Nearby critters wander toward you for three seconds." },
    { id: "camouflage", name: "Camouflage", emoji: "🌿", tier: 2, lane: 2, kind: "passive", after: ["keenEye"], rival: "lure", description: "Critters let you come closer before they run (a little closer for each point), and each point gives a 2% chance a rival's stun misses you." },
    { id: "snare", name: "Snare", emoji: "🪤", tier: 3, lane: 0, kind: "passive", after: ["lure"], description: "Each catch has a 4% chance for each point to leave a snare where it was: the first rival to step in is stunned." },
    { id: "pitfall", name: "Pitfall", emoji: "🕳️", tier: 3, lane: 1, kind: "active", after: ["lure", "camouflage"], cooldown: 12, description: "Dig a pit: critters that wander in fall in, and count as yours." },
    { id: "decoy", name: "Decoy", emoji: "🎭", tier: 3, lane: 2, kind: "active", after: ["camouflage"], cooldown: 12, description: "Drop a fake critter: rivals nearby chase it for three seconds." },
    { id: "net", name: "Net Throw", emoji: "🥅", tier: 4, lane: 0, kind: "passive", after: ["snare"], needs: { attribute: "inventive", min: 8 }, description: "Each catch has a 4% chance for each point to net another critter close by too." },
    { id: "cage", name: "Bait Cage", emoji: "🧺", tier: 4, lane: 1, kind: "active", after: ["pitfall"], cooldown: 18, description: "A baited cage: it draws critters in from around it and catches them for you." },
    { id: "pickpocket", name: "Pickpocket", emoji: "🫳", tier: 4, lane: 2, kind: "passive", after: ["decoy"], description: "When you stun a rival (or they step in your trap), you take one of their catches." },
    { id: "web", name: "Spider Web", emoji: "🕸️", tier: 5, lane: 0, kind: "active", after: ["net"], cooldown: 16, description: "A wide web: rivals crossing it slow to a crawl for six seconds." },
    { id: "trappersLuck", name: "Trapper's Luck", emoji: "🍀", tier: 5, lane: 2, kind: "passive", after: ["pickpocket"], description: "Your pits and cages hold more critters, and your snares stun longer, the more points you have (one more critter and a third of a second for every three)." },
    { id: "grandLure", name: "Grand Lure", emoji: "🎪", tier: 6, lane: 1, kind: "active", after: ["web", "trappersLuck"], needs: { attribute: "inventive", min: 11 }, cooldown: 30, description: "Every critter in the arena comes running to you for three seconds." },
  ]),
  ...branch("might", [
    { id: "ironWill", name: "Iron Will", emoji: "🪨", tier: 1, lane: 1, kind: "passive", description: "Stuns on you wear off 4% sooner for each point." },
    { id: "shout", name: "Shout", emoji: "📣", tier: 2, lane: 0, kind: "active", after: ["ironWill"], rival: "sturdy", needs: { attribute: "fearless", min: 5 }, cooldown: 10, description: "Stun rivals right next to you." },
    { id: "sturdy", name: "Sturdy", emoji: "🧱", tier: 2, lane: 2, kind: "passive", after: ["ironWill"], rival: "shout", description: "Pushes move you 6% less, and rivals who bump into you are slowed, more for each point." },
    { id: "shield", name: "Shield", emoji: "🛡️", tier: 3, lane: 0, kind: "passive", after: ["shout"], description: "A shield that blocks a stun, then recharges: in 16 seconds, a second sooner for each point." },
    { id: "charge", name: "Charge", emoji: "🐗", tier: 3, lane: 1, kind: "active", after: ["shout", "sturdy"], cooldown: 10, description: "Rush ahead for a second, knocking rivals aside and stunning them briefly." },
    { id: "heavyStep", name: "Heavy Step", emoji: "🦶", tier: 3, lane: 2, kind: "passive", after: ["sturdy"], description: "Critters close to you freeze in fright instead of running away." },
    { id: "quake", name: "Quake", emoji: "🌋", tier: 4, lane: 0, kind: "active", after: ["shield"], needs: { attribute: "strong", min: 8 }, cooldown: 18, description: "Stun every rival in a wide ring around you." },
    { id: "bulwark", name: "Bulwark", emoji: "🏰", tier: 4, lane: 1, kind: "passive", after: ["charge"], description: "While you're near your partner, stuns on you both wear off 5% sooner for each point." },
    { id: "roar", name: "Roar", emoji: "🦁", tier: 4, lane: 2, kind: "active", after: ["heavyStep"], cooldown: 14, description: "Rivals near you are blown back, and critters near you freeze for a moment." },
    { id: "boulder", name: "Boulder Toss", emoji: "☄️", tier: 5, lane: 0, kind: "active", after: ["quake"], cooldown: 15, description: "Throw a boulder at the nearest rival ahead of you: they're stunned for a while." },
    { id: "strongArms", name: "Strong Arms", emoji: "💪", tier: 5, lane: 2, kind: "passive", after: ["roar"], description: "Each catch has a 5% chance for each point to count twice." },
    { id: "titan", name: "Titan", emoji: "🗿", tier: 6, lane: 1, kind: "active", after: ["boulder", "strongArms"], needs: { attribute: "strong", min: 11 }, cooldown: 28, description: "Grow huge for five seconds: catch from twice as far, and stun rivals you touch." },
  ]),
  ...branch("heart", [
    { id: "kindred", name: "Kindred", emoji: "🤝", tier: 1, lane: 1, kind: "passive", description: "Run 1.5% faster for each point while your partner is near." },
    { id: "rally", name: "Rally", emoji: "📯", tier: 2, lane: 0, kind: "active", after: ["kindred"], rival: "cheer", needs: { attribute: "compassion", min: 5 }, cooldown: 15, description: "You and your partner both speed up for three seconds." },
    { id: "cheer", name: "Cheer", emoji: "🎉", tier: 2, lane: 2, kind: "passive", after: ["kindred"], rival: "rally", description: "Each catch your partner makes gives you a burst of speed, a little longer for each point." },
    { id: "share", name: "Share", emoji: "🎁", tier: 3, lane: 0, kind: "passive", after: ["rally"], description: "One catch in four also counts for your partner." },
    { id: "tether", name: "Tether", emoji: "🔗", tier: 3, lane: 1, kind: "active", after: ["rally", "cheer"], cooldown: 12, description: "Swap places with your partner." },
    { id: "mend", name: "Mend", emoji: "🩹", tier: 3, lane: 2, kind: "passive", after: ["cheer"], description: "Each point gives a 4% chance a stun on you or your partner is shaken off at once." },
    { id: "inspire", name: "Inspire", emoji: "🌟", tier: 4, lane: 0, kind: "active", after: ["share"], needs: { attribute: "selflessness", min: 8 }, cooldown: 20, description: "Your partner's skills are all ready again at once." },
    { id: "teamwork", name: "Teamwork", emoji: "🫶", tier: 4, lane: 1, kind: "passive", after: ["tether"], description: "While you're near your partner, you both catch from further away." },
    { id: "guardian", name: "Guardian", emoji: "🦮", tier: 4, lane: 2, kind: "passive", after: ["mend"], description: "A rival who stuns your partner gets stunned right back." },
    { id: "doubleTeam", name: "Double Team", emoji: "👯", tier: 5, lane: 0, kind: "active", after: ["inspire"], cooldown: 20, description: "For five seconds, every catch you make counts for your partner too." },
    { id: "shepherd", name: "Shepherd", emoji: "🐑", tier: 5, lane: 2, kind: "active", after: ["guardian"], needs: { attribute: "compassion", min: 9 }, cooldown: 14, description: "Critters near you are herded toward your partner for three seconds." },
    { id: "together", name: "Together", emoji: "💞", tier: 6, lane: 1, kind: "active", after: ["doubleTeam", "shepherd"], needs: { attribute: "selflessness", min: 11 }, cooldown: 30, description: "For six seconds you and your partner run half as fast again and catch from twice as far." },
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

/** An active skill's strength: each rank past the first makes it last 6% longer (and stun, slow or lure for longer). */
export const lasting = (skills: SkillRanks, id: SkillId) => 1 + 0.06 * Math.max(0, rank(skills, id) - 1);
/** …and reach 3% further. */
export const reaching = (skills: SkillRanks, id: SkillId) => 1 + 0.03 * Math.max(0, rank(skills, id) - 1);

/** An active skill's wait between uses: each rank past the first makes it 3% shorter, and mastery 2% more for each point (each up to a limit). */
export const cooldownOf = (s: Skill, skills: SkillRanks) => (s.cooldown ?? 10) * (1 - Math.min(0.3, 0.03 * Math.max(0, rank(skills, s.id) - 1))) * (1 - Math.min(0.4, 0.02 * mastery(skills, s.id)));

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

/** The active skills a hero has learned, in tree order. */
export function activeSkills(skills: SkillRanks): Skill[] {
  return SKILLS.filter((s) => s.kind === "active" && rank(skills, s.id) > 0);
}

/**
 * The active skills a hero takes into the arena, at most ARENA_SLOTS: the
 * ones chosen (that it still has), or if none are chosen, its highest ones.
 */
export function arenaSkills(skills: SkillRanks, chosen?: readonly SkillId[]): Skill[] {
  const learned = activeSkills(skills);
  const picked = chosen?.length ? learned.filter((s) => chosen.includes(s.id)) : [...learned].sort((a, b) => b.tier - a.tier || rank(skills, b.id) - rank(skills, a.id));
  const keep = new Set(picked.slice(0, ARENA_SLOTS).map((s) => s.id));
  return learned.filter((s) => keep.has(s.id));
}

/** A hero's skills as they go into the arena: every passive, and only the active skills taken (arenaSkills). */
export function armed(skills: SkillRanks, chosen?: readonly SkillId[]): SkillRanks {
  const taken = new Set(arenaSkills(skills, chosen).map((s) => s.id));
  return Object.fromEntries(Object.entries(skills).filter(([id]) => skill(id as SkillId).kind === "passive" || taken.has(id as SkillId))) as SkillRanks;
}

/** A choice of arena skills made sound: only learned active skills, each once, at most ARENA_SLOTS. */
export function cleanLoadout(raw: unknown, skills: SkillRanks): SkillId[] {
  if (!Array.isArray(raw)) return [];
  const learned = new Set(activeSkills(skills).map((s) => s.id));
  return [...new Set(raw)].filter((id): id is SkillId => isSkillId(id) && learned.has(id)).slice(0, ARENA_SLOTS);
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
