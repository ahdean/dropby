/**
 * Wild Life: a nature training game about food chains, in six habitats:
 * a lake, the Amazon jungle, the Rocky Mountains, the African plains, the
 * Arctic ice and the Sonoran Desert. Pick a habitat and an animal (a real
 * species, low or high in its food chain). Things come by one at a time:
 * eat it, flee (or hide), or ignore it. Food keeps your energy up; meeting a
 * hunter without fleeing, or eating something poisonous or a trap, costs a
 * life. Every answer says why, from real ecology: who eats whom. Survive
 * twenty encounters for a bonus.
 *
 * Round 2 (in wild-2.ts) is wilder: a coral reef, packs and herds, a battle
 * of bugs, a lost world of dinosaurs and Ice Age giants, unlikely rivals
 * from every continent, and the creatures of myth.
 *
 * This file is the game without drawing (components/adventure/WildGame).
 * Adding a habitat: add it to HABITATS, with its animals and what they meet.
 */
import { ROUND_TWO, type RoundTwoId } from "./wild-2";

export type HabitatId = "lake" | "jungle" | "mountains" | "plains" | "ice" | "desert" | RoundTwoId;

export interface Animal {
  id: string;
  name: string;
  emoji: string;
  blurb: string;
}

export interface Thing {
  /** "a jaguar", "some plankton". */
  name: string;
  short: string;
  emoji: string;
  /** Where it's seen: up high (sky, canopy, surface), in the middle, or low (ground, bottom, burrow). */
  zone: "top" | "mid" | "bottom";
  fact: string;
  /** Animals (of this habitat's playable ones) that eat it… */
  food: string[];
  /** …and that it hunts, or "all" (a danger to everyone: fire, flood, a rockslide). */
  hunts: string[] | "all";
  /** Poisonous or a trap: anyone who eats it pays for it. Says what happens. */
  trap?: string;
  /** Not a hunter but a danger all the same (fire, flood, a rockslide). */
  hazard?: boolean;
}

export interface Habitat {
  id: HabitatId;
  /** 1: real habitats; 2: wilder (groups, odd matchups, prehistory and myth). */
  round?: number;
  name: string;
  emoji: string;
  blurb: string;
  /** The scene: sky to ground colours, and things in the background. */
  colors: [string, string, string];
  scenery: string[];
  animals: Animal[];
  things: Record<string, Thing>;
}

/** A group (a school, a pack, a herd, a swarm…) rather than one animal: drawn as a few together. */
export const isGroup = (name: string) => /\b(school|pack|herd|colony|swarm|troop|unkindness|flock|pod|pride|shoal)\b/i.test(name);

const t = (name: string, short: string, emoji: string, zone: Thing["zone"], fact: string, food: string[] = [], hunts: string[] | "all" = [], trap?: string): Thing => ({ name, short, emoji, zone, fact, food, hunts, trap });
/** A danger that isn't an animal: to everyone, or to those listed. */
const hz = (name: string, short: string, emoji: string, zone: Thing["zone"], fact: string, hits: string[] | "all" = "all"): Thing => ({ name, short, emoji, zone, fact, food: [], hunts: hits, hazard: true });

export const HABITATS: Record<HabitatId, Habitat> = {
  lake: {
    id: "lake",
    name: "Lake",
    emoji: "🏞️",
    blurb: "A North American lake: weeds, mud and open water.",
    colors: ["#bfe6ff", "#4a96cc", "#1f4f74"],
    scenery: ["🌿", "🪨", "🌾"],
    animals: [
      { id: "minnow", name: "minnow", emoji: "🐟", blurb: "Small and quick, near the bottom of the food chain: lots of food about, and lots of hunters." },
      { id: "bluegill", name: "bluegill", emoji: "🐠", blurb: "A round little sunfish that eats bugs, snails and tadpoles, and keeps an eye out for bigger fish." },
      { id: "bass", name: "bass", emoji: "🐟", blurb: "A largemouth bass: a big-mouthed ambusher of small fish, crayfish and frogs. Only a few things hunt you." },
      { id: "pike", name: "pike", emoji: "🐟", blurb: "A northern pike: the lake's top fish. Eat almost anything, but watch the sky, the otters, and the hooks." },
    ],
    things: {
      plankton: t("some plankton", "Plankton", "🦠", "mid", "Plankton are tiny drifting plants and animals: the bottom of the lake's food chain.", ["minnow", "bluegill"]),
      waterflea: t("a water flea", "Water flea", "🦐", "mid", "Water fleas (daphnia) are tiny crustaceans that hop through the water eating algae.", ["minnow", "bluegill"]),
      mosquito: t("a mosquito larva", "Mosquito larva", "🦟", "top", "Mosquito larvae hang just under the surface, breathing through a little tube.", ["minnow", "bluegill"]),
      mayfly: t("a mayfly nymph", "Mayfly nymph", "🐛", "bottom", "Mayfly nymphs live on the lake bed for a year or more, then fly for just a day or two.", ["minnow", "bluegill"]),
      dragonfly: t("a dragonfly nymph", "Dragonfly nymph", "🦗", "bottom", "Dragonfly nymphs are fierce hunters that shoot out a hinged jaw to grab tadpoles and tiny fish.", ["bluegill", "bass"], ["minnow"]),
      crayfish: t("a crayfish", "Crayfish", "🦞", "bottom", "Crayfish scuttle along the bottom and grab small fish with their claws.", ["bass", "pike"], ["minnow"]),
      beetle: t("a diving beetle", "Diving beetle", "🪲", "mid", "Great diving beetles carry a bubble of air under their wings and hunt tadpoles and small fish.", ["bluegill"], ["minnow"]),
      frog: t("a frog", "Frog", "🐸", "top", "Frogs eat insects, and big fish eat frogs.", ["bass", "pike"]),
      tadpole: t("a tadpole", "Tadpole", "⚫", "mid", "Tadpoles are baby frogs: a favourite snack of many fish.", ["bluegill", "bass"]),
      leech: t("a leech", "Leech", "🪱", "bottom", "Leeches wriggle through the weeds, and plenty of fish eat them.", ["bluegill", "bass"]),
      snail: t("a pond snail", "Pond snail", "🐌", "bottom", "Pond snails graze on algae; sunfish crunch them up, shell and all.", ["bluegill"]),
      minnow: t("a minnow", "Minnow", "🐟", "mid", "Minnows are small fish that swim in schools: food for bigger fish and birds.", ["bass", "pike"]),
      bluegill: t("a bluegill", "Bluegill", "🐠", "mid", "Bluegills are sunfish: round and quick, and a meal for bass and pike.", ["bass", "pike"]),
      bass: t("a bass", "Bass", "🐟", "mid", "Largemouth bass hide in the weeds and ambush prey with a huge mouth.", ["pike"], ["minnow", "bluegill"]),
      pike: t("a pike", "Pike", "🐟", "mid", "Northern pike lie in wait among the weeds, then strike like lightning.", [], ["minnow", "bluegill", "bass"]),
      heron: t("a heron", "Heron", "🐦", "top", "Herons stand still in the shallows and spear fish with their beaks (a full-grown pike is too big for them).", [], ["minnow", "bluegill", "bass"]),
      osprey: t("an osprey", "Osprey", "🦅", "top", "Ospreys dive feet first from the sky to snatch good-sized fish near the surface; a minnow isn't worth the dive.", [], ["bluegill", "bass", "pike"]),
      otter: t("an otter", "Otter", "🦦", "mid", "Otters are fast, playful swimmers that hunt fish (and crayfish); a minnow is too small to bother with.", [], ["bluegill", "bass", "pike"]),
      turtle: t("a snapping turtle", "Snapping turtle", "🐢", "bottom", "Snapping turtles lie half-buried in the mud and snap up fish that come too close.", [], ["minnow", "bluegill", "bass"]),
      hook: t("a worm on a hook", "Worm… on a hook!", "🪝", "mid", "That juicy worm is on a fishing hook: any fish that bites gets caught.", [], [], "Caught on a hook!"),
      leaf: t("a sinking leaf", "Leaf", "🍂", "top", "Fallen leaves slowly rot and feed the tiny creatures at the bottom of the food chain."),
      boot: t("an old boot", "Old boot", "🥾", "bottom", "Someone's old boot. Rubbish in the lake is no good to anyone."),
    },
  },
  jungle: {
    id: "jungle",
    name: "Amazon Jungle",
    emoji: "🌴",
    blurb: "The Amazon rainforest: the canopy, the forest floor, and the rivers.",
    colors: ["#2f6a2a", "#3f8a3a", "#4a3a22"],
    scenery: ["🌴", "🌿", "🍃", "🌺"],
    animals: [
      { id: "dartfrog", name: "poison dart frog", emoji: "🐸", blurb: "Tiny, bright and toxic: you eat ants and mites, and your colours warn hunters off. Only a few snakes can stand your poison." },
      { id: "capuchin", name: "capuchin monkey", emoji: "🐒", blurb: "A clever monkey of the treetops: fruit, insects, eggs and little frogs. Watch for eagles, snakes and jaguars." },
      { id: "iguana", name: "green iguana", emoji: "🦎", blurb: "A big tree lizard that eats leaves, flowers and fruit. Lots of hunters would like to eat you." },
      { id: "jaguar", name: "jaguar", emoji: "🐆", blurb: "The Amazon's top hunter, strong enough to crack a caiman's skull. Almost nothing hunts you." },
    ],
    things: {
      ants: t("a line of ants", "Ants", "🐜", "bottom", "Dart frogs get their poison from the ants and mites they eat: raised on other food in zoos, they aren't poisonous at all.", ["dartfrog", "capuchin"]),
      termites: t("a termite nest", "Termites", "🪳", "bottom", "Termites recycle dead wood. Frogs and monkeys snack on them.", ["dartfrog", "capuchin"]),
      mites: t("a cluster of mites", "Mites", "🕷️", "bottom", "Many dart frogs' poisons come from the tiny mites they eat.", ["dartfrog"]),
      flies: t("some fruit flies", "Fruit flies", "🪰", "mid", "Fruit flies swarm over fallen fruit: a feast for tiny frogs.", ["dartfrog"]),
      passionfruit: t("a passion fruit", "Passion fruit", "🍑", "top", "Passion flowers climb the trees; iguanas and monkeys eat the fruit.", ["capuchin", "iguana"]),
      falltree: hz("a falling tree", "Tree falling!", "🌳", "top", "Old giants come crashing down in storms, opening a sunny gap where new trees race to grow."),
      grub: t("a beetle grub", "Beetle grub", "🐛", "bottom", "Capuchins tap on wood to find grubs hiding inside.", ["capuchin"]),
      figs: t("ripe figs", "Figs", "🍈", "top", "Fig trees feed more rainforest animals than almost any other plant.", ["capuchin", "iguana"]),
      leaves: t("fresh leaves", "Leaves", "🌿", "top", "Iguanas are almost entirely vegetarian: leaves, flowers and fruit.", ["iguana"]),
      flower: t("a hibiscus flower", "Flower", "🌺", "top", "Iguanas love flowers. Monkeys mostly ignore them.", ["iguana"]),
      egg: t("a bird's egg", "Bird's egg", "🥚", "top", "Capuchins raid nests for eggs: good protein for a monkey.", ["capuchin"]),
      treefrog: t("a red-eyed tree frog", "Tree frog", "🐸", "top", "Red-eyed tree frogs aren't poisonous: they hide by day and startle hunters with their red eyes.", ["capuchin"]),
      dartfrog: t("a poison dart frog", "Poison dart frog", "🐸", "bottom", "Its bright colours mean poison: a single golden dart frog carries enough toxin to harm many animals.", [], [], "Poisoned! Bright colours were a warning."),
      capuchin: t("a capuchin monkey", "Capuchin", "🐒", "top", "Capuchins travel in noisy troops through the canopy.", ["jaguar"]),
      iguana: t("a green iguana", "Iguana", "🦎", "top", "Iguanas bask on branches over rivers and drop into the water to escape.", ["jaguar"]),
      sloth: t("a three-toed sloth", "Sloth", "🦥", "top", "Sloths move so slowly that algae grows in their fur. Harpy eagles and jaguars hunt them.", ["jaguar"]),
      capybara: t("a capybara", "Capybara", "🐹", "bottom", "The world's biggest rodent, and one of the jaguar's favourite meals.", ["jaguar"]),
      peccary: t("a herd of peccaries", "Peccaries", "🐗", "bottom", "Peccaries are wild pigs that roam in herds; jaguars pick them off.", ["jaguar"]),
      caiman: t("a caiman", "Caiman", "🐊", "bottom", "Caimans are small crocodiles that ambush animals at the water's edge; jaguars hunt them in turn.", ["jaguar"], ["iguana"]),
      harpy: t("a harpy eagle", "Harpy eagle", "🦅", "top", "One of the biggest eagles in the world: it snatches monkeys, sloths and iguanas from the treetops.", [], ["capuchin", "iguana"]),
      boa: t("a boa constrictor", "Boa constrictor", "🐍", "mid", "Boas squeeze their prey: monkeys, lizards and birds. Jaguars will eat a boa.", ["jaguar"], ["capuchin", "iguana"]),
      firesnake: t("a fire-bellied snake", "Fire-bellied snake", "🐍", "bottom", "One of the few hunters that can eat poison dart frogs: it's resistant to their toxin.", [], ["dartfrog"]),
      spider: t("a wandering spider", "Wandering spider", "🕷️", "bottom", "Wandering spiders hunt on the forest floor at night and catch small frogs.", [], ["dartfrog"]),
      jaguar: t("a jaguar", "Jaguar", "🐆", "mid", "Jaguars hunt on land, in trees and in water, and kill with one bite.", [], ["capuchin", "iguana"]),
      litter: t("fallen leaves", "Leaf litter", "🍂", "bottom", "Fungi and insects break down fallen leaves fast in the warm, wet forest."),
    },
  },
  mountains: {
    id: "mountains",
    name: "Rocky Mountains",
    emoji: "🏔️",
    blurb: "High in the Rockies: alpine meadows, cliffs and pine forest.",
    colors: ["#8fc4ec", "#a8b8c8", "#6a8a4a"],
    scenery: ["🏔️", "🌲", "⛰️"],
    animals: [
      { id: "pika", name: "pika", emoji: "🐹", blurb: "A tiny relative of rabbits that lives in rock piles and gathers hay for winter. Many hunters are after you." },
      { id: "goat", name: "mountain goat", emoji: "🐐", blurb: "A sure-footed climber of cliffs that eats grasses, flowers and lichens. Big hunters are your danger." },
      { id: "eagle", name: "golden eagle", emoji: "🦅", blurb: "A huge eagle hunting marmots, ground squirrels and pikas from the sky." },
      { id: "cougar", name: "cougar", emoji: "🐆", blurb: "A mountain lion: a silent stalker of deer and goats. Only wolves and grizzlies are a match for you." },
    ],
    things: {
      grass: t("alpine grasses", "Grasses", "🌾", "bottom", "Short summers mean plants grow fast, and grazers eat while they can.", ["pika", "goat"]),
      flowers: t("wildflowers", "Wildflowers", "🌸", "bottom", "Pikas cut flowers and grasses and dry them in hay piles to eat all winter.", ["pika", "goat"]),
      clover: t("a patch of clover", "Clover", "🍀", "bottom", "Clover is rich food for grazers in the short alpine summer.", ["pika", "goat"]),
      willow: t("dwarf willow shoots", "Willow shoots", "🌿", "bottom", "Up high, willows grow only ankle-high, but pikas and goats still eat them.", ["pika", "goat"]),
      hare: t("a snowshoe hare", "Snowshoe hare", "🐇", "bottom", "Snowshoe hares turn white in winter; eagles and cougars hunt them.", ["eagle", "cougar"]),
      lichen: t("lichen on the rocks", "Lichen", "🪨", "bottom", "Lichens are a fungus and an alga living together; mountain goats eat them when snow covers the grass.", ["goat"]),
      pika: t("a pika", "Pika", "🐹", "bottom", "Pikas whistle a warning when a hunter comes near.", ["eagle"]),
      marmot: t("a yellow-bellied marmot", "Marmot", "🦫", "bottom", "Marmots sunbathe on rocks and sleep through the winter: a favourite prey of golden eagles.", ["eagle", "cougar"]),
      squirrel: t("a ground squirrel", "Ground squirrel", "🐿️", "bottom", "Ground squirrels pop up from their burrows to feed, watching the sky.", ["eagle"]),
      deer: t("a mule deer", "Mule deer", "🦌", "mid", "Mule deer are the cougar's main prey in the Rockies.", ["cougar"]),
      elk: t("an elk", "Elk", "🫎", "mid", "Elk are big deer that graze mountain meadows; cougars and wolves hunt them.", ["cougar"]),
      goat: t("a mountain goat", "Mountain goat", "🐐", "mid", "Mountain goats escape up cliffs where few hunters can follow.", ["cougar"]),
      weasel: t("a short-tailed weasel", "Weasel", "🦡", "bottom", "Weasels are slim enough to chase pikas right into their rock piles.", ["eagle"], ["pika"]),
      eagle: t("a golden eagle", "Golden eagle", "🦅", "top", "Golden eagles swoop on small animals out in the open; an adult goat or cougar is too big.", [], ["pika"]),
      hawk: t("a red-tailed hawk", "Hawk", "🦅", "top", "Hawks circle high, then drop on small animals.", [], ["pika"]),
      cougar: t("a cougar", "Cougar", "🐆", "mid", "Cougars stalk close, then pounce: deer, goats and elk.", [], ["goat"]),
      grizzly: t("a grizzly bear", "Grizzly bear", "🐻", "mid", "Grizzlies eat almost anything, and will drive a cougar off its kill or catch a goat.", [], ["goat", "cougar"]),
      wolves: t("a wolf pack", "Wolf pack", "🐺", "mid", "Wolves hunt in packs: deer, elk and goats, and they will kill a cougar.", [], ["goat", "cougar"]),
      rockslide: hz("a rockslide", "Rockslide!", "🪨", "top", "Rocks tumbling down the mountainside: get out of the way!"),
      sandwich: t("a hiker's dropped sandwich", "Sandwich", "🥪", "bottom", "People food makes wild animals sick, and teaches them to go near people: leave it."),
      raven: t("a raven", "Raven", "🐦‍⬛", "top", "Ravens are clever scavengers; they follow hunters to share leftovers."),
    },
  },
  plains: {
    id: "plains",
    name: "African Plains",
    emoji: "🦒",
    blurb: "The savanna of East Africa: grassland, acacia trees and rivers.",
    colors: ["#f2d48a", "#e8c46a", "#b8943a"],
    scenery: ["🌳", "🌾", "🌳"],
    animals: [
      { id: "meerkat", name: "meerkat", emoji: "🐿️", blurb: "A small mongoose that lives in groups, digging for insects and scorpions while one stands guard." },
      { id: "zebra", name: "zebra", emoji: "🦓", blurb: "A grazer of the grasslands, always on the lookout for lions and hyenas." },
      { id: "cheetah", name: "cheetah", emoji: "🐆", blurb: "The fastest land animal, built to chase gazelles. Lions and hyenas can kill you or steal your meal." },
      { id: "lion", name: "lion", emoji: "🦁", blurb: "The savanna's top hunter, taking zebras, wildebeest and even buffalo with your pride." },
    ],
    things: {
      grass: t("red oat grass", "Grass", "🌾", "bottom", "Grasses grow back from the base after grazing or fire, feeding huge herds.", ["zebra"]),
      stargrass: t("star grass", "Star grass", "🌱", "bottom", "Zebras eat the tall, tough tops of grasses, leaving the shorter parts for wildebeest and gazelles.", ["zebra"]),
      shoots: t("new green shoots after rain", "Green shoots", "🌿", "bottom", "After the rains, fresh grass brings the great herds.", ["zebra"]),
      shrub: t("a shrub's leaves", "Shrub leaves", "🍃", "mid", "Zebras mostly graze, but browse on leaves and twigs when grass is short.", ["zebra"]),
      termites: t("a termite mound", "Termites", "🪳", "bottom", "Meerkats dig out termites, beetles and larvae with their long claws.", ["meerkat"]),
      warthog: t("a warthog piglet", "Warthog piglet", "🐗", "bottom", "Warthogs kneel to graze and back into burrows to defend themselves.", ["cheetah", "lion"]),
      beetle: t("a dung beetle", "Dung beetle", "🪲", "bottom", "Dung beetles roll balls of dung to eat and lay eggs in; meerkats dig them up.", ["meerkat"]),
      scorpion: t("a scorpion", "Scorpion", "🦂", "bottom", "Meerkats eat scorpions: they bite off the sting, and are partly resistant to the venom.", ["meerkat"]),
      lizard: t("a lizard", "Lizard", "🦎", "bottom", "Small lizards are a good meal for a meerkat.", ["meerkat"]),
      hare: t("a scrub hare", "Hare", "🐇", "bottom", "Cheetahs catch hares when gazelles are scarce.", ["cheetah"]),
      gazelle: t("a Thomson's gazelle", "Gazelle", "🦌", "mid", "Gazelles are fast and zigzag, but they're the cheetah's favourite prey.", ["cheetah", "lion"]),
      impala: t("an impala", "Impala", "🦌", "mid", "Impalas can leap three metres high to escape.", ["cheetah", "lion"]),
      zebra: t("a zebra", "Zebra", "🦓", "mid", "Zebras are too big and strong for a cheetah, but a common meal for lions.", ["lion"]),
      wildebeest: t("a wildebeest", "Wildebeest", "🐃", "mid", "Over a million wildebeest migrate across the Serengeti each year.", ["lion"]),
      buffalo: t("a Cape buffalo", "Buffalo", "🐃", "mid", "Buffalo are dangerous, but a lion pride can bring one down.", ["lion"]),
      cobra: t("a Cape cobra", "Cobra", "🐍", "bottom", "Cobras raid meerkat burrows for pups; the group mobs the snake to drive it off.", [], ["meerkat"]),
      eagle: t("a martial eagle", "Martial eagle", "🦅", "top", "Martial eagles are big enough to snatch a meerkat: that's why one meerkat always stands guard.", [], ["meerkat"]),
      jackal: t("a black-backed jackal", "Jackal", "🐕", "mid", "Jackals hunt small animals and scavenge from bigger hunters.", [], ["meerkat"]),
      lion: t("a lion", "Lion", "🦁", "mid", "Lions hunt as a pride, and will kill cheetahs, their rivals.", [], ["zebra", "cheetah"]),
      hyenas: t("a clan of spotted hyenas", "Hyenas", "🐕", "mid", "Spotted hyenas are powerful hunters, not just scavengers: they take zebras and steal cheetahs' kills.", [], ["zebra", "cheetah"]),
      croc: t("a Nile crocodile at the river", "Crocodile", "🐊", "bottom", "Crocodiles wait at river crossings for zebras and wildebeest to come and drink.", [], ["zebra"]),
      elephant: t("an elephant", "Elephant", "🐘", "mid", "Grown elephants are too big for any hunter. They eat grass, leaves and bark."),
      acacia: t("an acacia tree", "Acacia", "🌳", "top", "Giraffes eat acacia leaves despite the thorns; most animals here use it for shade."),
      fire: hz("a grass fire", "Grass fire!", "🔥", "bottom", "Dry-season fires sweep across the savanna, and the grass grows back greener after."),
    },
  },
  ice: {
    id: "ice",
    name: "Arctic Ice",
    emoji: "🧊",
    blurb: "The Arctic: sea ice, freezing ocean and the tundra's edge.",
    colors: ["#dfeffa", "#bcd8ee", "#f4f8fc"],
    scenery: ["🧊", "❄️", "🏔️"],
    animals: [
      { id: "fox", name: "Arctic fox", emoji: "🦊", blurb: "A small white fox that hunts lemmings and birds, and follows polar bears to eat their leftovers." },
      { id: "owl", name: "snowy owl", emoji: "🦉", blurb: "A white owl that hunts lemmings and ptarmigan on the open tundra." },
      { id: "seal", name: "ringed seal", emoji: "🦭", blurb: "A seal that catches fish under the ice and breathes at holes it keeps open. Bears, orcas and sharks hunt you." },
      { id: "bear", name: "polar bear", emoji: "🐻‍❄️", blurb: "The Arctic's top hunter, waiting at seal breathing holes on the sea ice." },
    ],
    things: {
      lemming: t("a lemming", "Lemming", "🐹", "bottom", "Lemmings live under the snow all winter. Their numbers boom and crash every few years, and so do the foxes' and owls'.", ["fox", "owl"]),
      ptarmigan: t("a ptarmigan", "Ptarmigan", "🐦", "bottom", "Ptarmigan turn white in winter to hide in the snow.", ["fox", "owl"]),
      hare: t("an Arctic hare", "Arctic hare", "🐇", "bottom", "Arctic hares can run at 60 km an hour across the snow.", ["owl", "fox"]),
      vole: t("a tundra vole", "Vole", "🐭", "bottom", "Voles tunnel under the snow, but owls can hear them moving.", ["owl", "fox"]),
      sculpin: t("a sculpin", "Sculpin", "🐟", "bottom", "Sculpins are spiny fish that rest on the sea floor.", ["seal"]),
      carcass: t("a beached walrus carcass", "Walrus carcass", "🦴", "bottom", "Polar bears smell a carcass from kilometres away and feast on it.", ["bear"]),
      cod: t("an Arctic cod", "Arctic cod", "🐟", "mid", "Arctic cod are a key fish of the polar food web: seals, whales and birds all eat them.", ["seal"]),
      shrimp: t("a swarm of amphipods", "Amphipods", "🦐", "mid", "Tiny shrimp-like amphipods live under the sea ice, eating the algae that grows there.", ["seal"]),
      char: t("an Arctic char", "Arctic char", "🐟", "mid", "Arctic char swim in the coldest waters of any fish of their family.", ["seal"]),
      pup: t("a seal pup in its snow den", "Seal pup", "🦭", "bottom", "Ringed seals hide their pups in snow caves on the ice; Arctic foxes and polar bears sniff them out.", ["fox", "bear"]),
      seal: t("a ringed seal", "Ringed seal", "🦭", "mid", "Ringed seals are the polar bear's main food.", ["bear"]),
      bearded: t("a bearded seal", "Bearded seal", "🦭", "mid", "Bearded seals have long whiskers for feeling along the sea floor; polar bears hunt them too.", ["bear"]),
      leftovers: t("a polar bear's leftovers", "Leftovers", "🦴", "bottom", "Polar bears often eat only the fat of a seal; Arctic foxes follow them to clean up.", ["fox"]),
      walrus: t("a walrus", "Walrus", "🦭", "bottom", "Walruses eat clams from the sea floor; their tusks make even polar bears careful."),
      bear: t("a polar bear", "Polar bear", "🐻‍❄️", "mid", "Polar bears can smell a seal through a metre of snow.", [], ["seal", "fox"]),
      orca: t("an orca", "Orca", "🐋", "mid", "Orcas (killer whales) hunt seals in the open water.", [], ["seal"]),
      shark: t("a Greenland shark", "Greenland shark", "🦈", "bottom", "Greenland sharks live for hundreds of years and eat seals.", [], ["seal"]),
      wolf: t("an Arctic wolf", "Arctic wolf", "🐺", "mid", "Arctic wolves hunt musk oxen and hares, and will kill a fox.", [], ["fox"]),
      owl: t("a snowy owl", "Snowy owl", "🦉", "top", "Snowy owls hunt by day in the long Arctic summer light.", [], []),
      blizzard: hz("a blizzard", "Blizzard!", "🌨️", "top", "In a blizzard, small animals take shelter in burrows or behind rocks.", ["fox", "owl"]),
      breakup: hz("the sea ice breaking up", "Ice breaking up!", "🧊", "bottom", "Storms can crack the sea ice and carry animals off on drifting floes: head for solid ice.", ["fox", "bear"]),
      clams: t("a bed of clams", "Clams", "🦪", "bottom", "Clams are walrus food; seals and bears don't bother with them."),
    },
  },
  desert: {
    id: "desert",
    name: "Sonoran Desert",
    emoji: "🌵",
    blurb: "The Sonoran Desert of Arizona and Mexico: cacti, sand and rocky washes.",
    colors: ["#fbd8a0", "#f2c48a", "#d8a86a"],
    scenery: ["🌵", "🪨", "🌵"],
    animals: [
      { id: "kangaroorat", name: "kangaroo rat", emoji: "🐭", blurb: "A seed-eater that never needs to drink: it gets water from its food. Snakes, foxes and owls hunt you." },
      { id: "tortoise", name: "desert tortoise", emoji: "🐢", blurb: "A slow grazer of grasses, flowers and cactus fruit. You hide in your shell (or your burrow) from danger." },
      { id: "roadrunner", name: "roadrunner", emoji: "🐦", blurb: "A fast-running cuckoo that eats lizards, insects, scorpions and even rattlesnakes." },
      { id: "coyote", name: "coyote", emoji: "🐺", blurb: "A clever hunter and scavenger that eats rabbits, rodents and even cactus fruit." },
    ],
    things: {
      seeds: t("mesquite seeds", "Seeds", "🌱", "bottom", "Kangaroo rats stuff seeds into cheek pouches and store them in their burrows.", ["kangaroorat"]),
      fruit: t("saguaro cactus fruit", "Cactus fruit", "🌵", "top", "Saguaro fruit ripens in summer: tortoises, coyotes and birds all feast on it.", ["tortoise", "coyote"]),
      flowers: t("spring wildflowers", "Wildflowers", "🌼", "bottom", "After winter rains, the desert blooms, and tortoises eat as much as they can.", ["tortoise"]),
      grass: t("desert grasses", "Grasses", "🌾", "bottom", "Tortoises store water from their food in their bladder for the dry months.", ["tortoise"]),
      grassseeds: t("grass seeds", "Grass seeds", "🌾", "bottom", "Kangaroo rats get almost all their water from the seeds they eat.", ["kangaroorat"]),
      greens: t("green leaves after rain", "Green leaves", "🌿", "bottom", "After rain, kangaroo rats and tortoises both eat fresh greens.", ["kangaroorat", "tortoise"]),
      beetle: t("a darkling beetle", "Darkling beetle", "🪲", "bottom", "Darkling beetles catch dew on their backs to drink.", ["kangaroorat", "roadrunner"]),
      cricket: t("a cricket", "Cricket", "🦗", "bottom", "Insects are a big part of a roadrunner's diet.", ["roadrunner"]),
      scorpion: t("a bark scorpion", "Scorpion", "🦂", "bottom", "Roadrunners eat scorpions, beating them against rocks first.", ["roadrunner"]),
      lizard: t("a whiptail lizard", "Lizard", "🦎", "bottom", "Lizards are roadrunner and coyote food.", ["roadrunner", "coyote"]),
      rattlesnake: t("a rattlesnake", "Rattlesnake", "🐍", "bottom", "Rattlesnakes hunt kangaroo rats by sensing their warmth; roadrunners are fast enough to kill rattlesnakes.", ["roadrunner"], ["kangaroorat"]),
      jackrabbit: t("a jackrabbit", "Jackrabbit", "🐇", "bottom", "Jackrabbits' huge ears give off heat to keep them cool, and are a coyote's main prey.", ["coyote"]),
      kangaroorat: t("a kangaroo rat", "Kangaroo rat", "🐭", "bottom", "Kangaroo rats leap like tiny kangaroos and kick sand at snakes.", ["coyote", "roadrunner"]),
      roadrunner: t("a roadrunner", "Roadrunner", "🐦", "bottom", "Roadrunners run up to 30 km an hour, and hunt small animals.", ["coyote"], ["kangaroorat"]),
      kitfox: t("a kit fox", "Kit fox", "🦊", "bottom", "Kit foxes hunt kangaroo rats at night with their big ears.", [], ["kangaroorat"]),
      owl: t("a great horned owl", "Great horned owl", "🦉", "top", "Owls hunt desert rodents silently in the dark.", [], ["kangaroorat"]),
      hawk: t("a red-tailed hawk", "Red-tailed hawk", "🦅", "top", "Hawks catch rodents and even roadrunners out in the open.", [], ["kangaroorat", "roadrunner"]),
      coyote: t("a coyote", "Coyote", "🐺", "mid", "Coyotes eat almost anything, and will try for a young tortoise.", [], ["kangaroorat", "roadrunner", "tortoise"]),
      puma: t("a mountain lion", "Mountain lion", "🐆", "mid", "Mountain lions hunt deer in the desert hills, and kill coyotes that get in their way.", [], ["coyote"]),
      flood: hz("a flash flood", "Flash flood!", "🌊", "bottom", "A storm far away can send a wall of water racing down a dry wash."),
      tumbleweed: t("a tumbleweed", "Tumbleweed", "🌾", "mid", "Tumbleweeds roll in the wind, scattering their seeds as they go."),
      tortoise: t("a desert tortoise", "Desert tortoise", "🐢", "bottom", "Desert tortoises can live 50 years or more, and spend most of their lives in burrows."),
    },
  },
  ...ROUND_TWO,
};

export type Choice = "eat" | "flee" | "ignore";

/** What an animal should do about something. */
export function rightChoice(habitat: HabitatId, animal: string, thing: string): Choice {
  const th = HABITATS[habitat].things[thing];
  if (th.hunts === "all" || th.hunts.includes(animal)) return "flee";
  if (!th.trap && th.food.includes(animal)) return "eat";
  return "ignore";
}

export const ENCOUNTERS = 20;
export const WILD_LIVES = 3;
export const MAX_ENERGY = 10;

export interface Wild {
  habitat: HabitatId;
  animal: string;
  /** Which encounter this is (from 0), and what's here. */
  at: number;
  thing: string;
  lives: number;
  energy: number;
  score: number;
  streak: number;
  /** The last choice and what came of it (shown until the next encounter). */
  last: { choice: Choice; right: boolean; lost: boolean; text: string } | null;
  over: boolean;
  survived: boolean;
}

type Random = () => number;
const pickFrom = <T,>(list: T[], random: Random) => list[Math.floor(random() * list.length)];

/** The next thing to come by: about four in ten food, three in ten danger, the rest neither (sometimes a trap or poison). */
export function nextThing(habitat: HabitatId, animal: string, random: Random, not?: string): string {
  const things = HABITATS[habitat].things;
  // Nobody meets itself.
  const ids = Object.keys(things).filter((id) => id !== not && id !== animal);
  const food = ids.filter((id) => rightChoice(habitat, animal, id) === "eat");
  const danger = ids.filter((id) => rightChoice(habitat, animal, id) === "flee");
  const traps = ids.filter((id) => things[id].trap && rightChoice(habitat, animal, id) === "ignore");
  const other = ids.filter((id) => rightChoice(habitat, animal, id) === "ignore");
  const roll = random();
  if (roll < 0.4 && food.length) return pickFrom(food, random);
  if (roll < 0.7 && danger.length) return pickFrom(danger, random);
  if (roll < 0.8 && traps.length) return pickFrom(traps, random);
  return pickFrom(other.length ? other : ids, random);
}

export function createWild(habitat: HabitatId, animal: string, random: Random): Wild {
  return { habitat, animal, at: 0, thing: nextThing(habitat, animal, random), lives: WILD_LIVES, energy: 6, score: 0, streak: 0, last: null, over: false, survived: false };
}

export const animalOf = (w: Pick<Wild, "habitat" | "animal">) => HABITATS[w.habitat].animals.find((a) => a.id === w.animal)!;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Eat, flee or ignore what's here. */
export function decide(w: Wild, choice: Choice): Wild {
  if (w.over || w.last) return w;
  const th = HABITATS[w.habitat].things[w.thing];
  const me = animalOf(w);
  const right = rightChoice(w.habitat, w.animal, w.thing);
  let lives = w.lives;
  let energy = w.energy - 1;
  let text: string;
  let lost = false;
  if (choice === right) {
    if (choice === "eat") {
      energy = Math.min(MAX_ENERGY, energy + 4);
      text = `Yum! ${th.fact}`;
    } else if (choice === "flee") text = th.hazard ? `Out of the way! ${th.fact}` : `You got away! ${th.fact}`;
    else text = th.trap ? `Smart! ${th.fact}` : `${cap(th.name)}: not food, and no danger to a ${me.name}. ${th.fact}`;
  } else if (right === "flee") {
    lost = true;
    text = th.hazard ? `Caught in it! ${th.fact}` : `${cap(th.name)} caught you! ${th.fact}`;
  } else if (choice === "eat" && th.trap) {
    lost = true;
    text = `${th.trap} ${th.fact}`;
  } else if (choice === "eat") {
    energy -= 1;
    text = `${cap(th.name)} isn't food for a ${me.name}. ${th.fact}`;
  } else if (right === "eat") {
    text = `That was a meal! ${th.fact}`;
  } else {
    energy -= 1;
    text = `No need to run: ${th.name} is no danger to a ${me.name}. ${th.fact}`;
  }
  if (lost) lives -= 1;
  // Out of energy: too hungry to go on without a rest (a life).
  if (energy <= 0) {
    lives -= 1;
    energy = 5;
    lost = true;
    text += " You're starving: eat when food comes by!";
  }
  const isRight = choice === right;
  const streak = isRight ? w.streak + 1 : 0;
  const score = w.score + (isRight ? 1 : 0) + (isRight && streak % 5 === 0 ? 2 : 0);
  return { ...w, lives, energy, score, streak, last: { choice, right: isRight, lost, text }, over: lives <= 0 };
}

/** On to the next encounter (or the end, after the last). */
export function moveOn(w: Wild, random: Random): Wild {
  if (w.over || !w.last) return w;
  const at = w.at + 1;
  if (at >= ENCOUNTERS) return { ...w, at, last: null, over: true, survived: true, score: w.score + 5 };
  return { ...w, at, thing: nextThing(w.habitat, w.animal, random, w.thing), last: null };
}
