"use client";

import { useState } from "react";
import { PicturePicker } from "@/components/calendar/PictureField";
import { Dialog } from "@/components/ui/Dialog";
import { EventPicture } from "@/components/ui/EventPicture";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { eventPictureSrc, isPixelArtSrc, presetPath } from "@/lib/event-picture";

/** Most extra pictures an event can have (the database allows 8). */
export const GALLERY_MAX = 8;

/** One of the extra pictures while editing: already saved, a preset, or a file not uploaded yet. */
export interface GalleryItem {
  key: string;
  /** Saved already (a file in storage, or "preset:<id>"). */
  path?: string;
  /** Chosen but not uploaded yet, with a local address to show it by. */
  file?: File;
  preview?: string;
}

export function galleryFromPaths(paths: readonly string[] | null | undefined): GalleryItem[] {
  return (paths ?? []).map((path) => ({ key: path, path }));
}

/** The host's row of extra pictures: ✕ to take one off, + to add more (yours or presets). */
export function GalleryEditor({ items, onChange }: { items: GalleryItem[]; onChange: (items: GalleryItem[]) => void }) {
  const [adding, setAdding] = useState(false);
  const room = GALLERY_MAX - items.length;
  const remove = (item: GalleryItem) => {
    if (item.preview) URL.revokeObjectURL(item.preview);
    onChange(items.filter((other) => other.key !== item.key));
  };
  return (
    <div>
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {items.map((item) => {
          const src = item.preview ?? eventPictureSrc(item.path);
          return (
            <li key={item.key} className="relative shrink-0">
              <EventPicture src={src} className="slot h-20 w-20" />
              <button
                type="button"
                onClick={() => remove(item)}
                aria-label="Take this picture off"
                title="Take this picture off"
                className="idea-badge absolute -right-1 -top-1 flex items-center justify-center"
              >
                <PixelIcon name="x" size={8} />
              </button>
            </li>
          );
        })}
        {room > 0 && (
          <li className="shrink-0">
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="slot flex h-20 w-20 flex-col items-center justify-center gap-1 text-[15px] leading-tight text-ink-dim hover:text-ink"
            >
              <PixelIcon name="plus" size={14} />
              {items.length === 0 ? "More pictures" : "Add"}
            </button>
          </li>
        )}
      </ul>
      {adding && (
        <PicturePicker
          title="Add pictures"
          chosen={null}
          hasPicture={false}
          onClose={() => setAdding(false)}
          onPreset={(id) => {
            onChange([...items, { key: `${presetPath(id)}:${Date.now()}`, path: presetPath(id) }].slice(0, GALLERY_MAX));
            setAdding(false);
          }}
          onFiles={(files) => {
            const added = files
              .filter((file) => file.type.startsWith("image/"))
              .slice(0, room)
              .map((file, i) => ({ key: `file:${Date.now()}:${i}:${file.name}`, file, preview: URL.createObjectURL(file) }));
            onChange([...items, ...added]);
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}

/** The extra pictures for everyone: a row of squares; tapping one shows it big, with arrows to the others. */
export function GalleryView({ paths }: { paths: readonly string[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const srcs = paths.map((path) => eventPictureSrc(path)).filter((src): src is string => Boolean(src));
  if (srcs.length === 0) return null;
  const shown = open === null ? null : srcs[(open + srcs.length) % srcs.length];
  return (
    <>
      <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="More pictures">
        {srcs.map((src, index) => (
          <li key={src} className="shrink-0">
            <button type="button" onClick={() => setOpen(index)} className="block" aria-label={`Picture ${index + 1} of ${srcs.length}`}>
              <EventPicture src={src} className="slot h-24 w-24" />
            </button>
          </li>
        ))}
      </ul>
      {shown && open !== null && (
        <Dialog open onClose={() => setOpen(null)} title={`Picture ${((open % srcs.length) + srcs.length) % srcs.length + 1} of ${srcs.length}`} wide>
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- an event picture, shown whole */}
            <img src={shown} alt="" className="mx-auto max-h-[65dvh] w-auto max-w-full border-2 border-black" style={isPixelArtSrc(shown) ? { imageRendering: "pixelated", width: "100%" } : undefined} />
            {srcs.length > 1 && (
              <div className="flex justify-center gap-3">
                <button type="button" className="btn tile tile-dark" onClick={() => setOpen(open - 1)} aria-label="The one before">
                  <PixelIcon name="left" size={13} />
                </button>
                <button type="button" className="btn tile tile-dark" onClick={() => setOpen(open + 1)} aria-label="The next one">
                  <PixelIcon name="right" size={13} />
                </button>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
