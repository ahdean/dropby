import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  geography: String.raw`
# The world's records, its capitals, and the lines we draw on the globe.
## Lines on the globe
t: Latitude :: how far north or south: 0° at the Equator to 90° at the poles (lines run east–west)
t: Longitude :: how far east or west: 0° at the Prime Meridian (Greenwich, London, set in 1884) to 180°
| Line | Latitude | Note
| Arctic Circle | 66.6° N | midnight sun at the June solstice
| Tropic of Cancer | 23.4° N | Sun overhead at noon on the June solstice
| Equator | 0° | through Ecuador, Brazil, Kenya, Indonesia
| Tropic of Capricorn | 23.4° S | Sun overhead in December
| Antarctic Circle | 66.6° S | 24-hour daylight in December
pic: globe | latitude and longitude
- 15° of longitude = 1 hour of time; time zones count from Greenwich
## Record breakers
| Record | Holder
| Highest mountain | Everest, 8,849 m (Nepal–China border)
| Most water in a river | the Amazon: a fifth of all river water reaching the sea
| Longest river | the Nile (~6,650 km); some measures say the Amazon
| Largest desert | Antarctica (a desert is dry, not hot); largest hot desert: the Sahara
| Largest island (not a continent) | Greenland, ~2.2 million km², mostly ice
| Deepest point | Challenger Deep, Mariana Trench, Pacific, ~11 km
| Deepest lake | Baikal, Siberia, 1.6 km: a fifth of unfrozen fresh surface water
| Longest mountain range on land | the Andes, ~7,000 km, South America (top: Aconcagua)
| Most people | India, 1.4+ billion (passed China in 2023)
| Smallest country | Vatican City, 0.44 km², inside Rome
| Most countries | Africa, 54
## Capitals
| Country | Capital
| Canada | Ottawa (chosen by Queen Victoria, 1857)
| Brazil | Brasília (built from scratch, late 1950s)
| Australia | Canberra
| USA | Washington, D.C.
| Argentina | Buenos Aires
| South Africa | Pretoria, Cape Town, Bloemfontein (three)
| Egypt | Cairo
| Russia | Moscow
| South Korea | Seoul
| Indonesia | Jakarta
## Continents and countries
bars: Asia 4.8; Africa 1.5; Europe 0.75; N. America 0.6; S. America 0.43; Oceania 0.045 | people (billions)
- Countries in two continents: **Turkey** (Istanbul straddles the Bosphorus), Russia, Kazakhstan, Egypt (Sinai)
- The Urals, the Caucasus and the Bosphorus mark Europe's eastern edge
## Mountains and rivers by continent
| Continent | Highest peak | Great river
| Asia | Everest 8,849 m | Yangtze
| South America | Aconcagua 6,961 m | Amazon
| North America | Denali 6,190 m | Mississippi
| Africa | Kilimanjaro 5,895 m | Nile
| Europe | Elbrus 5,642 m | Volga
| Antarctica | Vinson 4,892 m | (none: ice)
| Australia | Kosciuszko 2,228 m | Murray
`,

  geography2: String.raw`
# Capitals, rivers, seas, mountains and climates around the world.
## Capitals (and the bigger city that isn't)
| Country | Capital | Biggest city
| Australia | Canberra (parliament from 1927) | Sydney
| Turkey | Ankara (Atatürk, 1923) | Istanbul
| Canada | Ottawa | Toronto
| Brazil | Brasília | São Paulo
| USA | Washington, D.C. | New York
| Switzerland | Bern | Zurich
| Nigeria | Abuja | Lagos
| Pakistan | Islamabad | Karachi
| Vietnam | Hanoi | Ho Chi Minh City
| Morocco | Rabat | Casablanca
## Rivers
| River | Length | Flows into
| Nile | 6,650 km | Mediterranean
| Amazon | ~6,400 km | Atlantic (the most water)
| Yangtze | 6,300 km | East China Sea
| Danube | 2,850 km | Black Sea: through or along 10 countries, 4 capitals (Vienna, Bratislava, Budapest, Belgrade)
| Rhine | 1,230 km | North Sea
| Ganges | 2,525 km | Bay of Bengal
## Seas, deserts and islands
- **Dead Sea**: ~34% salt, ten times the ocean's; its shore is the lowest land on Earth (−430 m)
- **Sahara** (Africa): the largest hot desert, about the size of the USA
- **Indonesia**: over 17,000 islands; on the Ring of Fire (Krakatoa, Tambora)
- **Kilimanjaro** (Tanzania): a dormant volcano, 5,895 m, glaciers shrinking near the Equator
## Time and coastlines
- Most time zones: **France**, 12 (13 with its Antarctic claim), thanks to its overseas territories; Russia has 11
- Longest coastline: **Canada**, ~200,000 km, with its Arctic islands
## Latitude and climate
- Latitude: how far north or south of the Equator, 0° to 90°
layers: Polar (66–90°): ice and tundra; Temperate (35–66°): four seasons; Subtropical (23–35°): hot deserts on the west sides of continents; Tropical (0–23°): hot, wet, rainforests | climate belts by latitude
t: Monsoon :: seasonal winds that bring heavy rain: India's summer monsoon gives ~¾ of its yearly rain (winds blow from the warm ocean in summer, from the land in winter)
## World climates
| Climate | Where
| Tropical rainforest | Amazon, Congo, Indonesia
| Savanna | East Africa, northern Australia
| Hot desert | Sahara, Arabia, central Australia
| Mediterranean (hot dry summers) | Mediterranean, California, Cape Town, Perth
| Temperate oceanic | Britain, New Zealand
| Continental (cold winters) | Russia, Canada, northern USA
| Tundra and ice | the Arctic, Antarctica
`,

  geography3: String.raw`
# Human and physical geography: people, landforms, climates and maps.
## Population
pic: spread | populations grow, then level off
flow: stage 1: high births and deaths → stage 2: deaths fall, population booms → stage 3: births fall → stage 4: both low, population steady → stage 5: births below deaths | the demographic transition
f: replacement fertility ≈ 2.1 children per woman | many rich countries now fall below it
t: Gini coefficient :: how unequal incomes are: 0 everyone equal, 1 (or 100) one person has everything (South Africa ~0.63, Sweden ~0.29)
- Cities first grew along rivers: water, fertile soil and transport: Mesopotamia (Tigris, Euphrates), Egypt (Nile), the Indus, the Yellow River
## Plates and volcanoes
- **The Ring of Fire**: a horseshoe of volcanoes and earthquake zones round the Pacific: ~¾ of active volcanoes, 90% of earthquakes
| Boundary | Plates | Makes
| Divergent | move apart | mid-ocean ridges, rift valleys (Iceland, East Africa)
| Convergent | collide | mountains (Himalayas), trenches and volcanoes (Andes, Japan)
| Transform | slide past | earthquakes (San Andreas)
## Landforms
t: Fjord :: a long, deep sea inlet carved by a glacier (Norway: the Sognefjord, 200+ km)
t: Delta :: where a river drops its sediment at the sea; the biggest, the Ganges–Brahmaputra, mostly in Bangladesh: fertile, crowded, prone to floods and cyclones
t: Rain shadow :: the dry side of mountains: air rises, cools, drops its rain on the windward side, and comes down dry (Atacama, Death Valley)
- **The Atacama** (Chile): one of the driest places on Earth; some stations have never recorded rain
- Glaciers also leave U-shaped valleys, cirques, moraines; rivers carve V-shaped valleys, meanders, oxbow lakes
## Climate types (Köppen)
| Code | Climate
| A (Af) | tropical (rainforest)
| B (BWh) | dry (hot desert)
| C (Csa) | temperate (Mediterranean)
| D | continental (cold winters)
| E | polar (tundra, ice cap)
- Köppen classifies climates by temperature and rainfall
## Borders
- **Lesotho** is entirely surrounded by South Africa; so are San Marino and Vatican City by Italy
- Landlocked countries: 44, e.g. Bolivia, Switzerland, Mongolia, Ethiopia
## Time
- **International Date Line**: roughly 180° longitude, zigzagging round countries; cross it heading west and you skip a day
f: 360° ÷ 24 h = 15° an hour
## Maps
| Projection | Keeps | Distorts
| Mercator (1569) | shapes and directions (for navigation) | areas: Greenland looks as big as Africa (really 14× smaller)
| Gall–Peters | true areas (Africa at its true size) | shapes: stretched
| Robinson, Winkel tripel | a compromise | a little of everything
- Every flat map distorts the round Earth somehow
`,
};

export default sheets;
