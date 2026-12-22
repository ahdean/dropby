import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudySheet, type SheetMeta } from "@/components/study/StudySheet";
import { SHEET_DECKS, accentFor, sheetFor } from "@/lib/adventure/study";
import { parseSheet, studyUrl } from "@/lib/adventure/study-markup";
import { HEALTH_SHEETS, healthSheet } from "@/lib/health/study-sheets";
import { deck as deckOf, isDeckId, readMore, topic as topicOf } from "@/lib/adventure/wisdom";
import { coursesFor } from "@/lib/adventure/wisdom-courses";

/**
 * A Wisdom Cards deck's study sheet (lib/adventure/study.ts), open to
 * anyone: the formulas, terms, dates and pictures behind its questions, on
 * one page to zoom about in or print; or one of the Health tab's sheets on
 * the methods behind its numbers (lib/health/study-sheets.ts). Every sheet is
 * built ahead of time.
 */

type Props = { params: Promise<{ deck: string }> };

// Every sheet is prerendered from generateStaticParams, and sheets open in a new tab (or from one sheet's level to the next by a plain link), never by an in-app navigation: nothing to keep instant.
export const instant = false;

export function generateStaticParams() {
  return [...SHEET_DECKS, ...HEALTH_SHEETS.map((h) => h.id)].map((deck) => ({ deck }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { deck } = await params;
  const h = healthSheet(deck);
  if (h) return { title: `${h.title}: Health study sheet`, description: h.blurb };
  if (!isDeckId(deck)) return { title: "Study sheet" };
  const d = deckOf(deck);
  return { title: `${d.name} study sheet`, description: `A one-page study sheet for ${d.name}: ${d.blurb}` };
}

/** A Health tab sheet: the others listed along the top, with its own further reading. */
function HealthStudyPage({ id }: { id: string }) {
  const h = healthSheet(id)!;
  const meta: SheetMeta = {
    title: h.title,
    emoji: h.emoji,
    blurb: h.blurb,
    topic: "Health: the methods",
    accent: "#c0392b",
    accentDark: "#8a2a20",
    levels: HEALTH_SHEETS.map((x) => ({ href: `/study/${x.id}`, name: `${x.emoji} ${x.title}`, here: x.id === h.id })),
    questions: 0,
    about: "One of the Health tab's study sheets on the methods behind its numbers; the tab links each where it's used.",
    articles: h.reading,
    courses: [],
    back: "/adventure",
    backLabel: "Health",
  };
  return <StudySheet sheet={parseSheet(h.id, h.source)} meta={meta} />;
}

export default async function StudyPage({ params }: Props) {
  const { deck } = await params;
  if (healthSheet(deck)) return <HealthStudyPage id={deck} />;
  if (!isDeckId(deck)) notFound();
  const sheet = sheetFor(deck);
  if (!sheet) notFound();
  const d = deckOf(deck);
  const t = topicOf(d.topic);
  const [accent, accentDark] = accentFor(d.topic);
  // The Wikipedia articles behind the deck's cards, each once.
  const seen = new Set<string>();
  const articles: SheetMeta["articles"] = [];
  for (const c of d.cards) {
    if (!c.look || seen.has(c.look)) continue;
    seen.add(c.look);
    articles.push({ name: c.look, url: readMore(c) });
  }
  // Older decks' cards don't name an article: search Wikipedia for the
  // answers that are a name or a term ("The femur (thigh bone)" → femur).
  for (const c of d.cards) {
    if (articles.length >= 10) break;
    if (c.look) continue;
    const term = c.answer.replace(/\s*\(.*\)$/, "").replace(/^(The|An?) /, "").trim();
    const termy = /^[A-Z]/.test(c.answer) && term.length >= 4 && term.split(" ").length <= 3 && !/[=,;:\d]|\b(and|or|of|it|its|in|on|to)\b/i.test(term) && !/^(In|On|At|To|From|By|It|They|When|Because|Very|More|Less|Most|Only|About|Yes|No)\b/.test(c.answer);
    const name = term[0]?.toUpperCase() + term.slice(1);
    if (!termy || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    articles.push({ name, url: `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(term)}` });
  }
  const meta: SheetMeta = {
    title: d.name,
    emoji: d.emoji,
    blurb: d.blurb,
    topic: t.name,
    accent,
    accentDark,
    levels: t.decks.map((x) => ({ href: studyUrl(x.id), name: x.name, here: x.id === d.id })),
    questions: d.cards.length,
    articles: articles.slice(0, 14),
    courses: coursesFor(d, 4).map((c) => ({ by: c.by, name: c.name, url: c.url })),
    back: "/adventure",
  };
  return <StudySheet sheet={sheet} meta={meta} />;
}
