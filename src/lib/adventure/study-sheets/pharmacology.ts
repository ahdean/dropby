import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  pharmacology: String.raw`
# How medicines work: receptors, doses, half-lives and interactions.
## What the body does to the drug (pharmacokinetics)
flow: absorption → distribution → metabolism (mostly the liver) → excretion (mostly the kidneys) | ADME
t: Half-life :: the time for the level to fall by half; after 4–5 half-lives the drug is mostly gone: it sets dosing intervals
pic: halfLife | half gone each half-life
t: Bioavailability :: the share reaching the bloodstream unchanged: 100% injected into a vein, often much less swallowed
t: First-pass effect :: swallowed drugs pass the liver first and are partly broken down: why some go under the tongue or by injection
## What the drug does to the body (pharmacodynamics)
| Drug type | At the receptor | E.g.
| Agonist | binds and switches it on | morphine at opioid receptors
| Antagonist | binds and blocks it | naloxone: knocks opioids off (wears off sooner, so watch the patient)
| Partial agonist | switches it on partly | buprenorphine
plot: 100x/(x+1); 100x/(x+10) [0,40] [0,105] | dose–response: the left curve is more potent (reaches half effect, the ED50, at a lower dose)
f: therapeutic index = {toxic dose // effective dose} | narrow (warfarin, lithium, digoxin) → blood tests to keep the dose right
- **Tolerance**: needing more for the same effect (opioids, caffeine, alcohol): the body adapts (fewer receptors)
## Drugs and how they work
| Drug | Works by
| Aspirin, ibuprofen (NSAIDs) | block COX enzymes → fewer prostaglandins; aspirin blocks platelet COX for good: low doses prevent clots
| Beta blockers (propranolol) | block adrenaline at the heart: blood pressure, angina, rhythms (James Black, Nobel 1988)
| Penicillin | stops bacterial cell-wall building (we have no walls) (Fleming, 1928)
| SSRIs (fluoxetine, sertraline) | block serotonin reuptake; mood effects take weeks
| Warfarin | blocks vitamin K recycling for clotting factors: keep leafy greens steady
| Insulin | a protein, so injected (digestion would destroy it); Banting and Best's saved a boy in 1922
## Interactions
- **Cytochrome P450** liver enzymes break drugs down; one drug can speed or block them
- **Grapefruit juice** blocks CYP3A4, raising levels of some statins
## Testing
- **Double-blind trials**: neither patients nor researchers know who gets drug or placebo
`,

  pharmacology2: String.raw`
# The main families of drugs, and how each one works.
## The heart and blood
| Drug family | E.g. | Works by | Watch for
| ACE inhibitors | ramipril | stop angiotensin II being made (less vessel tightening) | dry cough
| Statins | atorvastatin | block HMG-CoA reductase, the liver's cholesterol enzyme | muscle aches
| Beta blockers | propranolol | block adrenaline at the heart | tiredness
| Anticoagulants | warfarin, apixaban | block clotting | bleeding
## Pain and the nervous system
| Drug family | E.g. | Works by | Watch for
| Opioids | morphine | switch on opioid receptors in brain and spine | slowed breathing (overdose)
| Local anaesthetics | lidocaine | block sodium channels: no pain signals (first: cocaine, 1884) | |
| Benzodiazepines | diazepam | strengthen GABA, the brain's brake | dangerous with alcohol or opioids
| Paracetamol | | unclear (central) | overdose wrecks the liver: antidote acetylcysteine, early
## Gut, allergy, inflammation, infection
| Drug family | E.g. | Works by
| Proton pump inhibitors | omeprazole | shut down the stomach's acid pump
| Antihistamines | cetirizine | block histamine receptors (older ones cause drowsiness)
| Corticosteroids | prednisolone | damp inflammation and immunity (long-term side effects)
| Neuraminidase inhibitors | oseltamivir (Tamiflu) | stop new flu viruses leaving cells (the "N" in H1N1)
| Biguanides | metformin | cut the liver's glucose release (from goat's rue)
## Dosing
t: Loading dose :: a big first dose to reach the target level fast (a long half-life would take days to build up)
f: loading dose = target concentration × volume of distribution
f: steady state ≈ 4–5 half-lives | with regular dosing
`,

  pharmacology3: String.raw`
# How drugs move through the body, how they're developed, and medicine fitted to the person.
## Pharmacokinetic numbers
f: V_d = {amount in body // blood concentration} | volume of distribution: fat-soluble drugs can exceed the body's real volume
f: CL = {rate of elimination // concentration} | clearance: blood volume cleared per minute
f: t½ = {0.693 × V_d // CL} | half-life from both
| Elimination | Loses | E.g.
| First-order | a fixed fraction per hour | most drugs
| Zero-order | a fixed amount per hour (enzymes saturated) | alcohol
plot: exp(-0.35x); 1-0.12x [0,8] [0,1.05] | first-order (curving) vs zero-order (straight) elimination
## Receptors
- **Inverse agonist**: pushes a receptor below its resting activity (only for receptors active even without a drug)
- **Desensitisation**: repeated doses weaken the effect (overused asthma relievers)
- **Prodrug**: inactive until the body converts it (codeine → morphine)
## Medicine fitted to the person
- **Pharmacogenomics**: genes change responses; some people turn codeine into morphine dangerously fast (CYP2D6)
- **Biologics**: made by living cells (antibodies, proteins): adalimumab (Humira), long the best-selling medicine
- **Antibody–drug conjugates**: an antibody carries a toxic drug straight to cancer cells, sparing healthy tissue
## Developing drugs
flow: discovery → preclinical (lab, animals) → Phase I (safety, a few people) → Phase II (does it work, dose) → Phase III (large trials vs usual treatment) → approval → Phase IV (watching for rare effects)
- **Pharmacovigilance**: monitoring after approval (UK: anyone can report through the Yellow Card scheme)
f: NNH = {1 // absolute risk increase} | number needed to harm: weighed against the number needed to treat
`,
};

export default sheets;
