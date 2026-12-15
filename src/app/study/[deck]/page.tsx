import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudySheet, type SheetMeta } from "@/components/study/StudySheet";
import { SHEET_DECKS, accentFor, sheetFor } from "@/lib/adventure/study";
import { studyUrl } from "@/lib/adventure/study-markup";
import { deck as deckOf, isDeckId, readMore, topic as topicOf } from "@/lib/adventure/wisdom";
import { coursesFor } from "@/lib/adventure/wisdom-courses";

/**
 * A Wisdom Cards deck's study sheet (lib/adventure/study.ts), open to
 * anyone: the formulas, terms, dates and pictures behind its questions, on
 * one page to zoom about in or print. Every sheet is built ahead of time.
 */

type Props = { params: Promise<{ deck: string }> };

// Every sheet is prerendered from generateStaticParams, and sheets open in a new tab (or from one sheet's level to the next by a plain link), never by an in-app navigation: nothing to keep instant.
export const instant = false;

export function generateStaticParams() {
  return SHEET_DECKS.map((deck) => ({ deck }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { deck } = await params;
  if (!isDeckId(deck)) return { title: "Study sheet" };
  const d = deckOf(deck);
  return { title: `${d.name} study sheet`, description: `A one-page study sheet for ${d.name}: ${d.blurb}` };
}

export default async function StudyPage({ params }: Props) {
  const { deck } = await params;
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
