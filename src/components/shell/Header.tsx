"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { DesignHelpPicture } from "@/components/designs/DesignMark";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { useConversations } from "@/lib/data/messages";
import { useNotifications } from "@/lib/data/notifications";
import { useMe } from "@/lib/data/profiles";
import { HelpDialog } from "./HelpDialog";
import { Logo } from "./Logo";
import { NotificationsDialog } from "./NotificationsBell";

const count = (n: number) => (n > 9 ? "9+" : String(n));

/**
 * The top bar: the logo (back to the calendar), How wheet works, Connections,
 * and your name, which opens a menu: your profile and settings, private
 * messages and notifications (each with how many are unread; the total shows
 * on your name).
 */
export function Header() {
  const { me } = useMe();
  const [helpOpen, setHelpOpen] = useState(false);

  // Someone who has just joined (they've only now given their name on the
  // Welcome screen) gets the "How wheet works" window straight away.
  const nameState = !me ? "loading" : me.name.trim() ? "named" : "unnamed";
  const [lastNameState, setLastNameState] = useState(nameState);
  if (nameState !== lastNameState) {
    setLastNameState(nameState);
    if (lastNameState === "unnamed" && nameState === "named") setHelpOpen(true);
  }

  return (
    <header className="app-header sticky top-0 z-40 border-b-2 border-black bg-panel/95 pt-[env(safe-area-inset-top)] backdrop-blur-[2px]">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center justify-between gap-3 px-3 sm:px-5">
        <Link href="/" aria-label="wheet, back to calendar" className="shrink-0">
          <Logo />
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3" aria-label="Main">
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="btn tile tile-dark !min-h-[40px] !w-10 !p-0"
            aria-label="How wheet works"
            title="How wheet works"
          >
            {/* each design has its own picture here (components/designs/design-icons.ts) */}
            <DesignHelpPicture />
          </button>
          <Link href="/connections" className="btn tile tile-dark !min-h-[40px] !w-10 !p-0" aria-label="Connections" title="Connections">
            <PixelIcon name="users" size={16} />
          </Link>
          <UserMenu />
        </nav>
      </div>
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </header>
  );
}

/** Your name in the top bar, and its menu. */
function UserMenu() {
  const { me } = useMe();
  const { unreadTotal } = useConversations();
  const { unreadCount } = useNotifications();
  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const unread = unreadTotal + unreadCount;

  // A click or tap anywhere else, or Esc, closes the menu.
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const esc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const item = (icon: IconName, label: string, n: number, props: { href: string } | { onClick: () => void }) => {
    const inner = (
      <>
        <PixelIcon name={icon} size={15} />
        <span className="flex-1">{label}</span>
        {n > 0 && <span className="badge !static" aria-label={`${n} unread`}>{count(n)}</span>}
      </>
    );
    const className = "flex w-full items-center gap-3 px-3 py-2 text-left text-ink hover:bg-panel-2";
    return "href" in props ? (
      <Link role="menuitem" href={props.href} className={className} onClick={() => setOpen(false)}>
        {inner}
      </Link>
    ) : (
      <button
        role="menuitem"
        type="button"
        className={className}
        onClick={() => {
          setOpen(false);
          props.onClick();
        }}
      >
        {inner}
      </button>
    );
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        className="btn tile tile-dark !min-h-[40px] !gap-2 !px-2"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${me?.name || "You"}: profile, messages and notifications${unread > 0 ? `, ${unread} unread` : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar person={me} size={26} />
        <span className="hidden max-w-[10rem] truncate sm:inline">{me?.name || "Profile"}</span>
        <PixelIcon name={open ? "up" : "down"} size={10} className="hidden sm:block" />
      </button>
      {unread > 0 && (
        <span className="badge pointer-events-none absolute -right-2 -top-2" aria-hidden="true">
          {count(unread)}
        </span>
      )}
      {open && (
        <div role="menu" aria-label="You" className="panel absolute right-0 top-full z-50 mt-2 w-60 py-1 shadow-[4px_4px_0_rgba(0,0,0,0.35)]">
          {item("user", "Profile & settings", 0, { href: "/profile" })}
          {item("chat", "Messages", unreadTotal, { href: "/messages" })}
          {item("bell", "Notifications", unreadCount, { onClick: () => setNotificationsOpen(true) })}
        </div>
      )}
      <NotificationsDialog open={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
    </div>
  );
}
