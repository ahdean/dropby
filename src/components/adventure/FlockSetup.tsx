"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { HUNTERS, MAX_HUNTERS, TERRAINS, TERRAIN_IDS, type HunterKind, type Terrain } from "@/lib/adventure/flock";
import { FLOCK_ROLES, ROOM_MAX, cleanRoomCode, roleOn, type FlockRole, type RoomSetup } from "@/lib/adventure/flock-room";
import type { FlockRoom } from "./useFlockRoom";

/** Free play's and the online host's choices for a round. */
export type Counts = Pick<RoomSetup, "sheep" | "wolves" | "bears" | "sharks" | "dragons" | "terrain">;

export const ROLE_LABEL: Record<FlockRole, string> = { sheep: "🐑 Sheep", wolf: "🐺 Wolf", bear: "🐻 Bear", shark: "🦈 Shark", dragon: "🐉 Dragon" };

function Counter({ label, emoji, value, min, max, onChange }: { label: string; emoji: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 text-ink">
        {emoji} {label}
      </span>
      <Button size="sm" variant="dark" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}>
        −
      </Button>
      <span className="w-8 text-center text-ink" aria-live="polite">
        {value}
      </span>
      <Button size="sm" variant="dark" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}>
        +
      </Button>
    </div>
  );
}

/** How many sheep, wolves, bears and sharks (sharks only on a map with water; eight hunters at most). `least` keeps one of the kind someone plays. */
export function AnimalCounts({ value, onChange, least }: { value: Counts; onChange: (patch: Partial<Counts>) => void; least?: Partial<Record<HunterKind | "sheep", number>> }) {
  const sea = TERRAINS[value.terrain].sea === true;
  const dragons = value.dragons ?? 0;
  const hunters = value.wolves + value.bears + (sea ? value.sharks : 0) + dragons;
  const room = MAX_HUNTERS - hunters;
  return (
    <div className="space-y-2">
      <Counter label="Sheep" emoji="🐑" value={value.sheep} min={least?.sheep ?? 1} max={16} onChange={(n) => onChange({ sheep: n })} />
      <Counter label="Wolves" emoji={HUNTERS.wolf.emoji} value={value.wolves} min={least?.wolf ?? 0} max={value.wolves + room} onChange={(n) => onChange({ wolves: n })} />
      <Counter label="Bears" emoji={HUNTERS.bear.emoji} value={value.bears} min={least?.bear ?? 0} max={Math.min(4, value.bears + room)} onChange={(n) => onChange({ bears: n })} />
      {sea && <Counter label="Sharks" emoji={HUNTERS.shark.emoji} value={value.sharks} min={least?.shark ?? 0} max={Math.min(4, value.sharks + room)} onChange={(n) => onChange({ sharks: n })} />}
      <Counter label="Dragons" emoji={HUNTERS.dragon.emoji} value={dragons} min={least?.dragon ?? 0} max={Math.min(3, dragons + room)} onChange={(n) => onChange({ dragons: n })} />
      {hunters === 0 && <p className="text-[14px] text-ink-faint">No hunters picked: there&apos;ll be one wolf.</p>}
      {sea && value.wolves + value.bears + dragons === 0 && value.sharks > 0 && <p className="text-[14px] text-ink-faint">Sharks can&apos;t go on land: there&apos;ll be a wolf too.</p>}
    </div>
  );
}

export function MapChoice({ value, onChange }: { value: Terrain; onChange: (t: Terrain) => void }) {
  return (
    <div>
      <div className="label">Map</div>
      <div className="flex flex-wrap gap-2">
        {TERRAIN_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={value === id} title={TERRAINS[id].blurb} onClick={() => onChange(id)} className={`tile px-3 py-1 ${value === id ? "tile-locked" : "tile-dark"}`}>
            {TERRAINS[id].emoji} {TERRAINS[id].name}
          </button>
        ))}
      </div>
      <p className="mt-1 text-[14px] text-ink-faint">
        {TERRAINS[value].w} × {TERRAINS[value].h} · {TERRAINS[value].blurb}
      </p>
    </div>
  );
}

export function RoundChoice({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  return (
    <div>
      <div className="label">Round</div>
      <div className="flex gap-2">
        {[2, 3, 5].map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(m)} className={`tile px-3 py-1 ${value === m ? "tile-locked" : "tile-dark"}`}>
            {m} min
          </button>
        ))}
      </div>
    </div>
  );
}

export function RoleChoice({ value, terrain, onChange, label = "Play as" }: { value: FlockRole; terrain: Terrain; onChange: (r: FlockRole) => void; label?: string }) {
  const sea = TERRAINS[terrain].sea === true;
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-2">
        {FLOCK_ROLES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={value === r}
            disabled={r === "shark" && !sea}
            title={r === "shark" && !sea ? "Sharks need the sea: Shark Bay or Archipelago" : r === "sheep" ? "Build farms and keep free" : HUNTERS[r].blurb}
            onClick={() => onChange(r)}
            className={`tile px-3 py-2 ${value === r ? "tile-locked" : "tile-dark"} ${r === "shark" && !sea ? "opacity-50" : ""}`}
          >
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A short line for a round's animals: 🐑 9 against 🐺 3 🐻 1. */
export function lineUp(n: { sheep: number; wolves: number; bears?: number; sharks?: number; dragons?: number }) {
  const parts = [`${HUNTERS.wolf.emoji} ${n.wolves}`];
  if (n.bears) parts.push(`${HUNTERS.bear.emoji} ${n.bears}`);
  if (n.sharks) parts.push(`${HUNTERS.shark.emoji} ${n.sharks}`);
  if (n.dragons) parts.push(`${HUNTERS.dragon.emoji} ${n.dragons}`);
  return `🐑 ${n.sheep} against ${parts.join(" ")}`;
}

/**
 * Online: make a game or join one with its code; then, in the room, pick
 * what you'll play while the host sets up the round and starts it.
 */
export function FlockLobby({ room, myId }: { room: FlockRoom; myId: string }) {
  const [typed, setTyped] = useState("");
  const [copied, setCopied] = useState(false);
  const code = cleanRoomCode(typed);

  if (room.status !== "in") {
    return (
      <div className="space-y-3">
        <p className="text-[15px] text-ink-dim">
          Play with friends, up to {ROOM_MAX} of you: one makes a game and shares its code, the rest join with it. Each picks a sheep, wolf, bear or shark; the computer plays every other animal.
        </p>
        {room.error && (
          <p className="text-[15px] text-[#c0392b]" role="alert">
            {room.error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="join" onClick={room.create} busy={room.status === "joining" && room.hosting}>
            Make a game
          </Button>
          <span className="text-ink-faint">or</span>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (code) room.join(code);
            }}
          >
            <input
              className="field w-28 uppercase tracking-[0.2em]"
              value={typed}
              onChange={(e) => setTyped(e.target.value.toUpperCase().slice(0, 4))}
              placeholder="CODE"
              aria-label="Game code"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="submit" variant="dark" disabled={!code} busy={room.status === "joining" && !room.hosting}>
              Join
            </Button>
          </form>
        </div>
      </div>
    );
  }

  const s = room.setup;
  const host = room.people.find((p) => p.host);
  const mine = roleOn(room.role, s.terrain);
  const want = (r: FlockRole) => room.people.filter((p) => roleOn(p.role, s.terrain) === r).length;
  const share = async () => {
    try {
      await navigator.clipboard.writeText(room.code ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // No clipboard: the code is on screen to read out.
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-ink-dim">Game code</span>
        <span className="font-display text-[18px] tracking-[0.25em] text-ink" aria-label={`Game code ${room.code?.split("").join(" ")}`}>
          {room.code}
        </span>
        <Button size="sm" variant="dark" onClick={() => void share()}>
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button size="sm" variant="dark" onClick={room.leave} className="ml-auto">
          Leave
        </Button>
      </div>
      <ul className="grid gap-1" aria-label="Who's here">
        {room.people.map((p) => (
          <li key={p.id} className="slot flex items-center gap-2 px-3 py-1">
            <span className="text-[20px]" aria-hidden="true">
              {ROLE_LABEL[roleOn(p.role, s.terrain)].split(" ")[0]}
            </span>
            <span className="text-ink">{p.name}</span>
            <span className="text-[14px] text-ink-faint">
              {ROLE_LABEL[roleOn(p.role, s.terrain)].split(" ")[1]}
              {p.host ? " · host" : ""}
              {p.id === myId ? " · you" : ""}
            </span>
          </li>
        ))}
      </ul>
      <RoleChoice value={mine} terrain={s.terrain} onChange={room.pickRole} label="You play" />
      {room.hosting ? (
        <>
          <MapChoice value={s.terrain} onChange={(terrain) => room.changeSetup({ terrain })} />
          <AnimalCounts value={s} onChange={room.changeSetup} least={{ sheep: Math.max(1, want("sheep")), wolf: want("wolf"), bear: want("bear"), shark: want("shark"), dragon: want("dragon") }} />
          <RoundChoice value={s.minutes} onChange={(minutes) => room.changeSetup({ minutes })} />
          <p className="text-[14px] text-ink-faint">Your screen runs the game for everyone: keep it open while you play.</p>
          <Button variant="join" onClick={room.start} disabled={room.people.length === 0}>
            Start for everyone ({room.people.length})
          </Button>
        </>
      ) : (
        <p className="text-[15px] text-ink-dim">
          {TERRAINS[s.terrain].emoji} {TERRAINS[s.terrain].name} · {lineUp({ sheep: s.sheep, wolves: s.wolves, bears: s.bears, sharks: TERRAINS[s.terrain].sea ? s.sharks : 0, dragons: s.dragons })} · {s.minutes} min
          <br />
          {room.playing ? "A round is on: you'll be in the next one." : `Waiting for ${host?.name ?? "the host"} to start.`}
        </p>
      )}
    </div>
  );
}
