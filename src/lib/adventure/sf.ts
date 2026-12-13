/**
 * The village's land is San Francisco: the city laid out on a 15 × 15 map,
 * each square about half a mile across (so the 12 × 13 squares of land are
 * the city's seven miles by seven), north to the top right. The Pacific is
 * on the west, the Bay on the north and east, with the Golden Gate Bridge,
 * the Bay Bridge, Alcatraz and Treasure Island; the Presidio, Lands End,
 * Golden Gate Park (its windmill and Stow Lake), Lake Merced and the city's
 * hills, Twin Peaks, Mount Sutro, Mount Davidson, Telegraph Hill, Russian
 * Hill, Nob Hill, Bernal Heights, Potrero Hill and Bayview Hill, stand
 * where they really are, and can't be built on.
 *
 * The village starts in the Mission, by Mission Dolores (where the city
 * began in 1776), and grows outwards a ring at a time: the plots nearest
 * the middle, fields round the edge (VILLAGE_CELLS). Land the town never
 * reaches stays as the sand dunes the western city was before it was built
 * on (the "Outside Lands").
 */

export const SF_ROWS = 15;
export const SF_COLS = 15;

/**
 * The map, a row a line from the north (top right on screen) and a column a
 * character from the west: "." is land for the village (or dunes), the rest
 * are places (PLACES).
 */
const MAP = [
  "~~~g~~~==A=====",
  "~~~g~~~========",
  "~~EPPPP....h===",
  "~EEPPPP..r...=T",
  "~.........n..yY",
  "~............==",
  "~WGKGGGGQ....==",
  "~.....u......==",
  "~......t.D.p.==",
  "~............==",
  "~..F.d.F.b...==",
  "~.MM..........=",
  "~.MM.....FF.v.=",
  "~........F...==",
  "~.............=",
] as const;

export type PlaceKind =
  | "ocean"
  | "bay"
  | "lake"
  | "goldenGate"
  | "bayBridge"
  | "alcatraz"
  | "treasureIsland"
  | "yerbaBuena"
  | "presidio"
  | "landsEnd"
  | "windmill"
  | "parkLawn"
  | "stowLake"
  | "woods"
  | "alamoSquare"
  | "doloresPark"
  | "twinPeaks"
  | "mountSutro"
  | "mountDavidson"
  | "bernal"
  | "potrero"
  | "telegraph"
  | "nobHill"
  | "russianHill"
  | "bayview"
  | "dunes";

export interface Place {
  kind: PlaceKind;
  name: string;
  emoji: string;
  /** A line about it, for when it's tapped. */
  blurb: string;
  /** Water (boats, waves; the gaps between squares are water too). */
  water?: boolean;
  /** A hill: how high it stands in the picture (height units). */
  hill?: number;
}

const EMOJI: Record<PlaceKind, string> = { ocean: "🌊", bay: "⛵", lake: "🛶", goldenGate: "🌉", bayBridge: "🌉", alcatraz: "🏝️", treasureIsland: "🏝️", yerbaBuena: "🏝️", presidio: "🌲", landsEnd: "🌊", windmill: "🌷", parkLawn: "🌳", stowLake: "🛶", woods: "🌲", alamoSquare: "🏘️", doloresPark: "🌴", twinPeaks: "⛰️", mountSutro: "📡", mountDavidson: "⛰️", bernal: "⛰️", potrero: "🏘️", telegraph: "🗼", nobHill: "🚋", russianHill: "🌸", bayview: "🌲", dunes: "🏜️" };
const P = (kind: PlaceKind, name: string, blurb: string, extra: Partial<Place> = {}): Place => ({ kind, name, emoji: EMOJI[kind], blurb, ...extra });

const BY_CHAR: Record<string, Place> = {
  "~": P("ocean", "The Pacific Ocean", "Ocean Beach runs four miles down the city's west side; the water is cold all year.", { water: true }),
  "=": P("bay", "San Francisco Bay", "Ferries, sailboats and sea lions; the fog pours in through the Golden Gate on summer afternoons.", { water: true }),
  g: P("goldenGate", "The Golden Gate Bridge", "Opened in 1937, painted International Orange, and for 27 years the longest suspension bridge in the world.", { water: true }),
  y: P("bayBridge", "The Bay Bridge", "Two bridges in one, joined by a tunnel through Yerba Buena Island, carrying traffic to Oakland since 1936.", { water: true }),
  A: P("alcatraz", "Alcatraz", "A rocky island with the West Coast's first lighthouse (1854) and a famous old prison, closed in 1963.", { water: true }),
  T: P("treasureIsland", "Treasure Island", "Built from Bay mud for the 1939 World's Fair, then a Navy base.", { water: true }),
  Y: P("yerbaBuena", "Yerba Buena Island", "A real island in the middle of the Bay Bridge; the city's first name was Yerba Buena.", { water: true }),
  P: P("presidio", "The Presidio", "A Spanish fort from 1776, then an army post for two centuries, now a park of cypress and eucalyptus woods."),
  E: P("landsEnd", "Lands End", "Wild cliffs at the city's north-west corner, with a coastal trail and the ruins of the Sutro Baths."),
  W: P("windmill", "Golden Gate Park: the Dutch Windmill", "Built in 1903 to pump water for the park, which was planted on sand dunes; tulips grow round it."),
  G: P("parkLawn", "Golden Gate Park", "Three miles of meadows, woods and lakes, a fifth bigger than New York's Central Park."),
  K: P("stowLake", "Golden Gate Park: Stow Lake", "A lake round Strawberry Hill, with rowing boats and a waterfall."),
  F: P("woods", "Woods", "McLaren Park, Stern Grove and Glen Canyon: the city's wilder woods and canyons."),
  Q: P("alamoSquare", "Alamo Square", "A hilltop park facing a row of Victorian houses painted bright colours, the Painted Ladies."),
  D: P("doloresPark", "Dolores Park", "A sloping, sunny park by Mission Dolores, the city's oldest building (1791)."),
  t: P("twinPeaks", "Twin Peaks", "Two grassy hills, about 280 metres high, near the middle of the city, with views all round.", { hill: 70 }),
  u: P("mountSutro", "Mount Sutro", "A hill in a cloud forest of eucalyptus, beside the red and white Sutro Tower that sends out TV and radio.", { hill: 60 }),
  d: P("mountDavidson", "Mount Davidson", "The city's highest point, 282 metres, under a forest of eucalyptus.", { hill: 62 }),
  b: P("bernal", "Bernal Heights", "A bald, grassy hilltop with a park on top, loved by dogs and kite-flyers.", { hill: 44 }),
  p: P("potrero", "Potrero Hill", "A sunny hill of houses with views of the Bay and downtown.", { hill: 36 }),
  h: P("telegraph", "Telegraph Hill", "Named for a signal station that told the city which ships were coming in; Coit Tower stands on top.", { hill: 42 }),
  n: P("nobHill", "Nob Hill", "Where the railway barons built their mansions; the cable cars climb it still.", { hill: 38 }),
  r: P("russianHill", "Russian Hill", "Home of Lombard Street's crooked block, eight hairpin bends down the hill.", { hill: 40 }),
  v: P("bayview", "Bayview Hill", "A wooded hill above the Bay in the south-east of the city.", { hill: 40 }),
  M: P("lake", "Lake Merced", "A freshwater lake in the city's south-west corner, ringed with paths and a golf course.", { water: true }),
};

/** The dunes, where the village never grows. */
export const DUNES: Place = P("dunes", "Sand dunes", "Before the city spread west, this was all dunes: the Outside Lands.");

/** Is a map square land for the village (or dunes)? */
const isLand = (r: number, c: number) => MAP[r]?.[c] === ".";

/** What stands on a map square: a place, or null for village land (or dunes, see placeAt). */
export function landmarkAt(r: number, c: number): Place | null {
  const ch = MAP[r]?.[c];
  if (ch === undefined) {
    // Off the map: the ocean to the west, the Bay to the north and east, more land (dunes) to the south.
    if (c < 0 || (r < 0 && c < 7)) return BY_CHAR["~"];
    if (r < 0 || c >= SF_COLS) return BY_CHAR["="];
    return DUNES;
  }
  return ch === "." ? null : BY_CHAR[ch];
}

// --- Where the village grows ---------------------------------------------------------------------

/** The middle of the hamlet: the Mission, by Mission Dolores. */
export const MISSION: [number, number] = [8, 10];

/** How many plots and fields each stage adds: the hamlet, then growing into a village, then a town. */
export const STAGE_SIZES: { plots: number; fields: number }[] = [
  { plots: 16, fields: 20 },
  { plots: 12, fields: 12 },
  { plots: 24, fields: 16 },
];

const dist = ([r, c]: [number, number]) => Math.hypot(r - MISSION[0], c - MISSION[1]);
/** Round the middle, clockwise from the north (top right on screen), so fields next in the list sit side by side. */
const angle = ([r, c]: [number, number]) => (Math.atan2(c - MISSION[1], -(r - MISSION[0])) + 2 * Math.PI) % (2 * Math.PI);

/**
 * The village's land, stage by stage: the land squares nearest the Mission
 * first. In each stage's ring the nearer squares are plots and the further
 * ones fields; fields are numbered round the ring.
 */
export const VILLAGE_CELLS: { plots: [number, number][]; fields: [number, number][] }[] = (() => {
  const land: [number, number][] = [];
  for (let r = 0; r < SF_ROWS; r++) for (let c = 0; c < SF_COLS; c++) if (isLand(r, c)) land.push([r, c]);
  land.sort((a, b) => dist(a) - dist(b) || a[0] - b[0] || a[1] - b[1]);
  const out: { plots: [number, number][]; fields: [number, number][] }[] = [];
  let at = 0;
  for (const size of STAGE_SIZES) {
    const ring = land.slice(at, at + size.plots + size.fields);
    at += ring.length;
    out.push({ plots: ring.slice(0, size.plots), fields: ring.slice(size.plots).sort((a, b) => angle(a) - angle(b)) });
  }
  return out;
})();

/** What stands on a map square that isn't the village's: a landmark, or dunes on land the village never reaches. */
export function placeAt(r: number, c: number): Place {
  return landmarkAt(r, c) ?? DUNES;
}
