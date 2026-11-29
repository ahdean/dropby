/**
 * Levels and training. Experience (XP) raises a hero's level; every level
 * brings a skill point. Training games add progress to particular
 * attributes; each 100 progress raises that attribute by one.
 */
import { ATTR_MAX, type AttributeId, type Attributes } from "./attributes";

export const MAX_LEVEL = 30;

/** XP needed to go from this level to the next: 100, 150, 200… */
export function xpToNext(level: number): number {
  return 50 + 50 * level;
}

export interface Growing {
  level: number;
  xp: number;
  skillPoints: number;
  attributes: Attributes;
  training: Partial<Record<AttributeId, number>>;
}

/** XP added; the hero levels up as many times as it covers (one skill point each). */
export function gainXp<T extends Growing>(hero: T, amount: number): { hero: T; levelsGained: number } {
  let { level, xp, skillPoints } = hero;
  xp += Math.max(0, Math.round(amount));
  let levelsGained = 0;
  while (level < MAX_LEVEL && xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level += 1;
    skillPoints += 1;
    levelsGained += 1;
  }
  if (level >= MAX_LEVEL) xp = Math.min(xp, xpToNext(level) - 1);
  return { hero: { ...hero, level, xp, skillPoints }, levelsGained };
}

/** Training progress added to attributes; each 100 raises the attribute by one (up to 20). Returns which went up. */
export function train<T extends Growing>(hero: T, points: Partial<Record<AttributeId, number>>): { hero: T; raised: AttributeId[] } {
  const attributes = { ...hero.attributes };
  const training = { ...hero.training };
  const raised: AttributeId[] = [];
  for (const [id, add] of Object.entries(points) as [AttributeId, number][]) {
    if (!add || add <= 0) continue;
    let progress = (training[id] ?? 0) + Math.round(add);
    while (progress >= 100 && attributes[id] < ATTR_MAX) {
      progress -= 100;
      attributes[id] += 1;
      raised.push(id);
    }
    training[id] = attributes[id] >= ATTR_MAX ? 0 : progress;
  }
  return { hero: { ...hero, attributes, training }, raised };
}
