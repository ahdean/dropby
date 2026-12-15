import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  geology: String.raw`
# Plate tectonics, rocks, earthquakes and deep time.
## Plate tectonics
- Earth's outer shell (lithosphere) is broken into **plates** moving a few cm a year (as fast as fingernails grow)
- Wegener's **continental drift** (1912) was proved by sea-floor evidence in the 1960s
- **Pangaea**: a supercontinent that began breaking up ~200 million years ago: Africa and South America still fit, with matching fossils and rocks
| Boundary | Plates | Makes | E.g.
| Divergent | pull apart | mid-ocean ridges: new ocean floor | the Mid-Atlantic Ridge, Iceland
| Convergent (ocean–continent) | an ocean plate dives under (subduction) | a deep trench and volcanoes | the Andes, the Ring of Fire
| Convergent (continent–continent) | collide | mountains | the Himalayas: India into Asia ~50 Myr ago, still rising
| Transform | slide past | earthquakes | San Andreas
- **Sea-floor stripes**: magnetic reversals recorded either side of ridges, mirror-image; the oldest ocean floor is only ~180 Myr old
- **Hotspots**: Hawaii's chain formed as the Pacific plate moved over a fixed hotspot: older to the north-west, the Big Island youngest
## Rocks
cycle: igneous (cooled magma: granite slow, basalt fast) → weathering and erosion → sediment → sedimentary (layers) → heat and pressure → metamorphic → melting → magma | the rock cycle
| Parent rock | Metamorphic rock
| Limestone | marble
| Shale | slate
| Sandstone | quartzite
| Granite | gneiss
- **Weathering**: breaking rock in place (ice wedging, roots, rain dissolving it); **erosion** carries it away
## Inside the Earth
pic: earthLayers | crust, mantle, liquid outer core, solid inner core
- S-waves can't cross the outer core: it's **liquid** (Jeffreys, 1926); Inge Lehmann found the solid inner core (1936)
- The **magnetic field**: molten iron churning in the outer core (a geodynamo); flips every few hundred thousand years, last ~780,000 years ago
## Earthquakes
f: energy × ~32 per magnitude step | magnitude 8 releases ~1,000× the energy of a 6
| Wave | Moves | Travels through
| P (primary) | push–pull, fastest | solids and liquids
| S (secondary) | side to side | solids only
| Surface waves | rolling | the surface: most damage
## Dating
t: Superposition :: in undisturbed layers the oldest is at the bottom (Steno, 1669)
t: Radiometric dating :: isotopes decay at steady known rates: uranium–lead dates zircons to ~4.4 billion years
pic: halfLife | radioactive decay: half gone each half-life
## Mohs hardness
| 1 talc | 2 gypsum | 3 calcite | 4 fluorite | 5 apatite
| 6 feldspar | 7 quartz (scratches glass) | 8 topaz | 9 corundum | 10 diamond
- A fingernail ~2.5, a copper coin ~3.5, a steel knife ~5.5
`,

  geology2: String.raw`
# Earth's layers, rocks and minerals, and the landscapes they make.
## The layers
layers: Crust: 5–70 km (thin oceanic, thick continental); Mantle: hot solid rock that flows slowly; Outer core: liquid iron and nickel; Inner core: solid iron–nickel, ~5,400 °C (as hot as the Sun's surface) | outside in
## Minerals and rocks
- The commonest minerals are **silicates** (silicon + oxygen): quartz, feldspars, micas
| Rock | Type | Formed
| Granite | igneous, coarse | cooled slowly underground (big crystals)
| Basalt | igneous, fine | cooled fast at the surface
| Sandstone, limestone, shale | sedimentary | layers pressed together: most fossils
| Slate | metamorphic | squeezed, heated shale: minerals line up, splits into sheets (roofs)
| Marble | metamorphic | from limestone
## Volcanoes
| Type | Shape | Lava | E.g.
| Shield | gentle slopes | runny basalt | Mauna Loa, Hawaii
| Stratovolcano | steep cone | sticky, explosive | Mount Fuji, Vesuvius
| Cinder cone | small, steep | fragments | Parícutin
## Landscapes
| Feature | Made by
| V-shaped valley | a river
| U-shaped valley | a glacier (Yosemite)
| Stalactites (hang) and stalagmites (rise) | dripping water leaving calcite in limestone caves
| Fjord | a glacier, then the sea
| Delta | river sediment at the sea
| Meander, oxbow lake | a river's bends
## Faults and quakes
- **San Andreas**: a transform boundary: the Pacific plate grinds north-west past North America
- **Magnitude** measures energy released; **intensity** (Mercalli) measures shaking felt in each place
## Water and fossils
t: Aquifer :: rock or sediment holding groundwater that can be pumped; some drained faster than rain refills them
t: Index fossils :: short-lived, widespread species (ammonites, trilobites) that date rock layers
`,

  geology3: String.raw`
# Deep time: Earth's history, its great changes, and how we know.
## The geological time scale
line: 4.6_Gyr_ago Earth forms; 4.4_Gyr the oldest zircons (Jack Hills, Australia: early water); 3.7_Gyr the first life; 2.4_Gyr the Great Oxidation Event: cyanobacteria's oxygen (banded iron formations); 0.7_Gyr Snowball Earth glaciations; 0.54_Gyr the Cambrian explosion; 252_Myr the Great Dying: end-Permian, ~90% of sea species, Siberian eruptions; 66_Myr Chicxulub asteroid ends the dinosaurs; 2.6_Myr the Ice Ages begin; 0.3_Myr Homo sapiens
layers: Cenozoic (66 Myr–now): mammals; Mesozoic (252–66 Myr): dinosaurs; Paleozoic (541–252 Myr): fish, land plants, insects; Precambrian (4.6 Gyr–541 Myr): microbes | the eras, youngest on top
## How we know
| Clue | Tells us
| Zircons | take in uranium, not lead: any lead came from decay: very precise ages
| Iridium layer (Luis and Walter Alvarez, 1980) | an asteroid impact 66 Myr ago: Chicxulub, Mexico
| Banded iron formations | oxygen reacting with dissolved iron: most iron ore
| Sea-floor magnetic stripes | field reversals: clinched sea-floor spreading (Vine–Matthews–Morley, 1960s)
| Faint waves where they shouldn't arrive | Lehmann's solid inner core (1936)
| Ophiolites | slices of ocean crust on land: walk across ancient sea floor in Oman
## Ice and rebound
- **Snowball Earth** (~700 and ~650 Myr ago): ice almost everywhere; volcanic CO₂ thawed it
- **Post-glacial rebound**: Scandinavia still rising up to ~1 cm a year since its ice melted (continents float on the mantle)
## The five mass extinctions
bars: end-Ordovician (444 Myr) 85; end-Devonian (372) 75; end-Permian (252) 90; end-Triassic (201) 80; end-Cretaceous (66) 76 | % of species lost
## Now
- **The Anthropocene**: humans as a major geological force; geologists voted in 2024 not to make it a formal unit, but the word is widely used
`,

  genetics: String.raw`
# Genes, alleles, inheritance and mutation.
## The basics
t: Gene :: a stretch of DNA coding for something: ~20,000 protein-coding genes, ~1–2% of our DNA
t: Allele :: a version of a gene: one from each parent, alike or different
t: Genotype · phenotype :: the alleles you have · the traits you show (shaped by genes and environment)
- **46 chromosomes** (23 pairs): 22 pairs of autosomes + XX (female) or XY (male; SRY on the Y starts male development); eggs and sperm have 23
## Mendel
- **Gregor Mendel** (1860s, pea plants) founded genetics; ignored until 1900
- A **dominant** allele shows with one copy: B (brown) covers b (blue): Bb is brown
| Parent gametes | B | b
| B | BB | Bb
| b | Bb | bb
f: Bb × Bb → 1 BB : 2 Bb : 1 bb | so a bb child has a 1/4 chance (and 3/4 show the dominant trait)
pic: punnett | a Punnett square
## Cell division
| | Mitosis | Meiosis
| Makes | 2 identical cells | 4 sex cells
| Chromosomes | 46 (full) | 23 (half)
| Divisions | 1 | 2
| For | growth, repair | eggs and sperm
| Mixing | none | crossing over and independent assortment
## Changes
t: Mutation :: a change in DNA (copying errors, radiation, chemicals); only those in eggs or sperm pass to children
- **Down syndrome**: an extra chromosome 21 (trisomy 21), usually from a mix-up forming an egg or sperm
- **Red-green colour blindness** is commoner in males: the gene is on the X, and males have one X
## Twins and genomes
- **Identical twins**: one egg split in two: nearly the same DNA · fraternal: two eggs, like ordinary siblings
- **Human Genome Project**: finished in 2003 (~3 billion letters); the last gaps filled in 2022
## Selection
- **Natural selection** acts on differences between individuals: those suited to their surroundings leave more offspring (Darwin and Wallace, 1858)
`,

  genetics2: String.raw`
# Patterns of inheritance, linked genes, and human genetics.
## Two genes at once
f: AaBb × AaBb → 9 : 3 : 3 : 1 | Mendel's law of independent assortment (genes on different chromosomes)
## Kinds of dominance
| Kind | Heterozygote | E.g.
| Complete | looks like the dominant | brown eyes over blue
| Incomplete | a blend | red × white snapdragons → pink
| Codominance | both fully | AB blood: both A and B markers
## Blood groups
| Group | Genotypes | Can receive from
| A | AA, AO | A, O
| B | BB, BO | B, O
| AB | AB | all (universal recipient)
| O | OO | O only (O−: universal donor)
## Linkage and crossing over
t: Linked genes :: close on one chromosome, usually inherited together; the closer, the less often crossing over splits them (Morgan's fruit flies)
t: Crossing over :: paired chromosomes swap pieces in meiosis: one reason siblings differ
f: 1% recombination = 1 centimorgan | map distance
## Patterns in families
| Pattern | E.g. | Risk
| Autosomal recessive | cystic fibrosis, sickle cell | two carriers: 1/4 per child
| Autosomal dominant | Huntington's | one affected parent: 1/2 per child
| X-linked recessive | haemophilia (Queen Victoria a carrier), colour blindness | mostly males; carrier mothers pass it to half their sons
| Mitochondrial | some muscle and eye diseases | from the mother only ("Mitochondrial Eve")
t: Karyotype :: chromosomes arranged by size: shows extra or missing ones (trisomy 21)
## Complex traits
t: Polygenic :: many genes, each small (height): smooth variation, bell curves
f: H² = {V_G // V_P} | heritability: the share of a population's variation from genes: about populations, not individuals, and it changes with environment
`,

  genetics3: String.raw`
# Genes in populations, genomes, and editing them.
## Hardy–Weinberg
f: p + q = 1 ;  p² + 2pq + q² = 1 | allele and genotype frequencies in a population that isn't evolving
f: q² = 1/10,000 → q = 1/100 → carriers 2pq ≈ 1/50 | a recessive condition in 1 in 10,000: about 1 in 50 carry it
- Assumes: no selection, no mutation, no migration, random mating, a large population
## Forces on allele frequencies
| Force | Effect | E.g.
| Founder effect | a small founding group's chance alleles become common | Ellis–van Creveld syndrome among the Amish
| Heterozygote advantage | one copy protects | sickle cell allele vs malaria
| Genetic drift | chance changes, strongest in small populations | |
| Migration | brings alleles in | Neanderthal DNA (~1–2% outside Africa; Pääbo, Nobel 2022)
## Reading genomes
| Method | Reads
| Whole-genome sequencing | all ~3 billion letters
| Exome sequencing | protein-coding parts (~1–2%), where most known disease mutations lie: cheaper
| GWAS | variants commoner with a trait: thousands, each small (height, diabetes)
t: Linkage disequilibrium :: nearby alleles inherited together more than chance: GWAS find "tag" variants near the real cause
t: Copy number variants :: stretches in different numbers of copies: more amylase-gene copies where diets were starchy
t: Polygenic risk score :: many small effects added up: useful for populations, weaker for individuals, less accurate for groups underrepresented in the data
## Epigenetic inheritance
t: Genomic imprinting :: some genes work only from one parent: Prader–Willi vs Angelman syndrome, the same region, depending which parent's copy is lost
## Changing genes
| Method | Does
| Gene therapy | add, fix or switch off genes: the first CRISPR treatment (sickle cell) approved in 2023
| CRISPR-Cas9 | cut DNA at a chosen spot
| Gene drives | spread a chosen gene faster than normal inheritance (proposed against malaria mosquitoes)
`,
};

export default sheets;
