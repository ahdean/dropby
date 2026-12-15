import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  space: String.raw`
# The planets, the Sun, stars, galaxies, and the age of everything.
## The solar system
pic: planets | Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune
| Planet | Note
| Mercury | closest to the Sun: an 88-day year
| Venus | the hottest: thick CO₂ air traps heat
| Earth | 4.5 billion years old (dated from meteorites)
| Mars | red: iron-oxide dust
| Jupiter | the largest; the Great Red Spot, a storm bigger than Earth, for centuries
| Saturn | the most moons (100+); the famous rings
| Uranus | spins on its side
| Neptune | the windiest
- **Comets**: mostly ice and dust; sunlight warms them and blows out a tail (pointing away from the Sun)
## The Sun
- Mostly **hydrogen and helium** (~¾ and ¼ by mass); in its core hydrogen fuses into helium
f: 4 ¹H → ⁴He + energy | nuclear fusion
f: 150,000,000 km ÷ 300,000 km/s ≈ 500 s ≈ 8 min 20 s | sunlight takes about 8 minutes to reach us
## Distances
t: Light-year :: a distance: how far light goes in a year, ~9.5 trillion km
t: Astronomical unit (AU) :: the Earth–Sun distance, ~150 million km
| Object | Distance
| The Moon | 1.3 light-seconds
| The Sun | 8.3 light-minutes
| Proxima Centauri (the next-nearest star) | 4.2 light-years
| The Milky Way's centre | ~26,000 light-years
| The Andromeda galaxy | 2.5 million light-years
## The Moon
- **Phases**: how much of its sunlit side we can see (a 29.5-day cycle)
| Eclipse | Lined up | When
| Solar | Sun – Moon – Earth: the Moon's shadow on Earth | new moon
| Lunar | Sun – Earth – Moon: Earth's shadow on the Moon | full moon
pic: eclipse | a solar eclipse
## Stars and galaxies
flow: nebula → star (fusing hydrogen) → red giant → white dwarf | a Sun-like star
flow: big star → red supergiant → supernova (briefly outshines a galaxy) → neutron star or black hole | a star much bigger than the Sun
- **The Milky Way**: a barred spiral, a few hundred billion stars, ~100,000 light-years across; we're in one of its arms
- At its centre: **Sagittarius A***, a supermassive black hole
## Ages
| Thing | Age
| The universe | 13.8 billion years (from the cosmic microwave background)
| The Sun and Earth | 4.6 and 4.5 billion years
| The first life | ~3.7 billion years
| Humans | ~300,000 years
## In orbit
- Astronauts float because they're **falling round Earth** with their station (gravity there is ~90% of ours)
`,

  space2: String.raw`
# Planets, moons, stars, telescopes, and getting into space.
## Planet facts
| Planet | Day | Year | Note
| Mercury | 59 days | 88 days | no air, scorched and frozen
| Venus | 243 days (backwards) | 225 days | a day longer than its year
| Earth | 24 h | 365.25 days | |
| Mars | 24 h 40 min (a "sol") | 687 days | Olympus Mons, the tallest volcano
| Jupiter | 10 h | 12 years | 95 moons; Europa may hide an ocean
| Saturn | 10.7 h | 29 years | rings of water ice, mostly ~10 m thick
| Uranus | 17 h | 84 years | tipped 98°
| Neptune | 16 h | 165 years | found by maths (1846)
## Smaller worlds
layers: Inner planets (rocky): Mercury, Venus, Earth, Mars; Asteroid belt: between Mars and Jupiter (largest: Ceres, a dwarf planet); Gas giants: Jupiter, Saturn; Ice giants: Uranus, Neptune; Kuiper belt: icy bodies beyond Neptune (Pluto, short-period comets); Oort cloud: far out, long-period comets | the solar system, inside out
- **Pluto** became a dwarf planet in 2006: it hasn't cleared its orbit (Eris, found 2005, is about its size)
## Stars by colour
| Colour | Surface temperature | E.g.
| Blue | over 10,000 °C | Rigel
| White | ~9,000 °C | Sirius
| Yellow | ~5,500 °C | the Sun
| Orange | ~4,000 °C | Arcturus
| Red | ~3,000 °C | Betelgeuse, Proxima Centauri
> Spectral classes, hot to cool: O B A F G K M ("Oh Be A Fine Girl/Guy, Kiss Me")
## How stars end
- **The Sun**: red giant, then a white dwarf, in ~5 billion years (not massive enough to explode)
- **Neutron star**: more than the Sun's mass in a ball ~20 km across: a teaspoon weighs billions of tonnes
## Telescopes and missions
line: 1957 Sputnik 1; 1961 Yuri Gagarin: first person in space; 1969 Apollo 11: Neil Armstrong, then Buzz Aldrin, walk on the Moon; 1977 Voyagers 1 and 2 launch; 1990 Hubble launched (mirror fixed by astronauts, 1993); 1998 the International Space Station begins; 2009 Kepler: thousands of exoplanets; 2021 James Webb Space Telescope (infrared)
## Finding exoplanets
| Method | Sees
| Transit | a star dimming as a planet crosses it (Kepler: most finds)
| Radial velocity | a star wobbling (Doppler shifts)
| Direct imaging | the planet itself (rare)
| Microlensing | a planet's gravity bending a background star's light
`,

  space3: String.raw`
# Astrophysics: how stars live and die, galaxies, and extreme objects.
## Measuring the sky
t: Parallax :: a star seems to shift as Earth orbits; a parsec (3.26 light-years) is where the shift is one arcsecond
f: d (parsecs) = {1 // p (arcseconds)}
t: Cepheid variables :: their pulsing rate reveals their true brightness (Henrietta Leavitt, 1912): Hubble used them to prove other galaxies exist
t: Type Ia supernova :: a white dwarf gains mass and blows up at about the same mass each time: a "standard candle" for distances
f: m − M = 5 log₁₀(d / 10 pc) | apparent vs absolute magnitude gives distance
## The H–R diagram
- Brightness against temperature; most stars, the Sun included, on the **main sequence** (burning hydrogen)
layers: Supergiants: top, very bright; Giants: upper right, cool but bright; Main sequence: the diagonal band, hot-bright to cool-dim; White dwarfs: lower left, hot but dim | regions of the Hertzsprung–Russell diagram
## Life and death of stars
| Mass (Suns) | End | Leaves
| < 8 | red giant, puffs off a planetary nebula | white dwarf (≤ 1.4 Suns: the Chandrasekhar limit)
| 8–20 | core-collapse supernova | neutron star (pulsar)
| > 20 | supernova or direct collapse | black hole
- **Chandrasekhar limit** ~1.4 Suns: above it, electron pressure can't hold a white dwarf up (Nobel 1983)
- **Pulsars**: spinning neutron stars sweeping beams past us: first found by Jocelyn Bell Burnell, 1967; some spin hundreds of times a second
## Where elements come from
| Elements | Made in
| H, He (and a little Li) | the Big Bang
| C, O … up to iron | fusion in stars
| Heavier than iron | supernovae and neutron-star mergers (2017: one seen making gold and platinum)
- Energy from the Sun's core takes ~10,000–170,000 years to reach the surface (absorbed and re-emitted countless times), then 8 minutes to us
## Black holes and galaxies
f: r_s = {2GM // c²} | the Schwarzschild radius: the event horizon (the Sun's would be 3 km)
- **2019**: the first image of a black hole's shadow, in galaxy **M87** (Event Horizon Telescope); the Milky Way's followed in 2022
- **Quasars**: blazing centres of distant galaxies, powered by feeding black holes, outshining their host galaxies thousands of times
- **Andromeda** will merge with the Milky Way in ~4–5 billion years; stars are so far apart hardly any will collide
t: Gravitational lensing :: mass bends light, magnifying or warping what's behind: arcs round galaxy clusters reveal their dark matter
`,

  molbio: String.raw`
# DNA, RNA, proteins, and how cells read their genes.
## DNA and RNA
| | DNA | RNA
| Sugar | deoxyribose (one less oxygen) | ribose
| Bases | A, T, C, G | A, U, C, G (uracil instead of thymine)
| Strands | two: a double helix | usually one
| Job | stores the genes | messenger, transfer, ribosomal…
- Base pairs: **A–T** (A–U in RNA) and **C–G**
pic: dna | the double helix: Watson and Crick, 1953, from Rosalind Franklin's X-ray pictures
- Most DNA is in the **nucleus**, wound into chromosomes; mitochondria and chloroplasts have a little of their own
## The central dogma
flow: DNA → transcription (RNA polymerase, in the nucleus) → mRNA → translation (ribosome, in the cytoplasm) → protein | Francis Crick's name for it (some viruses run it backwards)
- **Introns** are cut out of the mRNA; **exons** are kept (expressed)
## The genetic code
- A **codon** is 3 mRNA letters: 64 codons for 20 amino acids (several codons can mean the same one)
- **AUG** = start (methionine) · **UAA, UAG, UGA** = stop
- **tRNA** brings amino acids to the ribosome: its anticodon matches the codon
- **Ribosomes** (RNA + protein) build proteins, free in the cytoplasm or on the rough ER
f: mRNA 5′-AUG GCU UUC UAA-3′ → Met – Ala – Phe – stop | reading a message three letters at a time
## Proteins
- Made of **20 kinds of amino acid**; their order decides how the chain folds and what it does
layers: Primary: the amino acid sequence; Secondary: α-helices and β-sheets; Tertiary: the whole chain's 3D fold; Quaternary: several chains together (haemoglobin) | levels of protein structure
## Copying DNA
| Enzyme | Job
| Helicase | unzips the double helix
| DNA polymerase | builds the new strands
| Ligase | joins the pieces
| Primase | lays a short RNA starter
## Changes and tools
t: Mutation :: a change in the DNA sequence: mostly harmless, a few cause disease, a very few help: the raw material of evolution
t: PCR :: the polymerase chain reaction: heat, cool, copy, again: doubles the DNA each cycle (2ⁿ copies after n cycles)
t: CRISPR-Cas9 :: a guide RNA leads the Cas9 enzyme to cut DNA at a chosen spot: gene editing
`,

  molbio2: String.raw`
# Switching genes on and off, copying DNA, and the laboratory's tools.
## Gene switches
t: Promoter :: DNA where RNA polymerase binds to start a gene (often with a TATA box)
t: Transcription factor :: a protein that binds DNA and switches genes on or off; master switches set a cell's whole identity
t: Enhancer · silencer :: DNA, sometimes far away, that boosts or damps a gene
## The lac operon (Jacob and Monod, 1961)
flow: no lactose: the repressor sits on the operator → genes off | lactose present: it binds the repressor and pulls it off → genes on (most strongly when glucose is scarce)
- The first model of how genes are switched on and off
## One gene, many proteins
- **Alternative splicing**: exons joined in different combinations: ~20,000 human genes make far more proteins
## Copying DNA
t: Semi-conservative :: each new helix keeps one old strand and gains one new (Meselson and Stahl, 1958, with heavy nitrogen)
- DNA polymerase builds only 5′ → 3′, so the **leading strand** is continuous and the **lagging strand** is made in short **Okazaki fragments**, joined by **ligase**
flow: helicase unzips → primase lays RNA primers → polymerase extends → primers replaced → ligase seals
## The lab's tools
| Tool | Does
| Restriction enzymes | cut DNA at particular sequences (bacteria's defence against viruses; 1970s genetic engineering)
| DNA ligase | glues pieces together (genes into plasmids)
| Plasmid | a small DNA ring in bacteria; carries resistance genes; a vector for new genes
| Gel electrophoresis | sorts DNA by size: negative DNA moves to the + end, small pieces farthest
| PCR | copies a stretch of DNA millions of times
| Sanger sequencing (1977) | chain-terminating letters stop the copying at each base: Sanger's second Nobel
| Southern · Northern · Western blot | detect DNA · RNA · proteins (with antibodies); named as a joke on Edwin Southern
## Making a recombinant protein
flow: cut the gene and a plasmid with the same restriction enzyme → join with ligase → put into bacteria → select with an antibiotic → the bacteria make the protein (insulin since 1982)
`,

  molbio3: String.raw`
# Epigenetics, RNA's many jobs, genomes, and new techniques.
## Epigenetics
t: Epigenetics :: changes in how genes are used without changing the DNA sequence; some marks pass on when cells divide
| Mark | Effect
| DNA methylation (methyl groups on cytosines near a gene's start) | usually silences genes
| Histone acetylation | opens the DNA: genes on
| Histone methylation | on or off, depending where
- **Histones**: proteins DNA winds round like thread on spools (nucleosomes); their tags decide which genes are open
## RNA's many jobs
| RNA | Job
| mRNA | carries the gene's message
| tRNA | brings amino acids
| rRNA | the ribosome's core (it's a ribozyme)
| miRNA, siRNA | silence genes by destroying matching mRNA (RNA interference: Fire and Mello, Nobel 2006)
| Ribozymes | RNA enzymes: support the "RNA world" idea of early life
## The human genome
| Part | Share
| Protein-coding | ~1–2% (~20,000 genes)
| Transposons ("jumping genes") | nearly half (Barbara McClintock, maize; Nobel 1983)
| Introns, switches, RNA genes, old viruses | the rest
- **Telomeres**: protective repeats at chromosome ends (TTAGGG); shorten each division; telomerase rebuilds them (stem cells, cancers)
## Sequencing
line: 1977 Sanger sequencing; 1990 the Human Genome Project begins; 2003 it's finished: ~$3 billion; 2007 next-generation sequencing: millions of fragments at once; 2020s a human genome for a few hundred dollars; 2020s single-cell RNA sequencing maps cell types (Human Cell Atlas)
## Editing and predicting
| Technique | Does
| CRISPR-Cas9 (2012) | cuts both strands at a guide RNA's target
| Base editing | changes one letter without a double cut
| Prime editing (David Liu, 2019) | rewrites short stretches without cutting both strands: precise small changes
| AlphaFold (DeepMind) | predicts a protein's 3D shape from its sequence: Nobel Prize in Chemistry 2024
`,
};

export default sheets;
