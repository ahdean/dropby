"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const GAP = 4;
const MARGIN = 8;

/** How far off the screen the block may go before the drop-down closes: half a screen, at least 200 px. */
function farAway(rect: DOMRect): boolean {
  const far = Math.max(200, window.innerHeight / 2);
  return rect.bottom < -far || rect.top > window.innerHeight + far || rect.right < -far || rect.left > window.innerWidth + far;
}

/** Someone is typing in this box. */
function typingIn(box: HTMLElement): boolean {
  const active = document.activeElement;
  return Boolean(active && box.contains(active) && active.matches("input, textarea, select, [contenteditable]"));
}

/**
 * A box that drops down from something on the calendar (a block): under it,
 * or above it when there is no room below, kept on screen, and following it
 * when the calendar scrolls. Esc or a click anywhere else calls `onDismiss`
 * (not while a window, such as a question, is open over the page).
 *
 * `closeWhenHidden`: dismiss it once the block scrolls out of sight (the
 * chat box). Otherwise (the details drop-down) it follows the block: scrolled
 * a little away, it waits at the edge of the screen and snaps back under the
 * block when it comes back; scrolled far away (more than half a screen), it
 * closes. While you're typing in it, it stays put (a phone's keyboard opening
 * can scroll the block away).
 */
export function AnchoredBox({
  anchor,
  width,
  onDismiss,
  closeWhenHidden = false,
  label,
  className = "",
  children,
}: {
  anchor: HTMLElement;
  width: number;
  onDismiss: () => void;
  closeWhenHidden?: boolean;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);

  // Written straight onto the element, so following a scroll costs no re-render.
  const place = useCallback(() => {
    const element = box.current;
    if (!element) return;
    // The block is gone from the page (deleted, or its week let go of): close, unless you're typing here.
    if (!anchor.isConnected) {
      if (!typingIn(element)) onDismiss();
      return;
    }
    const rect = anchor.getBoundingClientRect();
    const hidden = rect.bottom < 0 || rect.top > window.innerHeight;
    if ((hidden && closeWhenHidden) || (!closeWhenHidden && farAway(rect) && !typingIn(element))) {
      onDismiss();
      return;
    }
    const boxWidth = Math.min(width, window.innerWidth - 2 * MARGIN);
    const height = element.offsetHeight;
    // Out of sight: keep it where it is, on screen.
    const anchorBottom = Math.min(Math.max(rect.bottom, MARGIN), window.innerHeight - MARGIN);
    const anchorTop = Math.min(Math.max(rect.top, MARGIN), window.innerHeight - MARGIN);
    let top = anchorBottom + GAP;
    if (top + height > window.innerHeight - MARGIN) {
      const above = anchorTop - GAP - height;
      top = above >= MARGIN ? above : Math.max(MARGIN, window.innerHeight - MARGIN - height);
    }
    const left = Math.min(Math.max(MARGIN, rect.left), window.innerWidth - MARGIN - boxWidth);
    element.style.width = `${boxWidth}px`;
    element.style.top = `${Math.round(top)}px`;
    element.style.left = `${Math.round(left)}px`;
    element.style.visibility = "visible";
  }, [anchor, closeWhenHidden, onDismiss, width]);

  useLayoutEffect(() => {
    place();
    const element = box.current;
    let frame = 0;
    const later = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        place();
      });
    };
    // Grows as its content changes; moves when the calendar scrolls or the window changes size.
    const observer = new ResizeObserver(later);
    if (element) observer.observe(element);
    window.addEventListener("scroll", later, true);
    window.addEventListener("resize", later);
    window.visualViewport?.addEventListener("resize", later);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", later, true);
      window.removeEventListener("resize", later);
      window.visualViewport?.removeEventListener("resize", later);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [place]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) onDismiss();
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || box.current?.contains(target) || target.closest("dialog")) return;
      onDismiss();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, [onDismiss]);

  return createPortal(
    <div
      ref={box}
      role="dialog"
      aria-label={label}
      className={`fixed z-[60] flex flex-col border-2 border-black bg-panel shadow-[4px_4px_0_0_rgba(0,0,0,0.6)] ${className}`}
      // Placed by `place` once it has been measured.
      style={{ visibility: "hidden", top: 0, left: 0, width }}
    >
      {children}
    </div>,
    document.body,
  );
}
