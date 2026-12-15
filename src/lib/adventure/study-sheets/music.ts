import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  music: String.raw`
# Notes, scales, rhythm, instruments and the great composers.
## Reading music
pic: staff | a staff: five lines; the clef says which notes they are
- **Treble clef** = the G clef (curls round the G above middle C) · **bass clef** = the F clef
> Treble lines: Every Good Boy Deserves Football (E G B D F) · spaces: F A C E
> Bass lines: Good Boys Deserve Fudge Always (G B D F A) · spaces: All Cows Eat Grass
| Note | Beats (in 4/4)
| Semibreve (whole note) | 4
| Minim (half) | 2
| Crotchet (quarter) | 1
| Quaver (eighth) | ½
| Semiquaver (sixteenth) | ¼
## Pitch
t: Octave :: the gap to the next note with the same name: double the frequency (A 440 Hz → A 880 Hz)
keys: C D E F G A B | the C major scale: the white keys from C
- A major scale has 7 notes: do re mi fa so la ti (do): tone-tone-semitone-tone-tone-tone-semitone
- A pentatonic scale has 5 · a chromatic scale all 12
t: Chord :: three or more notes together: C + E + G = C major
- A **piano**: 88 keys (52 white, 36 black), a little over 7 octaves
## Time and speed
| Time signature | Feel
| 4/4 (common time) | 4 beats a bar: most pop and rock
| 3/4 | a waltz
| 2/4 | a march
| 6/8 | two lilting groups of three
| Tempo | Speed
| Largo · adagio | very slow · slow
| Andante | walking pace
| Moderato | moderate
| Allegro | fast
| Presto | very fast
## Loud and soft
| Mark | Means
| pp · p | very soft · soft (piano)
| mp · mf | moderately soft · moderately loud
| f · ff | loud (forte) · very loud
| crescendo · diminuendo | getting louder · softer
- The pianoforte was named for playing both soft and loud
## The orchestra
| Family | Instruments
| Strings (the most players) | violin, viola, cello, double bass, harp
| Woodwind | flute (metal!), oboe, clarinet, bassoon, saxophone (metal, but reed-played)
| Brass | trumpet, horn, trombone, tuba
| Percussion | timpani, drums, cymbals, xylophone
## Composers and musicians
| Who | When | Known for
| Antonio Vivaldi | c. 1720 | The Four Seasons: four violin concertos
| Wolfgang Amadeus Mozart | 1756–91 | born in Salzburg; first pieces at 5; 600+ works in 35 years
| Ludwig van Beethoven | 1770–1827 | Fifth Symphony (da-da-da-DUM, 1808); went deaf; Ninth's "Ode to Joy"
| Louis Armstrong | 1920s on | jazz's first great star, New Orleans
| The Beatles | 1960s | Liverpool: Lennon, McCartney, Harrison, Starr
- **Jazz** grew up in New Orleans in the early 1900s, from blues, ragtime and brass bands
`,

  music2: String.raw`
# Composers, instruments and styles from around the world.
## Eras of Western music
line: 600s–1400 Medieval: chant; 1400–1600 Renaissance: polyphony (Palestrina); 1600–1750 Baroque: Bach, Handel, Vivaldi (ends with Bach's death, 1750); 1750–1820 Classical: Haydn, Mozart, early Beethoven; 1820–1900 Romantic: Chopin, Verdi, Wagner, Tchaikovsky; 1900– Modern: Stravinsky, Debussy, Schoenberg
## Composers
| Composer | Country | Known for
| J. S. Bach | Germany | Brandenburg Concertos, fugues, the Mass in B minor
| Joseph Haydn | Austria | "father of the string quartet" and the symphony
| Beethoven | Germany/Vienna | the Ninth Symphony (1824), written deaf, ending in the choral "Ode to Joy" (Europe's anthem)
| Frédéric Chopin | Poland → Paris | piano: nocturnes, waltzes, mazurkas
| Giuseppe Verdi | Italy | operas: La traviata, Aida (premiered in Cairo, 1871)
| Igor Stravinsky | Russia | The Rite of Spring: a near-riot at its premiere, Paris 1913
## Opera words
| Word | Means
| Libretto | the words of an opera
| Aria | a solo song
| Recitative | sung speech that moves the story on
| Overture | the opening, for orchestra alone
| Chorus | the singers together
## Small groups
| Group | Players
| String quartet | 2 violins, viola, cello
| Piano trio | piano, violin, cello
| Wind quintet | flute, oboe, clarinet, bassoon, horn
## Popular styles
| Style | Born | Notes
| Blues | the American South, from work songs and spirituals | blue notes, the 12-bar pattern
| Jazz | New Orleans, 1900s | Louis Armstrong (trumpet, gravelly voice: "What a Wonderful World")
| Rock and roll | US, 1950s | Elvis, Chuck Berry
| Reggae | Jamaica, 1960s | Bob Marley
| Hip hop | the Bronx, New York, 1970s | DJ Kool Herc stretching drum breaks on two turntables
f: I – I – I – I – IV – IV – I – I – V – IV – I – I | the 12-bar blues
## Music of the world
| Music or instrument | From
| Gamelan (gongs, metal xylophones) | Indonesia: Java, Bali (it fascinated Debussy, Paris 1889)
| Sitar | India: Ravi Shankar; George Harrison on Beatles songs
| Kora (21-string harp) | West Africa
| Koto · shamisen | Japan
| Bagpipes | Scotland (and much of Europe)
| Steelpan | Trinidad and Tobago
`,

  music3: String.raw`
# Music history in depth: from chant to minimalism, with jazz and the world.
## The Middle Ages
- **Gregorian chant**: medieval church music in unison, unaccompanied (named after Pope Gregory I)
- **Guido of Arezzo** (c. 1000): the staff and the syllables ut-re-mi (from a hymn; ut became do)
## Forms
t: Sonata form :: exposition (themes in the home key, then another) → development (themes worked over) → recapitulation (themes return, home key)
| Form | Is
| Symphony | a big orchestral work, usually 4 movements
| Concerto | a soloist with orchestra, usually 3 movements
| Sonata | for 1–2 instruments
| Fugue | a theme imitated in several voices (Bach)
| Rondo | A–B–A–C–A: a returning theme
| Theme and variations | one tune, many guises
## The 19th century
- **Wagner's Ring cycle**: four operas, ~15 hours; he built his own theatre at Bayreuth to stage it
- Leitmotif: a short theme for a character or idea
## The 20th century
| Composer | Idea | Work
| Arnold Schoenberg | twelve-tone technique: all 12 notes equal, no home key | Variations for Orchestra
| John Cage | the music is whatever sounds happen | 4′33″ (1952): performers make no sound
| Steve Reich | minimalism; phasing: identical loops drifting apart | Piano Phase, Music for 18 Musicians
| Philip Glass | minimalism: slowly changing repeated patterns | Einstein on the Beach
## Jazz in depth
line: 1910s New Orleans jazz; 1930s swing: big bands (Ellington, Basie); 1940s bebop: Charlie Parker, Dizzy Gillespie: fast, harmonically daring, for listening; 1959 modal jazz: Miles Davis's Kind of Blue; 1960s free jazz (Ornette Coleman); 1970s fusion
## Electronic sounds
- **Theremin** (1920): played without touching, by moving hands near two antennas: the eerie wail of 1950s sci-fi
- **Moog synthesizer** (1960s): Wendy Carlos's Switched-On Bach (1968)
## The world
| Tradition | Key ideas
| Indian classical | raga (a melodic framework, often tied to a time of day) and tala (a rhythmic cycle)
| Samba | Brazil, especially Rio; Afro-Brazilian roots; drives the carnival
| West African drumming | polyrhythm: several rhythms at once
| Arabic maqam | scales with quarter tones
`,

  art: String.raw`
# From cave paintings to Pop Art: the great painters, movements and masterpieces.
## Timeline of movements
line: c._15,000_BC Lascaux caves, France (~17,000 years old): horses, deer, aurochs, bison by lamplight; 1070s the Bayeux Tapestry: the Norman conquest of 1066 (70 m, really an embroidery); 1400s Renaissance: perspective (Brunelleschi, Alberti); 1600s Baroque and the Dutch Golden Age: chiaroscuro, Vermeer; 1872 Impressionism: Monet's Impression, Sunrise gives the name; 1880s Post-Impressionism: Van Gogh, Seurat's pointillism; 1907 Cubism: Picasso and Braque; 1920s Surrealism: Dalí; 1940s Abstract Expressionism: Pollock; 1950s Pop Art: Warhol
## Masterpieces
| Work | Artist | When
| Mona Lisa (sfumato; Louvre; stolen 1911) | Leonardo da Vinci | c. 1503–19
| Sistine Chapel ceiling (The Creation of Adam) | Michelangelo | 1508–12
| Girl with a Pearl Earring | Johannes Vermeer | c. 1665
| The Great Wave off Kanagawa (woodblock print) | Hokusai | c. 1831
| The Starry Night (from his asylum window, Saint-Rémy) | Vincent van Gogh | 1889
| A Sunday Afternoon on La Grande Jatte | Georges Seurat | 1884–86
| Les Demoiselles d'Avignon | Pablo Picasso | 1907
| The Persistence of Memory (melting clocks) | Salvador Dalí | 1931
| Campbell's Soup Cans | Andy Warhol | 1962
## Techniques
t: Linear perspective :: lines meeting at a vanishing point make a flat picture look deep (Florence, early 1400s)
t: Chiaroscuro :: "light-dark": strong contrast for drama (Caravaggio, Rembrandt)
t: Sfumato :: soft, smoky blending without outlines (Leonardo)
t: Pointillism :: small dots of colour that blend in the eye (Seurat)
t: Action painting :: dripping and pouring paint onto a canvas on the floor (Jackson Pollock)
t: Woodblock print :: carved wooden blocks, one for each colour (Hokusai's prints inspired Monet and Van Gogh)
## Movements in a sentence
| Movement | Idea
| Impressionism | light and passing moments, outdoors, quick visible strokes (Monet, Renoir, Degas)
| Cubism | things from several viewpoints at once, faceted shapes (Picasso, Braque)
| Surrealism | dreams and the unconscious (Dalí, Magritte)
| Abstract Expressionism | big, gestural, emotional abstraction, New York (Pollock, Rothko)
| Pop Art | adverts, comics, products: what makes art different? (Warhol, Lichtenstein)
## Artists to know
- **Frida Kahlo** (Mexico): vivid self-portraits (a third of her paintings), Mexican culture, her pain after a bus crash at 18
- **Michelangelo** thought of himself mainly as a sculptor (David, the Pietà)
- **Rembrandt**, **Vermeer**: Dutch Golden Age; Vermeer's quiet rooms and window light
## Colour
- Primary (painters): red, yellow, blue · complementary pairs sit opposite on the wheel: red–green, blue–orange, yellow–violet
- Warm colours advance, cool colours recede
`,

  art2: String.raw`
# Techniques, movements and masterpieces, from fresco to the readymade.
## Media
| Medium | How | Famous for it
| Fresco | paint on wet plaster: it becomes the wall | Giotto (Scrovegni Chapel), Michelangelo's Sistine ceiling
| Tempera | pigment in egg yolk | medieval panels, Botticelli
| Oil | pigment in linseed oil: slow-drying, rich, glazes | perfected by Jan van Eyck (Arnolfini Portrait, 1434)
| Watercolour | pigment in water, on paper | Turner, Dürer
| Marble | carved | Michelangelo's David (1501–04, over 5 m, from one block)
| Gold leaf | thin hammered gold | Klimt's The Kiss
## Masterpieces
| Work | Artist | Where, when
| The Birth of Venus (the goddess on a shell) | Sandro Botticelli | Florence, c. 1485 (Uffizi)
| David | Michelangelo | Florence, 1501–04
| The Ecstasy of Saint Teresa | Gian Lorenzo Bernini | Rome, 1650s (Baroque sculpture)
| The Night Watch | Rembrandt | Amsterdam, 1642 (Rijksmuseum)
| Water Lilies, Haystacks, Rouen Cathedral (series) | Claude Monet | 1890s–1920s: one scene in changing light
| The Scream | Edvard Munch | Norway, 1893
| The Kiss | Gustav Klimt | Vienna, 1907–08 (gold period)
| Fountain (a signed urinal, "R. Mutt") | Marcel Duchamp | 1917: a readymade: what makes it art?
| Guernica (grey, black, white) | Pablo Picasso | 1937: the bombing of a Basque town, Spanish Civil War
| Flowers and desert landscapes | Georgia O'Keeffe | New Mexico, 1920s–70s
## Styles
| Style | Marks
| Gothic | graceful, gold backgrounds, cathedrals
| Renaissance | perspective, anatomy, balance, classical ideals
| Mannerism | elongated figures, strange poses (El Greco)
| Baroque | drama, movement, strong light (Caravaggio, Bernini, Rubens)
| Rococo | light, playful, pastel (Fragonard)
| Neoclassicism | calm, Greek and Roman (David, Canova)
| Romanticism | emotion, nature's power (Turner, Delacroix)
| Expressionism | distorted colour and form to show feeling (Munch)
| Dada | anti-art, absurd (Duchamp)
## Renaissance giants
- **Leonardo**: Mona Lisa, The Last Supper, notebooks of inventions
- **Michelangelo**: David, Sistine ceiling, St Peter's dome
- **Raphael**: The School of Athens
- **Titian**: colour, Venice
`,

  art3: String.raw`
# Art from around the world, the road to abstraction, and the art of today.
## Writing about art
- **Vasari's Lives of the Artists** (1550): an early history of art; the idea of a "rebirth" (rinascita); Michelangelo above all
## Art of the world
| Tradition | Marks
| Byzantine icons | gold backgrounds, flat stylised holy figures, made for prayer
| Islamic art | geometric patterns, arabesques, calligraphy; no images in religious art (the Alhambra, Granada)
| Ukiyo-e ("pictures of the floating world") | Japanese woodblock prints: Hokusai, Hiroshige; influenced the Impressionists and Van Gogh (who copied some in oil)
| Benin Bronzes | brass and bronze sculptures of the Kingdom of Benin (Nigeria); many taken by British soldiers in 1897, some now returned
| Chinese ink painting | landscapes, brush and ink, poetry on the painting
| Aboriginal art | dot paintings, Dreaming stories
## The road to abstraction
flow: Impressionism: light → Post-Impressionism: colour and form → Fauvism: wild colour → Cubism: broken form → pure abstraction (c. 1910)
| Artist | Abstract by way of
| Wassily Kandinsky | colour and shape working like music: among the first fully abstract painters
| Piet Mondrian | grids of black lines, blocks of red, yellow, blue (De Stijl)
| Kazimir Malevich | Suprematism: Black Square (1915)
| Mark Rothko | huge soft-edged rectangles of colour to be swallowed by
## The Dutch Golden Age (1600s)
- Merchants bought **everyday scenes, still lifes and landscapes**: a market, not just the church
- Rembrandt, Vermeer, Frans Hals, Jacob van Ruisdael
## Puzzles of looking
- **Las Meninas** (1656), Diego Velázquez: the painter at his easel; the king and queen in a mirror: who's looking at whom?
## Art now
| Artist | Known for
| Banksy | anonymous British street artist; Girl with Balloon shredded itself after selling at auction (2018)
| Yayoi Kusama | polka dots and mirrored "infinity rooms" (Japan, since the 1950s)
| Ai Weiwei | art and activism (China)
| Damien Hirst | a shark in formaldehyde
| Kara Walker | silhouettes on slavery and race
## Terms
| Term | Means
| Readymade | an everyday object shown as art (Duchamp)
| Installation | a whole space made into the work
| Performance art | the artist's actions are the work
| Conceptual art | the idea matters more than the object
`,
};

export default sheets;
