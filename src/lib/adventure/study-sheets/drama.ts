import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  drama: String.raw`
# From the Greeks and Shakespeare to Ibsen, Chekhov, Beckett and Miller.
## Greek theatre
- Two kinds: **tragedy** (Aeschylus, Sophocles, Euripides) and **comedy** (Aristophanes): the two masks still stand for theatre
- **Sophocles**, Oedipus Rex (c. 429 BC): Oedipus unknowingly kills his father and marries his mother: Aristotle's model tragedy
- **The chorus**: sang, danced and commented in the orchestra (the round floor before the stage)
pic: masks | comedy and tragedy
## Shakespeare
| Play | Who and what
| Hamlet | the Prince of Denmark; "To be, or not to be" (Act 3): the most famous soliloquy
| Macbeth | three witches promise a Scottish lord he'll be king; actors call it "the Scottish play"
| Romeo and Juliet | Verona; Montagues vs Capulets; "star-cross'd lovers"
| Othello | Iago, the handkerchief, Desdemona
| King Lear | the daughters; Cordelia disowned
| A Midsummer Night's Dream | Puck, Oberon, Bottom's donkey head
- **The Globe** (1599): a round wooden "O" open to the sky; rebuilt near the site in 1997
## Modern drama
| Play | Playwright | Year | About
| A Doll's House | Henrik Ibsen | 1879 | Nora leaves her marriage: the door slam heard across Europe
| The Importance of Being Earnest | Oscar Wilde | 1895 | mistaken identity, a baby in a handbag at a station, cucumber sandwiches
| The Seagull, The Cherry Orchard | Anton Chekhov | 1896, 1904 | Russian families, quiet loss; "Chekhov's gun"
| A Streetcar Named Desire | Tennessee Williams | 1947 | Blanche DuBois vs Stanley Kowalski, New Orleans
| Death of a Salesman | Arthur Miller | 1949 | Willy Loman: the American Dream gone sour
| The Crucible | Arthur Miller | 1953 | the Salem witch trials as an allegory of McCarthyism
| Waiting for Godot | Samuel Beckett | 1953 | two men wait for someone who never comes: the Theatre of the Absurd
## Terms
| Term | Means
| Soliloquy | alone on stage, thinking aloud
| Aside | a quick word to the audience others don't hear
| Dramatic irony | the audience knows what a character doesn't (Juliet's only drugged)
| Chekhov's gun | a gun in act one must go off later
| Tragic hero | a great person brought down by a flaw
| Act · scene | the big and small divisions of a play
`,

  drama2: String.raw`
# Shakespeare and the great playwrights in more depth.
## Shakespeare's plays
| Kind | Plays
| Tragedies | Hamlet, Macbeth, Othello, King Lear, Romeo and Juliet, Julius Caesar
| Comedies | A Midsummer Night's Dream, Twelfth Night, Much Ado About Nothing, As You Like It
| Histories | Richard III, Henry V, Henry IV
| Romances (late plays) | The Tempest, The Winter's Tale
| Play | Key moment
| Othello | Iago's lie about a handkerchief drives Othello to kill Desdemona
| King Lear | Lear splits his kingdom; disowns Cordelia, who won't flatter him
| A Midsummer Night's Dream | Puck and Oberon's mischief; Bottom's donkey head
| The Tempest | Prospero the magician gives up his magic: probably his last play alone
| Julius Caesar | "Et tu, Brute?": Caesar sees his friend among the killers
## Other great playwrights
| Playwright | Country | Known for
| Aeschylus | Greece | the Oresteia: the only surviving Greek tragic trilogy
| Christopher Marlowe | England | Doctor Faustus (sells his soul); killed at 29
| Molière | France | Tartuffe, a religious hypocrite (banned for years)
| Henrik Ibsen | Norway | modern realist drama: Hedda Gabler, A Doll's House
| G. B. Shaw | Ireland | Pygmalion (Higgins teaches Eliza Doolittle) → the musical My Fair Lady
| Lorraine Hansberry | US | A Raisin in the Sun (1959): the first play by a Black woman on Broadway (title from Langston Hughes)
## Stage talk
t: Aside :: a short line to the audience, others present but not hearing (unlike a soliloquy)
t: Blank verse :: unrhymed iambic pentameter: most of Shakespeare's lines
t: Comic relief :: a light scene in a tragedy (the porter in Macbeth)
t: Play within a play :: Hamlet's "The Mousetrap"
## Five-act structure
flow: exposition → rising action → climax → falling action → resolution (or catastrophe) | Freytag's pyramid
`,

  drama3: String.raw`
# Theatre history, theory and modern drama.
## Theories of theatre
| Thinker | Idea
| Aristotle (Poetics) | tragedy brings catharsis, a purging of pity and fear; the hero's hamartia, a fatal mistake
| Stanislavski | truthful acting from a character's inner life → American "method acting"
| Bertolt Brecht | the alienation effect: signs, songs, actors stepping out of character, so audiences think critically
| Antonin Artaud | the theatre of cruelty: assaulting the senses
| Peter Brook | "the empty space"
## Theatre through history
line: 500s_BC Greek tragedy and comedy; 1300s Noh in Japan: masks, slow stylised movement, music (Kabuki later, flashier); 1300s–1500s medieval mystery plays: Bible stories on guild wagons (York's 48 plays); 1550s commedia dell'arte: improvised, masked stock characters (Harlequin); 1590s Elizabethan theatre: Shakespeare, Marlowe; 1660s Restoration comedy, Molière; 1880s realism: Ibsen, Chekhov; 1950s the Theatre of the Absurd: Beckett, Ionesco (Rhinoceros); 1960s Pinter's menacing pauses (Nobel 2005)
## Modern playwrights
| Playwright | Play | Note
| Samuel Beckett | Waiting for Godot | the absurd
| Eugène Ionesco | Rhinoceros | people turning into rhinoceroses
| Harold Pinter | The Birthday Party | the "Pinter pause", what's unsaid
| Tom Stoppard | Rosencrantz and Guildenstern Are Dead | Hamlet from two minor characters; coins always come up heads
| Wole Soyinka | Death and the King's Horseman | real events in colonial Nigeria; Africa's first Nobel laureate in Literature (1986)
| August Wilson | Fences | the Pittsburgh Cycle
## Stages
| Stage | Audience
| Proscenium arch | in front: the stage framed like a picture
| Thrust | on three sides (the Globe)
| In the round | all round
| Traverse | on two sides
t: Fourth wall :: the imaginary wall between stage and audience: "breaking" it means talking to the audience
`,

  theory: String.raw`
# Scales, intervals, chords, keys and rhythm: how music works.
## Semitones and the scale
keys: C D E F G A B | C major: the white keys, semitones at E–F and B–C
- 12 semitones to an octave: every white and black key from one C to the next
f: T T S T T T S | the major scale's pattern (T = tone, S = semitone)
f: T S T T S T T | the natural minor's
f: f_{octave} = 2f ;  f_{semitone} = f × 2^{1/12} ≈ 1.0595f | concert A 440 Hz → 880 Hz an octave up; equal temperament
## Intervals
| Semitones | Interval | C to | Ratio (just)
| 0 | unison | C | 1 : 1
| 3 | minor third | E♭ | 6 : 5
| 4 | major third | E | 5 : 4
| 5 | perfect fourth | F | 4 : 3
| 6 | tritone | F♯ | |
| 7 | perfect fifth | G | 3 : 2 (most consonant after the octave)
| 12 | octave | C | 2 : 1
## Chords
f: major = root + major third + perfect fifth | C–E–G
f: minor = root + minor third + perfect fifth | C–E♭–G (darker)
keys: C E G | C major
## Scale degrees
| Degree | Name | In C
| I | tonic | C
| IV | subdominant | F
| V | dominant | G: pulls back home to I
| VII | leading note | B
## Cadences
| Cadence | Chords | Feels like
| Perfect (authentic) | V → I | a full stop
| Plagal ("Amen") | IV → I | a soft ending
| Half | ends on V | a comma
| Interrupted | V → vi | a surprise
## Keys
- **Circle of fifths**: clockwise each key adds a sharp: C (0), G (1), D (2), A (3), E (4); anticlockwise adds flats: F (1), B♭ (2)
> Sharps in order: Father Charles Goes Down And Ends Battle (F C G D A E B); flats the reverse
- **Relative minor**: starts on the 6th of the major scale and shares its notes: C major ↔ A minor
## Rhythm
- **4/4**: 4 crotchet beats a bar (top: how many beats; bottom: which note gets one) · **3/4**: a waltz, OOM-pah-pah
- A **dot** adds half the note's value: a dotted minim = 3 beats
t: Syncopation :: accents off the main beats: ragtime, jazz, funk
## Texture
t: Counterpoint :: independent melodies together (a Bach fugue: the subject enters voice after voice)
f: I I I I | IV IV I I | V IV I I | the 12-bar blues (in E: E, A, B)
`,

  theory2: String.raw`
# Chords, keys, minor scales, intervals and musical forms.
## Seventh chords
| Chord | Notes on G | Use
| Dominant 7th (G7) | G B D F | pulls hard to C: B rises to C, F falls to E
| Major 7th (Gmaj7) | G B D F♯ | dreamy, jazz
| Minor 7th (Gm7) | G B♭ D F | soft
## Minor scales (on A)
| Scale | Notes | Change
| Natural | A B C D E F G | all white keys (relative of C major)
| Harmonic | A B C D E F G♯ | raised 7th: a leading note pulling up to A
| Melodic (rising) | A B C D E F♯ G♯ | raised 6th and 7th going up
## Intervals
| Semitones | Interval | E.g.
| 3 | minor third | C–E♭
| 4 | major third | C–E
| 5 | perfect fourth | C–F
| 6 | tritone ("the devil in music") | C–F♯: splits the octave exactly in half
## Inversions
| Bass note | Inversion | C major
| Root | root position | C–E–G
| Third | first inversion | E–G–C
| Fifth | second inversion | G–C–E
## Progressions
f: I – V – vi – IV | in C: C – G – Am – F: under countless pop songs
f: ii – V – I | in C: Dm7 – G7 – Cmaj7: the backbone of jazz
f: I – vi – IV – V | the 1950s doo-wop progression
## Key signatures
| Sharps | Major | Minor
| 0 | C | A
| 1 (F♯) | G | E
| 2 (F♯ C♯) | D | B
| 3 (F♯ C♯ G♯) | A | F♯
| 4 | E | C♯
t: Modulation :: changing key mid-piece (pop's last-chorus key change)
t: Suspension :: a note held over from one chord clashes, then steps down to fit ("sus4" chords)
## Forms
| Form | Shape
| Binary | A B
| Ternary | A B A
| Rondo | A B A C A: a lively last movement
| Verse–chorus | pop songs
| Strophic | the same music for each verse (hymns)
`,

  theory3: String.raw`
# Modes, tuning, advanced harmony, rhythm and analysis.
## The modes (white keys)
| Mode | From | Sounds like
| Ionian | C | the major scale
| Dorian | D | minor with a raised 6th ("Scarborough Fair", jazz, folk)
| Phrygian | E | minor with a lowered 2nd (Spanish flavour)
| Lydian | F | major with a raised 4th: bright, floating (film music)
| Mixolydian | G | major with a lowered 7th (rock, folk)
| Aeolian | A | the natural minor
| Locrian | B | diminished, unstable
keys: C D E G A | the C pentatonic scale: five notes (the black keys make another)
## Tuning
| System | Intervals | Trade-off
| Just intonation | simple ratios: 3 : 2, 5 : 4 | pure in one key, out of tune in others
| Pythagorean | stacked 3 : 2 fifths | pure fifths, harsh thirds
| Equal temperament | every semitone 2^{1/12} | every key equally (slightly) out: free to modulate
- **Overtones** sound at whole-number multiples of a note's frequency (f, 2f, 3f…): their mix is an instrument's timbre
## Chromatic harmony
t: Neapolitan chord :: built on the lowered 2nd: in C, D♭ major, usually leading to the dominant
t: Tristan chord :: Wagner's ambiguous, unresolved chord (F–B–D♯–G♯), straining the idea of a home key; resolved only at the opera's end
t: Tritone substitution :: in jazz, swap G7 for D♭7: they share the same tritone (B and F)
## Voice leading
- Move each part smoothly to the next chord; classical rules avoid parallel fifths and octaves to keep parts independent
## Rhythm
t: Polyrhythm :: clashing rhythms at once, like 3 against 2 (West African drumming, Chopin)
- Hemiola: two bars of 3 heard as three bars of 2
## Beyond twelve notes
t: Microtonal music :: intervals smaller than a semitone (Arabic maqam, Indian music; Harry Partch's 43-note octave)
## Analysis
t: Schenkerian analysis :: reduces tonal music to a basic melodic line over a basic bass (Heinrich Schenker)
- Roman-numeral analysis names every chord by its scale degree; set theory analyses atonal music
`,
};

export default sheets;
