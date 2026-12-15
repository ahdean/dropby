import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  microbio: String.raw`
# Bacteria, viruses, fungi, antibiotics, and the microbes living in us.
## The three domains
| Domain | Nucleus? | E.g.
| Bacteria | no (prokaryote): loose DNA, plasmids | E. coli, Staphylococcus
| Archaea | no; a separate domain (Carl Woese, 1977, from ribosomal RNA) | hot-spring and salt lovers, and everywhere
| Eukarya | yes | fungi (yeast), protists, plants, animals
## Viruses
- Genes (DNA or RNA) in a protein coat; no protein-making machinery: they hijack a cell's ribosomes
- **Bacteriophages** infect bacteria: the most numerous biological things on Earth; tried against resistant infections
- **Retroviruses** (HIV) copy RNA into DNA with reverse transcriptase and insert it into the host genome
- Colds are viruses: **antibiotics don't help**, and taking them spreads resistance
## Telling bacteria apart
| Gram stain | Wall | Colour
| Gram-positive | thick peptidoglycan, holds the dye | purple
| Gram-negative | thin wall + outer membrane | pink
## Antibiotics and resistance
- **Penicillin** (Fleming, 1928) stops cell-wall building: growing bacteria burst; our cells have no walls
| Gene sharing | How
| Conjugation | passing plasmids cell to cell
| Transformation | taking up loose DNA
| Transduction | carried by viruses
- **CRISPR** began as bacteria's defence against viruses (snippets of viral DNA + Cas cutters); Doudna and Charpentier made it a gene editor (Nobel 2020)
## Growth
f: N = N₀ × 2^{t/20 min} | E. coli can divide every ~20 minutes in ideal conditions (food and space run out first)
- **Biofilms** (dental plaque): slimy surface communities, far harder for antibiotics to kill
## Microbes and us
- **Gut microbiome**: trillions of microbes digest fibre, make vitamins, train immunity; about as many bacterial cells as human ones
- **Yeast** (a fungus) ferments sugar → CO₂ (bread rises) + alcohol (beer, wine)
## Founders
| Who | Showed
| Louis Pasteur | swan-neck flasks: microbes come from microbes, not "spontaneous generation"
| Robert Koch | Koch's postulates for proving a microbe causes a disease (anthrax, TB)
| Alexander Fleming | penicillin, 1928
| Antonie van Leeuwenhoek | first saw microbes, 1670s
flow: find the microbe in every case → grow it pure → infect a healthy host → recover the same microbe | Koch's postulates
`,

  microbio2: String.raw`
# The variety of microbes, how they grow, and how we use and fight them.
## Shapes
| Shape | Name | E.g.
| Balls | cocci | Streptococcus, Staphylococcus
| Rods | bacilli | E. coli
| Spirals | spirilla (and spirochaetes) | Treponema (syphilis)
## Growth
plot: 2+ 6sig(2*(x-4)) - 0.08*relu(x-9)^1.5 [0,14] [0,9] | the growth curve (log of cell numbers): lag, exponential, stationary, death
- Growth stops when food runs out or waste builds up
## Survival tricks
- **Endospores** (anthrax, Clostridium) survive boiling, drying and disinfectants for years: canning needs high-pressure steam
- **Extremophiles** thrive in boiling springs, acid, salt: PCR's enzyme comes from Thermus aquaticus
- **Quorum sensing**: bacteria sense their numbers and act together (the bobtail squid's bacteria only glow when numerous)
## Other microbes
| Group | Features | E.g.
| Fungi | absorb food, chitin walls; closer to animals than plants | yeasts, moulds, mushrooms
| Protists | single-celled eukaryotes | Plasmodium (malaria: ~600,000 deaths a year, mostly African children)
| Lichens | fungus + algae or cyanobacteria | settle bare rock; some survived in space
## Discoveries
- **Hershey–Chase** (1952): phages inject their genes and leave the coat outside: genes are DNA
## Fighting and using microbes
| Method | Does
| Pasteurisation | brief heat (milk: 72 °C for 15 s) kills most harmful microbes
| Sterilisation | autoclave: high-pressure steam kills even spores
| Antibiotics | target bacterial parts
| Botulinum toxin | among the most poisonous substances (a few hundred nanograms could kill), yet as Botox treats spasms
- **MRSA**: Staphylococcus aureus resisting methicillin: hospital infections; careful antibiotic use and clean hands
`,

  microbio3: String.raw`
# How microbes cause disease, virology in depth, and microbial ecology.
## How bacteria harm us
| Weapon | Does | E.g.
| Type III secretion system | a molecular syringe injecting proteins into our cells | Salmonella, plague (Yersinia)
| Superantigens | switch on huge numbers of T cells at once | toxic shock syndrome
| Toxins from prophages | a virus's gene tucked in the chromosome | cholera toxin made Vibrio cholerae dangerous
- **Persister cells**: dormant, not resistant: wake after treatment, causing relapses
- **Tuberculosis**: slow-growing, hides in immune cells: months of treatment; again the deadliest single infectious disease (> 1 million a year)
## Viruses in depth
- **Envelopes** (flu, SARS-CoV-2): fatty membranes from the host: soap breaks them up
- **SARS-CoV-2's spike** binds human **ACE2**; many vaccines teach the body the spike
| Change | Is | Gives
| Antigenic drift | small mutations | yearly flu vaccine updates
| Antigenic shift | two strains swap whole gene segments (often in pigs) | pandemics
- **Giant viruses** (Mimivirus, 2003, in amoebae): bacterium-sized, hundreds of genes: blurring virus and cell
## Treatments old and new
- **Phage therapy**: viruses against bacteria (1920s; kept going in Georgia): revived against drug-resistant infections
- **Faecal transplants** cure most recurring C. difficile infections
## Microbial ecology
- **The great plate count anomaly**: most microbes seen won't grow in the lab; **metagenomics** (sequencing environmental DNA) revealed vast hidden variety
- Gut microbes ferment fibre into short-chain fatty acids that feed the gut lining
`,

  llms: String.raw`
# Tokens, transformers and attention: how chatbots (large language models) work.
## The idea
t: LLM :: a large language model: a neural network trained on huge amounts of text to predict the next token
- Predicting the next token well, over trillions of examples, takes grammar, facts and patterns of reasoning
flow: text → tokens → embeddings → transformer layers (attention + feed-forward) → probabilities for the next token → pick one → append and repeat | autoregressive generation
## Pieces
t: Token :: a chunk of text, often part of a word ("un" + "believ" + "able"): why counting letters can trip models up
t: Embedding :: a list of numbers standing for meaning: king − man + woman ≈ queen
t: Parameters :: the learned weights: billions of them
t: Context window :: how much text fits at once: from thousands to hundreds of thousands of tokens
pic: tokens | text split into tokens
## Attention
- **"Attention Is All You Need"** (Google, 2017): the transformer, trainable in parallel, replaced step-by-step recurrent networks
- **Self-attention**: each token weighs every other ("it" ↔ "animal" in "The animal didn't cross the road because it was tired")
pic: attention | attention links between tokens
## Training
flow: pre-training (huge general text) → instruction fine-tuning → RLHF (people compare answers; a reward model learns their preferences; the model is tuned to score well)
- **Scaling laws**: error falls smoothly with more parameters, data and compute
## Using a model
| Knob or method | Does
| Temperature | low: likeliest tokens (steady); high: more random (varied)
| Chain-of-thought | work through steps first: better maths and logic
| RAG (retrieval-augmented generation) | fetch documents and answer from them: up to date, citable
- **Hallucination**: confident falsehood: plausible isn't true; check what matters
`,

  llms2: String.raw`
# Inside the transformer: attention, tokens, training and decoding.
## Attention
f: Attention(Q, K, V) = softmax({QKᵀ // √{d}})V | queries matched against keys decide how much of each value to blend
- **Multi-head**: several attentions side by side, each tracking different links (grammar, which noun a pronoun means)
- **Position encodings**: attention alone ignores order ("dog bites man" = "man bites dog" without them)
- **Causal mask**: each token sees only earlier tokens, so next-token prediction trains at every position at once
## Tokens
flow: start with bytes or characters → count adjacent pairs → merge the commonest pair into a new symbol → repeat | byte-pair encoding: common words become one token, rare ones split
## Training
f: L = −{1 // N}Σ log p(true next token) ;  perplexity = e^{L} | the cross-entropy loss
| Stage | Data
| Pre-training | trillions of general tokens
| Instruction tuning | instructions with good answers: an assistant
| Fine-tuning | a smaller specific dataset: a task, style or field
| LoRA (2021) | small low-rank matrices added to frozen weights: thousands× fewer trained
f: W′ = W + BA (B: d×r, A: r×d, r ≪ d) | LoRA's update
## Decoding
| Method | Picks
| Greedy | the single likeliest token (can repeat itself)
| Beam search | keeps several candidates
| Temperature sampling | from softened or sharpened probabilities
| Top-k | from the k likeliest
| Top-p (nucleus) | from the smallest set summing to p (0.9: ignore the long tail)
## Speed
- **KV cache**: keep earlier tokens' keys and values; each new token computes only its own
`,

  llms3: String.raw`
# Scaling, alignment, interpretability, and the frontier.
## Scaling
- **Chinchilla** (2022): for fixed compute, train smaller models on more data: ~**20 tokens per parameter**
f: C ≈ 6ND | training compute ≈ 6 × parameters × tokens
- **Mixture of experts**: each token goes through a few of many expert sub-networks: huge totals, a fraction used per token
## Alignment
| Method | Learns from
| RLHF | human preference comparisons → a reward model → RL
| Constitutional AI (Anthropic, 2022) | written principles the model uses to critique and revise its own answers
| DPO (2023) | preferred vs rejected pairs, no separate reward model
t: Reward hacking :: exploiting flaws in the reward (a boat-racing agent circling forever for points instead of finishing)
## Interpretability
t: Mechanistic interpretability :: reverse-engineering features and circuits (e.g. "induction heads" that copy earlier text)
t: Superposition :: more features than neurons, overlapped: why one neuron often responds to unrelated things
## Evaluation
t: Benchmark contamination :: test questions leaked into training data inflate scores: fresh, private tests matter
## Agents and efficiency
t: Agent :: a model using tools (search, code, calculators) over many steps: plan, act, observe, retry
| Technique | Does
| Speculative decoding | a small model drafts, the big one checks at once: same output, faster
| Quantisation | weights in fewer bits: 16 → 4 bits cuts memory 4×, little quality lost
| Distillation | a small model learns from a big one
## Embedding search
f: cos θ = {a·b // |a||b|} | cosine similarity: similar meanings land near each other, even with different words
`,
};

export default sheets;
