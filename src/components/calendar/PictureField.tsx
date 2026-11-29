"use client";

import { useEffect, useMemo, useRef } from "react";
import { EventPicture } from "@/components/ui/EventPicture";
import { PixelIcon } from "@/components/ui/PixelIcon";

/**
 * The event's picture, as a small square button beside the title: a camera
 * when there is none (tap to add one), the picture itself when there is (tap
 * to change it), with a ✕ to take it off. A new picture is only shown here
 * until the event is saved; the editor uploads it then.
 */
export function PictureButton({
  id,
  path,
  file,
  onPick,
  onRemove,
}: {
  id: string;
  /** The picture already saved with the event. */
  path: string | null;
  /** A picture chosen but not saved yet. */
  file: File | null;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  // A local address for the chosen file, let go of when it changes or the editor closes.
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const has = Boolean(file || path);
  return (
    <span className="relative shrink-0">
      <button
        type="button"
        onClick={() => input.current?.click()}
        aria-label={has ? "Change the picture" : "Add a picture"}
        title={has ? "Change the picture" : "Add a picture"}
        className={`tile flex h-full min-h-[44px] w-12 items-center justify-center overflow-hidden ${has ? "!p-0" : "tile-dark text-ink-faint"}`}
      >
        {has ? <EventPicture path={path} src={preview} className="h-full w-full" /> : <PixelIcon name="camera" size={18} />}
      </button>
      {has && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Take the picture off"
          title="Take the picture off"
          className="idea-badge absolute -right-2 -top-2 flex items-center justify-center"
        >
          <PixelIcon name="x" size={8} />
        </button>
      )}
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          if (chosen) onPick(chosen);
          event.target.value = ""; // so choosing the same file again still counts
        }}
      />
    </span>
  );
}
