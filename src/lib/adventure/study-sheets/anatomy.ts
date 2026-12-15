import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  anatomy: String.raw`
# Bones, muscles, organs and how the body fits together.
## The heart and blood
pic: heart | 4 chambers: 2 atria on top, 2 ventricles below
flow: body → vena cava → right atrium → right ventricle → pulmonary artery → lungs → pulmonary veins → left atrium → left ventricle (thickest wall) → aorta → body
| Vessel | Carries | Walls
| Arteries | blood away from the heart, high pressure | thick, stretchy
| Veins | blood back to the heart | thinner, with valves
| Capillaries | swap with the tissues | one cell thick
- Blood cells (red, white, platelets) are made in red **bone marrow** (hips, ribs, breastbone)
## Breathing and speaking
flow: nose and mouth → larynx (voice box: vocal cords; the Adam's apple) → trachea → bronchi → bronchioles → alveoli (gas swap) | the airway
- **Alveoli**: hundreds of millions of tiny air sacs where oxygen and CO₂ swap
- **Diaphragm**: a dome of muscle under the lungs; it pulls down to draw air in
## Digestion and waste
flow: mouth (32 adult teeth, 20 milk teeth) → oesophagus → stomach → small intestine (~6 m; villi absorb) → large intestine → rectum
| Organ | Job
| Liver | makes bile (the gallbladder only stores it); cleans the blood
| Pancreas | enzymes, insulin
| Kidneys | filter blood: ~1 million nephrons each
| Ureters (two) | kidneys → bladder
| Urethra (one) | bladder → out
## Bones
| Bone | Where
| Femur | thigh: the longest, strongest
| Stapes (stirrup) | ear: the smallest, ~3 mm
| Patella | kneecap
| Scapula · clavicle | shoulder blade · collarbone
| Sternum | breastbone
| Ribs | 12 pairs (24); the lowest 2 pairs "floating"
| Cranium · mandible | skull · jaw
- **Tendons** join muscle to bone; **ligaments** join bone to bone
## The nervous system
- **Neurons**: the signalling cells · brain + spinal cord = the central nervous system
| Brain part | Does
| Cerebrum | thought, senses, movement (the biggest part)
| Cerebellum ("little brain") | balance and coordination (alcohol upsets it)
| Brainstem | breathing, heart rate
## The body's covering
- **Skin**: the largest organ: a few kg, ~2 m²: keeps water in, germs out
`,

  anatomy2: String.raw`
# The body's systems in more detail.
## Skeleton
- **206 bones** in an adult (~300 at birth; many fuse)
| Spine region | Vertebrae
| Cervical (neck) | 7
| Thoracic (chest) | 12 (one per pair of ribs)
| Lumbar (lower back) | 5
| Sacrum | 5, fused
| Coccyx (tailbone) | ~4, fused
f: 7 + 12 + 5 + 5 + 4 = 33 | counting the fused ones separately
| Joint | Moves | E.g.
| Ball-and-socket | almost any direction | hip, shoulder
| Hinge | one plane | knee, elbow
| Pivot | rotation | top of the neck (atlas–axis)
| Gliding | slides | wrist bones
## Muscles
| Kind | Control | Where
| Skeletal | voluntary | moves bones (pairs: biceps–triceps)
| Smooth | involuntary | gut, blood vessels
| Cardiac | involuntary, never tires | the heart: ~100,000 beats a day
- **Ligaments** join bone to bone (the knee's ACL) · **tendons** muscle to bone
## The heart
- **Valves** stop blood flowing backwards; their closing is the "lub-dub"
- **Pulmonary artery**: the one artery carrying blood low in oxygen (heart → lungs); pulmonary veins bring it back full
## Organs
| Organ | Jobs
| Pancreas | digestive enzymes, and the hormones insulin and glucagon: both kinds of gland
| Spleen | filters out old red cells, fights infection (you can live without it)
| Epiglottis | covers the windpipe when you swallow ("down the wrong way" when it misses)
| Thyroid | metabolism hormones
| Adrenal glands | adrenaline, cortisol
## The eye
flow: light → cornea (does most of the bending) → pupil (the iris sets its size) → lens (fine-tunes focus by changing shape; stiffens with age) → retina (rods and cones) → optic nerve
## The ear
flow: outer ear → eardrum → ossicles (hammer, anvil, stirrup) → cochlea (snail-shaped; hair cells → nerve signals) | loud noise can kill the hair cells for good
- The semicircular canals sense balance
`,

  anatomy3: String.raw`
# Detailed and clinical anatomy: nerves, vessels and key structures.
## Directions
- **Anatomical position**: standing upright, palms facing forward: every direction is described from it
| Term | Means
| Anterior · posterior | front · back
| Superior · inferior | above · below
| Medial · lateral | toward · away from the midline
| Proximal · distal | near · far from the trunk (limbs)
| Superficial · deep | near · far from the surface
| Planes | sagittal (left/right), coronal (front/back), transverse (top/bottom)
## Nerves
| Nerve | Note
| Brachial plexus (C5–T1) | the network supplying the arm; birth injury → Erb's palsy
| Sciatic | the longest, thickest, down the back of the leg; pressure → sciatica
| Median | through the carpal tunnel in the wrist: squeezed → numb, tingling fingers
| Vagus (cranial nerve X) | "wandering" from the brainstem to heart, lungs and gut; slows the heart
| Phrenic (C3–5) | the diaphragm: "C3, 4, 5 keeps the diaphragm alive"
## Vessels
| Vessel | Supplies
| Coronary arteries | the heart muscle itself: a blockage → heart attack
| Circle of Willis | a ring of arteries at the brain's base: backup routes if one is blocked
| Hepatic portal vein | gut → liver: the liver gets first go at nutrients (and toxins)
| Carotid arteries | the head and brain
| Aorta | the body's main artery
## The heart's wiring
flow: SA node (the natural pacemaker, right atrium) → atria contract → AV node (a short delay) → bundle of His → Purkinje fibres → ventricles contract | an artificial pacemaker takes over if the SA node fails
## Key structures
- **Rotator cuff**: four muscles (supraspinatus, infraspinatus, teres minor, subscapularis: "SITS") holding the shoulder steady; tears in older people and throwers
- **Nephron**: the kidney's filter unit, ~1 million per kidney: glomerulus → tubule → collecting duct
- **Blood–brain barrier**: tight-walled capillaries controlling what reaches the brain: protects it, but blocks many medicines
## Cranial nerves
> "Oh Oh Oh To Touch And Feel Very Good Velvet, Such Heaven": olfactory, optic, oculomotor, trochlear, trigeminal, abducens, facial, vestibulocochlear, glossopharyngeal, vagus, spinal accessory, hypoglossal
`,

  ecology: String.raw`
# Food webs, populations, niches and ecosystems.
## Energy through a food chain
flow: sun → producers (plants, algae) → primary consumers (herbivores) → secondary consumers → tertiary consumers / apex predators
f: ~10% passes up each level | the rest is used up living or lost as heat: why chains have only 4–5 links, and why there are far fewer lions than gazelles
- Eating plants feeds more people per field than raising meat
t: Primary productivity :: how fast producers make new living matter: highest in rainforests, reefs and estuaries; low in deserts and the open ocean
## Populations
f: dN/dt = rN | exponential growth: unlimited resources
f: dN/dt = rN(1 − N/K) | logistic growth: levels off at the carrying capacity K (an S curve)
plot: exp(0.6x); 10sig(x-3) [0,8] [0,12] | exponential (unchecked) and logistic (S-shaped) growth
t: Lotka–Volterra :: predator and prey cycle: prey rise, predators follow, prey crash, predators crash (lynx and snowshoe hares)
| Strategy | Young | E.g.
| r-selected | many, little care | mice, insects, dandelions
| K-selected | few, well cared for | elephants, whales, humans
## Species together
| Relationship | Species A | Species B | E.g.
| Mutualism | + | + | bees and flowers; clownfish and anemones
| Commensalism | + | 0 | barnacles on a whale
| Parasitism | + | − | tapeworms, fleas
| Competition | − | − | |
| Predation | + | − | wolves and elk
t: Niche :: a species' role and needs: food, place, how it fits in
t: Competitive exclusion :: two species needing exactly the same resources can't coexist for ever (Gause's Paramecium)
t: Keystone species :: a big effect for its numbers: Paine removed starfish (1966) and mussels took over
t: Trophic cascade :: effects ripple down the chain: wolves back in Yellowstone (1995) → fewer elk, grazing elsewhere → willows and aspens regrow
## Ecosystems change
flow: bare ground → lichens and mosses → grasses → shrubs → forest | succession (Mount St Helens after 1980)
t: Island biogeography :: species number depends on size and distance from the mainland (MacArthur and Wilson, 1967): big, near islands hold more
## Nutrients
- **Nitrogen fixation**: bacteria (some in bean and pea roots) turn N₂ from the air (78%) into usable compounds; the Haber process now fixes about as much again
- **Eutrophication**: fertiliser runoff → algal bloom → algae die and rot → bacteria use up the oxygen → fish suffocate: a dead zone
## Threats and hotspots
- **Rachel Carson**, Silent Spring (1962): DDT built up along food chains and thinned birds' eggshells: the modern environmental movement began
- **Biodiversity hotspots**: ~36 regions (Madagascar, the tropical Andes), ~2.5% of land, half of all endemic plants
`,

  ecology2: String.raw`
# How populations, communities and ecosystems work.
## Growth
- **Exponential**: unlimited resources, steady multiplying (bacteria in broth; rabbits in early Australia) until limits bite
f: N(t) = N₀eʳᵗ ;  doubling time ≈ {70 // r%} | 7% growth doubles in ~10 years
## Living together
| Relationship | Effect | E.g.
| Commensalism | one benefits, one unaffected | barnacles on whales; birds nesting in trees
| Parasitism | one benefits, the host is harmed (usually not killed fast) | tapeworms, fleas, mistletoe
| Mutualism | both benefit | lichens (fungus + alga), gut bacteria
## Roles
| Role | Does | E.g.
| Producers | make food from sunlight | plants, algae, cyanobacteria
| Consumers | eat others | herbivores, carnivores, omnivores
| Decomposers | break down the dead, recycle nutrients | fungi, bacteria
| Apex predator | top of the chain, no natural predators | orcas, lions, golden eagles
| Pioneer species | first on bare ground; start making soil | lichens, mosses
## Cycles
cycle: CO₂ in the air → photosynthesis → plants → eaten by animals → respiration, decay, burning → CO₂ in the air | the carbon cycle (plus oceans, soil and rocks storing carbon)
cycle: evaporation → condensation (clouds) → precipitation → runoff and groundwater → oceans and lakes | the water cycle
## Biomes
| Biome | Climate | Life
| Tropical rainforest | hot, wet all year | the most species
| Savanna | hot, wet and dry seasons | grasses, scattered trees, grazers
| Desert | dry | cacti, succulents, night animals
| Temperate forest | four seasons | deciduous trees
| Taiga (boreal forest) | long cold winters | conifers
| Tundra | frozen, short summers | mosses, lichens, permafrost
| Grassland | dry summers | prairies, steppe
- Biomes are shaped mainly by **temperature and rainfall**
## Threats
t: Biomagnification :: poisons concentrate at each step up a chain: eagles and tuna carry mercury, DDT
t: Invasive species :: brought somewhere new, spreads and harms: cane toads (Australia), zebra mussels (North America)
t: Habitat fragmentation :: small isolated patches hold fewer species and block movement; corridors join them up
## Why it matters
t: Ecosystem services :: benefits from nature: pollination (about a third of our food), clean water, flood control, soil
`,

  ecology3: String.raw`
# Ecological theory, measuring biodiversity, and conservation.
## Scaling laws
f: B ∝ M^{3/4} | Kleiber's law: metabolic rate against body mass: an elephant burns far less per kilogram than a mouse
f: S = cA^{z} (z ≈ 0.25) | the species–area curve: halve the habitat, lose ~10–20% of its species in time (an "extinction debt")
plot: x^0.25 [0,4] [0,1.5] | species against area: steep at first, then flattening
## Measuring diversity
f: H = −Σ pᵢ ln pᵢ | the Shannon index: high with many species in similar numbers
- Richness: how many species · evenness: how equal their numbers
## Populations in pieces
t: Metapopulation :: separate populations linked by occasional movement; local die-outs are resettled from others (butterflies in scattered meadows)
t: Allee effect :: very small populations shrink further (mates and helpers are hard to find)
## Behaviour
t: Optimal foraging :: animals choose food giving the most energy for the time and effort (crows drop whelks from just the right height)
## Disturbance
t: Intermediate disturbance :: diversity peaks when storms and fires come now and then: too little lets strong competitors take over; too much wipes species out
plot: x*(4-x) [0,4] [0,4.5] | diversity against disturbance: highest in the middle
## People and nature
t: Tragedy of the commons :: a shared resource overused as each acts for themselves (Garrett Hardin, 1968); Elinor Ostrom showed communities can manage commons well (Nobel 2009)
t: Ecological footprint :: land and sea needed for our resources and waste: humanity uses about 1.7 Earths
t: Planetary boundaries :: safe limits for Earth's systems (2009): several already crossed, including biodiversity loss
## Extinction and recovery
- **The sixth mass extinction**: species vanishing tens to hundreds of times faster than the natural rate, because of people
line: 444_Myr_ago end-Ordovician; 372_Myr end-Devonian; 252_Myr end-Permian ("the Great Dying", ~90% of species); 201_Myr end-Triassic; 66_Myr end-Cretaceous (the dinosaurs); now the Holocene (Anthropocene) | the five great extinctions, and the sixth
- **Rewilding**: restoring natural processes, often by bringing species back: beavers to Britain, bison to Europe, wolves to Yellowstone
`,
};

export default sheets;
