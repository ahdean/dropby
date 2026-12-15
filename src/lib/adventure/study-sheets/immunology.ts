import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  immunology: String.raw`
# Antibodies, T cells, vaccines, allergies and autoimmunity.
## Two arms
| | Innate | Adaptive
| Speed | minutes to hours | days the first time, faster after
| Aim | anything foreign, the same way each time | one particular antigen
| Memory | none | memory B and T cells
| Parts | skin, inflammation, fever, phagocytes (macrophages), NK cells | B cells, T cells
- **Fever**: pyrogens reset the hypothalamus's thermostat; many germs grow worse when warmer, immune cells work faster
## Recognising enemies
t: Antigen :: something the immune system recognises (from "antibody generator"): a piece of a virus
- **Phagocytes** ("eating cells") swallow invaders; macrophages then show the pieces to T cells, linking the arms
- **MHC** (HLA in humans) molecules show protein pieces to T cells; they vary between people: transplant matching
## The adaptive cells
| Cell | Marker | Does
| B cell → plasma cell | | makes antibodies
| Helper T cell | CD4 | coordinates the response (HIV's target → AIDS)
| Killer (cytotoxic) T cell | CD8 | destroys infected cells showing antigens on MHC class I
| Memory cells | | fast response next time: why you catch measles once
pic: antibody | a Y-shaped antibody, binding at its tips
## Antibodies
| Class | Job
| IgG | the commonest; crosses the placenta: months of borrowed immunity for newborns
| IgA | in mucus and breast milk: guards the gut
| IgE | allergies: on mast cells
| IgM | first to arrive
## Vaccines
- **Edward Jenner** (1796): cowpox protected a boy from smallpox; "vaccine" from vacca, cow
- Vaccines train the immune system with a harmless germ or a piece of one → memory cells
- **mRNA vaccines**: your ribosomes read the instructions, make the spike protein, and the mRNA breaks down in days; it never enters the nucleus or changes DNA (Karikó and Weissman, Nobel 2023)
## When it goes wrong
flow: allergen → IgE on mast cells → histamine released → swelling, itching, leaky vessels (anaphylaxis at worst) | an allergy: overreacting to something harmless
| Autoimmune disease | Attacks
| Type 1 diabetes | insulin-making cells
| Rheumatoid arthritis | joints
| Multiple sclerosis | myelin round nerves
- **HIV**: treatment keeps it in check; undetectable = untransmittable
`,

  immunology2: String.raw`
# Inflammation, antibodies, and the immune system's organs.
## Inflammation
| Sign (Latin) | Means
| Rubor | redness
| Calor | heat
| Tumor | swelling
| Dolor | pain
| Functio laesa | loss of function
- Blood vessels widen and leak, letting cells and fluid into the tissue
## Innate defences
| Defender | Does
| Complement | blood proteins punching holes in microbes and tagging them to be eaten
| Natural killer cells | kill infected or cancer cells missing their MHC "ID badge", no prior meeting needed
| Toll-like receptors | recognise molecules common to microbes and raise the alarm (found in fruit flies; Nobel 2011)
| Dendritic cells | catch antigens and show them to T cells (Steinman; Nobel 2011, days after he died)
## Antibodies
| Class | Role
| IgM | first in an infection
| IgG | the main one; crosses the placenta
| IgA | mucus, breast milk
| IgE | allergies, parasites
| IgD | on naïve B cells
## The organs
| Organ | Role
| Bone marrow | makes blood cells, including B cells
| Thymus | T cells mature and learn not to attack the body ("T" for thymus); shrinks after puberty
| Lymph nodes | immune cells meet antigens: swollen glands in an infection
| Spleen | filters blood, stores immune cells
## Treatments
- **Anaphylaxis**: first an adrenaline (epinephrine) injection: reverses the blood pressure crash and airway swelling
- **Monoclonal antibodies** (Köhler and Milstein, 1975): identical antibodies from one cloned B-cell line: now major medicines
## Immunity borrowed and made
| Kind | Source | Lasts
| Active (natural) | infection | years
| Active (artificial) | vaccine | years
| Passive (natural) | mother's antibodies (placenta, milk) | weeks to months
| Passive (artificial) | antibody injections | weeks
`,

  immunology3: String.raw`
# How immune diversity is made and controlled, and turning immunity on cancer.
## Making diversity
t: V(D)J recombination :: gene segments shuffled to make millions of different antibodies from a limited set of genes (Tonegawa, Nobel 1987)
t: Clonal selection :: only lymphocytes recognising an antigen multiply (Burnet, 1957)
t: Affinity maturation :: antibodies improve during an infection by mutation and selection: evolution in miniature in the lymph nodes
## Tolerance
t: Central tolerance :: self-attacking T cells weeded out in the thymus (AIRE makes it display proteins from all over the body), B cells in the marrow
t: Regulatory T cells :: hold responses back; FOXP3 mutations → severe autoimmunity in babies
- Transplants: **HLA** genes are the most varied in our genome; siblings are the likeliest matches
## Cancer immunotherapy
| Therapy | Works by | Note
| Checkpoint inhibitors | releasing T cells' brakes (PD-1, CTLA-4) | Allison and Honjo, Nobel 2018: some melanomas in long remission
| CAR-T cells | a patient's own T cells engineered to attack the cancer | cured some children's resistant leukaemia
| Monoclonal antibodies | target cancer cells | |
## Over-reactions and memories
- **Cytokine storm**: a runaway flood of inflammatory signals (severe COVID-19, flu, some CAR-T)
- **Hygiene hypothesis** → "old friends": missing the microbes we evolved with may raise allergy risk
- **Trained immunity**: lasting boosts to innate cells (BCG seems to protect against unrelated infections)
- **Original antigenic sin**: reusing the response to the first strain met (shapes flu protection)
`,

  evolution: String.raw`
# Natural selection, drift, speciation, and the tree of life.
## Natural selection
flow: variation → inheritance → some leave more offspring → their traits spread over generations
t: Fitness :: offspring left compared with others (a long-lived animal with no young has fitness zero)
- **Darwin's finches**: after the 1977 drought, deeper beaks cracked the tough seeds left (Peter and Rosemary Grant: selection in real time)
- **Antibiotic resistance**: antibiotics kill susceptible bacteria, resistant ones multiply (and swap genes)
| Kind of selection | Favours | E.g.
| Directional | one extreme | deeper beaks
| Stabilising | the middle | human birth weight
| Disruptive | both extremes | |
| Sexual | traits winning mates, even costly ones | the peacock's tail
## Chance
t: Genetic drift :: random changes in gene frequencies, strongest in small populations (cheetahs, elephant seals after crashes)
f: P(new neutral mutation fixes) = {1 // 2N}
f: p² + 2pq + q² = 1 | Hardy–Weinberg: no evolution, no change; departures signal evolution
## Evidence
| Evidence | E.g.
| Homologous structures | arm, bat wing, whale flipper: the same bones (common descent)
| Analogous structures | bird and bee wings: same job, separate origins (convergent evolution: sharks and dolphins)
| Transitional fossils | Tiktaalik (2004): fish to four-legged; found by predicting the rock's age
| Molecular clock | DNA differences pile up steadily: more differences, older split
| Endosymbiosis | mitochondria were bacteria, chloroplasts cyanobacteria (Margulis)
## New species
t: Allopatric speciation :: a barrier splits a population and the parts drift apart until they can't interbreed
t: Punctuated equilibrium :: long stillness, change in quick bursts (Eldredge and Gould)
## Kin and cooperation
f: rB > C | Hamilton's rule: help when relatedness × benefit > cost (Haldane: two brothers or eight cousins)
## Our place
- Humans and chimpanzees share an ancestor ~**6–7 million years** ago; we didn't evolve from chimps; DNA ~98–99% alike
line: 1858 Darwin and Wallace's papers read; 1859 On the Origin of Species; 1900 Mendel rediscovered; 1930s the modern synthesis; 1953 DNA's structure; 1960s Margulis's endosymbiosis; 1972 punctuated equilibrium; 2004 Tiktaalik
`,

  evolution2: String.raw`
# The evidence for evolution, how species form, and life's long history.
## Evolution seen
- **Peppered moths**: dark moths hid on sooty trees in industrial Britain; pale ones returned as the air cleaned
- **Artificial selection**: every dog breed from wolves; Darwin opened the Origin with pigeons
## Patterns
t: Adaptive radiation :: one ancestor → many species for different ways of life (Hawaiian honeycreepers, African lake cichlids, Darwin's finches)
t: Coevolution :: species evolving in response to each other: flowers and pollinators, predator–prey arms races
t: Vestigial structures :: leftovers of an old job: whales' hip bones, our appendix and tailbone
## How species form
| Mode | How | E.g.
| Allopatric | geographic split | |
| Sympatric | no split: host plants, chromosome doubling (common in plants) | apple maggot flies
| Ring species | neighbours interbreed round a ring, the ends can't | Ensatina salamanders round California's Central Valley
- **Barriers**: a mule (63 chromosomes: horse 64, donkey 62) is usually sterile
## Life's long history
line: 4.5_Gyr_ago Earth forms; 3.5_Gyr stromatolites: the oldest accepted signs of life; 2_Gyr complex cells (endosymbiosis); 538_Myr the Cambrian explosion (the Burgess Shale); 375_Myr Tiktaalik; 150_Myr Archaeopteryx: feathers, teeth, a bony tail (found 1861); 66_Myr the dinosaurs end (birds survive); 50_Myr whales return to the sea (Pakicetus, Ambulocetus: hippo relatives); 0.3_Myr Homo sapiens
- **Birds are living dinosaurs**
`,

  evolution3: String.raw`
# Evolutionary theory: development, games, neutral change, and human evolution.
## Evo-devo
- **Hox genes**: master genes laying out the body head to tail, shared from flies to people; one mutation can put legs where a fly's antennae should be
t: Exaptation :: a trait co-opted for a new job (feathers for warmth or display before flight)
## Games and cooperation
t: Evolutionarily stable strategy :: can't be beaten by a rare alternative once common (Maynard Smith's hawk–dove game, 1970s)
| Explanation of helping | Rule | E.g.
| Kin selection | rB > C | worker bees
| Reciprocal altruism (Trivers, 1971) | favours returned later | vampire bats sharing blood
| Group/multilevel selection | groups of cooperators win | debated
t: Red Queen :: species keep evolving because their enemies do ("all the running you can do, to keep in the same place"): may explain sex
## Molecular evolution
t: Neutral theory (Kimura, 1968) :: most DNA changes that spread are neither helpful nor harmful: chance: why the molecular clock ticks steadily
t: The selfish gene (Dawkins, 1976) :: genes as the units selection acts on; bodies their "survival machines"
## Watching evolution
- **Lenski's E. coli** (since 1988): one population evolved to use citrate after ~31,000 generations; frozen samples let evolution be replayed
## Origins
- **LUCA**: the last universal common ancestor: a microbe ~4 billion years ago, perhaps by hot sea vents
- **Homo sapiens**: Africa, ~300,000 years ago (Jebel Irhoud, Morocco)
- **Lactase persistence**: adults digesting milk spread with dairying, separately in Europe and East Africa, within ~10,000 years
`,
};

export default sheets;
