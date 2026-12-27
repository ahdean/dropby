"use client";

import { oneOf, useRemembered } from "@/lib/remember";
import { useRef } from "react";
import { Disagreements } from "./Disagreements";
import { Diets } from "./Diets";
import { DoseCurves } from "./DoseCurves";
import { FoodMap } from "./FoodMap";
import { FoodPage } from "./FoodPage";
import { HeroFood } from "./HeroFood";
import { Supplements } from "./Supplements";
import { Swaps } from "./Swaps";
import { TrialsCheck } from "./TrialsCheck";
import { WhyHard } from "./WhyHard";
import { SheetLinks } from "../SheetLinks";
import { Choice } from "./bits";

const VIEWS = [
  ["map", "🗺️ Map"],
  ["food", "🔎 One food"],
  ["why", "🤔 Why it's hard to know"],
  ["dose", "📈 How much"],
  ["trials", "🧪 Trials check"],
  ["diets", "🥗 Whole diets"],
  ["swaps", "🔁 Swaps"],
  ["hero", "🧍 Your hero"],
  ["pills", "💊 Supplements"],
  ["split", "⚖️ Disagreements"],
] as const;
type View = (typeof VIEWS)[number][0];

/** Food and disease: what the studies say, how they were done and how far to trust them. */
export function Nutrition({ storageKey }: { storageKey: string }) {
  const [view, setView] = useRemembered<View>("nutrition", "map", { read: oneOf(VIEWS.map(([id]) => id)) });
  const [food, setFood] = useRemembered("food", "procmeat");
  const top = useRef<HTMLDivElement>(null);
  const openFood = (id: string) => {
    setFood(id);
    setView("food");
    top.current?.scrollIntoView({ block: "start" });
  };
  return (
    <div ref={top} className="scroll-mt-4 space-y-3">
      <div>
        <h3 className="text-[17px] text-ink">🥦 Food and disease</h3>
        <p className="text-[14px] text-ink-dim">
          262 results from 115 papers, each checked word for word against its paper, with who was studied, how, and what could bias it. Behind them, about 11,900 PubMed papers on 33 foods and diets.{" "}
          <a href="/study/foodevidence" target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-dotted">
            Why food evidence is hard
          </a>{" "}
          also opens as a page of its own.
        </p>
        <SheetLinks ids={["healthratios", "healthbasics"]} label="RR and HR: how many times as likely (1 is no difference). More:" />
      </div>
      <Choice options={VIEWS} value={view} onChange={setView} label="Ways to look at the evidence" />
      {view === "map" && <FoodMap onFood={openFood} />}
      {view === "food" && <FoodPage id={food} onPick={setFood} />}
      {view === "why" && <WhyHard />}
      {view === "dose" && <DoseCurves onFood={openFood} />}
      {view === "trials" && <TrialsCheck />}
      {view === "diets" && <Diets onFood={openFood} />}
      {view === "swaps" && <Swaps />}
      {view === "hero" && <HeroFood storageKey={storageKey} />}
      {view === "pills" && <Supplements />}
      {view === "split" && <Disagreements />}
      <p className="text-[12px] text-ink-faint">
        PubMed, searched December 27, 2026. Studies from China are left out: those whose first author works there, or whose people all live there (Hong Kong and Macau included). Reviews and international trials that include some Chinese studies or people stay, because their numbers can&apos;t be split. One reader and mostly abstracts: a quick review of reviews, not a full systematic review. Studies share people, so rows aren&apos;t independent.
      </p>
    </div>
  );
}
