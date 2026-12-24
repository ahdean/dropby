"use client";

import { EventIcon } from "@/components/ui/EventIcon";
import { useFeedback } from "@/components/ui/Feedback";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { ideaBlurb, readIdeas } from "@/lib/activities";
import { isIdeasNotSetUp, useBlockActions } from "@/lib/data/blocks";
import type { CalendarBlock } from "@/lib/types";

/**
 * "Ideas:" on your Free time: the ideas you picked for it (from the bulb on
 * the block, or "Find ideas" here), each with its icon and a few words, and ✕
 * to take one off. Changes save straight away; friends see them on the block
 * and can say they're up for one.
 */
export function FreeIdeas({ block, onFind }: { block: CalendarBlock; onFind: () => void }) {
  const actions = useBlockActions();
  const { toastError } = useFeedback();
  const ideas = readIdeas(block.ideas);
  const remove = (id: string) =>
    actions.setIdeas(block, ideas.filter((idea) => idea.id !== id)).catch((error) =>
      toastError(isIdeasNotSetUp(error) ? "Ideas are not switched on yet: the newest database file has to be run in Supabase (see README)." : error),
    );
  return (
    <section aria-label="Ideas" className="space-y-1">
      <div className="flex items-center gap-2">
        <span className="label !mb-0">Ideas:</span>
        {ideas.length === 0 && <span className="text-[16px] text-ink-faint">none yet</span>}
        <button type="button" className="btn btn-sm tile tile-dark ml-auto" onClick={onFind}>
          <PixelIcon name="bulb" size={11} className="text-locked" />
          {ideas.length === 0 ? "Find ideas" : "More ideas"}
        </button>
      </div>
      {ideas.length > 0 && (
        <ul className="space-y-1">
          {ideas.map((idea) => (
            <li key={idea.id} className="slot flex items-center gap-2 px-2 py-1">
              <span className="flex w-6 shrink-0 justify-center">
                <EventIcon value={idea.emoji || "💡"} size={18} max={1} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-ink">{idea.title}</span>
                <span className="block truncate text-[15px] text-ink-faint">{ideaBlurb(idea)}</span>
              </span>
              <button
                type="button"
                onClick={() => void remove(idea.id)}
                aria-label={`Take "${idea.title}" off`}
                title="Take it off"
                className="btn tile tile-dark !min-h-[30px] !w-8 shrink-0 !p-0"
              >
                <PixelIcon name="x" size={10} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
