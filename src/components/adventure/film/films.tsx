"use client";

import type { ReactNode } from "react";
import type { HeroId } from "@/lib/adventure/heroes";
import { A, appear, camera, facing, fade, keys, path, show, vanish, type Caption, type Film, type Key, type Tracks } from "./engine";
import {
  Actor,
  Bang,
  Boat,
  BrokenPole,
  Cooking,
  Fire,
  Gloom,
  Glow,
  Heart,
  NightSky,
  Rod,
  Say,
  Seat,
  ShellPic,
  ShootingStar,
  Sleep,
  SmokeColumn,
  Sock,
  Splash,
  SPOT,
  Tears,
  Thing,
  ThinkOfHome,
  Wash,
  World,
} from "./world";

/**
 * The films of Chapter 1, one per scene: each sets up the world, the people
 * in it and the camera, and says when everything moves, talks and shows.
 * The first hero (`h1`) is the one left on the island; the second (`h2`)
 * comes with Gran. Close shots, where people talk, keep the camera a little
 * above their feet so their speech sits under the caption.
 *
 * Adding one: a function from the cast to a Film, under the scene's id in FILMS.
 */

export type Cast = { first: HeroId | null; second: HeroId | null };

// --- Helpers for moving people -------------------------------------------------------

/** A little bounce while walking. */
const bob = (from: number, to: number, step = 0.18): Key[] => {
  const out: Key[] = [];
  for (let t = from, i = 0; t < to; t += step, i++) out.push({ t, y: i % 2 ? -0.9 : 0 });
  out.push({ t: to, y: 0 });
  return out;
};
/** A sore-footed limp. */
const limp = (from: number, to: number): Key[] => {
  const out: Key[] = [];
  for (let t = from, i = 0; t < to; t += 0.35, i++) out.push(i % 2 ? { t, y: -1.2, r: 7 } : { t, y: 0, r: 0 });
  out.push({ t: to, y: 0, r: 0 });
  return out;
};
/** Lying down (or getting up), turning over `turn` seconds. */
const lie = (at: number, down: boolean, turn = 0.8): Key[] => [
  { t: at, r: down ? 0 : -90 },
  { t: at + turn, r: down ? -90 : 0 },
];
const lying: Key[] = [{ t: 0, r: -90 }];
const at = (x: number, y: number): Key[] => [{ t: 0, x, y }];

/** Speech, sounds and feelings, each shown for a while; they register their own tracks. */
function cut() {
  const tracks: Tracks = {};
  let n = 0;
  const id = (kind: string) => `${kind}${n++}`;
  const put = (kind: string, from: number, to: number, make: (id: string) => ReactNode) => {
    const k = id(kind);
    tracks[k] = show(from, to, 0.2);
    return <g key={k}>{make(k)}</g>;
  };
  return {
    tracks,
    set: (name: string, ...parts: Key[][]) => {
      tracks[name] = keys(...parts);
    },
    say: (text: string, from: number, to: number, o: { dx?: number; dy?: number } = {}) => put("say", from, to, (k) => <Say id={k} text={text} {...o} />),
    bang: (text: string, from: number, to: number, dy = 0) => put("bang", from, to, (k) => <Bang id={k} text={text} dy={dy} />),
    gloom: (from: number, to: number) => put("gloom", from, to, (k) => <Gloom id={k} />),
    tears: (from: number, to: number) => put("tears", from, to, (k) => <Tears id={k} />),
    zzz: (from: number, to: number) => put("zzz", from, to, (k) => <Sleep id={k} />),
    home: (from: number, to: number) => put("home", from, to, (k) => <ThinkOfHome id={k} />),
    heart: (from: number, to: number) => put("heart", from, to, (k) => <Heart id={k} />),
  };
}

/** The camera: [time, x, y, zoom]. Close shots look a little lower, so the caption along the bottom stays clear of people's feet. */
const shot = (...points: [number, number, number, number][]) => camera(...points.map(([t, x, y, s]): [number, number, number, number] => [t, x, s >= 1.5 ? y + 3 : y, s]));

const film = (title: string, duration: number, tracks: Tracks, captions: Caption[], scene: ReactNode): Film => ({ title, duration, tracks, captions, draw: () => scene });

const AFTER = 99;

// --- The films ---------------------------------------------------------------------------

/** Sailing out with Rook, fishing, a fire and dinner, night falling, off to the tents. */
function camp(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 215, 150, 0.27], [2.5, 215, 150, 0.27], [9, 270, 190, 0.7], [11, 300, 205, 1.4], [12.6, 318, 211, 2], [19, 318, 211, 2], [21.5, 424, 206, 1.6], [23, 424, 207, 2.5], [26.6, 424, 207, 2.5], [30, 424, 200, 1.2]));
  f.set("rboat", path([0, 182, 139], [2.5, 182, 139], [10.5, 287, 205]));
  f.set("rboat.h1", vanish(11.2));
  f.set("rboat.rook", vanish(11.4));
  f.set("h1", show(11.2, 28.2), path([11.2, 300, 207], [12.6, 313, 218], [19, 313, 218], [21.4, 411, 217], [26.4, 411, 217], [28, 398, 208]));
  f.set("h1.pose", facing([0, 1], [12.6, -1], [19, 1], [26.4, -1]), bob(11.2, 12.6), bob(19, 21.4), bob(26.4, 28));
  f.set("h1.rod", show(12.6, 19));
  f.set("rook", show(11.4, 28.6), path([11.4, 300, 210], [13.4, 323, 229], [19, 323, 229], [21.6, 437, 217], [26.8, 437, 217], [28.4, 452, 208]));
  f.set("rook.pose", facing([0, 1], [13.4, -1], [19, 1], [21.6, -1], [26.8, 1]), bob(11.4, 13.4), bob(19, 21.6), bob(26.8, 28.4));
  f.set("rook.rod", show(13.4, 19));
  f.set("fish1", show(15.3, 19), path([15.3, 301, 223], [15.9, 304, 212]));
  f.set("fish2", show(17, 19), path([17, 309, 233], [17.6, 312, 222]));
  f.set("tent1", appear(20.6));
  f.set("tent2", appear(21));
  f.set("fire", appear(22));
  f.set("stick", appear(22.6));
  f.set("dusk", fade([0, 0], [21, 0], [24.5, 0.28], [27.5, 0.1]));
  f.set("dark", fade([0, 0], [24, 0], [27.5, 0.55]));
  f.set("stars", fade([0, 0], [25, 0], [28, 1]));
  f.set("glow", fade([0, 0], [22, 0], [27, 1]));
  const scene = (
    <A id="cam" camera>
      <World time="afternoon" tents={2} fire="none" />
      <A id="fire">
        <Fire x={SPOT.fire.x} y={SPOT.fire.y} state="lit" />
      </A>
      <Cooking id="stick" x={SPOT.fire.x} y={SPOT.fire.y} />
      <Boat id="rboat" kind="rook">
        <Seat id="rboat.h1" x={-8} who="hero" hero={c.first} />
        <Seat id="rboat.rook" x={7} who="rook" />
      </Boat>
      <Thing id="fish1" kind="fish" />
      <Thing id="fish2" kind="fish" />
      <Actor id="h1" who="hero" hero={c.first} holding={<Rod id="h1.rod" />}>
        {f.say("Got one!", 15.6, 17.8)}
        {f.say("Best day ever!", 24, 26.4)}
      </Actor>
      <Actor id="rook" who="rook" holding={<Rod id="rook.rod" />}>
        {f.say("Me too!", 17.2, 19, { dx: 6 })}
        {f.say("Yum!", 23, 24.6)}
      </Actor>
      <Wash id="dusk" color="#c0506a" />
      <Wash id="dark" color="#0a1030" />
      <NightSky id="stars" />
      <Glow id="glow" x={SPOT.fire.x} y={SPOT.fire.y} />
      <g transform="translate(400 204)">{f.zzz(28.8, AFTER)}</g>
      <g transform="translate(454 204)">{f.zzz(29.2, AFTER)}</g>
    </A>
  );
  return film("Sailing to the island with Rook, fishing, and dinner by the fire", 30, f.tracks, [
    { from: 0, to: 9, text: "Off to the island with Rook!" },
    { from: 11.5, to: 19.5, text: "Fishing off the beach." },
    { from: 20, to: 26.5, text: "A fire, and fish for dinner." },
    { from: 26.6, to: 30, text: "Then bed: a tent each." },
  ], scene);
}

/** The phone rings, Rook rushes off, the phone goes over the side; waking up alone. */
function alone(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 430, 196, 2.2], [5.4, 440, 196, 2.2], [9.5, 330, 198, 1.3], [11, 300, 198, 1.4], [13.2, 252, 175, 1.8], [15.5, 232, 172, 1.8], [18.5, 200, 165, 0.3], [20, 200, 165, 0.3], [22.5, 404, 202, 2.6], [25, 404, 202, 2.6], [28, 404, 201, 3]));
  f.set("rook", show(2.6, 9.6), path([2.6, 452, 209], [5.6, 452, 209], [9.4, 300, 208]));
  f.set("rook.pose", facing([2.6, -1]), bob(5.6, 9.4));
  f.set("tent2", vanish(6, 0.5));
  f.set("rboat", path([0, 287, 205], [10.2, 287, 205], [19, 190, 142]));
  f.set("rboat.rook", appear(9.6));
  f.set("phone", vanish(14.3), path([0, -7, -2.2], [13.4, -7, -2.2], [13.8, -17, 1], [14.4, -17, 8]));
  f.set("splash", show(14.2, 15.8), [
    { t: 14.2, s: 0.4 },
    { t: 16, s: 1.8 },
  ]);
  f.set("h1", show(21.5, AFTER), path([21.5, 398, 208], [22.5, 404, 212]));
  f.set("h1.pose", facing([22.6, 1], [23.4, -1], [24.2, 1], [25, -1], [25.8, 1]));
  const scene = (
    <A id="cam" camera>
      <World time="morning" tents={2} fire="out" />
      <Boat id="rboat" kind="rook">
        <Seat id="rboat.rook" x={7} who="rook" />
        <Thing id="phone" kind="phone" />
      </Boat>
      <g transform="translate(225 184)">
        <Splash id="splash" />
        {f.bang("PLOP!", 14.2, 16)}
      </g>
      <g transform="translate(452 198)">
        {f.bang("RING!", 0.4, 1.3)}
        {f.bang("RING!", 1.5, 2.6, -3)}
      </g>
      <g transform="translate(400 204)">{f.zzz(0, 21.4)}</g>
      <Actor id="rook" who="rook">
        {f.say("Uh-oh!", 3, 4.4)}
        {f.say("Gotta go!", 4.4, 5.8)}
      </Actor>
      <Actor id="h1" who="hero" hero={c.first}>
        {f.say("Rook...?", 23, 25.2)}
        {f.gloom(25.6, AFTER)}
        {f.tears(26.2, AFTER)}
      </Actor>
    </A>
  );
  return film("Rook sails away in a rush and the phone falls in the lake", 28, f.tracks, [
    { from: 0, to: 5.8, text: "Early next morning..." },
    { from: 6, to: 13, text: "Rook packs up in a rush." },
    { from: 13.4, to: 16.4, text: "Splash! The phone sinks." },
    { from: 16.6, to: 19.5, text: "Rook doesn't notice." },
    { from: 21.4, to: 28, text: "Left behind." },
  ], scene);
}

/** Across the island and up the rocks; from the top, water everywhere. */
function explore(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 410, 203, 2], [3.5, 445, 206, 1.8], [6.5, 490, 196, 1.6], [10, 510, 160, 1.8], [12.5, 518, 124, 2], [16.5, 518, 124, 2], [19.5, 440, 180, 0.42], [21, 440, 180, 0.42], [23, 518, 124, 2.1], [26, 518, 124, 2.1]));
  f.set("h1", path([0, 404, 213], [3.5, 440, 222], [6, 488, 214], [8, 500, 196], [9.6, 506, 172], [11, 514, 152], [12.4, 521, 129]));
  f.set("h1.pose", facing([0, 1], [13, -1], [14, 1], [15, -1], [16, 1]), bob(0, 12.4));
  const scene = (
    <A id="cam" camera>
      <World time="day" tents={1} fire="out" />
      <Actor id="h1" who="hero" hero={c.first}>
        {f.say("Hello?", 13.2, 14.6)}
        {f.say("Anybody?", 14.8, 16.4)}
        {f.say("How do I get home?", 23.2, AFTER)}
      </Actor>
    </A>
  );
  return film("Exploring the island: water on every side", 26, f.tracks, [
    { from: 0, to: 6, text: "Through the pines..." },
    { from: 6.2, to: 12.4, text: "...and up the rocks." },
    { from: 16.6, to: 22.8, text: "Water on every side." },
    { from: 23, to: 26, text: "It really is an island." },
  ], scene);
}

/** Stepping on something sharp. */
function sharp(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 360, 240, 2.2], [3.4, 378, 243, 2.8], [11, 380, 243, 2.8], [14, 396, 246, 2.4]));
  f.set("h1", path([0, 352, 250], [3.4, 380, 254], [11, 380, 254], [14, 402, 258]));
  f.set("h1.pose", facing([0, 1]), bob(0, 3.4), [
    { t: 3.4, y: 0 },
    { t: 3.7, y: -4 },
    { t: 4, y: 0 },
    { t: 4.3, y: -3 },
    { t: 4.6, y: 0 },
  ], limp(11, 14));
  f.set("h1.sock", appear(10.2));
  const scene = (
    <A id="cam" camera>
      <World time="day" tents={1} fire="out" />
      <ShellPic x={383} y={255} />
      <Actor id="h1" who="hero" hero={c.first} holding={<Sock id="h1.sock" />}>
        {f.bang("OUCH!", 3.5, 5.8)}
        {f.tears(6, 11)}
        {f.say("Ow, ow, ow...", 6.6, 9.4)}
        {f.say("That'll do.", 11, 13.6)}
      </Actor>
    </A>
  );
  return film("Stepping on something sharp in the sand", 14, f.tracks, [
    { from: 0, to: 3.4, text: "Along the sandy shore..." },
    { from: 3.6, to: 10, text: "Something sharp in the sand!" },
    { from: 10.2, to: 14, text: "A sock makes a bandage." },
  ], scene);
}

/** Too close to the nest: chased by the goose. */
function chased(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 418, 248, 2.2], [3.8, 444, 247, 2.4], [5, 430, 245, 1.6], [11, 345, 232, 1.6], [12.4, 334, 226, 2.6], [16, 340, 226, 2.4]));
  f.set("h1", path([0, 408, 257], [3, 436, 259], [4.2, 436, 259], [7.5, 385, 254], [11, 330, 236]));
  f.set("h1.pose", facing([0, 1], [4, -1], [12.5, 1]), bob(0, 3), bob(4.2, 11, 0.12));
  f.set("goose", show(3.3, AFTER), path([3.3, 458, 262], [3.8, 452, 255], [4.8, 452, 255], [8, 392, 255], [11.4, 345, 244], [12.6, 345, 244], [16, 440, 257]));
  f.set("goose.pose", facing([3.3, -1], [12.6, 1]), [{ t: 0, s: 1.4 }]);
  const scene = (
    <A id="cam" camera>
      <World time="day" tents={1} fire="out" />
      <Actor id="h1" who="hero" hero={c.first} holding={<Sock id="h1.sock" />}>
        {f.bang("Eek!", 4.2, 5.6)}
        {f.say("Phew!", 12.6, 15.6)}
      </Actor>
      <Actor id="goose" who="goose">
        {f.bang("HISS!", 3.8, 5.4, -4)}
        {f.bang("HONK!", 7, 9, -4)}
      </Actor>
    </A>
  );
  return film("Chased by an enormous goose", 16, f.tracks, [
    { from: 0, to: 3.4, text: "Near the reeds..." },
    { from: 3.6, to: 11, text: "An enormous goose!" },
    { from: 12.4, to: 16, text: "Phew. Safe, just about." },
  ], scene);
}

/** A bite, a bend, and the pole snaps. */
function pole(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 400, 204, 2.2], [4, 318, 206, 2.6], [9.4, 316, 206, 3], [16, 316, 207, 2.6]));
  f.set("h1", path([0, 404, 214], [4, 313, 218]));
  f.set("h1.pose", facing([0, -1]), limp(0, 4));
  f.set("h1.rod", show(4.4, 9.6), [
    { t: 6.5, r: 0 },
    { t: 7, r: 12 },
    { t: 7.4, r: 4 },
    { t: 7.8, r: 16 },
    { t: 8.4, r: 8 },
    { t: 9, r: 20 },
    { t: 9.6, r: 24 },
  ]);
  f.set("h1.broken", appear(9.6, 0.05));
  f.set("h1.tip", show(9.6, 11.4, 0.05), path([9.6, 0, 0], [10.6, 5, 11]));
  f.set("fish", show(9.8, 11.4), path([9.8, 300, 222], [10.6, 292, 213], [11.4, 286, 224]));
  const tip = (
    <A id="h1.tip">
      <line x1={5} y1={-7.5} x2={11} y2={-12} stroke="#8a5a2b" strokeWidth={0.8} />
    </A>
  );
  const scene = (
    <A id="cam" camera>
      <World time="afternoon" tents={1} fire="out" />
      <Thing id="fish" kind="fish" />
      <Actor
        id="h1"
        who="hero"
        hero={c.first}
        holding={
          <>
            <Sock id="h1.sock" />
            <Rod id="h1.rod" />
            <Rod id="h1.broken" broken />
            {tip}
          </>
        }
      >
        {f.bang("TUG!", 6.6, 8)}
        {f.bang("CRACK!", 9.6, 11.6)}
        {f.gloom(11.8, AFTER)}
        {f.tears(12.2, AFTER)}
        {f.say("Not my day...", 12.8, 15.8)}
      </Actor>
    </A>
  );
  return film("The fishing pole snaps in two", 16, f.tracks, [
    { from: 0, to: 4, text: "Starving. Time to fish." },
    { from: 4.4, to: 9.4, text: "Something bites. A big one!" },
    { from: 9.6, to: 16, text: "CRACK! The pole snaps." },
  ], scene);
}

/** Alone by the embers under the stars, thinking of home, falling asleep. */
function night(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 430, 130, 0.38], [5, 430, 150, 0.42], [9, 413, 207, 2.6], [12.4, 413, 207, 2.6], [13.4, 420, 202, 2], [17.5, 420, 202, 2], [18.5, 413, 207, 2.6], [19.5, 413, 207, 2.6], [24, 415, 203, 1.9]));
  f.set("h1", at(411, 217));
  f.set("h1.pose", facing([0, 1]), lie(20, true));
  f.set("shoot", show(3.4, 4.4, 0.1), path([3.4, 560, 40], [4.4, 500, 70]));
  const scene = (
    <A id="cam" camera>
      <World time="night" tents={1} fire="embers" />
      <BrokenPole x={378} y={222} />
      <Glow id="glow" x={SPOT.fire.x} y={SPOT.fire.y} />
      <ShootingStar id="shoot" />
      <Actor id="h1" who="hero" hero={c.first} holding={<Sock id="h1.sock" />}>
        {f.bang("grumble...", 8.6, 10.6)}
        {f.gloom(10.6, 20)}
        {f.tears(11, 20)}
        {f.home(13, 17.5)}
        {f.say("I want to go home.", 17.6, 20)}
        {f.zzz(21.4, AFTER)}
      </Actor>
    </A>
  );
  return film("Alone by the embers at night, thinking of home", 24, f.tracks, [
    { from: 0, to: 7, text: "Night on the island." },
    { from: 8.6, to: 20, text: "Sore, hungry and alone." },
    { from: 20.4, to: 24, text: "Asleep by the embers." },
  ], scene);
}

/** Out on the lake at dawn with Gran, fishing, then heading for the island. */
function dawn(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 700, 150, 0.42], [7, 652, 186, 2.4], [13.8, 652, 186, 2.4], [16, 610, 190, 1.2], [19.2, 590, 196, 2.2], [24, 590, 196, 2.2]));
  f.set("sun", path([0, 0, 26], [18, 0, 0]));
  f.set("dark", fade([0, 0.45], [9, 0]));
  f.set("gboat", path([0, 760, 190], [8, 648, 198], [14, 648, 198], [19, 581, 207]));
  f.set("gboat.rod", show(0, 9.4));
  f.set("gboat.fish", show(9, AFTER), path([9, 20, 4], [9.6, 13, -6]));
  const scene = (
    <A id="cam" camera>
      <World time="dawn" tents={1} fire="embers" />
      <Boat id="gboat" kind="gran">
        <Seat id="gboat.gran" x={-12} who="gran">
          {f.say("Let's cook it ashore!", 13.4, 15.8, { dx: 12 })}
        </Seat>
        <Seat id="gboat.h2" x={9} who="hero" hero={c.second}>
          <g transform="scale(0.85)">
            <Rod id="gboat.rod" />
          </g>
          {f.say("Got one!", 9.6, 12)}
          {f.say("Hooray!", 19.6, 22)}
        </Seat>
        <Thing id="gboat.fish" kind="fish" />
      </Boat>
      <Wash id="dark" color="#0a1030" />
    </A>
  );
  return film("Out fishing with Gran at dawn", 24, f.tracks, [
    { from: 0, to: 7, text: "Meanwhile, out at dawn..." },
    { from: 7.2, to: 13, text: "Fishing with Gran." },
    { from: 15.6, to: 24, text: "To the island's beach." },
  ], scene);
}

/** On the beach: smoke among the pines, but no other boat. */
function smoke(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 556, 202, 2.4], [4.5, 556, 202, 2.4], [7.5, 490, 190, 1.1], [10, 430, 196, 1.8], [11.5, 430, 196, 1.8], [13.8, 556, 202, 2.4], [16, 556, 202, 2.4]));
  f.set("gboat", at(581, 207));
  f.set("gran", at(548, 214));
  f.set("gran.pose", facing([0, -1]));
  f.set("h2", path([0, 574, 204], [1.5, 564, 207]));
  f.set("h2.pose", facing([0, -1]), [
    { t: 0, y: 0 },
    { t: 0.6, y: -4 },
    { t: 1.2, y: 0 },
  ]);
  f.set("smoke", appear(2.5, 1.5));
  const scene = (
    <A id="cam" camera>
      <World time="morning" tents={1} fire="embers" />
      <SmokeColumn id="smoke" x={SPOT.fire.x} y={SPOT.fire.y - 6} />
      <Boat id="gboat" kind="gran" />
      <Actor id="gran" who="gran">
        {f.say("No boat...?", 14, AFTER, { dx: -10 })}
      </Actor>
      <Actor id="h2" who="hero" hero={c.second}>
        {f.say("Smoke!", 3.6, 5.8)}
      </Actor>
    </A>
  );
  return film("Smoke rising from the island's pines", 16, f.tracks, [
    { from: 0, to: 3.4, text: "Gran lands on the beach." },
    { from: 3.6, to: 12, text: "Smoke, up in the pines!" },
    { from: 13.6, to: 16, text: "But no other boat..." },
  ], scene);
}

/** Up the path: a tiny camp, and someone asleep by the ashes. */
function camper(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 505, 205, 1.6], [6, 440, 206, 2.2], [10, 428, 206, 2.8], [16, 430, 206, 2.6]));
  f.set("h1", at(411, 217));
  f.set("h1.pose", lying);
  f.set("h2", path([0, 528, 216], [6, 446, 217]));
  f.set("h2.pose", facing([0, -1]), bob(0, 6));
  const scene = (
    <A id="cam" camera>
      <World time="morning" tents={1} fire="out" />
      <BrokenPole x={426} y={225} />
      <Actor id="h1" who="hero" hero={c.first} holding={<Sock id="h1.sock" />}>
        {f.zzz(0, AFTER)}
      </Actor>
      <Actor id="h2" who="hero" hero={c.second}>
        {f.bang("!", 6.4, 7.8)}
        {f.say("Hello...?", 8.6, 11)}
        {f.say("Poor thing...", 12, AFTER)}
      </Actor>
    </A>
  );
  return film("A sleeping camper by a dead fire", 16, f.tracks, [
    { from: 0, to: 5.8, text: "At the top: a tiny camp." },
    { from: 6.2, to: 16, text: "Someone asleep by the ashes." },
  ], scene);
}

/** Breakfast with a new friend, down to Gran's boat, and all the way home. */
function breakfast(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, 424, 207, 2.6], [13.6, 424, 207, 2.6], [15, 440, 205, 1.6], [19.5, 560, 198, 1.6], [20.4, 578, 196, 2.6], [23.8, 578, 196, 2.6], [26, 560, 160, 0.6], [28.4, 380, 150, 0.28], [30.4, 220, 145, 0.5], [32, 190, 129, 1.6]));
  f.set("h1", show(0, 20.4), path([0, 411, 217], [15, 411, 217], [19.5, 556, 205]));
  f.set("h1.pose", facing([0, 1]), lying, lie(2.6, false, 0.6), limp(15, 19.5));
  f.set("h2", show(0, 20.6), path([0, 437, 217], [15.2, 437, 217], [19.7, 559, 213]));
  f.set("h2.pose", facing([0, -1], [15.2, 1]), bob(15.2, 19.7));
  f.set("gran", show(0, 20.2), path([0, 455, 212], [14.8, 455, 212], [19.3, 554, 199]));
  f.set("gran.pose", facing([0, -1], [14.8, 1]), bob(14.8, 19.3));
  f.set("stick", vanish(6.8));
  f.set("fish", show(6.8, 11.5), path([6.8, 427, 209], [8, 417, 211]));
  f.set("gboat", path([0, 581, 207], [23.6, 581, 207], [25, 586, 170], [26.2, 560, 123], [29.6, 300, 119], [32, 196, 140]));
  f.set("gboat.gran", appear(20.2));
  f.set("gboat.h1", appear(20.4));
  f.set("gboat.h2", appear(20.6));
  const scene = (
    <A id="cam" camera>
      <World time="morning" tents={1} fire="lit" />
      <BrokenPole x={378} y={222} />
      <Cooking id="stick" x={SPOT.fire.x} y={SPOT.fire.y} />
      <Boat id="gboat" kind="gran">
        <Seat id="gboat.gran" x={-13} who="gran" />
        <Seat id="gboat.h1" x={-3} who="hero" hero={c.first}>
          {f.say("Friends?", 20.8, 21.9)}
        </Seat>
        <Seat id="gboat.h2" x={8} who="hero" hero={c.second}>
          {f.say("Friends!", 22, 23.4)}
        </Seat>
      </Boat>
      <Actor id="gran" who="gran" />
      <Actor id="h1" who="hero" hero={c.first} holding={<Sock id="h1.sock" />}>
        {f.say("Huh...?", 3.4, 5.2)}
        {f.say("Thank you!", 9, 11.2)}
      </Actor>
      <Actor id="h2" who="hero" hero={c.second}>
        {f.say("You look hungry!", 5.4, 8)}
        {f.say("Come sail with us!", 13, 15.2)}
      </Actor>
      <Thing id="fish" kind="fish" />
      <g transform="translate(424 217)">{f.heart(11.4, 13.6)}</g>
    </A>
  );
  return film("Breakfast with a new friend, then sailing home together", 32, f.tracks, [
    { from: 0, to: 5.2, text: "Someone's cooking..." },
    { from: 5.4, to: 13.6, text: "A fish from a new friend." },
    { from: 15, to: 23.8, text: "Down to Gran's boat..." },
    { from: 24, to: 32, text: "...and home, together." },
  ], scene);
}

/** Back in town, running into Rook. */
function rook(c: Cast): Film {
  const f = cut();
  f.set("cam", shot([0, -40, 111, 1.6], [5, 10, 111, 2.4], [16, 12, 111, 2.6]));
  f.set("h1", path([0, -62, 123], [5, 8, 123]));
  f.set("h1.pose", bob(0, 5));
  f.set("h2", path([0, -76, 123], [5, -6, 123]));
  f.set("h2.pose", bob(0, 5));
  f.set("rook", path([0, 110, 123], [1.5, 110, 123], [5.4, 26, 123]));
  f.set("rook.pose", facing([0, -1]), bob(1.5, 5.4));
  f.set("rook.blush", appear(6.6, 0.6));
  const blush = (
    <A id="rook.blush">
      <rect x={-4.6} y={-6.6} width={1.8} height={1.2} fill="#ff7a8a" />
      <rect x={2.8} y={-6.6} width={1.8} height={1.2} fill="#ff7a8a" />
    </A>
  );
  const scene = (
    <A id="cam" camera>
      <World time="day" tents={1} fire="out" />
      <Actor id="h2" who="hero" hero={c.second} />
      <Actor id="h1" who="hero" hero={c.first}>
        {f.bang("!", 5.5, 6.8)}
        {f.say("Hmm...", 13.4, AFTER)}
      </Actor>
      <Actor id="rook" who="rook" holding={blush}>
        {f.say("Oops, sorry.", 7.2, 10)}
        {f.say("Little emergency...", 10.4, 13)}
      </Actor>
    </A>
  );
  return film("Back home, running into Rook", 16, f.tracks, [
    { from: 0, to: 5.2, text: "Back home, the next day..." },
    { from: 5.6, to: 16, text: "...it's Rook!" },
  ], scene);
}

export const FILMS: Record<string, (cast: Cast) => Film> = { camp, alone, explore, sharp, chased, pole, night, dawn, smoke, camper, breakfast, rook };
