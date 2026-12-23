#!/usr/bin/env node
/**
 * Preset event pictures: party and get-together photos from pxhere.com, where
 * every photo is released under Creative Commons CC0 (no copyright, free to
 * use, no credit needed; we keep the source pages anyway).
 *
 * The photos were picked by eye from pxhere searches (PICKS below). For each
 * it reads the photo's page (checking it says CC0), downloads the 1200 px
 * version, crops it to 3:2 and writes public/event-presets/<id>.webp (960 × 640) and
 * public/event-presets/thumbs/<id>.webp (240 × 160), then writes the list to
 * src/lib/event-presets.ts.
 *
 *   node scripts/event-presets.mjs
 *
 * It waits a second between requests and sends a plain client name.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const UA = "wheet-event-pictures/1.0";
const OUT = "public/event-presets";
// [id, label, group, pxhere photo id]: picked by eye from pxhere searches.
const PICKS = [
  ["confetti", "Confetti", "Party", 685594],
  ["balloons", "Balloons", "Party", 783382],
  ["birthday", "Birthday candles", "Party", 1098658],
  ["cupcakes", "Cupcakes", "Party", 893389],
  ["fireworks", "Fireworks", "Party", 1166826],
  ["fireworks-night", "Fireworks at night", "Party", 107202],
  ["sparkler", "Sparkler", "Party", 1081678],
  ["champagne", "Champagne", "Party", 592965],
  ["carnival", "Carnival", "Party", 830873],
  ["glitter", "Glitter", "Party", 1153069],
  ["light-ring", "Light ring", "Party", 725512],
  ["balloon-walk", "Balloon walk", "Party", 1097895],
  ["pool-balloons", "Pool party", "Party", 398900],
  ["lanterns", "Lanterns", "Party", 675572],
  ["lantern-market", "Lantern market", "Party", 717427],
  ["bokeh", "City lights", "Party", 971398],
  ["dinner", "Dinner", "Food & drink", 4389],
  ["feast", "Feast", "Food & drink", 492260],
  ["pizza", "Pizza night", "Food & drink", 818657],
  ["tacos", "Tacos", "Food & drink", 1099912],
  ["taco-plate", "Taco plate", "Food & drink", 1111303],
  ["sushi", "Sushi", "Food & drink", 1099078],
  ["sushi-rolls", "Sushi rolls", "Food & drink", 1099082],
  ["barbecue", "Barbecue", "Food & drink", 610407],
  ["brunch", "Brunch", "Food & drink", 1193806],
  ["cake", "Cake", "Food & drink", 785280],
  ["strawberries", "Strawberries", "Food & drink", 1167141],
  ["coffee", "Coffee", "Food & drink", 847370],
  ["cafe", "Café", "Food & drink", 99054],
  ["cocktails", "Cocktails", "Food & drink", 1138136],
  ["wine-cheese", "Wine & cheese", "Food & drink", 1362674],
  ["tea", "Cozy tea", "Food & drink", 3204],
  ["garden-table", "Garden party", "Food & drink", 1075673],
  ["concert", "Concert", "Music & games", 868620],
  ["light-show", "Light show", "Music & games", 970908],
  ["dance-party", "Dance party", "Music & games", 655306],
  ["dj", "DJ", "Music & games", 145322],
  ["vinyl", "Vinyl", "Music & games", 41],
  ["karaoke", "Karaoke", "Music & games", 595225],
  ["guitar", "Guitar", "Music & games", 793620],
  ["game-night", "Game night", "Music & games", 791923],
  ["chess", "Chess", "Music & games", 1341084],
  ["darts", "Darts", "Music & games", 1130888],
  ["bowling", "Bowling", "Music & games", 763121],
  ["movie-night", "Movie night", "Music & games", 669137],
  ["basketball", "Basketball", "Music & games", 813224],
  ["game-day", "Game day", "Music & games", 100657],
  ["beach", "Beach sunset", "Outdoors", 1679886],
  ["seashells", "Seashells", "Outdoors", 1412313],
  ["pool", "Pool", "Outdoors", 1130496],
  ["pool-day", "Pool day", "Outdoors", 893394],
  ["summer-jump", "Summer jump", "Outdoors", 267],
  ["picnic", "Picnic at sunset", "Outdoors", 503545],
  ["campfire", "Campfire", "Outdoors", 99185],
  ["camping", "Camping", "Outdoors", 1071666],
  ["stargazing", "Stargazing", "Outdoors", 113640],
  ["northern-lights", "Northern lights", "Outdoors", 1050356],
  ["hiking", "Hiking", "Outdoors", 119],
  ["adventure", "Adventure", "Outdoors", 7609],
  ["above-clouds", "Above the clouds", "Outdoors", 6169],
  ["hot-air-balloons", "Hot air balloons", "Outdoors", 1281060],
  ["road-trip", "Road trip", "Outdoors", 839463],
  ["flowers", "Flowers", "Outdoors", 1418295],
  ["night-out", "Night out", "Outdoors", 1126218],
  ["skyline", "Skyline", "Outdoors", 957570],
  ["halloween", "Halloween", "Seasons", 791236],
  ["holidays", "Holidays", "Seasons", 1260560],
  ["winter", "Winter", "Seasons", 1341128],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, binary = false) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) return binary ? Buffer.from(await res.arrayBuffer()) : await res.text();
    await sleep(2000 * (attempt + 1));
  }
  throw new Error(`Could not fetch ${url}`);
}

mkdirSync(`${OUT}/thumbs`, { recursive: true });
const presets = [];
for (const [id, label, group, photoId] of PICKS) {
  const page = await get(`https://pxhere.com/en/photo/${photoId}`);
  await sleep(1000);
  if (!/Creative Commons CC0/.test(page)) throw new Error(`${photoId}: the page does not say CC0`);
  const base = page.match(/https:\/\/c\.pxhere\.com\/(?:photos|images)\/[^"!?\s]+(?=!d)/)?.[0];
  if (!base) throw new Error(`${photoId}: no picture found`);
  const image = await get(`${base}!d`, true);
  await sleep(1000);
  await sharp(image).resize(960, 640, { fit: "cover", position: "attention" }).webp({ quality: 68 }).toFile(`${OUT}/${id}.webp`);
  await sharp(image).resize(240, 160, { fit: "cover", position: "attention" }).webp({ quality: 60 }).toFile(`${OUT}/thumbs/${id}.webp`);
  presets.push({ id, label, group, source: `https://pxhere.com/en/photo/${photoId}` });
  console.log(`${id}  ${base.split("/").pop()}`);
}

const ts = `/**
 * Preset event pictures (made by scripts/event-presets.mjs): party and
 * get-together photos from pxhere.com, each released under Creative Commons
 * CC0 (no copyright; free to use without credit; the source pages are kept
 * here anyway). Files in public/event-presets (960 × 640) and
 * public/event-presets/thumbs (240 × 160), WebP.
 */
export interface EventPreset {
  id: string;
  label: string;
  group: string;
  /** Its page on pxhere. */
  source: string;
}

export const EVENT_PRESETS: readonly EventPreset[] = ${JSON.stringify(presets, null, 2)};
`;
writeFileSync("src/lib/event-presets.ts", ts);
console.log(`${presets.length} pictures.`);
