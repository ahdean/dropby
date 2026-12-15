import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  cells: String.raw`
# Organelles, membranes, energy, and how cells live and die.
## Kinds of cell
| Prokaryotes | Eukaryotes
| no nucleus: DNA floats in the cell | DNA in a nucleus
| bacteria, archaea | plants, animals, fungi, protists
| small (~1–5 μm) | bigger (~10–100 μm)
- **Robert Hooke** first saw and named cells, in cork, 1665: little boxes like monks' cells
- **Viruses** aren't cells: genes in a protein coat that must hijack a living cell to copy itself
## Organelles
pic: cell | an animal cell
| Part | Job
| Nucleus | holds the DNA
| Cell membrane | phospholipid bilayer with protein gates and pumps: controls what goes in and out
| Mitochondria | respiration: make ATP
| Ribosomes | make proteins
| Rough ER (studded with ribosomes) | makes proteins for membranes or export
| Smooth ER | makes lipids
| Golgi apparatus | modifies, sorts and ships proteins in vesicles
| Lysosomes | bags of digestive enzymes: recycle waste, destroy invaders
| Cytoskeleton | protein fibres (microfilaments, microtubules): shape, and tracks for cargo
## Plant extras
pic: plantCell | a plant cell
- **Cell wall** (cellulose): holds the plant up · **chloroplasts**: photosynthesis (chlorophyll traps light) · a big central **vacuole**
## Energy
f: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP | cellular respiration, mostly in mitochondria: photosynthesis in reverse
t: ATP :: the cell's energy currency: breaking off a phosphate releases energy; you recycle about your body weight a day
## Moving things across membranes
| Process | Direction | Energy?
| Diffusion | high → low concentration (oxygen into the blood) | no
| Osmosis | water across a membrane, toward more dissolved stuff (salt draws water out; wilted plants revive) | no
| Active transport | low → high, against the gradient | yes (ATP)
## Cells' lives
- **Stem cells** can become many kinds of cell: embryonic ones any type; adult ones (bone marrow) a narrower range
- **Apoptosis**: programmed cell death: it sculpts our fingers apart before birth
`,

  cells2: String.raw`
# Membranes, transport, signals, and cell division.
## The membrane
- **Fluid mosaic model** (Singer and Nicolson, 1972): a lipid bilayer with proteins floating in it
| Transport | How
| Passive (diffusion, osmosis, channels) | down the gradient, no energy
| Active | against the gradient using ATP: the sodium–potassium pump (3 Na⁺ out, 2 K⁺ in) uses ~¼ of a resting cell's energy
| Endocytosis | the membrane wraps round something to take it in
| Exocytosis | vesicles fuse to release contents (hormones, nerve signals)
## Junctions
| Junction | Does
| Tight junction | seals neighbouring cells (gut lining)
| Gap junction | links cells so small molecules pass straight through: heart cells beat in step
| Desmosome | rivets cells together (skin)
| Nuclear pores | control traffic in and out of the nucleus: mRNA out, tagged proteins in
## Signals
flow: hormone (first messenger) → receptor on the surface → G protein → enzyme → second messenger (cyclic AMP) → response inside | adrenaline on the liver (Sutherland, Nobel 1971)
- **G protein-coupled receptors**: sense light, smells, hormones; about a third of all drugs act on them (Nobel 2012)
## The cell cycle
cycle: G₁ (growth) → S (DNA copied) → G₂ (prepare) → M (mitosis) → cytokinesis | checkpoints stop it if DNA is damaged or not ready
> Mitosis: PMAT: Prophase (chromosomes thicken), Metaphase (line up), Anaphase (pull apart), Telophase (two new nuclei)
- **p53**, "the guardian of the genome", halts division or triggers death when DNA is damaged; mutated in about half of cancers
- Checkpoints failing → uncontrolled division: cancer
## Origins
- **Endosymbiosis** (Lynn Margulis): mitochondria came from bacteria living inside other cells, chloroplasts from cyanobacteria: hence their own DNA and double membranes
## Movement
- **Cilia and flagella**: microtubules sliding, powered by dynein: cilia sweep mucus from airways; sperm swim with a flagellum
`,

  cells3: String.raw`
# Stem cells, cancer, cell death, and seeing inside cells.
## Stem cells
| Kind | Can become
| Totipotent (the fertilised egg) | everything, including the placenta
| Pluripotent (embryonic, iPS) | any body cell
| Multipotent (adult, e.g. blood) | a family of types
- **Induced pluripotent stem cells**: adult cells reprogrammed with a few transcription factors (Yamanaka, 2006; Nobel 2012)
- **Organoids**: tiny 3D lab-grown tissues (mini-guts, mini-brains) for studying disease and testing drugs
## Ageing
- **Hayflick limit**: normal human cells divide ~40–60 times, set by shortening telomeres; cancer cells get round it
- **Senescent cells** stop dividing and give off inflammatory signals; they pile up with age; senolytic drugs are being tested
## Cancer
- Hanahan and Weinberg's **hallmarks of cancer** (2000, updated): sustained growth signals, ignoring stop signals, dodging death, endless dividing, new blood vessels, invasion and spread, and more
## Cell death
| Kind | How | Inflammation?
| Apoptosis | tidy: the cell shrinks and is packaged for disposal | no
| Necrosis | injury: the cell bursts | yes
| Necroptosis | programmed, but bursting | yes
| Autophagy | self-eating: recycling its own parts (Ohsumi, Nobel 2016) | (a survival process)
## Inside the cell
- **Kinesin** walks along microtubules carrying cargo: 8 nm a step, one ATP each
- **Cell polarity**: ends organised differently (gut cells take food in on one side, pass it on from the other)
- **Biomolecular condensates**: membrane-less compartments that form like oil droplets (the nucleolus, stress granules)
## Seeing cells
| Microscope | Detail | Nobel
| Light | ~200 nm (the diffraction limit) | |
| Super-resolution | ~20 nm: switch glowing molecules on and off to pin each down (Betzig, Hell, Moerner) | 2014
| Electron | ~1 nm | 1986
| Cryo-electron | near-atomic protein shapes from frozen samples (Dubochet, Frank, Henderson) | 2017
`,

  physiology: String.raw`
# How the body works: blood, hormones, breathing, digestion and muscles.
## Normal numbers
| Measure | Normal adult
| Resting heart rate | 60–100 beats/min (athletes 40–50): ~100,000 beats a day
| Blood pressure | 120/80 mmHg: systolic (as the heart beats) / diastolic (between beats)
| Body temperature | ~37 °C (98.6 °F)
| Breathing rate | 12–20 breaths/min
| Blood sugar (fasting) | ~4–6 mmol/L
| Blood volume | ~5 litres
## Homeostasis
flow: change (too hot) → sensor → control centre (hypothalamus) → effector (sweat) → back to normal | negative feedback, like a thermostat
- **Sweating** cools by evaporation (poor in humid air)
- **Insulin** (pancreas) lowers blood sugar by letting cells take up glucose; type 1 diabetes destroys the cells that make it; glucagon raises it
## Hormones
| Hormone | From | Does
| Insulin · glucagon | pancreas | lower · raise blood sugar
| Adrenaline | adrenal glands | fight or flight: faster heart, wider airways, sugar released
| EPO (erythropoietin) | kidneys | more red cells when oxygen is low (altitude)
| Melatonin | pineal gland | sleep, made in the dark (screens hold it back)
| Growth hormone, TSH, ADH… | pituitary: "the master gland" | controls many other glands
## Blood
| Part | Job
| Red cells | carry oxygen (haemoglobin)
| White cells | fight infection (neutrophils, lymphocytes, monocytes…)
| Platelets | clot: stick at a cut, help make a fibrin mesh
| Plasma | carries everything else
## Breathing
- Oxygen moves into the blood by **diffusion** across ~500 million alveoli
## Digestion
flow: mouth (amylase in saliva starts on starch: bread tastes sweet) → stomach (acid, pepsin: protein) → small intestine (enzymes; villi and microvilli absorb, ~30 m²) → large intestine (water)
## Muscles
- **Sliding filament theory**: myosin heads pull actin filaments, using ATP, shortening the fibre
`,

  physiology2: String.raw`
# How the organs work together to keep the body running.
## The heart
f: CO = HR × SV | cardiac output = heart rate × stroke volume: ~70 × 70 mL ≈ 5 L/min at rest (20–35 in top athletes)
f: BP = CO × resistance
## Breathing control
- The brainstem senses **CO₂** (as acidity) more than oxygen: why holding your breath becomes unbearable
## The kidneys
| Hormone | Does
| ADH (vasopressin) | kidneys keep water: concentrated urine (alcohol blocks it)
| Aldosterone | keeps sodium (and water)
| Renin → angiotensin | raises blood pressure (ACE inhibitors block it)
flow: renin (kidney) → angiotensin I → ACE (lungs) → angiotensin II → vessels narrow, aldosterone released → blood pressure rises
## Hormones
| Hormone | From | Does
| Thyroid hormone (needs iodine) | thyroid | sets the metabolic rate (no iodine: goitre)
| Cortisol | adrenal glands | stress: raises blood sugar; long-term high weakens immunity
| LH, FSH | pituitary | the menstrual cycle: an LH surge triggers ovulation mid-cycle
| Oestrogen, progesterone | ovaries | build and maintain the womb lining
## Feedback
| Negative | Positive (rare)
| reverses a change (temperature, sugar) | amplifies it until an end point
| thermostat | childbirth contractions (oxytocin), blood clotting
## Digestion
- **Bile** (made by the liver, stored in the gallbladder) breaks fat into droplets for enzymes (emulsification)
| Enzyme | Digests | Into
| Amylase | starch | sugars
| Protease (pepsin, trypsin) | protein | amino acids
| Lipase | fat | fatty acids and glycerol
## Temperature
- Cold: **shivering** (fast muscle contractions make heat) and narrowing skin blood vessels
- Hot: sweating and widening skin vessels
## Fitness and water
- **VO₂ max**: the most oxygen used in all-out exercise: falls with age, rises with training
- Body water ~60% of weight: about ⅔ inside cells, the rest round them and in the blood
`,

  physiology3: String.raw`
# Exercise, extremes, and how the body's systems are coordinated.
## The heart and circulation
t: Frank–Starling law :: the heart pumps harder when it fills more: the two sides stay matched beat by beat
t: Baroreceptor reflex :: pressure sensors adjust heart rate and vessels to keep blood pressure steady (standing up fast can outrun it: dizziness)
## Oxygen
plot: 100x^2.7/(x^2.7+26^2.7); 100x^2.7/(x^2.7+35^2.7) [0,100] [0,100] | haemoglobin saturation (%) against oxygen pressure (mmHg): the right curve is shifted for working muscle
- Haemoglobin lets go of oxygen more easily when **warmer, more acidic, higher in CO₂** (the Bohr effect): just where muscles work
- **Altitude sickness**: thin air, low oxygen pressure; the body adapts in days (more red cells via EPO)
- **HIF** (hypoxia-inducible factor): cells sense low oxygen and switch on coping genes (Kaelin, Ratcliffe, Semenza: Nobel 2019)
## Kidneys
f: GFR ≈ 120 mL/min | the glomerular filtration rate: used to stage kidney disease
## Muscles
flow: nerve signal → calcium released inside the fibre → actin and myosin grip and pull (using ATP) → calcium pumped back → relax
- **Rigor mortis**: no ATP, so the grips can't let go
## Extremes
| Situation | The body
| Cold water on the face | the diving reflex: slower heart, narrowed vessels (strong in seals and whales)
| Heat stroke | cooling fails, core above 40 °C: brain and organ damage; cool fast
| Cold | brown fat burns energy to make heat (babies have plenty; adults some round the neck)
## Coordination
- **The master clock**: the suprachiasmatic nucleus of the hypothalamus, reset daily by light (clock genes: Nobel 2017)
- **The gut–brain axis**: two-way talk via nerves (the vagus), hormones and microbes; the gut has hundreds of millions of neurons of its own
`,
};

export default sheets;
