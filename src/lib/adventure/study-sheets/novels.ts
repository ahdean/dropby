import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  novels: String.raw`
# The great novels: who wrote them, when, who's in them and how they begin.
## British novels
| Novel | Author | Year | Who and what
| Pride and Prejudice | Jane Austen | 1813 | Elizabeth Bennet and the proud Mr Darcy
| Frankenstein | Mary Shelley | 1818 | Victor Frankenstein, the scientist, and his nameless creature: often called the first science fiction
| Jane Eyre | Charlotte Brontë | 1847 | the governess and Mr Rochester
| Wuthering Heights | Emily Brontë | 1847 | Heathcliff and Catherine on the Yorkshire moors (her only novel)
| A Tale of Two Cities | Charles Dickens | 1859 | London and Paris in the French Revolution
| Brave New World | Aldous Huxley | 1932 | people made in hatcheries, kept content with soma
| Nineteen Eighty-Four | George Orwell | 1949 | Big Brother, the Thought Police, doublethink
| Lord of the Flies | William Golding | 1954 | stranded boys; Piggy's glasses light fires (reason and order)
## American novels
| Novel | Author | Year | Who and what
| Moby-Dick | Herman Melville | 1851 | Captain Ahab hunts the white whale; "Call me Ishmael"
| Adventures of Huckleberry Finn | Mark Twain | 1884 | Huck and Jim, escaping slavery, raft down the Mississippi
| The Great Gatsby | F. Scott Fitzgerald | 1925 | Jay Gatsby's parties to win back Daisy Buchanan, the Jazz Age
| To Kill a Mockingbird | Harper Lee | 1960 | Atticus Finch defends Tom Robinson; told by Scout
## European novels
| Novel | Author | Year | Who and what
| Don Quixote | Miguel de Cervantes | 1605, 1615 | tilts at windmills he thinks are giants: often called the first modern novel
| Crime and Punishment | Fyodor Dostoevsky | 1866 | Raskolnikov's murder and guilt, St Petersburg
| War and Peace | Leo Tolstoy | 1869 | Russian families in Napoleon's invasion of 1812
## Famous first lines
- "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife." (Pride and Prejudice)
- "Call me Ishmael." (Moby-Dick)
- "It was the best of times, it was the worst of times…" (A Tale of Two Cities)
- "It was a bright cold day in April, and the clocks were striking thirteen." (Nineteen Eighty-Four)
## Words from novels
| Word | From
| Orwellian, Big Brother, doublethink | Nineteen Eighty-Four
| quixotic (idealistic, impractical) | Don Quixote
| Frankenstein (a creation out of control) | Frankenstein
| Catch-22 | Joseph Heller's Catch-22 (1961)
| Scrooge | A Christmas Carol (Dickens, 1843)
## When they were written
line: 1605 Don Quixote; 1719 Robinson Crusoe; 1813 Pride and Prejudice; 1818 Frankenstein; 1847 the Brontës; 1851 Moby-Dick; 1859 A Tale of Two Cities; 1866 Crime and Punishment; 1869 War and Peace; 1884 Huckleberry Finn; 1925 The Great Gatsby; 1932 Brave New World; 1949 Nineteen Eighty-Four; 1954 Lord of the Flies; 1960 To Kill a Mockingbird
`,

  novels2: String.raw`
# More classics: famous openings, heroes, narrators and the writers behind them.
## Who's who
| Character | Novel | Author
| Pip (orphan; secret benefactor: the convict Magwitch) | Great Expectations, 1861 | Charles Dickens
| Mr Darcy (Elizabeth Bennet's proud suitor) | Pride and Prejudice | Jane Austen
| Mr Rochester | Jane Eyre | Charlotte Brontë
| Mr Knightley | Emma, 1815 | Jane Austen
| Emma Bovary (romantic dreams, ruin) | Madame Bovary, 1857 | Gustave Flaubert (tried for obscenity, acquitted)
| Holden Caulfield (narrator, 3 days in New York) | The Catcher in the Rye, 1951 | J. D. Salinger
| George and Lennie (dream of a farm) | Of Mice and Men, 1937 | John Steinbeck (title from Robert Burns)
| Count Dracula, Van Helsing | Dracula, 1897 | Bram Stoker
| Winston Smith (rewrites newspapers at the Ministry of Truth) | Nineteen Eighty-Four | George Orwell
| Nick Carraway (narrator) | The Great Gatsby | F. Scott Fitzgerald
| Sherlock Holmes, 221B Baker Street | A Study in Scarlet, 1887 | Arthur Conan Doyle
| Clarissa Dalloway (one day in London) | Mrs Dalloway, 1925 | Virginia Woolf
## Openings
- "Happy families are all alike; every unhappy family is unhappy in its own way." (Anna Karenina, Leo Tolstoy, 1878)
- "If you really want to hear about it…" (The Catcher in the Rye)
- "Mrs Dalloway said she would buy the flowers herself." (Mrs Dalloway)
## Pen names
| Pen name | Real name
| George Eliot (Middlemarch, 1871) | Mary Ann Evans
| George Orwell | Eric Blair
| Mark Twain | Samuel Clemens
| Currer, Ellis and Acton Bell | Charlotte, Emily and Anne Brontë
| Lewis Carroll | Charles Dodgson
- Woolf called Middlemarch "one of the few English novels written for grown-up people"
## How stories are told
t: Epistolary novel :: told through letters, diaries and documents: Dracula (letters, diaries, newspaper cuttings), Frankenstein
t: First-person narrator :: "I": Holden, Nick Carraway, Jane Eyre
t: Stream of consciousness :: the flow of a mind's thoughts: Virginia Woolf, James Joyce
t: Omniscient narrator :: knows everyone's thoughts: Middlemarch, War and Peace
## Victorians and moderns
layers: Romantic (1790s–1830s): Shelley, Scott; Victorian (1837–1901): Dickens, the Brontës, Eliot, Hardy; Modernist (1910s–1940s): Woolf, Joyce, Faulkner; Post-war: Orwell, Salinger, Steinbeck | eras of the English-language novel
`,

  novels3: String.raw`
# How novels work, the literary movements, and more great novelists.
## Ways of telling
t: Unreliable narrator :: can't be fully trusted; readers see past their version: Stevens the butler in Kazuo Ishiguro's The Remains of the Day (1989)
t: Stream of consciousness :: a character's thoughts as they come: Joyce's Ulysses ends with Molly Bloom's monologue, almost without punctuation
t: Bildungsroman :: a novel of growing up (German: "formation novel"): Great Expectations, Jane Eyre, David Copperfield
t: Magic realism :: magical things in otherwise realistic stories: Gabriel García Márquez's One Hundred Years of Solitude (1967)
t: Picaresque :: a roguish hero's episodic adventures: Don Quixote, Tom Jones
t: Epistolary :: told in letters: Dracula, Frankenstein
## Movements
line: 1719 Robinson Crusoe, Daniel Defoe (inspired by castaway Alexander Selkirk): an early English novel; 1740s the novel takes off: Richardson, Fielding; 1800s realism: Balzac, Eliot, Tolstoy; 1850s naturalism: Zola; 1920s modernism: Joyce's Ulysses (1922), Woolf, Faulkner; 1920s the Lost Generation: Hemingway, Fitzgerald (Gertrude Stein's name); 1960s the Latin American Boom and magic realism; 1980s postmodernism and postcolonial voices
## Great novels to know
| Novel | Author | Note
| Ulysses (1922) | James Joyce | one day in Dublin, 16 June 1904 ("Bloomsday")
| The Brothers Karamazov (1880) | Fyodor Dostoevsky | a father's murder, his sons' guilt and faith; "The Grand Inquisitor"
| Beloved (1987) | Toni Morrison | the first Black woman to win the Nobel Prize in Literature (1993)
| Never Let Me Go (2005) | Kazuo Ishiguro | young clones raised to give their organs; Nobel 2017
| The Sun Also Rises (1926) | Ernest Hemingway | the Lost Generation in Spain
| Tess of the d'Urbervilles (1891) | Thomas Hardy | in Wessex
| One Hundred Years of Solitude (1967) | Gabriel García Márquez | the Buendía family of Macondo
## Imagined places
| Place | Writer | Based on
| Wessex | Thomas Hardy | south-west England
| Yoknapatawpha County | William Faulkner | Mississippi
| Barsetshire | Anthony Trollope | an English cathedral county
| Macondo | García Márquez | Colombia
## How novels were published
- **The Victorian "three-decker"**: three volumes, often for lending libraries (Mudie's)
- **Serials**: Dickens came out in monthly (or weekly) parts, building suspense
## Literary terms
| Term | Means
| Protagonist · antagonist | the hero · the opponent
| Foreshadowing | hints of what's to come
| Irony | the gap between what's said or expected and what is
| Motif | a repeated image or idea
| Denouement | the unravelling at the end
`,
};

export default sheets;
