"use client";

import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import type { Profile } from "@/lib/types";

/** The Connections page's panels and person rows. */
export function Section({ id, title, count, action, children }: { id: string; title: string; count?: number; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="panel scroll-mt-20">
      <div className="flex items-center justify-between gap-3 border-b-2 border-black bg-panel-2 px-4 py-2">
        <h2 id={`${id}-heading`} className="text-[11px] text-ink">
          {title}
          {count !== undefined && <span className="text-ink-faint"> ({count})</span>}
        </h2>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function PersonRow({ person, detail, children }: { person: Profile; detail?: string; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2">
      <Avatar person={person} size={36} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-ink">{person.name}</div>
        {detail && <div className="truncate text-[17px] text-ink-faint">{detail}</div>}
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </li>
  );
}
