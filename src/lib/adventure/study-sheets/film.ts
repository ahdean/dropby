import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  film: String.raw`
# Great directors, landmark films and how movies are made.
## Landmarks
line: 1895 the Lumière brothers' first public screening, Paris; 1927 The Jazz Singer: the first feature with synchronised talking ("You ain't heard nothin' yet!"); 1929 the first Oscars: Best Picture to Wings (1927, WWI fighter pilots, silent); 1937 Snow White and the Seven Dwarfs: Disney's first full-length cel-animated feature ("Disney's Folly", then a hit); 1939 The Wizard of Oz, Gone with the Wind; 1941 Citizen Kane: Orson Welles, aged 25; 1975 Jaws: the first summer blockbuster; 1995 Toy Story: the first all-computer-animated feature (Pixar); 2003 Spirited Away wins Best Animated Feature; 2019 Parasite: first non-English Best Picture
## Directors
| Director | Country | Films
| Alfred Hitchcock | UK/US | master of suspense: Psycho, Rear Window, Vertigo (a cameo in most)
| Orson Welles | US | Citizen Kane ("Rosebud"), 1941
| Stanley Kubrick | US/UK | 2001: A Space Odyssey (1968, HAL 9000), The Shining
| Steven Spielberg | US | Jaws, E.T., Jurassic Park, Schindler's List
| Francis Ford Coppola | US | The Godfather (1972: Brando, Pacino) and Part II
| Akira Kurosawa | Japan | Rashomon, Seven Samurai (→ The Magnificent Seven)
| Hayao Miyazaki | Japan | Spirited Away, My Neighbor Totoro (Studio Ghibli)
| Bong Joon-ho | South Korea | Parasite (Best Picture and Palme d'Or)
## Silent stars
- **Charlie Chaplin**: the Tramp: bowler hat, cane, baggy trousers
- **Buster Keaton**: "The Great Stone Face" · Harold Lloyd: hanging from a clock
## How films work
f: 24 frames per second | fast enough for stills to look like smooth movement (The Hobbit tried 48)
| Shot | Shows
| Establishing (wide) shot | where we are
| Long shot | a whole person in their setting
| Medium shot | from the waist up
| Close-up | a face or small detail: emotion
| Extreme close-up | an eye, a hand
| Point-of-view shot | what a character sees
t: Montage :: many short shots joined to show time passing or build meaning (Eisenstein; training sequences)
t: Cut · fade · dissolve :: an instant change · to or from black · one shot melting into the next
pic: filmStrip | film: still frames shown fast
## Who does what
| Job | Does
| Director | shapes the whole film
| Producer | money, schedule, team
| Screenwriter | writes the script
| Cinematographer (DP) | the camera and lighting
| Editor | chooses and joins the shots
| Composer | the score
`,

  film2: String.raw`
# Directors, genres, movements and the craft of film.
## Movements
| Movement | When | Marks | Films
| Soviet montage | 1920s | meaning from how shots are cut together | Battleship Potemkin (1925, the Odessa Steps)
| German Expressionism | 1920s | twisted sets, deep shadows | The Cabinet of Dr Caligari, Metropolis
| Film noir | 1940s–50s | dark crime stories, cynical heroes, shadowy lighting | Double Indemnity, The Maltese Falcon
| Italian neorealism | 1940s | real places, non-professional actors, ordinary lives after the war | Bicycle Thieves (1948)
| French New Wave | late 1950s–60s | jump cuts, handheld cameras, breaking the rules | Breathless (Godard), The 400 Blows (Truffaut)
| New Hollywood | late 1960s–70s | young directors, darker stories | The Godfather, Taxi Driver
## Words of the craft
t: MacGuffin :: something the characters chase that hardly matters to us (Hitchcock's word): the glowing briefcase in Pulp Fiction
t: Tracking shot :: the camera moves along with the action: Goodfellas' one-take walk through a nightclub's back corridors
t: Kuleshov effect :: the same blank face reads as hungry, sad or loving depending on what it's cut with (Lev Kuleshov, 1910s)
t: Diegetic sound :: from inside the story's world (dialogue, a radio); music characters can't hear is non-diegetic
t: Non-linear story :: told out of order: Pulp Fiction (1994, Quentin Tarantino)
t: Mise-en-scène :: everything placed in front of the camera: sets, costumes, lighting, actors
## Genres
| Genre | Classic
| Western | The Searchers, The Good, the Bad and the Ugly
| Musical | Singin' in the Rain, West Side Story
| Science fiction | 2001, Blade Runner, Star Wars
| Horror | Psycho, Get Out (2017: Jordan Peele, first Black writer to win Best Original Screenplay)
| Gangster | The Godfather, Goodfellas
| Screwball comedy | Bringing Up Baby, It Happened One Night
## Records and industries
- 11 Oscars: Ben-Hur (1959), Titanic (1997) and The Return of the King (2003), which won all 11 it was up for
- **Bollywood**: Hindi films from Mumbai; India makes the most films of any country
- Nollywood (Nigeria) is second by number of films; Hollywood earns the most
## Festivals and prizes
| Prize | Where
| Academy Awards (Oscars) | Hollywood, since 1929
| Palme d'Or | Cannes, France
| Golden Lion | Venice, the oldest festival (1932)
| Golden Bear | Berlin
| BAFTAs | Britain
- The "Big Five" Oscars: Picture, Director, Actor, Actress, Screenplay (won together by It Happened One Night, One Flew Over the Cuckoo's Nest and The Silence of the Lambs)
`,

  film3: String.raw`
# Film history, theory and technique in depth.
## Rules of continuity
t: 180-degree rule :: keep the camera on one side of the line between two characters, so who faces which way stays clear
t: Shot / reverse shot :: cutting between two speakers
t: Eyeline match :: a look, then what's looked at
t: Match cut :: two shots joined by a shared shape or movement (2001's bone becoming a spaceship)
## The image
t: Deep focus :: foreground and background both sharp: Citizen Kane (cinematographer Gregg Toland), so viewers choose where to look
| Aspect ratio | Where
| 1.33 : 1 (4 : 3) | silent and early sound films, old TV
| 1.85 : 1 | US widescreen
| 2.39 : 1 | anamorphic widescreen cinema
| 16 : 9 (1.78) | HD TV
- Three-strip **Technicolor**: the 1930s: The Wizard of Oz (1939) goes from sepia Kansas to colourful Oz
- **Motion capture**: actors' movements drive digital characters: Andy Serkis's Gollum
## Theory
t: Auteur theory :: the director is the film's author (Cahiers du cinéma critics, 1950s, on Hitchcock, Hawks)
t: The male gaze :: classic films frame women as things for men to look at (Laura Mulvey, "Visual Pleasure and Narrative Cinema", 1975)
t: The Bechdel test :: two women who talk to each other about something other than a man (Alison Bechdel's comic, 1985)
## Rules and manifestos
- **The Hays Code** (1934–68): what Hollywood could show; e.g. crime could never pay
- **Dogme 95** (Lars von Trier, Thomas Vinterberg): a "vow of chastity": real locations, handheld cameras, no added music or effects
- The **ratings system** (G, PG, R…) replaced the Hays Code in 1968
## World auteurs
| Director | Country | Known for
| Yasujirō Ozu | Japan | quiet family dramas, low still camera: Tokyo Story (1953)
| Agnès Varda | France | Cléo from 5 to 7 (1962); New Wave pioneer; honorary Oscar at 89 (2017)
| Ingmar Bergman | Sweden | The Seventh Seal, Persona
| Satyajit Ray | India | the Apu Trilogy
| Federico Fellini | Italy | La Dolce Vita, 8½
| Andrei Tarkovsky | USSR | Solaris, Stalker
| Wong Kar-wai | Hong Kong | In the Mood for Love
## From film to digital
line: 1927 sound; 1935 three-strip Technicolor features; 1953 CinemaScope widescreen; 1977 Star Wars' effects; 1993 Jurassic Park's CGI dinosaurs; 1995 Toy Story; 2002 digital cameras take over (Star Wars II); 2009 Avatar's 3D and motion capture
`,
};

export default sheets;
