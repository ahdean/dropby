"use client";

import Link from "next/link";
import { PixelArt } from "@/components/mara/PixelArt";
import { sprite } from "@/components/mara/sprites";
import { HeroPortrait } from "./HeroPortrait";
import { EXAMPLES } from "@/lib/adventure/looks";

/** A treasure map: a dotted trail from the corner past a tree to a red X (with a lake on the way). */
const MAP = sprite([
  "kkkkkkkkkkkkkkkkkk",
  "kpppppppppppppppsk",
  "kppwppppppprpprpsk",
  "kpwwwppppppprrppsk",
  "kpptpppppppprrppsk",
  "kpppppppppgrpprpsk",
  "kppppppppgppppppsk",
  "kpppppppgpppppppsk",
  "kppppppgppppbbbpsk",
  "kppppgpppppbbbbpsk",
  "kpppgpppppppbbppsk",
  "kpgpppppppppppppsk",
  "kssssssssssssssssk",
  "kkkkkkkkkkkkkkkkkk",
]);

const MAP_COLOURS = { k: "#2b2321", p: "#f1dfb0", s: "#d6bb84", w: "#4f8a4b", t: "#8a5a2b", r: "#c9453b", g: "#8a5a2b", b: "#5b9bd5" };

/**
 * "Start an adventure": a pixel treasure map (the X glints) and a little
 * mara ranger setting off, in the help window. It goes to the Adventures page.
 */
export function AdventureButton({ onGo }: { onGo?: () => void }) {
  return (
    <Link href="/adventure" onClick={onGo} className="adventure-button tile tile-locked flex items-center gap-3 px-3 py-2 no-underline">
      <span className="relative shrink-0" aria-hidden="true">
        <PixelArt art={MAP} palette={MAP_COLOURS} size={54} className="pixelated" />
        {/* a glint on the X */}
        <span className="adventure-glint absolute" style={{ left: 33, top: 5 }} />
      </span>
      <span className="adventure-walker shrink-0" aria-hidden="true">
        <HeroPortrait look={EXAMPLES[0].look} size={32} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[11px]">Start an adventure</span>
        <span className="block text-[16px] opacity-80">Make your character and play with a friend</span>
      </span>
    </Link>
  );
}
