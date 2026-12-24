"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { EventPicture } from "@/components/ui/EventPicture";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { ALL_PRESETS, PRESET_GROUPS, isPixelArtSrc, presetById, presetSrc } from "@/lib/event-picture";

/** What the event's picture is while it is being edited (nothing is uploaded until it is saved). */
export interface PictureChoice {
  /** The picture already saved with the event. */
  path: string | null;
  /** A picture of your own, chosen but not saved yet. */
  file: File | null;
  /** One of the preset pictures, chosen but not saved yet. */
  preset: string | null;
}

/** A local address for a chosen file, let go of when it changes or the editor closes. */
export function useFilePreview(file: File | null): string | null {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  return preview;
}

/**
 * The event's picture as a wide cover at the top of the event, with Change
 * (the preset pictures, or one of your own) in its corner. With no picture, a
 * striped space that opens the same choice.
 */
export function CoverPicture({
  value,
  onPreset,
  onFile,
  onRemove,
  className = "aspect-[3/1]",
}: {
  value: PictureChoice;
  onPreset: (id: string) => void;
  onFile: (file: File) => void;
  onRemove: () => void;
  /** Its shape (a short strip in the drop-down, taller in the editor). */
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const preview = useFilePreview(value.file);
  const src = preview ?? (value.preset ? presetSrc(value.preset) : null);
  const has = Boolean(src || value.path);
  const label = value.preset ? presetById(value.preset)?.label : undefined;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={has ? `Change the picture${label ? ` (now: ${label})` : ""}` : "Add a picture"}
        className={`slot block w-full overflow-hidden ${className}`}
      >
        {has ? (
          <EventPicture path={value.path} src={src} className="h-full w-full" />
        ) : (
          <span className="flex h-full w-full items-center justify-center gap-2 text-ink-faint">
            <PixelIcon name="camera" size={16} />
            Add a picture
          </span>
        )}
      </button>
      {has && (
        <button type="button" onClick={() => setOpen(true)} className="btn btn-sm tile tile-dark absolute bottom-2 right-2">
          <PixelIcon name="edit" size={11} />
          Change
        </button>
      )}
      {open && (
        <PicturePicker
          chosen={value.preset}
          hasPicture={has}
          onClose={() => setOpen(false)}
          onPreset={(id) => {
            onPreset(id);
            setOpen(false);
          }}
          onFile={(file) => {
            onFile(file);
            setOpen(false);
          }}
          onRemove={() => {
            onRemove();
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

/**
 * Pictures to choose from: your own (from the phone or computer) first, then
 * the presets in groups (Animated, Party, Food & drink, …), scrolling.
 * `onFiles` (instead of `onFile`) lets several of your own be picked at once.
 */
export function PicturePicker({
  chosen,
  hasPicture,
  onClose,
  onPreset,
  onFile,
  onFiles,
  onRemove,
  title = "Pick a picture",
}: {
  chosen: string | null;
  hasPicture: boolean;
  onClose: () => void;
  onPreset: (id: string) => void;
  onFile?: (file: File) => void;
  onFiles?: (files: File[]) => void;
  onRemove?: () => void;
  title?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Dialog open onClose={onClose} title={title} wide>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn tile tile-dark" onClick={() => input.current?.click()}>
            <PixelIcon name="camera" size={14} />
            {onFiles ? "Upload your own (several at once)" : "Upload your own"}
          </button>
          {hasPicture && onRemove && (
            <button type="button" className="btn-ghost" onClick={onRemove}>
              No picture
            </button>
          )}
          <input
            ref={input}
            type="file"
            accept="image/*"
            multiple={Boolean(onFiles)}
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              if (onFiles && files.length > 0) onFiles(files);
              else if (files[0]) onFile?.(files[0]);
              event.target.value = ""; // so choosing the same file again still counts
            }}
          />
        </div>
        {PRESET_GROUPS.map((group) => (
          <section key={group} aria-label={group}>
            <div className="label">{group}</div>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {ALL_PRESETS.filter((preset) => preset.group === group).map((preset) => (
                <li key={preset.id}>
                  <button
                    type="button"
                    onClick={() => onPreset(preset.id)}
                    aria-pressed={preset.id === chosen}
                    title={preset.label}
                    className={`relative block aspect-[3/2] w-full overflow-hidden border-2 ${
                      preset.id === chosen ? "border-join outline outline-2 outline-join" : "border-black hover:border-ink-faint"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- small static thumbnails; next/image adds nothing here */}
                    <img
                      src={presetSrc(preset.id, true)}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                      style={isPixelArtSrc(presetSrc(preset.id, true)) ? { imageRendering: "pixelated" } : undefined}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="text-[15px] text-ink-faint">
          Animated pictures drawn for wheet. Photos from{" "}
          <a href="https://pxhere.com" target="_blank" rel="noopener noreferrer" className="link">
            pxhere
          </a>
          , free to use (CC0).
        </p>
      </div>
    </Dialog>
  );
}
