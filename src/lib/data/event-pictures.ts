"use client";

import { useCallback } from "react";
import { EVENT_PICTURE_BUCKET, EVENT_PICTURE_MAX_SIDE, isStoredPicture, newEventPicturePath } from "../event-picture";
import { getSupabase } from "../supabase/client";
import { useSession } from "./session";

/** Shrink a photo to fit `maxSide` pixels (phones take huge ones) and turn it into a JPEG. */
async function shrink(file: File, maxSide: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not process the picture.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not process the picture."))), "image/jpeg", 0.85),
  );
}

function explain(error: { message?: string; statusCode?: string | number }): Error {
  if (/bucket not found|mime type|not supported/i.test(error.message ?? "")) {
    return new Error("Event pictures are not switched on yet: the newest database file has to be run in Supabase (see README).");
  }
  return new Error(error.message || "Could not upload the picture.");
}

/** The storage bucket takes files up to 5 MB. */
const GIF_MAX_BYTES = 5 * 1024 * 1024;

/** Upload a picture for an event; resolves to its path in storage. */
export function useEventPictureUpload() {
  const { userId } = useSession();
  return useCallback(
    async (file: File): Promise<string> => {
      if (!file.type.startsWith("image/")) throw new Error("Choose a picture file.");
      // A GIF keeps moving: stored as it is (redrawing it would keep only its first frame).
      if (file.type === "image/gif") {
        if (file.size > GIF_MAX_BYTES) throw new Error("That GIF is too big: 5 MB at most.");
        const path = newEventPicturePath(userId, Date.now(), undefined, "gif");
        const { error } = await getSupabase().storage.from(EVENT_PICTURE_BUCKET).upload(path, file, {
          contentType: "image/gif",
          cacheControl: "31536000",
        });
        if (error) throw explain(error);
        return path;
      }
      const blob = await shrink(file, EVENT_PICTURE_MAX_SIDE);
      const path = newEventPicturePath(userId);
      const { error } = await getSupabase().storage.from(EVENT_PICTURE_BUCKET).upload(path, blob, {
        contentType: "image/jpeg",
        cacheControl: "31536000",
      });
      if (error) throw explain(error);
      return path;
    },
    [userId],
  );
}

/**
 * Delete a picture file once no event of yours uses it any more (a week split
 * off a repeating event can share its picture). Best effort: a leftover file
 * does no harm.
 */
export async function removeEventPictureIfUnused(path: string | null | undefined): Promise<void> {
  // Presets kept by name are not files of yours.
  if (!isStoredPicture(path)) return;
  try {
    const supabase = getSupabase();
    // Still the cover, or one of the extra pictures, of any event of yours?
    const both = await supabase
      .from("blocks")
      .select("id", { count: "exact", head: true })
      .or(`picture_path.eq.${path},gallery_paths.cs.{${path}}`);
    // Before the database knows about extra pictures, only covers can use it.
    const { count, error } =
      both.error && (both.error.code === "42703" || /gallery_paths/.test(both.error.message ?? ""))
        ? await supabase.from("blocks").select("id", { count: "exact", head: true }).eq("picture_path", path)
        : both;
    if (error || (count ?? 0) > 0) return;
    await supabase.storage.from(EVENT_PICTURE_BUCKET).remove([path]);
  } catch {
    // ignore
  }
}
