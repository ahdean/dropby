/**
 * Preset event pictures (made by scripts/event-presets.mjs): artsy, party and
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

export const EVENT_PRESETS: readonly EventPreset[] = [
  {
    "id": "color-waves",
    "label": "Color waves",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1086762"
  },
  {
    "id": "paper-rainbow",
    "label": "Paper rainbow",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1086763"
  },
  {
    "id": "neon-beams",
    "label": "Neon beams",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1125987"
  },
  {
    "id": "yellow-wall",
    "label": "Yellow wall",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/12724"
  },
  {
    "id": "golden-drop",
    "label": "Golden drop",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/788515"
  },
  {
    "id": "umbrellas",
    "label": "Floating umbrellas",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/572960"
  },
  {
    "id": "glass-shapes",
    "label": "Glass shapes",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1433469"
  },
  {
    "id": "soap-bubble",
    "label": "Soap bubble",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/875193"
  },
  {
    "id": "van-gogh",
    "label": "The Starry Night (Van Gogh, 1889)",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/741136"
  },
  {
    "id": "star-tiles",
    "label": "Star tiles",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/717229"
  },
  {
    "id": "paintbrushes",
    "label": "Paintbrushes",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/504694"
  },
  {
    "id": "oil-paint",
    "label": "Oil paint",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1341256"
  },
  {
    "id": "melted-color",
    "label": "Melted color",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/962263"
  },
  {
    "id": "painted-cubes",
    "label": "Painted cubes",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1093301"
  },
  {
    "id": "purple-geometry",
    "label": "Purple geometry",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/83401"
  },
  {
    "id": "mixtape",
    "label": "Mixtape",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1046922"
  },
  {
    "id": "retro-tv",
    "label": "Retro TV",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/826983"
  },
  {
    "id": "spiral-stairs",
    "label": "Spiral stairs",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1155221"
  },
  {
    "id": "shell-stairs",
    "label": "Shell stairs",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/502620"
  },
  {
    "id": "golden-towers",
    "label": "Golden towers",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/877703"
  },
  {
    "id": "gallery",
    "label": "Gallery",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1134219"
  },
  {
    "id": "flamingo-heart",
    "label": "Flamingo heart",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/760195"
  },
  {
    "id": "peacock",
    "label": "Peacock",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/868965"
  },
  {
    "id": "blue-butterfly",
    "label": "Blue butterfly",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1350319"
  },
  {
    "id": "odd-company",
    "label": "Odd company",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/42895"
  },
  {
    "id": "little-cactus",
    "label": "Little cactus",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/129254"
  },
  {
    "id": "magenta-leaf",
    "label": "Magenta leaf",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1018207"
  },
  {
    "id": "masquerade",
    "label": "Masquerade",
    "group": "Artsy",
    "source": "https://pxhere.com/en/photo/1411616"
  },
  {
    "id": "red-umbrella",
    "label": "Red umbrella",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/10335"
  },
  {
    "id": "city-rain",
    "label": "City rain",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/59392"
  },
  {
    "id": "happy-hour",
    "label": "Happy hour",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/1348764"
  },
  {
    "id": "light-trails",
    "label": "Light trails",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/8873"
  },
  {
    "id": "fairground",
    "label": "Fairground",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/771542"
  },
  {
    "id": "big-wheel",
    "label": "Big wheel",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/922090"
  },
  {
    "id": "lasers",
    "label": "Lasers",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/981592"
  },
  {
    "id": "purple-jazz",
    "label": "Purple jazz",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/754135"
  },
  {
    "id": "orange-jellyfish",
    "label": "Orange jellyfish",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/110820"
  },
  {
    "id": "blue-jellyfish",
    "label": "Blue jellyfish",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/1257662"
  },
  {
    "id": "nebula",
    "label": "Nebula",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/1262201"
  },
  {
    "id": "galaxy",
    "label": "Galaxy",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/1359795"
  },
  {
    "id": "star-trails",
    "label": "Star trails",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/712354"
  },
  {
    "id": "moon-phases",
    "label": "Moon phases",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/1055857"
  },
  {
    "id": "full-moon",
    "label": "Full moon",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/1171605"
  },
  {
    "id": "paper-lanterns",
    "label": "Paper lanterns",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/1324015"
  },
  {
    "id": "warm-bulbs",
    "label": "Warm bulbs",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/541374"
  },
  {
    "id": "koi",
    "label": "Koi pond",
    "group": "After dark",
    "source": "https://pxhere.com/en/photo/36048"
  },
  {
    "id": "painted-canyon",
    "label": "Painted canyon",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/1435731"
  },
  {
    "id": "mountain-stars",
    "label": "Mountain stars",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/56824"
  },
  {
    "id": "purple-dusk",
    "label": "Purple dusk",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/628743"
  },
  {
    "id": "golden-gate-fog",
    "label": "Golden Gate fog",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/103066"
  },
  {
    "id": "misty-forest",
    "label": "Misty forest",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/100653"
  },
  {
    "id": "pink-fog",
    "label": "Bridge in pink fog",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/175897"
  },
  {
    "id": "desert-sunset",
    "label": "Desert sunset",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/1126531"
  },
  {
    "id": "desert-stars",
    "label": "Desert stars",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/867419"
  },
  {
    "id": "balloons-dusk",
    "label": "Balloons at dusk",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/628747"
  },
  {
    "id": "big-wave",
    "label": "Big wave",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/1162238"
  },
  {
    "id": "lone-tree",
    "label": "Lone tree",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/1327746"
  },
  {
    "id": "lake-dawn",
    "label": "Lake at dawn",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/1200185"
  },
  {
    "id": "frozen-bubble",
    "label": "Frozen bubble",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/1377005"
  },
  {
    "id": "lavender",
    "label": "Lavender",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/483575"
  },
  {
    "id": "skate-sunset",
    "label": "Skate park",
    "group": "Dreamy",
    "source": "https://pxhere.com/en/photo/21174"
  },
  {
    "id": "confetti",
    "label": "Confetti",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/685594"
  },
  {
    "id": "balloons",
    "label": "Balloons",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/783382"
  },
  {
    "id": "birthday",
    "label": "Birthday candles",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/1098658"
  },
  {
    "id": "cupcakes",
    "label": "Cupcakes",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/893389"
  },
  {
    "id": "fireworks",
    "label": "Fireworks",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/1166826"
  },
  {
    "id": "fireworks-night",
    "label": "Fireworks at night",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/107202"
  },
  {
    "id": "sparkler",
    "label": "Sparkler",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/1081678"
  },
  {
    "id": "champagne",
    "label": "Champagne",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/592965"
  },
  {
    "id": "carnival",
    "label": "Carnival",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/830873"
  },
  {
    "id": "glitter",
    "label": "Glitter",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/1153069"
  },
  {
    "id": "light-ring",
    "label": "Light ring",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/725512"
  },
  {
    "id": "balloon-walk",
    "label": "Balloon walk",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/1097895"
  },
  {
    "id": "pool-balloons",
    "label": "Pool party",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/398900"
  },
  {
    "id": "lanterns",
    "label": "Lanterns",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/675572"
  },
  {
    "id": "lantern-market",
    "label": "Lantern market",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/717427"
  },
  {
    "id": "bokeh",
    "label": "City lights",
    "group": "Party",
    "source": "https://pxhere.com/en/photo/971398"
  },
  {
    "id": "dinner",
    "label": "Dinner",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/4389"
  },
  {
    "id": "feast",
    "label": "Feast",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/492260"
  },
  {
    "id": "pizza",
    "label": "Pizza night",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/818657"
  },
  {
    "id": "tacos",
    "label": "Tacos",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1099912"
  },
  {
    "id": "taco-plate",
    "label": "Taco plate",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1111303"
  },
  {
    "id": "sushi",
    "label": "Sushi",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1099078"
  },
  {
    "id": "sushi-rolls",
    "label": "Sushi rolls",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1099082"
  },
  {
    "id": "barbecue",
    "label": "Barbecue",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/610407"
  },
  {
    "id": "brunch",
    "label": "Brunch",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1193806"
  },
  {
    "id": "cake",
    "label": "Cake",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/785280"
  },
  {
    "id": "strawberries",
    "label": "Strawberries",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1167141"
  },
  {
    "id": "coffee",
    "label": "Coffee",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/847370"
  },
  {
    "id": "cafe",
    "label": "Café",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/99054"
  },
  {
    "id": "cocktails",
    "label": "Cocktails",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1138136"
  },
  {
    "id": "wine-cheese",
    "label": "Wine & cheese",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1362674"
  },
  {
    "id": "tea",
    "label": "Cozy tea",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/3204"
  },
  {
    "id": "garden-table",
    "label": "Garden party",
    "group": "Food & drink",
    "source": "https://pxhere.com/en/photo/1075673"
  },
  {
    "id": "concert",
    "label": "Concert",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/868620"
  },
  {
    "id": "light-show",
    "label": "Light show",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/970908"
  },
  {
    "id": "dance-party",
    "label": "Dance party",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/655306"
  },
  {
    "id": "dj",
    "label": "DJ",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/145322"
  },
  {
    "id": "vinyl",
    "label": "Vinyl",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/41"
  },
  {
    "id": "karaoke",
    "label": "Karaoke",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/595225"
  },
  {
    "id": "guitar",
    "label": "Guitar",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/793620"
  },
  {
    "id": "game-night",
    "label": "Game night",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/791923"
  },
  {
    "id": "chess",
    "label": "Chess",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/1341084"
  },
  {
    "id": "darts",
    "label": "Darts",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/1130888"
  },
  {
    "id": "bowling",
    "label": "Bowling",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/763121"
  },
  {
    "id": "movie-night",
    "label": "Movie night",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/669137"
  },
  {
    "id": "basketball",
    "label": "Basketball",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/813224"
  },
  {
    "id": "game-day",
    "label": "Game day",
    "group": "Music & games",
    "source": "https://pxhere.com/en/photo/100657"
  },
  {
    "id": "beach",
    "label": "Beach sunset",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/1679886"
  },
  {
    "id": "seashells",
    "label": "Seashells",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/1412313"
  },
  {
    "id": "pool",
    "label": "Pool",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/1130496"
  },
  {
    "id": "pool-day",
    "label": "Pool day",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/893394"
  },
  {
    "id": "summer-jump",
    "label": "Summer jump",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/267"
  },
  {
    "id": "picnic",
    "label": "Picnic at sunset",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/503545"
  },
  {
    "id": "campfire",
    "label": "Campfire",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/99185"
  },
  {
    "id": "camping",
    "label": "Camping",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/1071666"
  },
  {
    "id": "stargazing",
    "label": "Stargazing",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/113640"
  },
  {
    "id": "northern-lights",
    "label": "Northern lights",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/1050356"
  },
  {
    "id": "hiking",
    "label": "Hiking",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/119"
  },
  {
    "id": "adventure",
    "label": "Adventure",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/7609"
  },
  {
    "id": "above-clouds",
    "label": "Above the clouds",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/6169"
  },
  {
    "id": "hot-air-balloons",
    "label": "Hot air balloons",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/1281060"
  },
  {
    "id": "road-trip",
    "label": "Road trip",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/839463"
  },
  {
    "id": "flowers",
    "label": "Flowers",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/1418295"
  },
  {
    "id": "night-out",
    "label": "Night out",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/1126218"
  },
  {
    "id": "skyline",
    "label": "Skyline",
    "group": "Outdoors",
    "source": "https://pxhere.com/en/photo/957570"
  },
  {
    "id": "halloween",
    "label": "Halloween",
    "group": "Seasons",
    "source": "https://pxhere.com/en/photo/791236"
  },
  {
    "id": "holidays",
    "label": "Holidays",
    "group": "Seasons",
    "source": "https://pxhere.com/en/photo/1260560"
  },
  {
    "id": "winter",
    "label": "Winter",
    "group": "Seasons",
    "source": "https://pxhere.com/en/photo/1341128"
  }
];
