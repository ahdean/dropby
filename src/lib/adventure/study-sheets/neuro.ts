import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  neuro: String.raw`
# Neurons, synapses and the brain.
## The neuron
pic: neuron | dendrites receive, the axon sends
flow: dendrites (receive) → cell body → axon (carries the signal away; some over a metre long) → axon terminals → synapse → next neuron
- **Myelin**: a fatty sheath insulating axons; signals jump between its gaps (nodes) at up to ~100 m/s; multiple sclerosis damages it
- ~**86 billion** neurons, with about as many glial cells supporting them
- The brain is ~2% of body weight but uses ~**20%** of its energy
## The action potential
flow: stimulus → sodium (Na⁺) rushes in → the inside goes positive (a spike) → potassium (K⁺) flows out → reset | all or nothing, travelling down the axon
## Synapses
pic: synapse | a neurotransmitter crossing the gap
- The gap is ~20–40 nanometres; a typical neuron has thousands of synapses
| Neurotransmitter | Linked to
| Dopamine | reward, learning, movement (lost in Parkinson's)
| Serotonin | mood, sleep, appetite
| Glutamate | the main "go" signal
| GABA | the main "stop" signal
| Acetylcholine | muscles, attention, memory
## The brain's parts
pic: brain | the lobes
| Part | Handles
| Frontal lobe (prefrontal cortex) | planning, decisions: develops into the mid-twenties
| Occipital lobe (back) | vision: a knock there makes you "see stars"
| Temporal lobe | hearing, language, memory
| Parietal lobe | touch, space
| Hippocampus | making new memories (seahorse-shaped; patient H.M. lost his)
| Cerebellum | balance, coordination
| Brainstem | breathing, heart rate
- The **left half controls the right side** of the body (pathways cross over)
## Reflexes and change
- Pulling away from heat is a **spinal reflex**: faster than a round trip to the brain
- **Neuroplasticity**: connections strengthen with use, weaken without: learning and stroke recovery
- **Sleep** stores the day's memories and flushes waste (the glymphatic system)
## Disease
- **Parkinson's**: dopamine neurons lost in the substantia nigra: tremor, slowness; L-dopa helps
`,

  neuro2: String.raw`
# Signals in neurons, the senses, and the brain's regions.
## Electrical signals
f: V_rest ≈ −70 mV | the resting potential: kept by the sodium–potassium pump and potassium leaking out
plot: -70+110exp(-((x-1)/0.25)^2)-15exp(-((x-1.7)/0.4)^2) [0,4] [-90,45] | an action potential (mV against ms): spike, overshoot down, back to rest
- **All or none**: a stronger stimulus makes a neuron fire more often, not more strongly
- **Saltatory conduction**: signals jump between the nodes of Ranvier in the myelin: far faster
| Transmitter | Effect | Note
| Glutamate | the main excitatory | |
| GABA | the main inhibitory | the balance matters (epilepsy)
- **Glial cells** support, protect and insulate neurons (about as many as neurons)
## Learning
t: Long-term potentiation :: synapses used repeatedly stay stronger: "neurons that fire together wire together" (after Hebb)
## Regions and their stories
| Region | Job | Evidence
| Amygdala | fear, emotional memories | damage: can't recognise fear in faces
| Broca's area | producing speech | damage: halting speech, understanding intact
| Wernicke's area | understanding language | damage: fluent but meaningless speech
| Hippocampus | laying down new long-term memories | H.M. (surgery 1953): no new facts, yet new skills
| Frontal lobes | personality, self-control | Phineas Gage (1848): an iron bar through his head; "no longer Gage"
## The senses
- **Rods**: dim light, no colour · **cones**: colour in bright light, three kinds (red, green, blue)
- **The homunculus**: the cortex's touch map gives lips and fingers the most room (Penfield, stimulating patients' brains in surgery)
`,

  neuro3: String.raw`
# Studying the living brain, how it computes, and what goes wrong.
## Tools
| Tool | Measures or does | Note
| EEG | electrical activity from the scalp | sleep stages, epilepsy
| fMRI | blood oxygen changes (busy areas get more) | indirect, seconds-slow
| Optogenetics | switches chosen neurons on and off with light | light-sensitive algae proteins via optical fibres
| Deep brain stimulation | implanted electrodes pulse deep targets | Parkinson's
| Brain–computer interfaces | decode intended movements or words | paralysed people move cursors, robot arms, speak
## The brain's maps and models
- **Place cells** (O'Keefe) fire in a particular spot; **grid cells** (the Mosers) tile space: the brain's satnav (Nobel 2014)
- **Mirror neurons** fire when doing an action and watching it done (their role in understanding others is debated)
t: Predictive coding :: the brain predicts what it will sense and mainly processes the mismatches: may explain illusions and some symptoms
## Split brains
- Cutting the corpus callosum (for epilepsy): the halves can act separately; in Sperry and Gazzaniga's experiments the speaking left half invented reasons for the right half's choices
## Diseases
| Disease | What goes wrong
| Alzheimer's | amyloid plaques and tau tangles: the commonest dementia
| Multiple sclerosis | autoimmune attack on myelin (Epstein–Barr virus a major trigger)
| Parkinson's | dopamine neurons die (basal ganglia circuits)
| Huntington's | a gene repeat; basal ganglia damage
| Epilepsy | runaway synchronised firing
- **Basal ganglia**: choosing and starting movements, habits
`,

  epidemiology: String.raw`
# How diseases spread, and how we track down their causes.
## Measures
t: Incidence :: new cases over a period: the tap filling a bathtub
t: Prevalence :: everyone who has it at a time: the water in the tub
f: prevalence ≈ incidence × duration | lasting diseases (diabetes) can be common with modest incidence
f: CFR = {deaths // diagnosed cases} | the case fatality rate: missing mild cases makes a disease look deadlier
f: RR = {risk in exposed // risk in unexposed} | relative risk: smokers 15–30× the lung cancer risk
## Spread
f: R₀ | the basic reproduction number: cases per case with no immunity: > 1 grows, < 1 fades
bars: Measles 15; Chickenpox 11; Polio 6; Smallpox 5; COVID-19 (early) 3; Seasonal flu 1.3 | R₀, roughly
f: herd immunity = 1 − {1 // R₀} | R₀ = 4 → 75%; measles > 90%
| Word | Means
| Endemic | always present at a steady level
| Epidemic | a rise above normal
| Pandemic | across countries and continents
## The SIR model
pic: sir | Susceptible → Infectious → Recovered
plot: 0.35exp(-((x-6)/2.5)^2); 1-sig(x-6); sig(x-7) [0,14] [0,1.05] | infectious (rising and falling), susceptible (falling), recovered (rising), roughly
## Study designs
| Design | Starts with | Gives
| Cohort | exposed and unexposed, followed forward (Framingham, since 1948) | incidence, relative risk
| Case–control | people with the disease and similar people without, looking back | odds ratios; good for rare diseases (Doll and Hill, smoking, 1950)
| Randomised trial | random assignment | the best evidence of cause
## Confounding and causation
t: Confounder :: linked to both exposure and outcome: coffee drinkers seem to get lung cancer, but smoking is the cause
- Handle it by randomisation (even for unmeasured confounders), matching, stratifying, adjustment
| Bradford Hill criterion | Asks
| Strength | a big association?
| Consistency | seen again and again?
| Temporality | does the cause come first?
| Dose–response | more exposure, more disease?
| Plausibility | does the biology make sense?
## Landmarks
- **John Snow** (1854): mapped London's cholera deaths round the **Broad Street pump**: epidemiology's founding moment
- **Smallpox** eradicated in **1980** (last natural case Somalia 1977): ring vaccination round each case
- **Contact tracing** breaks chains early (smallpox, Ebola)
- **Screening** finds disease before symptoms (mammograms, smears), with costs: false alarms, overdiagnosis
`,

  epidemiology2: String.raw`
# Outbreaks: how infections spread, and how we stop them.
## Timing
| Interval | Is
| Incubation period | infection → first symptoms (flu 1–4 days, measles 10–14)
| Serial interval | one person's symptoms → the next person's
| Generation time | infection → infection
- R and the serial interval together set how fast an outbreak grows
## Reproduction numbers
t: Rₜ :: the effective reproduction number: cases per case now, given immunity and precautions: keep it below 1 and the outbreak shrinks
- Measles R₀ ~12–18: ~95% must be immune
- **Herd immunity** protects those who can't be vaccinated (babies, the immunocompromised)
t: Superspreading :: a few cases cause most infections: for COVID-19 perhaps 10–20% caused ~80%
## How infections travel
| Route | E.g.
| Airborne, droplets | measles, flu, COVID-19
| Water, food (faecal–oral) | cholera, norovirus
| Vector (mosquito, tick) | malaria (mosquito), Lyme disease (tick)
| Blood, sexual contact | HIV, hepatitis B
| Zoonosis: from animals | HIV, SARS, Ebola, rabies
## Control
| Measure | For
| Isolation | people already infected
| Quarantine | people exposed but not yet ill
| Vaccination | building immunity
| Contact tracing | finding the exposed
## Counting deaths
t: Excess mortality :: deaths above the expected number: catches missed and indirect deaths (pandemics, heatwaves)
## Pitfalls
t: Ecological fallacy :: group patterns needn't hold for individuals (chocolate-eating countries win more Nobels)
## A landmark cohort
- **Framingham Heart Study** (since 1948): blood pressure, cholesterol and smoking raise heart disease risk: "risk factor" entered the language
`,

  epidemiology3: String.raw`
# Models, surveillance, and the health of the whole world.
## Models
f: dS/dt = −βSI ;  dI/dt = βSI − γI ;  dR/dt = γI ;  R₀ = β/γ | the SIR equations
- The epidemic **peaks** when the susceptible share falls to **1/R₀**
- Unchecked, R₀ = 2 infects ~**80%**: it overshoots the 50% herd threshold as infections continue while it fades
plot: 1-exp(-2x) [0,1] [0,1] | (curve y = 1 − e^{−2x}; the final size z solves z = 1 − e^{−R₀z}: ~0.8 for R₀ = 2 where the lines meet y = x)
## Surveillance
| Method | Does
| Genomic surveillance | reads germs' genomes to track mutations and spread (Delta, Omicron)
| Wastewater testing | spots rising infections before testing does (polio for decades; COVID-19)
| Syndromic surveillance | tracks symptoms, sick days, searches
## Measuring burden
t: DALY :: disability-adjusted life years: healthy years lost to illness, disability or early death (Global Burden of Disease)
## Causes
t: Mendelian randomisation :: gene variants, dealt out at conception, act as natural experiments that dodge confounders
## The world's health
- **Epidemiological transition** (Omran, 1971): deaths shift from infections to chronic disease as countries develop
- **Syndemics**: epidemics feeding each other, often with social causes (HIV and tuberculosis)
- **Antimicrobial resistance**: driven by antibiotic overuse in people and animals: >1 million direct deaths a year
- **Polio**: cases down >99% since 1988; wild polio survives only in Pakistan and Afghanistan
- **Flu vaccines** change yearly: antigenic drift; the WHO picks strains twice a year
## Great pandemics
line: 1347 the Black Death: a third to half of Europe; 1918 the "Spanish" flu: ~17–100 million dead, deadly to young adults; 1957 Asian flu; 1968 Hong Kong flu; 1981 HIV/AIDS recognised; 2009 H1N1 swine flu; 2020 COVID-19
`,
};

export default sheets;
