import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  oceanography: String.raw`
# Tides, currents, the deep sea, and a warming ocean.
## The ocean in numbers
| Fact | Value
| Share of Earth's surface | ~71%
| Share of Earth's water | ~97%
| Average depth | ~3,700 m
| Deepest point | Challenger Deep, Mariana Trench: ~11 km (deeper than Everest is tall)
| Saltiness | ~35 g per kg (3.5%), mostly sodium chloride (from weathered rock, rivers and vents)
## Layers of light
layers: Sunlight zone (0–200 m): photosynthesis; Twilight zone (200–1,000 m): dim; Midnight zone (below 1,000 m): dark but for bioluminescence; Abyss (4,000–6,000 m); Trenches (hadal, to 11 km) | the ocean's zones
- **Phytoplankton**: drifting algae and cyanobacteria: about **half** of Earth's oxygen and the base of ocean food webs
## Tides
- Caused mainly by the **Moon's gravity**, helped by the Sun's: two high tides a day on most coasts
| Tide | When | Size
| Spring | new and full moon (Sun and Moon in line) | biggest
| Neap | quarter moons (at right angles) | smallest
## Currents
- **The Gulf Stream** (and North Atlantic Current): warm water from the Gulf of Mexico toward north-west Europe: Britain and Norway milder than Canada at the same latitude
t: Thermohaline circulation :: the "global conveyor belt", driven by temperature and saltiness: cold, salty, dense water sinks near Greenland and Antarctica and creeps through the deep for centuries
t: Upwelling :: deep, cold, nutrient-rich water rising (Peru, California): rich fisheries
t: El Niño :: the eastern tropical Pacific warms every few years: floods in Peru, drought in Australia and Indonesia; La Niña is its cool opposite
## Waves
- Most waves are made by **wind**; the energy travels, the water mostly goes round in circles
- **Tsunamis**: usually undersea earthquakes; fast and low in deep water, they slow and pile up at the shore
f: v = √{gd} | a tsunami's speed in water of depth d: 4,000 m → ~200 m/s (~700 km/h)
## The sea floor
- **Mid-ocean ridges**: new sea floor as plates pull apart: youngest at the ridges
- **Hydrothermal vents** (found 1977): microbes make food from hydrogen sulfide (chemosynthesis), feeding tube worms, crabs, clams
## A warming ocean
- The ocean has taken in **over 90%** of the extra heat trapped by greenhouse gases: warm water expands, raising sea level
- **Acidification**: pH down ~0.1 since industrialisation: harder for corals and shellfish
`,

  oceanography2: String.raw`
# Currents, coasts, ocean life, and the deep.
## Coasts
t: Rip current :: pulls swimmers straight out: swim parallel to the beach to escape
- **The Bay of Fundy** (Canada): the biggest tides, up to ~16 m: the bay sloshes in time with the tides
- **Mangroves** break waves and trap mud with their roots; nurseries for young fish; big carbon stores
## Wind and rotation
t: Ekman transport :: wind-driven surface water moves at an angle to the wind (right in the north); averaged over depth, at right angles: coastal upwelling
t: Gyres :: vast rings of currents in each ocean basin; the North Pacific gyre gathers the "Great Pacific Garbage Patch" (mostly tiny plastic and old fishing gear: hard to see, hard to clean)
## Layers
t: Thermocline :: a layer where temperature drops fast with depth, dividing the warm surface from the cold deep and limiting mixing
plot: 2+18*exp(-((x/250)^2)) [0,1500] [0,22] | temperature (°C) against depth (m): warm on top, a steep thermocline, then cold
- Most of the ocean is deep, cold (a few degrees above freezing) and dark
## Life
- **Krill**: the Southern Ocean's keystone food for whales, seals, penguins and fish: perhaps the most plentiful wild animal by weight
- **Coral bleaching**: stressed (mostly by heatwaves) corals expel their algae; they can recover if the heat passes quickly
- **Marine snow**: drifting bits of dead life: food for the deep, and carbon carried down
## Exploring
- **Sonar** maps the sea floor by timing echoes; only about a quarter is mapped in fine detail
f: depth = {v × t // 2} | sound at ~1,500 m/s; halve the round-trip time
`,

  oceanography3: String.raw`
# Ocean physics and chemistry, and the ocean's part in climate.
## Moving water
t: Geostrophic current :: the pressure push balances the Coriolis effect, so big currents run along lines of equal sea-surface height
t: Kelvin waves :: trapped along coasts or the equator by Earth's spin; equatorial ones carry warm water east as El Niño begins
t: Internal waves :: along density layers inside the ocean, tens of metres high with barely a surface ripple
- **The Antarctic Circumpolar Current**: the biggest current, right round Antarctica: >100× all rivers combined; keeps Antarctica cold
## Dense water
- Forming sea ice leaves the water below **saltier and denser**, so it sinks: Antarctic Bottom Water, the ocean's densest
f: ρ rises as T falls and S rises | seawater density from temperature and salinity
## Carbon and chemistry
t: Biological pump :: sinking dead organisms and waste carry carbon from the surface to the deep
- The ocean has absorbed about **a quarter** of human CO₂ (land another quarter or more; the rest stays in the air)
t: Carbonate compensation depth :: below it, calcium carbonate shells dissolve (cold, deep, high pressure) before reaching the floor
t: Oxygen minimum zones :: layers too low in oxygen for most animals: growing, since warm water holds less oxygen
## Extremes and features
- **Marine heatwaves**: unusually warm spells; "The Blob" (NE Pacific, 2014–16) killed seabirds, closed fisheries
- **Seamounts**: undersea mountains, often old volcanoes: perhaps >100,000 over 1 km tall, rich in life
## Watching the ocean
- **Argo floats**: ~4,000 robots diving to ~2,000 m and rising every 10 days, measuring temperature and saltiness, reporting by satellite
- Satellites measure sea-surface height (altimetry), temperature and colour (chlorophyll)
`,

  biochem: String.raw`
# Enzymes, energy, and the molecules of life.
## The molecules of life
| Molecule | Made of | Jobs
| Carbohydrates | sugars (glucose) | energy; storage (starch in plants, glycogen in animals); structure (cellulose)
| Lipids | fatty acids + glycerol (triglycerides); steroids (cholesterol) | energy store, membranes, hormones
| Proteins | amino acids joined by peptide bonds | enzymes, structure, transport (haemoglobin)
| Nucleic acids | nucleotides | DNA, RNA
- Starch and cellulose are both glucose, linked differently: we digest starch, not cellulose
## Enzymes
- Mostly **proteins** (a few RNA ribozymes); the substrate fits the **active site** (lock and key; better, induced fit)
- **Too hot**: they denature (weak bonds shaken apart); ours work best ~37 °C
- **pH**: each has a best pH: pepsin ~2 (stomach), trypsin ~8 (intestine)
plot: 2.5exp(-((x-37)/9)^2) [0,70] [0,3] | enzyme activity against temperature: rises, peaks near 37 °C, falls as it denatures
## Protein shape
- Held by **hydrogen bonds**, ionic bonds, disulphide bridges and hydrophobic interactions: α-helices and β-sheets
## Energy
t: ATP :: adenosine triphosphate: breaking off the last phosphate (→ ADP) releases usable energy
flow: glucose → glycolysis (cytoplasm, no oxygen needed, net 2 ATP) → pyruvate → Krebs cycle (mitochondrial matrix) → electron transport chain → most of the ATP
f: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP
- **Photosynthesis's light reactions** split water: all the oxygen we breathe came from split water
## Metals and vitamins
| Need | Does | Lack causes
| Iron (in haem) | carries oxygen in haemoglobin (4 haems; carbon monoxide binds tighter: deadly) | anaemia
| Vitamin C | collagen | scurvy (sailors' citrus)
| Vitamin D | calcium absorption | rickets
| Niacin (B3) | makes NAD⁺ | pellagra
`,

  biochem2: String.raw`
# Enzymes and energy: how metabolism really works.
## Enzyme kinetics
f: v = {V_max[S] // K_m + [S]} | Michaelis–Menten: K_m is the substrate level giving half the top speed (low K_m: tight grip)
plot: 10x/(2+x) [0,20] [0,11] | rate against substrate: rises and levels off at V_max
| Inhibitor | Binds | Beaten by more substrate?
| Competitive | the active site | yes
| Non-competitive | elsewhere | no
t: Allosteric regulation :: a molecule binding away from the active site changes the enzyme; a pathway's end product often switches off its first enzyme (feedback inhibition)
## Making ATP
| Stage | Where | ATP per glucose
| Glycolysis | cytoplasm | 2
| Krebs cycle | mitochondrial matrix | 2
| Oxidative phosphorylation | inner mitochondrial membrane | ~26–28
| Total | | ~30–32
- The **electron transport chain** pumps protons across a membrane; they flow back through **ATP synthase**, a spinning motor (~100 turns a second): Mitchell's chemiosmosis (Nobel 1978)
## Without oxygen
| Organism | Pyruvate becomes
| Muscle | lactate
| Yeast | ethanol + CO₂
## Photosynthesis's dark side
t: Calvin cycle :: turns CO₂ into sugar using ATP and NADPH from the light reactions; its enzyme RuBisCO may be Earth's commonest protein
## Hormones and fuels
| Hormone | Does
| Insulin | cells take up glucose and store it
| Glucagon | liver releases glucose
- **Beta-oxidation**: fatty acids chopped into two-carbon pieces: fat stores > 2× the energy per gram of carbohydrate
## Proteins and cofactors
layers: Primary: the amino acid sequence; Secondary: helices and sheets; Tertiary: the 3D fold; Quaternary: chains together | levels of structure
- Coenzymes (NAD⁺, FAD, CoA) are often made from **vitamins** (niacin → NAD⁺)
`,

  biochem3: String.raw`
# Proteins at work, metabolism's control, and how we study them.
## Haemoglobin
- **Cooperative binding**: each oxygen picked up makes the next easier: an S-shaped curve: loads in the lungs, unloads in tissues
plot: 100x^2.7/(x^2.7+26^2.7); 100x/(x+3) [0,100] [0,105] | haemoglobin's S-curve vs myoglobin's hyperbola (saturation % against oxygen pressure)
- **The Bohr effect** (Christian Bohr, 1904): more CO₂ and acid (busy muscles) → more oxygen released
## Switches
- **Kinases** add phosphates, switching proteins on or off: 500+ in humans; imatinib blocks one (in leukaemia)
- **mTOR**: senses nutrients, controls growth; rapamycin blocks it and lengthens mice's lives
## Pathways
| Pathway | Does | Note
| Pentose phosphate | NADPH, and sugars for DNA/RNA | G6PD deficiency: fragile red cells
| Urea cycle (Krebs and Henseleit, 1932) | ammonia → urea in the liver | the first cycle found
| Gluconeogenesis | new glucose from lactate, amino acids | keeps blood sugar up when fasting
## Folding and disposal
- **Chaperones** help proteins fold; heat-shock proteins multiply under stress
- **Prions**: misfolded proteins making normal ones misfold: mad cow disease, CJD (Prusiner, Nobel 1997)
- **Ubiquitin–proteasome**: tags proteins for destruction and shreds them (Nobel 2004)
## Tools
| Tool | Does | Nobel
| Isotope labelling (carbon-14) | traces atoms through pathways: Calvin's photosynthesis | 1961
| Green fluorescent protein (from a jellyfish) | lights up chosen proteins or cells (Shimomura, Chalfie, Tsien) | 2008
| X-ray crystallography, cryo-EM | protein shapes | 1962, 2017
| Mass spectrometry | identify proteins | 2002
`,
};

export default sheets;
