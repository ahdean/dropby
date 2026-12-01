/**
 * The Long Road: a history training game. Lead a party on a real journey
 * from the past: wagons west to Oregon in 1848, a merchant caravan along the
 * Silk Road in 1271, or a Polynesian voyaging canoe from Tahiti to Hawaiʻi
 * around the year 1000. Each turn: travel on (steadily or hard), rest, or
 * find food. Supplies run down, events need decisions, and every landmark
 * has a piece of history to learn. Reach the end with your party well.
 *
 * This file is the game without drawing (components/adventure/TrailGame).
 */

export type JourneyId = "oregon" | "silk" | "voyage";

/** What a choice (or a stretch of luck) does. */
export interface Effect {
  days?: number;
  food?: number;
  water?: number;
  money?: number;
  health?: number;
  distance?: number;
}

export interface TrailChoice {
  label: string;
  effect: Effect;
  result: string;
  /** A gamble: this chance of the good outcome instead. */
  luck?: { chance: number; effect: Effect; result: string };
}

export interface TrailEvent {
  id: string;
  text: string;
  choices: TrailChoice[];
}

export interface Landmark {
  at: number;
  name: string;
  /** Where it is in the world: latitude and longitude (degrees). */
  lat: number;
  lon: number;
  fact: string;
  /** Somewhere to buy food (and water) with money. */
  trade?: boolean;
}

export interface Journey {
  id: JourneyId;
  name: string;
  emoji: string;
  year: string;
  route: string;
  blurb: string;
  unit: "miles" | "km";
  total: number;
  /** How far a day goes, steady and pushing hard. */
  perDay: [number, number];
  party: string;
  /** Water to carry (on the land, wagons find rivers). */
  water: boolean;
  start: { food: number; water: number; money: number };
  /** Finding food: what it's called, and what it brings (a range, for a day). */
  forage: { label: string; verb: string; min: number; max: number };
  /** What food costs at a trading place (money per day of food). */
  price: number;
  money: string;
  landmarks: Landmark[];
  events: TrailEvent[];
}

export const JOURNEYS: Record<JourneyId, Journey> = {
  oregon: {
    id: "oregon",
    name: "Wagons West",
    emoji: "🐂",
    year: "1848",
    route: "Independence, Missouri → the Willamette Valley, Oregon",
    blurb: "A covered wagon, four oxen and your family, on the trail to Oregon: about 2,000 miles of prairie, rivers, mountains and desert.",
    unit: "miles",
    total: 2000,
    perDay: [15, 20],
    party: "your family",
    water: false,
    start: { food: 110, water: 0, money: 90 },
    forage: { label: "Hunt", verb: "hunted", min: 0, max: 9 },
    price: 1,
    money: "dollars",
    landmarks: [
      { at: 0, name: "Independence, Missouri", lat: 39.09, lon: -94.42, fact: "The busiest starting town for the Oregon Trail. Families bought wagons, oxen, flour, bacon and coffee here, and left in spring so the grass would be green for the animals." },
      { at: 100, name: "The Kansas River", lat: 39.05, lon: -95.68, fact: "The first big river crossing. Wagons were ferried across, or floated with their beds sealed (caulked) like boats." },
      { at: 320, name: "Fort Kearny", lat: 40.64, lon: -99.0, fact: "Built in 1848 on the Platte River to protect travellers. For weeks the trail followed the wide, shallow Platte: “a mile wide and an inch deep”.", trade: true },
      { at: 560, name: "Chimney Rock", lat: 41.7, lon: -103.35, fact: "A tall spire of clay and sandstone, the most mentioned landmark in travellers' diaries. It could be seen for days before you reached it." },
      { at: 640, name: "Fort Laramie", lat: 42.2, lon: -104.56, fact: "A trading post where emigrants rested, mended wagons and traded. Lakota, Cheyenne and Arapaho people traded here too.", trade: true },
      { at: 830, name: "Independence Rock", lat: 42.49, lon: -107.13, fact: "Travellers hoped to reach it by the 4th of July to beat the mountain snows. Thousands carved or painted their names on it." },
      { at: 930, name: "South Pass", lat: 42.36, lon: -108.92, fact: "A wide, gentle saddle across the Rocky Mountains: the reason wagons could cross the continent at all." },
      { at: 1290, name: "Fort Hall", lat: 43.03, lon: -112.43, fact: "A Hudson's Bay Company post in what's now Idaho. Some wagons turned south here for California.", trade: true },
      { at: 1600, name: "The Blue Mountains", lat: 45.5, lon: -118.3, fact: "Steep, thickly forested mountains. Wagons were sometimes lowered down slopes with ropes tied round trees." },
      { at: 1790, name: "The Dalles", lat: 45.6, lon: -121.18, fact: "Here the trail met the Columbia River. Before the Barlow Road opened in 1846, wagons had to be rafted down the dangerous river." },
      { at: 2000, name: "The Willamette Valley", lat: 45.36, lon: -122.61, fact: "Rich farmland at the end of the trail. Over 300,000 people made the journey west between the 1840s and 1860s." },
    ],
    events: [
      {
        id: "river",
        text: "You reach a river, swollen with spring rain.",
        choices: [
          { label: "Ford it (wade the wagon across)", effect: { days: 1 }, result: "You make it across, wet but whole.", luck: { chance: 0.6, effect: { days: 1 }, result: "Across safely!" } },
          { label: "Caulk the wagon and float it", effect: { days: 2, food: -6 }, result: "It takes two days, and some flour gets soaked, but you're across." },
          { label: "Pay for the ferry (8 dollars)", effect: { days: 1, money: -8 }, result: "The ferryman takes you over safely." },
        ],
      },
      {
        id: "axle",
        text: "Crack! A wagon axle breaks on a rocky stretch.",
        choices: [
          { label: "Cut a new one from a tree (2 days)", effect: { days: 2 }, result: "Hard work, but the wagon rolls again." },
          { label: "Lighten the load and limp on", effect: { food: -15, distance: -10 }, result: "You leave a barrel of flour by the trail, like many before you." },
        ],
      },
      {
        id: "cholera",
        text: "Someone falls sick with a fever. Cholera spread along the trail from bad water.",
        choices: [
          { label: "Stop and rest (3 days)", effect: { days: 3, health: 10 }, result: "Rest and boiled water help. They pull through." },
          { label: "Press on", effect: { health: -20 }, result: "The sick ride in the jolting wagon. Everyone suffers." },
        ],
      },
      {
        id: "trade",
        text: "A party of Shoshone traders offers fresh salmon and roots.",
        choices: [
          { label: "Trade cloth and tools for food", effect: { food: 18, money: -5 }, result: "A good trade: dried salmon keeps well." },
          { label: "Politely move on", effect: {}, result: "You thank them and keep going." },
        ],
      },
      {
        id: "storm",
        text: "A hailstorm crashes over the prairie. The oxen pull at their yokes.",
        choices: [
          { label: "Circle the wagons and wait it out", effect: { days: 1 }, result: "The storm passes by morning." },
          { label: "Keep moving", effect: { health: -8, distance: 10 }, result: "Bruised and soaked, you gain a few miles." },
        ],
      },
      {
        id: "lost",
        text: "The trail splits. One way is a rumoured shortcut.",
        choices: [
          { label: "Stay on the main trail", effect: {}, result: "Slow and steady." },
          { label: "Try the shortcut", effect: {}, result: "", luck: { chance: 0.45, effect: { distance: 40 }, result: "It really was shorter! You gain 40 miles." } },
        ],
      },
      {
        id: "berries",
        text: "Wild chokecherries and currants grow along a creek.",
        choices: [
          { label: "Stop and pick (half a day)", effect: { days: 1, food: 8, health: 3 }, result: "Fresh fruit: good against scurvy." },
          { label: "Keep going", effect: {}, result: "No time for berries." },
        ],
      },
    ],
  },
  silk: {
    id: "silk",
    name: "The Silk Road",
    emoji: "🐫",
    year: "1271",
    route: "Venice → Khanbaliq (Beijing)",
    blurb: "A merchant caravan with camels and trade goods, along the old roads across Asia to the court of Kublai Khan: about 9,000 km.",
    unit: "km",
    total: 9000,
    perDay: [55, 70],
    party: "your caravan",
    water: true,
    start: { food: 100, water: 30, money: 120 },
    forage: { label: "Trade with locals", verb: "traded cloth and glass for food and water", min: 3, max: 8 },
    price: 1.5,
    money: "silver coins",
    landmarks: [
      { at: 0, name: "Venice", lat: 45.44, lon: 12.33, fact: "A rich trading city built on islands. Merchants like the Polo family traded glass, wool and silver for silk and spices from the East." },
      { at: 900, name: "Acre", lat: 32.93, lon: 35.08, fact: "A crusader port on the coast of the Holy Land, where caravans and ships met.", trade: true },
      { at: 1900, name: "Tabriz", lat: 38.08, lon: 46.29, fact: "A great market city in Persia, where silk, carpets and pearls changed hands.", trade: true },
      { at: 3100, name: "Merv", lat: 37.66, lon: 62.19, fact: "Once one of the biggest cities in the world, an oasis on the edge of the desert. Mongol armies had sacked it fifty years before." },
      { at: 3900, name: "Samarkand", lat: 39.65, lon: 66.96, fact: "A blue-domed city on the Silk Road, famous for its paper, made with a method learned from China.", trade: true },
      { at: 5000, name: "The Pamir Mountains", lat: 38.5, lon: 73.0, fact: "“The Roof of the World”. Marco Polo wrote that fires burned less hot up there: the thin air at high altitude." },
      { at: 5600, name: "Kashgar", lat: 39.47, lon: 75.99, fact: "An oasis city where the northern and southern routes around the great desert begin.", trade: true },
      { at: 6900, name: "The Taklamakan Desert", lat: 39.0, lon: 84.0, fact: "A vast sea of sand. Travellers told of strange voices in the dunes leading people astray (probably the sound of shifting sand)." },
      { at: 7600, name: "Dunhuang", lat: 40.14, lon: 94.66, fact: "An oasis town with the Mogao Caves: hundreds of caves full of Buddhist paintings and, later found, thousands of old manuscripts.", trade: true },
      { at: 9000, name: "Khanbaliq", lat: 39.9, lon: 116.4, fact: "The capital of Kublai Khan's empire (today's Beijing). Marco Polo said he served the Khan for seventeen years." },
    ],
    events: [
      {
        id: "sandstorm",
        text: "A wall of dust rolls toward the caravan: a sandstorm!",
        choices: [
          { label: "Couch the camels and shelter behind them", effect: { days: 1, water: -2 }, result: "The camels kneel, you cover your faces, and the storm passes." },
          { label: "Push on through", effect: { health: -12, water: -3 }, result: "Sand in your eyes and teeth, but a few more kilometres behind you." },
        ],
      },
      {
        id: "bandits",
        text: "Riders on the ridge: bandits demand a toll.",
        choices: [
          { label: "Pay them (20 coins)", effect: { money: -20 }, result: "They take the silver and let you pass." },
          { label: "Take a long detour", effect: { days: 3, water: -3 }, result: "Three extra days, but your goods are safe." },
          { label: "Stand your ground", effect: { health: -15, money: -10 }, result: "They attack! You drive them off, but some are hurt and goods are stolen.", luck: { chance: 0.5, effect: {}, result: "Your guards look too fierce; they ride away." } },
        ],
      },
      {
        id: "caravanserai",
        text: "A caravanserai, a walled inn for travellers, with a well and stables.",
        choices: [
          { label: "Rest a night (5 coins)", effect: { days: 1, money: -5, health: 12, water: 10 }, result: "Hot food, fresh water and sleep behind thick walls." },
          { label: "Fill the water skins and go", effect: { water: 8 }, result: "Full skins, back on the road." },
        ],
      },
      {
        id: "lame",
        text: "A camel goes lame.",
        choices: [
          { label: "Rest it two days", effect: { days: 2 }, result: "It recovers." },
          { label: "Sell it and share out its load", effect: { money: 10, food: -10 }, result: "Some supplies have to be left behind." },
        ],
      },
      {
        id: "oasis",
        text: "Date palms on the horizon: an oasis!",
        choices: [
          { label: "Stop for dates and water", effect: { days: 1, water: 12, food: 6, health: 4 }, result: "Sweet dates and cool water." },
          { label: "Keep going", effect: {}, result: "You press on." },
        ],
      },
      {
        id: "mirage",
        text: "A shimmering lake appears ahead, off the route.",
        choices: [
          { label: "Head for it", effect: { days: 1, water: -2 }, result: "It was a mirage: hot air bending the light of the sky." },
          { label: "Trust your guide and stay on the route", effect: {}, result: "Wise: deserts are full of mirages." },
        ],
      },
      {
        id: "pass",
        text: "Snow in a high mountain pass.",
        choices: [
          { label: "Wait for clear weather", effect: { days: 2, food: -2 }, result: "The sky clears and you cross." },
          { label: "Climb on in the snow", effect: { health: -14 }, result: "Frozen fingers, but over the top." },
        ],
      },
    ],
  },
  voyage: {
    id: "voyage",
    name: "Across the Pacific",
    emoji: "⛵",
    year: "about 1000",
    route: "Tahiti → Hawaiʻi",
    blurb: "A double-hulled voyaging canoe, a crew of navigators and no compass, steering by the stars, the swells and the birds: about 4,400 km of open ocean.",
    unit: "km",
    total: 4400,
    perDay: [150, 190],
    party: "your crew",
    water: true,
    start: { food: 40, water: 40, money: 0 },
    forage: { label: "Fish", verb: "fished", min: 0, max: 6 },
    price: 0,
    money: "",
    landmarks: [
      { at: 0, name: "Tahiti", lat: -17.65, lon: -149.43, fact: "Polynesian navigators set out in double-hulled canoes, carrying pigs, chickens, breadfruit, taro and coconuts to start life on a new island." },
      { at: 500, name: "The Tuamotu Islands", lat: -14.5, lon: -146.5, fact: "Low coral atolls. Navigators could tell an island was near from the clouds over it, before they could see land." },
      { at: 1500, name: "The Doldrums", lat: -4.0, lon: -148.0, fact: "Near the Equator the trade winds die away, and canoes could drift for days in calm, hot weather." },
      { at: 2300, name: "The Equator", lat: 0.0, lon: -149.0, fact: "Heading north, the North Star (Hōkūpaʻa) rises above the horizon. The higher it climbs, the further north you are." },
      { at: 3300, name: "The north-east trade winds", lat: 10.0, lon: -151.0, fact: "Navigators read the long ocean swells under the canoe to keep their heading, even at night." },
      { at: 4000, name: "Seabirds!", lat: 17.0, lon: -154.0, fact: "Birds like the white tern fly out to sea to fish and back to land each evening; following them at dusk leads to an island." },
      { at: 4400, name: "Hawaiʻi", lat: 19.72, lon: -155.08, fact: "Hawaiʻi was settled by Polynesian voyagers. In 1976 the canoe Hōkūleʻa sailed from Hawaiʻi to Tahiti the old way, with no instruments, showing how it was done." },
    ],
    events: [
      {
        id: "squall",
        text: "A squall line darkens the horizon.",
        choices: [
          { label: "Lower the sails and ride it out", effect: { days: 1 }, result: "Rain lashes the deck, then passes." },
          { label: "Run before the wind", effect: { distance: 120, health: -10 }, result: "A wild, fast ride: everyone's soaked and bruised." },
        ],
      },
      {
        id: "rain",
        text: "Heavy rain, but no wind.",
        choices: [
          { label: "Catch rainwater in the sails", effect: { water: 10 }, result: "Gourds and coconut shells filled to the brim." },
          { label: "Shelter and rest", effect: { health: 6 }, result: "A rest under the shelter on deck." },
        ],
      },
      {
        id: "becalmed",
        text: "The wind has died. The sea is flat as glass.",
        choices: [
          { label: "Paddle", effect: { health: -8, distance: 40 }, result: "Hard work under the hot sun, but you move." },
          { label: "Wait and fish", effect: { days: 2, food: 4 }, result: "The wind returns after two days; dinner was good." },
        ],
      },
      {
        id: "stars",
        text: "Night falls, clouds clear. Which star do you steer by to keep heading north?",
        choices: [
          { label: "The star that stays still in the north (Hōkūpaʻa)", effect: { distance: 60 }, result: "Right! The North Star barely moves: a fine guide north." },
          { label: "The brightest star you can see", effect: { days: 1 }, result: "Bright stars rise and set like the Sun; you drift off course and lose a day." },
        ],
      },
      {
        id: "dolphins",
        text: "A school of mahimahi swims beside the canoe.",
        choices: [
          { label: "Fish!", effect: { food: 8 }, result: "Fresh fish for everyone." },
          { label: "Keep sailing", effect: {}, result: "They race ahead and vanish." },
        ],
      },
      {
        id: "swells",
        text: "The swells change direction. Are you off course?",
        choices: [
          { label: "Read the swells and adjust", effect: {}, result: "The navigator feels the new swell under the hull and corrects the heading." },
          { label: "Hold your heading", effect: {}, result: "", luck: { chance: 0.4, effect: {}, result: "You were right: just a passing storm swell." } },
        ],
      },
    ],
  },
};

export const LEG_DAYS = 5;
/** How many days of water a caravan's skins hold when filled at a well. */
export const WATER_SKINS = 30;
export const REST_DAYS = 3;

export interface Trail {
  journey: JourneyId;
  day: number;
  distance: number;
  food: number;
  water: number;
  money: number;
  health: number;
  pace: "steady" | "hard";
  rations: "full" | "half";
  /** Landmarks reached (by index). */
  reached: number;
  /** What happened last, and what needs deciding now. */
  log: string[];
  event: TrailEvent | null;
  /** A landmark just reached, to read about. */
  landmark: Landmark | null;
  over: boolean;
  arrived: boolean;
  seen: string[];
}

type Random = () => number;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function createTrail(journey: JourneyId): Trail {
  const j = JOURNEYS[journey];
  return { journey, day: 1, distance: 0, food: j.start.food, water: j.start.water, money: j.start.money, health: 100, pace: "steady", rations: "full", reached: 0, log: [], event: null, landmark: j.landmarks[0], over: false, arrived: false, seen: [] };
}

/** Days pass: supplies are used up, and health follows how well fed and watered everyone is. */
function passDays(t: Trail, days: number, hardWork: boolean): Trail {
  const j = JOURNEYS[t.journey];
  let { food, water, health } = t;
  const notes: string[] = [];
  for (let d = 0; d < days; d++) {
    food -= t.rations === "full" ? 1 : 0.5;
    if (j.water) water -= 1;
    if (food < 0) {
      food = 0;
      health -= 8;
    } else if (t.rations === "half") health -= 1;
    if (j.water && water < 0) {
      water = 0;
      health -= 12;
    }
    if (hardWork) health -= 2;
    else if (food > 0 && (!j.water || water > 0) && t.rations === "full") health += 0.5;
  }
  if (food === 0) notes.push(`Out of food: ${j.party} is going hungry.`);
  if (j.water && water === 0) notes.push(`Out of water: ${j.party} is parched!`);
  health = clamp(Math.round(health), 0, 100);
  return { ...t, day: t.day + days, food: Math.round(food * 2) / 2, water, health, log: [...notes, ...t.log].slice(0, 6) };
}

function apply(t: Trail, e: Effect): Trail {
  const j = JOURNEYS[t.journey];
  let next = e.days ? passDays(t, e.days, false) : t;
  next = {
    ...next,
    food: Math.max(0, next.food + (e.food ?? 0)),
    water: j.water ? Math.max(0, next.water + (e.water ?? 0)) : 0,
    money: Math.max(0, next.money + (e.money ?? 0)),
    health: clamp(next.health + (e.health ?? 0), 0, 100),
    distance: clamp(next.distance + (e.distance ?? 0), 0, j.total),
  };
  return checkEnd(arrive(next));
}

/** Passing a landmark: stop to read about it. */
function arrive(t: Trail): Trail {
  const j = JOURNEYS[t.journey];
  const nextMark = j.landmarks[t.reached + 1];
  if (!nextMark || t.distance < nextMark.at) return t;
  // Towns and oases on land have wells: fill the water skins.
  const water = j.water && j.id !== "voyage" ? Math.max(t.water, WATER_SKINS) : t.water;
  return { ...t, reached: t.reached + 1, distance: Math.max(t.distance, nextMark.at), landmark: nextMark, water };
}

function checkEnd(t: Trail): Trail {
  const j = JOURNEYS[t.journey];
  if (t.health <= 0) return { ...t, over: true, log: [`${j.party[0].toUpperCase() + j.party.slice(1)} can go no further.`, ...t.log] };
  if (t.distance >= j.total && !t.landmark) return { ...t, over: true, arrived: true };
  return t;
}

/** Travel on for a few days (or up to the next landmark). */
export function travel(t: Trail, random: Random): Trail {
  if (t.over || t.event || t.landmark) return t;
  const j = JOURNEYS[t.journey];
  const hard = t.pace === "hard";
  const nextMark = j.landmarks[t.reached + 1];
  const per = j.perDay[hard ? 1 : 0] * (0.85 + random() * 0.3);
  const days = Math.max(1, Math.min(LEG_DAYS, nextMark ? Math.ceil((nextMark.at - t.distance) / per) : LEG_DAYS));
  let next = passDays(t, days, hard);
  next = { ...next, distance: Math.min(j.total, Math.round(t.distance + per * days)) };
  next = arrive(next);
  next = { ...next, log: [`Travelled ${Math.round(next.distance - t.distance)} ${j.unit} in ${days} day${days === 1 ? "" : "s"}.`, ...next.log].slice(0, 6) };
  // Something happens on the way, now and then.
  if (!next.landmark && next.distance < j.total && random() < 0.45) {
    const fresh = j.events.filter((e) => !next.seen.slice(-3).includes(e.id));
    const event = fresh[Math.floor(random() * fresh.length)];
    next = { ...next, event, seen: [...next.seen, event.id] };
  }
  return checkEnd(next);
}

/** Make a decision about what's happened. */
export function choose(t: Trail, index: number, random: Random): Trail {
  if (!t.event) return t;
  const c = t.event.choices[index];
  if (!c) return t;
  const lucky = c.luck ? random() < c.luck.chance : false;
  const effect = lucky ? c.luck!.effect : c.effect;
  const result = lucky ? c.luck!.result : c.result || "It doesn't work out.";
  // A gamble that fails costs what the plain choice costs; a river forded badly soaks supplies.
  const failed = c.luck && !lucky ? { ...c.effect, food: (c.effect.food ?? 0) - (t.event.id === "river" ? 12 : 0), health: (c.effect.health ?? 0) - (t.event.id === "river" ? 8 : 0), days: (c.effect.days ?? 0) + (t.event.id === "lost" || t.event.id === "swells" ? 2 : 0) } : effect;
  const failText = c.luck && !lucky ? (t.event.id === "river" ? "The wagon tips in the current! Supplies are lost and everyone is soaked." : t.event.id === "lost" || t.event.id === "swells" ? "It was the wrong call: two days lost." : result) : result;
  const next = apply({ ...t, event: null }, failed);
  return { ...next, log: [failText, ...next.log].slice(0, 6) };
}

/** Read a landmark and carry on. */
export function moveOn(t: Trail): Trail {
  if (!t.landmark) return t;
  return checkEnd({ ...t, landmark: null });
}

/** Rest a few days: health comes back if there's food (and water). */
export function rest(t: Trail): Trail {
  if (t.over || t.event || t.landmark) return t;
  const fed = t.food > REST_DAYS && (!JOURNEYS[t.journey].water || t.water > REST_DAYS);
  const next = apply(t, { days: REST_DAYS, health: fed ? 15 : 0 });
  return { ...next, log: [fed ? `You rest ${REST_DAYS} days.` : "You rest, but there isn't enough to eat and drink.", ...next.log].slice(0, 6) };
}

/** Spend a day finding food (hunting, trading or fishing). */
export function forage(t: Trail, random: Random): Trail {
  if (t.over || t.event || t.landmark) return t;
  const j = JOURNEYS[t.journey];
  const got = Math.round(j.forage.min + random() * (j.forage.max - j.forage.min));
  // On the Silk Road, locals trade water too, for your goods; on the trail and at sea, it's hunting and fishing.
  const next = apply(t, { days: 1, food: got, water: j.id === "silk" ? got + 2 : 0 });
  const what = j.id === "silk" ? `+${got} days of food and ${got + 2} of water` : `+${got} days of food`;
  return { ...next, log: [got > 0 ? `You ${j.forage.verb}: ${what}.` : `You ${j.forage.verb}, but came back with nothing.`, ...next.log].slice(0, 6) };
}

/** At a trading place: buy days of food (and water). */
export function buy(t: Trail, days: number): Trail {
  const j = JOURNEYS[t.journey];
  const mark = j.landmarks[t.reached];
  if (!mark?.trade || t.over || j.price <= 0) return t;
  const cost = Math.ceil(days * j.price);
  if (t.money < cost) return t;
  return { ...t, money: t.money - cost, food: t.food + days, water: j.water ? t.water + days : 0, log: [`Bought ${days} days of supplies for ${cost} ${j.money}.`, ...t.log].slice(0, 6) };
}

export const setPace = (t: Trail, pace: Trail["pace"]): Trail => ({ ...t, pace });
export const setRations = (t: Trail, rations: Trail["rations"]): Trail => ({ ...t, rations });

/** The score: landmarks reached, and a bonus for arriving (more for a healthy party). */
export function trailScore(t: Trail): number {
  return t.reached * 2 + (t.arrived ? 10 + Math.round(t.health / 10) : 0);
}
