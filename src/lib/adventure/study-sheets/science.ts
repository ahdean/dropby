import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  science: String.raw`
# Atoms, cells, rocks, weather and the solar system: the first ideas of each science.
## Atoms
| Particle | Charge | Where
| Proton | + | in the nucleus
| Neutron | 0 (none) | in the nucleus
| Electron | − | whizzing round the nucleus
pic: atom | the nucleus (protons and neutrons) at the centre of an atom
t: Element :: one kind of atom only: gold, oxygen, carbon (118 known)
t: Compound :: two or more elements joined: water H₂O, salt NaCl, CO₂
| Symbol | Element | Latin
| Na | sodium | natrium
| Fe | iron | ferrum
| Au · Ag | gold · silver | aurum · argentum
| Pb | lead | plumbum
| S · C · O | sulfur · carbon · oxygen | —
## Matter and change
cycle: solid → melting → liquid → evaporation → gas → condensation → liquid → freezing | changes of state
- Evaporation: liquid → gas · condensation: gas → liquid (dew, clouds)
- Water boils cooler up a mountain: less air pressure (about 70 °C on Everest)
pic: ph | pH: 7 is neutral (pure water), below 7 acid, above 7 base
## Cells and the body
pic: cell | an animal cell
| Part | Job
| Nucleus | holds the DNA, runs the cell
| Mitochondria | the powerhouse: turn food into usable energy
| Cell membrane | lets things in and out
| Chloroplast (plants) | photosynthesis
flow: cell → tissue → organ → organ system → organism | levels of organisation
- **Red blood cells** carry oxygen with haemoglobin (iron makes blood red)
## Plants and animals
f: CO₂ + water + sunlight → sugar + oxygen | photosynthesis: plants take in carbon dioxide through leaf pores
| Active | Called | E.g.
| at night | nocturnal | owls, bats, hedgehogs
| by day | diurnal | most birds, us
| at dawn and dusk | crepuscular | deer, rabbits
## Rocks
cycle: igneous (cooled magma: granite, basalt) → weathered to sediment → sedimentary (layers: sandstone) → heat and pressure → metamorphic (marble, slate) → melted to magma | the rock cycle
## Energy, sound and electricity
- **The Sun** is Earth's main energy source: plants, weather, the water cycle (fossil fuels are ancient sunlight)
- Sound needs something to shake: it can't cross a vacuum (space is silent)
f: V = IR | voltage = current × resistance; resistance is measured in ohms (Ω, after Georg Ohm)
| Quantity | Unit
| Current | amp (A)
| Voltage | volt (V)
| Resistance | ohm (Ω)
| Energy | joule (J)
| Power | watt (W)
| Force | newton (N)
## Earth and sky
layers: Exosphere; Thermosphere (auroras); Mesosphere (meteors burn up); Stratosphere (ozone layer, jets); Troposphere: where we live, and the weather | the atmosphere, top down
- **Seasons** come from the tilt of Earth's axis (23.4°), not its distance: Earth is closest to the Sun in early January
- **Mercury** is closest to the Sun (an 88-day year); **Venus** is hottest (thick CO₂ atmosphere)
pic: planets | the eight planets in order from the Sun
`,

  science2: String.raw`
# Air, plants, materials, the body and the living world.
## Air
bars: Nitrogen 78; Oxygen 21; Argon 0.93; Carbon dioxide 0.04 | the air (%)
## Photosynthesis and respiration
f: 6CO₂ + 6H₂O →[light] C₆H₁₂O₆ + 6O₂ | photosynthesis: chlorophyll in chloroplasts catches the light
f: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + energy | respiration: the reverse, in every cell's mitochondria
- Almost all the oxygen we breathe was made by photosynthesis
pic: plantCell | a plant cell: wall, chloroplasts, big vacuole
## Matter
| State | Particles | Shape and volume
| Solid | packed, vibrate in place | fixed shape and volume
| Liquid | close, slide past each other | takes the container's shape, fixed volume
| Gas | far apart, fast | fills any container
| Plasma | hot, charged | stars, lightning
| Physical change | Chemical change
| no new substance; reversible | a new substance forms
| melting, dissolving, cutting | rusting (iron oxide), burning, cooking, rotting
t: Diffusion :: particles spread from where there are more to where there are fewer: a smell crossing a room, oxygen into the blood
## Heat
| Way | How | E.g.
| Conduction | through touching particles | a metal spoon in tea gets hot (metal conducts; plastic insulates)
| Convection | warm fluid rises, cool sinks | a radiator warms a room
| Radiation | infrared waves, even through space | the Sun's warmth
## The body
| Organ | Job
| Kidneys | filter the blood (~180 L a day), make urine
| Liver | cleans the blood, makes bile, stores sugar
| Lungs | oxygen in, CO₂ out (via alveoli)
| Heart | pumps blood: 4 chambers
| Small intestine | absorbs digested food
- **Vaccines** train the immune system with a harmless germ or a piece of one: Jenner's smallpox vaccine (1796) used cowpox; smallpox was wiped out in 1980
## Ecosystems
flow: grass (producer) → rabbit (primary consumer) → fox (secondary consumer) → eagle | a food chain starts with a producer: only ~10% of energy passes up each step
- Decomposers (fungi, bacteria) recycle the dead
## Rocks and fossils
- **Sedimentary** rock: layers pressed together (sandstone, limestone, shale): where fossils are found
- Igneous: cooled magma · metamorphic: changed by heat and pressure
## The Moon
- **Phases**: we see different amounts of its sunlit half as it orbits (29.5 days)
flow: new → waxing crescent → first quarter → waxing gibbous → full → waning gibbous → last quarter → waning crescent
- Eclipses: a lunar eclipse needs a full moon (Earth's shadow on it); a solar eclipse a new moon
pic: eclipse | a solar eclipse: the Moon between the Sun and Earth
## Evolution
- **Charles Darwin**, *On the Origin of Species* (1859): evolution by natural selection; Alfred Russel Wallace had the same idea (1858)
flow: variation → more young than can survive → the best-suited survive and breed → their traits spread
`,

  science3: String.raw`
# How science works, and big ideas from all the sciences.
## The scientific method
cycle: observe → question → hypothesis → predict → experiment → analyse → conclude, share, repeat | science goes round, not in a line
t: Hypothesis :: a testable explanation; it must be falsifiable: some observation could show it false (Karl Popper)
t: Theory :: a well-tested explanation of many facts (evolution, relativity): not "just a guess"
t: Law :: a description of what always happens, often an equation (gravitation, conservation of mass)
## Fair tests
| Variable | What it is
| Independent | the one you change on purpose
| Dependent | the one you measure
| Control variables | kept the same, so the test is fair
t: Control group :: treated the same in every way except the thing tested: without one you can't tell what caused the result
- Repeat measurements; random allocation; blinding (who gets what is hidden)
t: Peer review :: other experts check a study before publication; replication by other labs is the deeper test
## Stories of science
line: 1750s Linnaeus: two-part names (genus + species); 1780s Lavoisier: mass is conserved in reactions; 1847 Semmelweis: hand-washing stops childbed fever (rejected for years); 1859 Darwin: natural selection; 1869 Mendeleev's periodic table leaves gaps for unknown elements; 1912 Wegener: continental drift; 1960s sea-floor spreading confirms plate tectonics
- Mendeleev predicted gallium, scandium and germanium, found soon after, just as he said
## Big ideas in physics and chemistry
f: mass of reactants = mass of products | conservation of mass: atoms are rearranged, never made or destroyed
- **Entropy**: how spread out and disordered energy is; left alone it grows (ice melts in a warm room, never the reverse)
- Energy is conserved: it changes form but the total stays the same
t: Why the sky is blue :: Rayleigh scattering: air scatters short (blue) wavelengths more than long (red); at sunset the light crosses more air and the blue is scattered away
## The living world
f: Homo sapiens = genus + species | binomial names (Linnaeus, 1750s), the genus capitalised, both in italics
layers: Domain; Kingdom; Phylum; Class; Order; Family; Genus; Species | the ranks, broad to narrow ("Dear King Philip Came Over For Good Soup")
## The Earth
- **Plate tectonics**: Earth's crust is in moving plates: it explains earthquakes, volcanoes, mountains and drifting continents
pic: earthLayers | crust, mantle, outer core (liquid), inner core (solid)
## Energy
| Renewable | Not renewable
| wind, solar, hydro (water), tidal, geothermal, biomass | coal, oil, natural gas (fossil fuels: millions of years to form), uranium
## Units and scales
| Prefix | × | E.g.
| giga (G) | 10⁹ | gigabyte
| mega (M) | 10⁶ | megawatt
| kilo (k) | 10³ | kilogram
| centi (c) | 10⁻² | centimetre
| milli (m) | 10⁻³ | millilitre
| micro (μ) | 10⁻⁶ | micrometre (a cell ~10 μm)
| nano (n) | 10⁻⁹ | nanometre (an atom ~0.1 nm)
`,
};

export default sheets;
