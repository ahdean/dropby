"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { EventStyle } from "@/lib/event-style";
import { EventBackground } from "./EventBackground";
import { EVENT_FONT_VARIABLES } from "./fonts";

/**
 * An event as a whole page rather than a small window: its background fills
 * the screen, with the event in a column down the middle and a bar on top
 * (back, and the host's buttons). Built on the browser's own full-screen
 * <dialog>, so the calendar behind can't be tapped and windows opened from
 * here (pictures, the look) open on top of it. The phone's back button
 * closes it: opening it adds a step to the browser's history.
 */
export function EventPageShell({
  label,
  style,
  pictureSrc,
  seed,
  onBack,
  actions,
  footer,
  children,
}: {
  label: string;
  style: EventStyle;
  pictureSrc: string | null;
  seed: string;
  /** Leaving the page (the back arrow, Esc or the phone's back button). */
  onBack: () => void;
  /** Buttons at the right of the top bar. */
  actions?: ReactNode;
  /** Stays at the bottom of the screen (a message box, or Save). */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // A step in the browser's history, so the phone's back button leaves the page.
    window.history.pushState(null, "", window.location.href);
    const onPop = () => onBackRef.current();
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if (dialog?.open) dialog.close();
    };
  }, []);

  /** Back: through the browser's history (which closes the page), or straight away if that doesn't happen. */
  const back = () => {
    let done = false;
    const onPop = () => {
      done = true;
    };
    window.addEventListener("popstate", onPop, { once: true });
    window.history.back();
    window.setTimeout(() => {
      window.removeEventListener("popstate", onPop);
      if (!done) onBackRef.current();
    }, 400);
  };

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`event-page fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-ink ${EVENT_FONT_VARIABLES}`}
      onCancel={(event) => {
        // Esc: the same as the back arrow (but not when a window on top of it is closing).
        if (event.target !== ref.current) return;
        event.preventDefault();
        back();
      }}
    >
      <EventBackground style={style} pictureSrc={pictureSrc} seed={seed} className="absolute inset-0" />
      <div className="relative z-[1] flex h-full flex-col">
        <header className="flex shrink-0 items-center gap-2 px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <button type="button" onClick={back} className="btn tile tile-dark !min-h-[40px] !px-3" aria-label="Back to the calendar" title="Back">
            <PixelIcon name="left" size={13} />
            <span className="hidden sm:inline">Back</span>
          </button>
          <span className="flex-1" />
          {actions}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-[34rem] space-y-4 px-3 pb-6">{children}</div>
        </div>
        {footer && (
          <div className="shrink-0 border-t-2 border-black bg-panel-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto w-full max-w-[34rem] px-3 pt-2">{footer}</div>
          </div>
        )}
      </div>
    </dialog>
  );
}

/** A card on the event page: the theme's own panel, so it reads on any background. */
export function EventCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`panel space-y-3 p-3 ${className}`}>{children}</section>;
}
