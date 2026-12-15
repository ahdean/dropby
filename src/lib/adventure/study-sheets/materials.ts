import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  materials: String.raw`
# Metals, semiconductors, crystals, ceramics and polymers: why materials behave as they do.
## Bonds decide behaviour
| Bond | Material | So it is
| Metallic: a free-flowing electron sea | metals | conductive, shiny, bends instead of shattering
| Ionic | salts (NaCl), ceramics | hard, brittle, high melting
| Covalent network | diamond, silicon | very hard (diamond), semiconducting (Si)
| Covalent chains + weak forces between | polymers | flexible, low melting
- **NaCl**: each ion surrounded by 6 of the other kind in a cubic lattice: salt grains are little cubes
## Bands
| Material | Band gap | Conducts
| Metal | none | well; worse when hot (vibrating atoms scatter electrons)
| Semiconductor | small (Si 1.1 eV) | a little; better when hot or lit (more carriers)
| Insulator | large (diamond ~5.5 eV) | hardly
## Doping and junctions
| Dopant in Si | Outer electrons | Makes
| Phosphorus | 5 | n-type: extra free electrons
| Boron | 3 | p-type: "holes"
- **p–n junction**: current flows easily one way only: a diode; also transistors, LEDs, solar cells
- **LEDs**: electrons drop across the gap and give off photons: bigger gap → bluer light (the blue LED: Nobel 2014)
f: E = {hc // λ} ≈ {1240 // λ(nm)} eV
## Crystals and their flaws
f: nλ = 2d sin θ | Bragg's law: X-ray diffraction reveals atomic spacing (it showed DNA's helix)
- **Dislocations** (line defects) moving let metals bend; carbon atoms in steel, grain boundaries and alloying pin them: stronger
- **Glass** is amorphous: no long-range order (old windows sag? a myth: they were made uneven)
## Carbon's forms
| Form | Structure | Property
| Diamond | rigid 3D network | the hardest natural material
| Graphite | stacked flat sheets that slide | pencils, lubricant
| Graphene (2004, sticky tape; Nobel 2010) | one honeycomb layer | very strong, conducts very well
| Nanotubes | rolled graphene | strong, metal or semiconductor
## Materials in use
| Material | Is
| Alloys | bronze (copper + tin), brass (copper + zinc), stainless steel (iron + chromium)
| Ceramics | porcelain: hard, heat-resistant, brittle (cracks spread)
| Polymers | long repeating chains (polyethylene: thousands of units); tangled or aligned chains make soft or tough plastic
| Superconductors | zero resistance when cold; expel magnetic fields (Meissner): MRI coils
## Batteries
flow: charging pushes lithium ions into the graphite anode → using the battery lets them flow back through the electrolyte to the metal-oxide cathode | the lithium-ion battery
`,

  materials2: String.raw`
# Stiffness, strength, defects, heat treatment and corrosion.
## Stress and strain
f: σ = {F // A} ;  ε = {ΔL // L} ;  E = {σ // ε} | stress, strain, Young's modulus (stiffness)
| Material | Young's modulus
| Steel | ~200 GPa
| Aluminium | ~70 GPa
| Glass | ~70 GPa
| Wood (along the grain) | ~10 GPa
| Rubber | ~0.01–0.1 GPa
plot: 2x; 0.8+0.3x [0,3] [0,2] | a stress–strain sketch: the steep elastic line, then yielding into plastic flow
| Term | Means
| Elastic | springs back
| Yield strength | where permanent bending starts
| Ultimate strength | the most stress it takes
| Ductile | bends a lot before breaking (copper wire)
| Brittle | snaps (glass, cast iron)
| Toughness | energy absorbed before breaking
| Hardness | resists scratching and denting
## Defects and strength
- Metals bend because **dislocations** glide; a defect-free metal would be far stronger but brittle
- **Work hardening**: bending a paperclip multiplies and tangles dislocations: harder, more brittle; **annealing** (heating) undoes it
## Heat treatment of steel
flow: heat red-hot → quench in water (traps hard, brittle martensite) → temper (reheat gently: some hardness traded for toughness)
## Plastics and composites
| Kind | Heated | E.g.
| Thermoplastic | softens, can be reshaped | polyethylene, nylon, PET
| Thermoset | chars, doesn't melt (cross-linked network) | epoxy, Bakelite
| Elastomer | stretchy | rubber
t: Composite :: strong fibres in a binding matrix: carbon fibre (aircraft, bikes, wind turbine blades), reinforced concrete, fibreglass
## Failure
t: Fatigue :: cracks growing under many loads below the breaking strength: the de Havilland Comet airliners (1954), cracks at window corners
- Creep: slow stretching under load at high temperature (turbine blades)
## Corrosion
- Iron corrodes faster in **salt water** (salt helps the electrochemistry): salted roads rust cars
- **Stainless steel**: ≥ ~10.5% chromium forms a self-healing oxide layer
- **Galvanising**: a zinc coating corrodes first, protecting steel even where scratched (sacrificial protection)
## Silicon
- Chips: silicon purified to better than 99.9999999% ("nine nines"), then doped
`,

  materials3: String.raw`
# Electronic, optical, smart and quantum materials.
## Band gaps
| Gap | Material | E.g.
| None | metal | copper
| Small (~1 eV) | semiconductor | silicon 1.1 eV, GaAs 1.4 eV
| Large (> 4 eV) | insulator | diamond ~5.5 eV, glass
## Light into electricity, and back
- **Solar cells**: light frees electrons; the p–n junction pushes them one way: good silicon panels ~20%
- **Perovskite solar cells**: lab efficiency from < 4% to > 25% in about a decade; cheap but they wear out faster
- **Quantum dots**: nanocrystals whose colour depends on size: smaller → bluer (confinement widens the gap; Nobel 2023)
- **LCDs**: liquid crystals twist polarised light under a voltage: each pixel a shutter between polarisers, lit from behind
## Smart materials
| Material | Trick | Used in
| Piezoelectric (quartz) | voltage when squeezed, and the reverse | quartz watches: 32,768 vibrations a second
| Shape-memory alloy (nitinol) | returns to its shape when warmed | stents, bendable glasses frames
| Metamaterials | structure, not chemistry, gives powers like negative refraction | cloaking research, antennas
| Thermochromic | changes colour with heat | mood rings
f: 32,768 = 2¹⁵ | halve it 15 times to get one tick a second
## Superconductors
- **Meissner effect**: field pushed out: a magnet floats over a superconductor cooled in liquid nitrogen
| Type | In a magnetic field
| Type I | expels it completely, until it fails
| Type II | lets it in as tiny current whirlpools (vortices), staying superconducting in strong fields: MRI and accelerator magnets
line: 1911 Kamerlingh Onnes: mercury at 4 K; 1933 the Meissner effect; 1957 BCS theory: electron pairs; 1986 high-temperature cuprates; 1987 above 77 K (liquid nitrogen)
## Quantum materials
- **Topological insulators**: insulating inside, conducting on the surface, protected by symmetry (Nobel 2016 for the ideas)
- **Carbon nanotubes**: rolled graphene: very strong for their weight; metallic or semiconducting by how they're rolled
- **Graphene**: electrons move as if massless
`,

  organic: String.raw`
# Carbon's chains and rings: alkanes, alcohols, acids, esters and polymers.
## Why carbon
- Carbon makes **4 bonds** (4 outer electrons), including to other carbons: endless chains and rings, millions of compounds
## Naming by length
| Carbons | Stem | Alkane | Formula
| 1 | meth- | methane (natural gas) | CH₄
| 2 | eth- | ethane | C₂H₆
| 3 | prop- | propane | C₃H₈
| 4 | but- | butane | C₄H₁₀
| 5 | pent- | pentane | C₅H₁₂
| 6 | hex- | hexane | C₆H₁₄
> Monkeys Eat Peeled Bananas: meth, eth, prop, but
f: CₙH₂ₙ₊₂ ;  CₙH₂ₙ | alkanes (single bonds) · alkenes (a C=C double bond: more reactive)
## Functional groups
| Group | Family | E.g.
| C=C | alkene | ethene C₂H₄ → polythene
| −OH | alcohol | ethanol C₂H₅OH (drinks); methanol (poisonous)
| −COOH | carboxylic acid | ethanoic (acetic) acid: vinegar
| −COO− | ester | fruity smells and flavourings
| −NH₂ | amine | related to ammonia; amino acids have −NH₂ and −COOH
| −CHO | aldehyde | methanal
| C=O in a chain | ketone | acetone
## Rings
- **Benzene** C₆H₆: six carbons in a flat ring, electrons shared all round (Kekulé dreamed of a snake biting its tail)
pic: benzene | benzene's ring
## Shapes
t: Isomers :: same formula, different structure: butane and isobutane (C₄H₁₀, straight and branched)
t: Chiral :: mirror-image molecules that can't be superimposed (enantiomers), like left and right hands
## Reactions
f: CH₄ + 2O₂ → CO₂ + 2H₂O | complete combustion; too little oxygen gives carbon monoxide and soot
f: C₆H₁₂O₆ | glucose: made by photosynthesis, burned in respiration
## Polymers and soap
t: Polymer :: long chains of repeating units: plastics, proteins, DNA
t: Soap :: a water-loving head and an oil-loving tail: tails grab grease, heads face water, grease leaves in micelles
`,

  organic2: String.raw`
# Naming, functional groups, reactions and polymers.
## Naming (IUPAC)
flow: find the longest chain (the stem) → name the bonds (-ane, -ene) → add the group's suffix → number the carbons so the group gets the lowest number
| Molecule | Name
| CH₃CH₂CH₂OH | propan-1-ol
| CH₃CH(OH)CH₃ | propan-2-ol
| CH₂=CHCH₃ | propene
| CH₃COOH | ethanoic acid
| CH₃COOCH₂CH₃ | ethyl ethanoate (an ester)
## Tests
| Test | Positive means
| Bromine water: orange → colourless | a C=C double bond (bromine adds across it)
| Acidified dichromate: orange → green | a primary or secondary alcohol, or an aldehyde, oxidised
| Tollens' reagent: silver mirror | an aldehyde
| Sodium carbonate fizzing | a carboxylic acid
## Reactions
flow: ethanol → (oxidise) → ethanal (an aldehyde) → (oxidise) → ethanoic acid | why open wine turns to vinegar
f: alcohol + carboxylic acid ⇌ ester + water | esterification: a condensation reaction, acid-catalysed
f: C₁₀H₂₂ → C₈H₁₈ + C₂H₄ | cracking: long hydrocarbons → shorter alkanes (petrol) + alkenes (for plastics)
| Mechanism | How | Shape
| SN2 | the nucleophile attacks from behind as the leaving group goes: one step | the carbon flips inside out
| SN1 | the leaving group goes first: a flat carbocation, then attack | can scramble the shape
- **Benzene** prefers substitution to addition: its delocalised ring is especially stable (aromatic)
## Polymers
| Kind | How | E.g.
| Addition | alkenes join, nothing lost | polythene, PVC, polystyrene
| Condensation | each link gives off a small molecule (water) | nylon (Carothers, DuPont, 1935), polyester, proteins
## Crude oil
layers: Gases (top, coolest); Petrol; Naphtha; Kerosene (jet fuel); Diesel; Fuel oil; Bitumen (bottom, hottest) | fractional distillation by boiling point
t: Homologous series :: same functional group, each one CH₂ longer: boiling points rise steadily
- **Amino acids**: −NH₂ + −COOH; joined by peptide bonds into proteins
`,

  organic3: String.raw`
# Mechanisms, 3D shape, building molecules, and reading spectra.
## Making bonds
| Reaction | Does | Nobel
| Grignard (R–MgX) | attacks C=O: new C–C bonds | 1912
| Diels–Alder | diene + alkene → a six-membered ring, two bonds at once, predictable shape | 1950
| Olefin metathesis | swaps partners between C=C bonds (Chauvin, Grubbs, Schrock) | 2005
| Pd cross-coupling (Suzuki, Heck, Negishi) | joins two carbon pieces: medicines, OLEDs | 2010
| Click chemistry | snap-together reactions | 2022
## Rules of thumb
t: Markovnikov's rule :: HBr adds to an unsymmetrical alkene with H on the carbon that already has more H ("the rich get richer"), via the more stable carbocation
- Carbocation stability: tertiary > secondary > primary
## Shape in 3D
t: R/S :: rank the four groups on a chiral centre by atomic number; lowest pointing away: clockwise R, anticlockwise S (Cahn–Ingold–Prelog)
t: Thalidomide :: one mirror form eased morning sickness, the other caused birth defects (and the body interconverts them): why chirality matters in drugs
- E/Z: the arrangement round a double bond
## Planning a synthesis
t: Retrosynthesis :: work backwards from the target to simple starting materials (E. J. Corey, Nobel 1990)
t: Protecting group :: blocks a reactive group for a while, removed later (masking tape when painting)
## Reading spectra
| Method | Measures | Tells you
| Infrared (IR) | bond vibrations | functional groups: C=O ~1,700 cm⁻¹, O–H broad ~3,300
| NMR | nuclei's surroundings in a magnet | the hydrogen (and carbon) framework: MRI uses the same physics
| Mass spectrometry | masses of the molecule and fragments | the molecular mass (heaviest peak) and pieces
| UV–visible | electronic transitions | conjugation, colour
`,
};

export default sheets;
