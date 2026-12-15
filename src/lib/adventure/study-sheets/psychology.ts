import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  psychology: String.raw`
# Learning, memory, biases, social influence and how minds grow.
## Learning
| Kind | How | Who
| Classical conditioning | a neutral signal paired with something that sets off a reflex comes to set it off alone | Ivan Pavlov's dogs drooling at a sound paired with food
| Operant conditioning | behaviour followed by reward happens more; by punishment, less | B. F. Skinner's boxes: rats and pigeons pressing levers
| Observational learning | copying others | Albert Bandura's Bobo doll
flow: neutral stimulus (bell) + unconditioned stimulus (food) → unconditioned response (drool) | repeat → the bell alone → conditioned response (drool)
## Memory
flow: sensory memory (under a second) → attention → short-term memory (~7 ± 2 items, Miller 1956; nearer 4 chunks) → rehearsal and meaning → long-term memory
t: Chunking :: grouping items to fit more in: a phone number in 3s and 4s; a chess master's chunks of position
## Biases
| Bias | Is
| Confirmation bias | favouring evidence for what you already believe
| Availability heuristic | judging likelihood by how easily examples come to mind (plane crashes feel riskier than driving) (Tversky and Kahneman)
| Dunning–Kruger effect | the least skilled overrate themselves most (1999)
| Cognitive dissonance | discomfort when beliefs and actions clash: we often change the belief (Festinger)
| Placebo effect | real improvement from expectation alone: why trials are blind
## Social influence
| Study | Found
| Asch (1950s) | ~3 in 4 gave an obviously wrong answer about line lengths at least once, to match the group
| Milgram (1960s) | most kept giving (fake) "dangerous" shocks when told to: obedience to authority
| Darley and Latané (1968) | the bystander effect: the more watchers, the less likely anyone helps (inspired by the 1964 Kitty Genovese murder)
## Development
| Piaget's stage | Age | Can
| Sensorimotor | 0–2 | learns object permanence: things exist out of sight (peekaboo)
| Preoperational | 2–7 | uses symbols; fails conservation (tall thin glass "holds more")
| Concrete operational | 7–11 | conservation, logic about real things
| Formal operational | 11+ | abstract, hypothetical thinking
## Motivation and the mind
layers: Self-actualisation; Esteem; Love and belonging; Safety; Physiological: food, water, sleep | Maslow's hierarchy, top to base (the strict order has weak evidence)
- **Sigmund Freud**: psychoanalysis: the id (urges), ego (reality), superego (conscience); the unconscious; many ideas unsupported today
`,

  psychology2: String.raw`
# Growing up, getting along, personality, and therapy.
## Attachment
- **John Bowlby**: early bonds with carers shape later relationships
- **Mary Ainsworth's Strange Situation**: babies sorted as securely or insecurely (avoidant, anxious) attached
- **Theory of mind**: knowing others have their own beliefs; most children pass false-belief tests by ~4 (Sally–Anne)
## Personality: the Big Five (OCEAN)
| Trait | High means
| Openness | curious, imaginative
| Conscientiousness | organised, dependable
| Extraversion | outgoing, energised by others
| Agreeableness | kind, cooperative
| Neuroticism | anxious, moody
## Thinking errors
| Effect | Is
| Fundamental attribution error | blaming character, not the situation (someone cuts in: "idiot", not "emergency")
| Loss aversion | losses feel ~2× as strong as equal gains (prospect theory: Kahneman, Nobel 2002)
| Serial position effect | the first (primacy) and last (recency) items are remembered best
| Misinformation effect | misleading questions change memories (Loftus: "smashed" vs "hit" → remembered broken glass)
| Groupthink | the wish to agree overrides judgement (Janis: the Bay of Pigs)
plot: 0.5x^2-0.25x+0.4 [0,1] [0,0.75] | the serial position curve: recall is best at the start and end of a list
## Stress and performance
t: Yerkes–Dodson law :: performance peaks at middling arousal: too little, bored; too much, you choke
plot: 4x*(1-x) [0,1] [0,1.1] | performance against arousal: an upside-down U
t: Learned helplessness :: uncontrollable bad events make you stop trying to escape (Seligman): a model for some depression
## Therapy
| Therapy | Works by
| Cognitive behavioural (CBT) | changing unhelpful thoughts and behaviours: well supported for depression and anxiety
| Psychodynamic | uncovering unconscious conflicts (from Freud)
| Humanistic | warmth and self-acceptance (Carl Rogers)
| Exposure | facing fears gradually (phobias)
## A famous flawed study
- **Stanford prison experiment** (Zimbardo, 1971): "guards" were coached and methods flawed: far less natural than claimed
`,

  psychology3: String.raw`
# How minds work, how psychology tests its ideas, and clinical psychology.
## Two kinds of thinking
| System 1 | System 2
| fast, automatic, intuitive | slow, deliberate, effortful
| "2 + 2" | "17 × 24"
| prone to biases | can check System 1, but lazy
- Made popular by Daniel Kahneman's Thinking, Fast and Slow (2011)
## Attention and perception
| Effect | Shows
| Stroop effect | naming the ink colour of a word spelling another colour is slow: reading is automatic
| Inattentional blindness | busy counting passes, half missed a gorilla walking by (Simons and Chabris, 1999)
| Change blindness | people giving directions didn't notice the stranger swapped for someone else
## Reinforcement schedules
| Schedule | Reward after | Pattern
| Fixed ratio | every nth response | bursts
| Variable ratio | an unpredictable number of tries | the hardest habit to break (slot machines)
| Fixed interval | the first response after a set time | scalloped
| Variable interval | unpredictable times | steady
## Psychology checking itself
- **The replication crisis** (2010s): many famous findings failed to repeat in larger studies
- **Ego depletion** (willpower as a tiring muscle): little or no effect in a big pre-registered test (2016)
- **Kitty Genovese** (1964): misreported: far fewer saw it than the "38 witnesses" claimed
- **WEIRD samples**: most studies use Western, Educated, Industrialised, Rich, Democratic people, often unusual by world standards (Henrich, Heine, Norenzayan, 2010)
- **Implicit association tests**: reaction times for unconscious associations; how well they predict any one person's behaviour is disputed
- Fixes: pre-registration, bigger samples, open data
## Clinical psychology
- **DSM-5** (American Psychiatric Association, 2013): the diagnostic manual; the WHO's ICD is also widely used
| Group | E.g.
| Anxiety disorders | phobias, panic, generalised anxiety
| Mood disorders | depression, bipolar disorder
| Psychotic disorders | schizophrenia
| Neurodevelopmental | autism, ADHD
## The good life and the brain
t: Flow :: deep absorption in a challenge matching your skill (Csikszentmihalyi): "in the zone"
- **Mirror therapy** (V. S. Ramachandran): a mirror box makes a missing limb seem to move; it eases some phantom limb pain
`,

  poetry: String.raw`
# Sonnets, haiku, metre, the sounds of poems, and the poets who made them.
## Forms
| Form | Shape
| Sonnet | 14 lines: Shakespeare's 3 quatrains + a couplet (ABAB CDCD EFEF GG); Petrarch's 8 + 6
| Haiku | 17 syllables: 5 – 7 – 5; nature and a season (Bashō's frog and old pond)
| Limerick | 5 funny lines, AABBA (Edward Lear, 1840s)
| Villanelle | 19 lines, two refrains (Dylan Thomas's "Do not go gentle", 1951)
| Free verse | no regular rhyme or metre (Walt Whitman, Leaves of Grass)
| Blank verse | iambic pentameter, unrhymed (Shakespeare's plays, Milton)
## Metre
f: da-DUM da-DUM da-DUM da-DUM da-DUM | iambic pentameter: five iambs, ten syllables: "Shall I com-PARE thee TO a SUM-mer's DAY?"
pic: iamb | an iamb: unstressed, then stressed
- Close to the rhythm of English speech: why Shakespeare wrote most of his plays in it
## Sound and sense
| Device | Is | E.g.
| Simile | a comparison with "like" or "as" | "My love is like a red, red rose" (Burns)
| Metaphor | saying one thing is another | "All the world's a stage"
| Onomatopoeia | words that sound like their meaning | buzz, hiss, splash
| Alliteration | repeated first sounds | "Peter Piper picked a peck" (Beowulf's lines are held together by it)
| Assonance | repeated vowel sounds | "the rain in Spain"
| Personification | things given human qualities | "the wind whispered"
## Poems to know
| Poem | Poet | Year
| Sonnet 18 ("Shall I compare thee to a summer's day?") | William Shakespeare (154 sonnets) | 1609
| "I wandered lonely as a cloud" (daffodils) | William Wordsworth | 1807
| "The Raven" ("Nevermore") | Edgar Allan Poe | 1845
| "'Hope' is the thing with feathers" | Emily Dickinson (~1,800 poems, ~10 published in life) | c. 1861
| "The Road Not Taken" ("Two roads diverged in a yellow wood") | Robert Frost | 1916
| The Waste Land ("April is the cruellest month") | T. S. Eliot | 1922
| "Do not go gentle into that good night" | Dylan Thomas | 1951
| "Still I Rise" | Maya Angelou | 1978
`,

  poetry2: String.raw`
# Great poets, poetic forms, and lines everyone knows.
## The Romantics (c. 1790–1830)
| Poet | Poem | Line
| William Blake | "The Tyger" (Songs of Experience, 1794) | "Tyger Tyger, burning bright"
| S. T. Coleridge | "The Rime of the Ancient Mariner" | "Water, water, everywhere, / Nor any drop to drink" (the albatross)
| P. B. Shelley | "Ozymandias" | "Look on my Works, ye Mighty, and despair!"
| John Keats (died at 25) | Endymion (1818) | "A thing of beauty is a joy for ever"
| William Wordsworth | "Daffodils" | "I wandered lonely as a cloud"
## Americans
- **Walt Whitman**, Leaves of Grass: free verse celebrating America and the self: "I celebrate myself, and sing myself"
- **Langston Hughes** (Harlem Renaissance): "The Negro Speaks of Rivers", written at 17
- **Sylvia Plath**: Ariel, published after her death (1965), edited by Ted Hughes
## War poets
- **Wilfred Owen**, "Dulce et Decorum Est": a gas attack in WWI; calls the Latin motto "the old Lie"; killed a week before the war ended
- Siegfried Sassoon, Rupert Brooke ("If I should die, think only this of me")
## Forms
| Form | Is | E.g.
| Villanelle | 19 lines; two refrains; only two rhymes | "Do not go gentle into that good night"
| Elegy | mourning the dead | Gray's "Elegy Written in a Country Churchyard"
| Ode | praise, addressed to something | Keats's "Ode to a Nightingale"
| Ballad | a story in short rhymed verses | "The Rime of the Ancient Mariner"
| Haiku | 5-7-5 | Bashō: "An old pond / a frog jumps in / the sound of water"
## Techniques
t: Enjambment :: a sentence running on from one line to the next without a pause: momentum, surprise at the break
t: End-stopped :: a line ending at a pause
t: Refrain :: a line repeated through a poem
`,

  poetry3: String.raw`
# Metre, poetic movements, and close reading.
## Feet
| Foot | Stress | E.g.
| Iamb | da-DUM | be-HOLD
| Trochee | DUM-da | TY-ger, TY-ger
| Spondee | DUM-DUM | HEART-BREAK
| Dactyl | DUM-da-da | "THIS is the FOR-est pri-ME-val" (Longfellow's Evangeline)
| Anapest | da-da-DUM | "'Twas the NIGHT be-fore CHRIST-mas"
| Feet a line | Name
| 3 | trimeter
| 4 | tetrameter
| 5 | pentameter
| 6 | hexameter (Homer's epics: dactylic hexameter, to help singers remember)
t: Sprung rhythm :: counts stresses, not syllables (Gerard Manley Hopkins, "The Windhover")
t: Caesura :: a pause mid-line (Old English lines split in two round one)
## Sonnets
| Petrarchan (Italian) | Shakespearean (English)
| octave (8, ABBAABBA) + sestet (6) | 3 quatrains + a couplet
| the turn (volta) after line 8 | the turn saved for the final couplet
## Movements
line: 1600s the Metaphysical poets: John Donne's conceits (two lovers as a compass's legs); 1798 Romanticism: Lyrical Ballads: "the spontaneous overflow of powerful feelings" (Wordsworth); 1830s–1900 Victorians: Tennyson, Browning; 1910s Imagism: Ezra Pound, sharp images, few words ("In a Station of the Metro", 2 lines; "Make it new"); 1920s Modernism: Eliot, Pound; 1920s the Harlem Renaissance; 1950s the Beats, the Confessional poets (Plath, Lowell)
## Forms from around the world
| Form | From | Is
| Ghazal | Arabic, Persian (Hafez, Ghalib; Agha Shahid Ali in English) | couplets ending on the same repeated word
| Terza rima | Dante's Divine Comedy | ABA BCB CDC: each middle line sets the next rhyme
| Haiku, tanka | Japan | 5-7-5; 5-7-5-7-7
| Pantoum | Malay | repeating lines woven through
## Close reading
t: Ekphrasis :: a poem about a work of art: Keats's "Ode on a Grecian Urn", Auden's "Musée des Beaux Arts"
flow: who speaks, to whom? → form and metre → images and devices → shifts and turns → what it means, and how the form helps
`,
};

export default sheets;
