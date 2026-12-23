/**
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

export const EVENT_PRESETS: readonly EventPreset[] = [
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
