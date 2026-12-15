import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  modern: String.raw`
# Relativity, quanta and the nucleus: physics after 1900.
## Special relativity (Einstein, 1905)
- The speed of light is the same for everyone, however they move: c ≈ 300,000 km/s
- Moving clocks run **slow** (time dilation); moving objects are shorter along their motion
f: E = mc² | mass and energy convert: 1 g ≈ 20,000 tonnes of TNT
- **GPS** satellites correct for relativity (speed and gravity), or they'd drift kilometres a day
## Quanta
f: E = hf | a photon's energy: blue photons carry more than red
- **Photoelectric effect** (Einstein, 1905; his Nobel): light frees electrons only above a threshold frequency, however bright: each photon acts alone
- **Wave–particle duality**: light and matter interfere like waves and arrive like particles
f: Δx·Δp ≥ {ħ // 2} | Heisenberg's uncertainty principle (1927): built into nature
- **Energy levels**: electrons only have certain energies; jumps give each element's fingerprint colours
- **Schrödinger's cat** (1935): alive and dead until observed: meant to show how strange superposition is
## The nucleus
| Radiation | Is | Stopped by
| Alpha α | helium nucleus (2p + 2n) | paper
| Beta β | an electron | aluminium
| Gamma γ | high-energy light | thick lead
pic: halfLife | after each half-life half remains: carbon-14's is ~5,730 years
f: N = N₀(½)^{t/T½}
| Reaction | Is | Powers
| Fission | splitting heavy nuclei (U-235 + n → fragments + 2–3 n): a chain reaction | power stations, atom bombs
| Fusion | joining light nuclei (hydrogen → helium) | the Sun and stars
## Inside the proton
- Protons and neutrons are made of **quarks**: proton = up, up, down; neutron = up, down, down; never found alone
## Black holes
f: r_s = {2GM // c²} | the event horizon's radius: the Sun as a black hole: ~3 km
## Who and when
line: 1900 Planck's quanta; 1905 Einstein: special relativity, photons; 1911 Rutherford's nucleus; 1913 Bohr's atom; 1915 general relativity; 1927 Heisenberg's uncertainty; 1935 Schrödinger's cat; 1938 fission discovered; 1964 quarks proposed
`,

  modern2: String.raw`
# Relativity and the atom in more depth.
## Special relativity
f: γ = {1 // √{1 − v²/c²}} | the Lorentz factor: 87% of c → γ = 2
plot: 1/sqrt(1-x^2) [0,0.99] [0,8] | γ against v/c: it shoots up near the speed of light
f: Δt = γΔt₀ ;  L = {L₀ // γ} | time dilation · length contraction
- **Muons** made high in the atmosphere (half-life 1.5 μs) reach the ground: their clocks run slow as seen from Earth
## General relativity (1915)
- Gravity is mass and energy **curving spacetime**: "Spacetime tells matter how to move; matter tells spacetime how to curve" (Wheeler)
- **1919 eclipse**: Eddington measured starlight bending round the Sun: Einstein world-famous overnight
- Also: Mercury's orbit, gravitational time dilation, black holes, gravitational waves
## The atom
flow: Thomson's plum pudding (1897) → Rutherford's nucleus (1911) → Bohr's orbits (1913) → quantum orbitals (1926)
- **Rutherford's gold foil**: a few alphas bounced straight back, "as if you fired a 15-inch shell at tissue paper and it came back": a tiny, dense, positive nucleus
f: Eₙ = −{13.6 eV // n²} | Bohr's hydrogen: sharp lines from jumps between set levels
- **Compton scattering** (1923): X-rays lose energy (longer λ) bouncing off electrons: photons carry momentum
f: p = {h // λ}
## Nuclear physics
f: n → p + e⁻ + ν̄ | beta-minus decay: carbon-14 → nitrogen-14 (radiocarbon dating)
f: (½)³ = ⅛ | after three half-lives
t: Mass defect :: a nucleus weighs less than its parts: the missing mass is binding energy (helium ~0.7% lighter: fusion's energy)
f: E = Δm·c²
- The **strong nuclear force** holds protons together against their repulsion: strongest of the four, but only reaching a nucleus's width
pic: atom | the nucleus and electrons
`,

  modern3: String.raw`
# Particles, forces, and the edges of physics.
## The Standard Model
| Particles | Members
| Quarks (6) | up, down, charm, strange, top, bottom
| Leptons (6) | electron, muon, tau, and their neutrinos
| Force carriers | photon (electromagnetism), gluons (strong), W and Z (weak)
| Higgs boson | gives fundamental particles mass (CERN, 2012; Higgs and Englert, Nobel 2013)
- **Proton** = up + up + down · neutron = up + down + down: quarks never seen alone
## The four forces
| Force | Carrier | Strength (relative) | Range
| Strong | gluons | 1 | ~a nucleus
| Electromagnetic | photon | 1/137 | infinite
| Weak | W, Z | ~10⁻⁶ | tiny
| Gravity | (graviton?) | ~10⁻³⁸ | infinite
- At high energy electromagnetism and the weak force merge: the **electroweak** force
## Antimatter and neutrinos
- Matter + antimatter **annihilate** into energy: PET scanners detect the gamma rays from positrons in the body
- **Neutrinos**: almost massless, neutral, barely interact: trillions from the Sun pass through you every second
## Spacetime
- **LIGO** (2015): gravitational waves from two black holes merging stretched its 4 km arms by < 1/1,000 of a proton
- **Hawking radiation**: black holes slowly lose mass (far too faint to see for stellar ones)
- **Twin paradox**: the travelling twin turns round, so their situations differ: they really do come home younger
## Precision and light
- **QED** (Feynman, Schwinger, Tomonaga): light and charged matter; predicts the electron's magnetism to better than 1 part in a billion
- **Cherenkov radiation**: the blue glow in reactor water: particles outrunning light in water (~75% of c): an optical sonic boom
## Reactors
- Each fission frees 2–3 neutrons; **control rods** soak up neutrons so on average exactly one causes another fission: steady
`,

  climate: String.raw`
# The greenhouse effect, feedbacks, oceans, storms and ice ages.
## The greenhouse effect
flow: sunlight (mostly visible) passes through the air → warms the ground → the ground gives off infrared → CO₂ and water vapour absorb it and send some back down → warmer surface
f: without it ~−18 °C ;  with it ~15 °C | Earth's average temperature
- More CO₂ raises the height heat escapes from, where it's colder, so less escapes until the planet warms
- **Water vapour** is the biggest greenhouse gas overall but follows temperature (a feedback), amplifying CO₂'s warming
## The evidence
- **The Keeling Curve** (Mauna Loa since 1958): ~315 ppm then, 420+ now; a yearly wiggle as northern forests breathe in each summer
plot: 315+1.6x+0.012x^2 [0,66] [300,440] | CO₂ (ppm) since 1958, roughly (without the yearly wiggle)
- Warming since the late 1800s: ~**1–1.5 °C**, most since the 1970s
- **Ice cores** (800,000 years): air bubbles and chemistry: CO₂ and temperature rise and fall together
## Feedbacks and sensitivity
t: Climate sensitivity :: eventual warming from doubling CO₂: likely ~2.5–4 °C (feedbacks included)
t: Albedo :: reflectivity: fresh snow 80–90%, dark ocean ~6%: melting sea ice bares dark water: the ice–albedo feedback
## Natural drivers
- **Milankovitch cycles**: slow changes in orbit and tilt set the ice ages' rhythm; CO₂ and ice amplify them
- **Big eruptions** cool for a year or two: sulphate droplets in the stratosphere (Pinatubo 1991: −0.5 °C); volcanic CO₂ is tiny beside people's
## Oceans
- **Sea level** rises as seawater expands when warmed and land ice melts (floating ice melting barely matters)
- **Ocean acidification**: absorbed CO₂ makes carbonic acid: pH 8.2 → 8.1 (~30% more acidic): shells harder to build
- **The Atlantic overturning** (with the Gulf Stream) carries warm water north: keeps north-west Europe mild; meltwater could weaken it
- **Carbon sinks**: land and ocean soak up about half of human CO₂ each year
## Storms
- **Hurricanes** feed on warm seawater evaporating and condensing (sea above ~26 °C); warmer oceans raise their potential strength (Emanuel)
- **Coriolis**: northern storms spin anticlockwise, southern clockwise
## Weather vs climate
- Weather is day to day; climate is the long-run average (30 years): "climate is what you expect, weather is what you get"
- **Paris Agreement**: well below 2 °C, ideally 1.5 °C
`,

  climate2: String.raw`
# Weather systems, feedbacks, the carbon cycle, and the evidence.
## Weather systems
t: Jet stream :: a fast river of wind high up that steers storms; when it loops and stalls, weather gets stuck
t: Urban heat island :: cities warmer than the countryside (dark surfaces, buildings, waste heat); parks and pale roofs help
## Greenhouse gases compared
| Gas | Lifetime | Warming per kg vs CO₂ (20 years) | Main sources
| CO₂ | centuries to millennia | 1 | burning fossil fuels (volcanoes ~1% as much)
| Methane CH₄ | ~a decade | ~80 | livestock, wetlands, gas leaks, rice
| Nitrous oxide N₂O | ~120 years | ~270 | fertiliser
| Water vapour | days | (a feedback) | evaporation
## Feedbacks
| Feedback | Sign | How
| Ice–albedo | amplifies | melting ice bares darker surfaces: the Arctic warming 3–4× faster
| Water vapour | amplifies | warmer air holds more
| Clouds | both | low clouds cool, high thin ones warm: a big uncertainty
| Permafrost carbon | amplifies | thawing soils (holding ~2× the air's carbon) release CO₂ and methane
| Planck (radiation) | dampens | a warmer Earth radiates more
## The carbon cycle
- CO₂ lingers: much absorbed within decades, but a good share stays for millennia: the warming lasts
cycle: air → photosynthesis → plants and soil → decay, fire, respiration → air | the fast carbon cycle (plus ocean exchange)
## Reading the past
| Archive | Reaches back
| Thermometers | ~1850
| Tree rings (dendroclimatology) | thousands of years
| Corals, lake sediments | thousands
| Ice cores | 800,000 years
| Ocean sediments | millions
## Now and next
- Sea level: ~20 cm since 1900; now ~**4 mm a year** and speeding up
- Climate models are tested on the past: 1970s–80s models projected today's warming well
- **Paris Agreement** (2015): well below 2 °C, aiming for 1.5 °C; pledges raised every five years
`,

  climate3: String.raw`
# Climate physics, carbon budgets, tipping points, and fixes.
## Energy balance
f: ΔF = 5.35 ln{C // C₀} W/m² | radiative forcing from CO₂: doubling → ~3.7 W/m²
f: ΔT = λ·ΔF | warming = sensitivity × forcing
f: σT⁴ | Stefan–Boltzmann: Earth radiates heat away; balance needs ~255 K at the top
- **Earth's energy imbalance**: ~1 W/m² more in than out, mostly into the ocean
t: Transient climate response :: the warming when CO₂ doubles at 1% a year: lower than the long-run value, as the deep ocean still absorbs heat
## Water and warmth
f: ~7% more water vapour per °C | the Clausius–Clapeyron relation: heavier downpours
## Fingerprints
- **The stratosphere cools as the surface warms**: CO₂ up high radiates heat to space; a brighter Sun would warm both
- The Sun's brightness varies only ~**0.1%** over its 11-year cycle, flat or falling while warming continued
## Budgets
t: Carbon budget :: CO₂ we can still emit for a temperature limit: warming rises roughly in step with cumulative emissions
plot: 0.45x [0,4] [0,2] | warming (°C) roughly proportional to total CO₂ emitted (thousand Gt)
## Tipping points
| Candidate | Risk
| West Antarctic Ice Sheet | sits on bedrock below sea level: unstable; ~3+ m of sea level over centuries
| Greenland Ice Sheet | ~7 m if all melted
| Amazon dieback | forest to savanna
| Atlantic overturning | weakening or collapse
| Permafrost | carbon release
## Responses
| Approach | Does | Catch
| Cutting emissions | stops adding CO₂ | the main answer
| Carbon capture and storage | catches CO₂ (chimneys or air) and buries it | costly, small so far
| Stratospheric aerosols | reflect sunlight, like a volcano | no CO₂ removed; stopping suddenly → rapid warming
| Afforestation | trees absorb CO₂ | land, permanence
## History
line: 1824 Fourier: the atmosphere keeps Earth warm; 1856 Eunice Foote: CO₂ traps heat; 1859 Tyndall measures it; 1896 Svante Arrhenius: doubling CO₂ → 5–6 °C (today: ~3 °C); 1958 the Keeling Curve begins; 1988 the IPCC founded; 2015 the Paris Agreement
`,
};

export default sheets;
