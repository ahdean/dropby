"use client";

import { useState } from "react";
import { ChatBox, ChatList, EVERYONE, useBlockChat, type ChatTarget } from "@/components/event/Chat";
import { Avatar } from "@/components/ui/Avatar";
import { EventIcon } from "@/components/ui/EventIcon";
import { PixelIcon } from "@/components/ui/PixelIcon";
import type { CalendarItem } from "@/lib/calendar/model";
import { useProfiles } from "@/lib/data/profiles";
import { formatRange } from "@/lib/time";
import { AnchoredBox } from "./Anchored";

/** Which block's chat box is open, and the block on the calendar it hangs from. */
export interface ChatPopoverRequest {
  item: CalendarItem;
  anchor: HTMLElement;
}

const WIDTH = 360;

/**
 * A small chat box that drops down from a block on the calendar (from the
 * chat button that appears on hover, on a computer): the block's messages and
 * a message box, without leaving the calendar. It follows the block when the
 * calendar scrolls, and closes with Esc, the ✕, or a click anywhere else.
 * "Open" opens the block's full window (the editor for your own blocks).
 */
export function ChatPopover({
  request,
  zone,
  onClose,
  onOpen,
}: {
  request: ChatPopoverRequest | null;
  zone: string;
  onClose: () => void;
  onOpen: (item: CalendarItem) => void;
}) {
  if (!request) return null;
  return (
    <Popover
      // A fresh box (message, recipient) for each block and week.
      key={`${request.item.block.id}:${request.item.occurrence.index}`}
      request={request}
      zone={zone}
      onClose={onClose}
      onOpen={onOpen}
    />
  );
}

function Popover({
  request,
  zone,
  onClose,
  onOpen,
}: {
  request: ChatPopoverRequest;
  zone: string;
  onClose: () => void;
  onOpen: (item: CalendarItem) => void;
}) {
  const { item, anchor } = request;
  const { block, occurrence } = item;
  const [to, setTo] = useState<ChatTarget>(EVERYONE);
  const chat = useBlockChat(block, occurrence.index);
  const { byId: profiles } = useProfiles();
  const host = chat.people.get(block.owner_id) ?? profiles.get(block.owner_id);

  const isEvent = block.type === "join";
  const name = item.mine ? "You" : (host?.name?.split(" ")[0] ?? "A friend");
  const title = isEvent ? block.title || "Join me" : item.mine ? "You're free" : `${name} is free`;

  return (
    <AnchoredBox anchor={anchor} width={WIDTH} onDismiss={onClose} closeWhenHidden label={`Chat: ${title}`} className="chat-popover max-h-[min(70dvh,30rem)]">
      <div className="flex items-center gap-2 border-b-2 border-black bg-panel-2 px-2 py-1">
        {isEvent ? <EventIcon value={block.emoji} size={16} max={1} /> : <Avatar person={host} size={18} />}
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-ink">{title}</div>
          <div className="truncate text-[15px] text-ink-faint">{formatRange(occurrence.startIso, occurrence.endIso, zone)}</div>
        </div>
        <button
          type="button"
          className="btn btn-sm tile tile-dark shrink-0"
          onClick={() => {
            onClose();
            onOpen(item);
          }}
          title={item.mine ? "Open the editor" : "Open the details"}
        >
          Open
        </button>
        <button type="button" className="btn tile tile-dark !min-h-[30px] !w-8 shrink-0 !p-0" onClick={onClose} aria-label="Close the chat" title="Close">
          <PixelIcon name="x" size={11} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden px-3 py-2">
        <ChatList chat={chat} block={block} zone={zone} className="max-h-[min(40dvh,16rem)]" />
      </div>
      <div className="border-t-2 border-black bg-panel-2 p-2">
        <ChatBox chat={chat} block={block} to={to} onTo={setTo} autoFocus />
      </div>
    </AnchoredBox>
  );
}
