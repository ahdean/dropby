import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  economics: String.raw`
# Supply and demand, choices, money, trade, and game theory.
## Supply and demand
plot: 10-x; x+2 [0,10] [0,10] | demand slopes down, supply up; they cross at the equilibrium (here P = 6, Q = 4)
- **Law of demand**: price up → quantity demanded down (other things equal)
- At the **equilibrium** buyers want exactly what sellers offer: above it a glut, below it a shortage
| Shift | Demand curve moves when… | Supply curve moves when…
| Right (more) | incomes rise, a substitute dearer, tastes change | costs fall, technology improves, more sellers
| Left (less) | the opposite | taxes, dearer inputs
## Elasticity
f: elasticity = {% change in quantity // % change in price} | elastic (> 1): many substitutes (one brand of cereal); inelastic (< 1): necessities (insulin, petrol)
## Thinking at the margin
t: Opportunity cost :: the value of the best alternative given up: a cinema night costs the ticket plus whatever else you'd have done
t: Sunk cost :: already paid, can't be got back: ignore it (only future costs and benefits can change)
t: Diminishing marginal utility :: each extra one adds less satisfaction (the fifth slice of pizza): one reason demand slopes down
## Markets
| Market | Sellers | E.g.
| Perfect competition | many, identical goods | wheat
| Monopolistic competition | many, varied goods | restaurants
| Oligopoly | a few | airlines, phone networks
| Monopoly | one: charges more, sells less | a patented drug
| Monopsony | one buyer | a town's only employer
t: Externality :: a cost (or benefit) to people outside the deal: pollution; a Pigouvian tax equal to the harm puts it back in the price
## Trade
- **Adam Smith**, The Wealth of Nations (1776): the "invisible hand": self-interest in markets can benefit everyone
- **David Ricardo**: comparative advantage: specialise in what costs you least to make (in opportunity cost), even if another country is better at everything
## The whole economy
t: GDP :: the value of all goods and services produced in a year; "real" GDP takes out inflation
f: GDP = C + I + G + (X − M) | consumption + investment + government + net exports
t: Inflation :: a general rise in prices: at 3%, £100 → ~£103 a year later
- Central banks fight inflation by **raising interest rates** (dearer borrowing cools spending)
- **Keynes** (General Theory, 1936, from the Great Depression): in a slump, governments should spend more
## Game theory
| You \ They | Stay quiet | Betray
| Stay quiet | 1 year each | you 3, they 0
| Betray | you 0, they 3 | 2 years each
- **Prisoner's dilemma**: betraying is better whatever the other does, so both betray: worse than both keeping quiet
t: Nash equilibrium :: no player can do better by changing only their own choice (John Nash); mutual betrayal is the dilemma's
`,

  economics2: String.raw`
# How firms, markets, money and governments work.
## Firms' costs
f: profit is greatest where MC = MR | marginal cost (of one more) = marginal revenue
| Cost | Is
| Fixed | doesn't change with output (rent)
| Variable | rises with output (materials)
| Marginal | the cost of one more
| Average | total ÷ quantity
## Government in markets
| Policy | Effect
| Price ceiling below the market price | shortages (strict rent control → fewer homes)
| Price floor above it | surpluses (farm price supports)
| Minimum wage | simple models: some job losses; evidence mixed (Card and Krueger, 1994: none after New Jersey's rise)
| Tariff (a tax on imports) | dearer goods for buyers; shelters home producers
| Subsidy | more made, cheaper
## Two kinds of policy
| | Fiscal | Monetary
| Who | the government | the central bank
| Tools | spending and taxes | interest rates, money supply
| To boost a slump | spend more, tax less | cut rates, quantitative easing
| To cool inflation | spend less, tax more | raise rates
t: Quantitative easing :: the central bank creates money to buy bonds, pushing down long-term rates (after 2008, and 2020)
## Prices going wrong
| Problem | Is | E.g.
| Inflation | prices rising | |
| Deflation | prices falling: spending put off, debts harder to repay | Japan from the 1990s
| Stagflation | high inflation with weak growth and unemployment | the 1970s oil shocks
| Hyperinflation | prices out of control | Germany 1923, Zimbabwe 2008
## Money and banks
- **Fractional reserve banking**: banks keep part of deposits, lend the rest; lending creates new deposits: where most money comes from
f: money multiplier ≈ {1 // reserve ratio} | 10% reserves → up to 10× (in the simple model)
- Money's jobs: a medium of exchange, a unit of account, a store of value
## Paradoxes and comparisons
- **The paradox of thrift** (Keynes): if everyone saves more in a slump, spending and income fall: wise for one, harmful for all
- **Purchasing power parity**: compare countries after adjusting for prices (The Economist's Big Mac Index)
`,

  economics3: String.raw`
# Information, incentives, growth, choices and crises.
## When information is unequal
t: Adverse selection :: sellers know more than buyers, so good products are driven out: Akerlof's "market for lemons" (used cars); insurance (Nobel 2001)
t: Moral hazard :: being protected from a risk makes people take more (bank bailouts encourage gambling)
- Fixes: warranties, inspections, deductibles, signalling (education as a signal: Spence)
## Efficiency and fairness
t: Pareto efficient :: no one can be made better off without someone worse off (it can still be very unequal)
t: Coase theorem :: with clear property rights and cheap bargaining, people reach an efficient answer to an externality, whoever holds the rights (Ronald Coase, Nobel 1991)
t: Public goods :: non-excludable and non-rival (street lights, defence): free riders mean markets make too few, so taxes pay
| Good | Excludable? | Rival?
| Private (an apple) | yes | yes
| Club (cable TV) | yes | no
| Common resource (fish) | no | yes
| Public (street lights) | no | no
## Voting
- **Arrow's impossibility theorem** (1951): no voting system turns individual rankings into a group ranking that meets a few fair rules (Nobel 1972)
- Condorcet's paradox: A beats B, B beats C, C beats A
## Behaviour
t: Nudge :: changing how choices are presented, no bans: make pension saving the default (Thaler and Sunstein, 2008)
- Loss aversion: losses hurt about twice as much as equal gains (Kahneman and Tversky)
## Growth
f: Y = A·F(K, L) | Solow: output from capital and labour, scaled by technology A; capital alone hits diminishing returns, so long-run growth comes from technology
t: Resource curse :: oil- or mineral-rich countries often grow slower: price swings, corruption, "Dutch disease" (a strong currency hurts other industries)
## Markets and money
t: Efficient-market hypothesis :: prices already reflect what's known, so the market is hard to beat (Fama; Shiller stressed bubbles: Nobel 2013 shared)
- **Phillips curve**: a trade-off between inflation and unemployment; broke down in the 1970s once people expected inflation
## Crises
line: 1637 Tulip mania; 1720 the South Sea Bubble; 1923 German hyperinflation: prices doubling every few days, bread cost billions of marks; 1929 the Wall Street Crash → the Great Depression; 1973 the oil shock and stagflation; 2008 the global financial crisis (subprime mortgages)
`,

  mythology: String.raw`
# Gods, heroes and monsters of Greek, Norse, Egyptian and other myths.
## The Greek gods
| Greek | Roman | God of
| Zeus | Jupiter | king of the gods, sky, thunderbolt (Mount Olympus)
| Hera | Juno | marriage; Zeus's wife
| Poseidon | Neptune | the sea, earthquakes
| Hades | Pluto | the underworld
| Athena | Minerva | wisdom, war strategy
| Apollo | Apollo | sun, music, prophecy
| Artemis | Diana | the hunt, the moon
| Aphrodite | Venus | love, beauty
| Ares | Mars | war
| Hermes | Mercury | messenger, travellers, thieves
| Dionysus | Bacchus | wine, theatre
## Greek heroes and their stories
| Hero | Story
| Heracles (Hercules) | twelve labours: the Nemean lion, the Hydra, dragging Cerberus from the underworld
| Perseus | killed Medusa (her gaze turned people to stone) by watching her reflection in a polished shield
| Achilles | dipped in the Styx by Thetis, held by the heel: Paris's arrow found it at Troy
| Odysseus | ten years home to Ithaca (Homer's Odyssey): the Cyclops, Sirens, Circe; Penelope held off the suitors
| Prometheus | stole fire for people; chained to a rock, an eagle eating his liver daily
| Icarus | flew too near the sun on his father Daedalus's wings; the wax melted
| Pandora | opened the jar ("box"): all evils out, only hope left inside (Hesiod)
## Norse myth
| Name | Is
| Odin | chief god; gave an eye to drink from Mímir's well of wisdom; hung nine nights on the world tree for the runes
| Thor | thunder; his hammer Mjölnir
| Loki | trickster
| Yggdrasil | the world tree linking the nine worlds
| Asgard · Valhalla · Bifröst | the gods' home · Odin's hall of the slain · the rainbow bridge
| Sleipnir · Gungnir | Odin's eight-legged horse · his spear
| Ragnarök | the last battle: Odin falls to Fenrir, Thor to the world serpent; a new world rises from the sea
## Egypt
| God | Of
| Ra | the sun: sails across the sky by day, through the underworld by night
| Osiris | the underworld and judgement; killed by Set, brought back by Isis
| Isis | magic, motherhood
| Horus | sky, kingship (falcon-headed)
| Anubis | embalming (jackal-headed)
- The dead person's heart is weighed against the **feather of Ma'at** (truth)
## Older and later legends
- **Gilgamesh**, king of Uruk (Mesopotamia): the oldest great epic, on clay tablets over 3,000 years ago: Enkidu, a great flood, the failed search for everlasting life
- **King Arthur**: Excalibur (from the stone, or the Lady of the Lake); Durendal was Roland's sword, Gram Sigurd's
`,

  mythology2: String.raw`
# Gods, heroes and tales from cultures around the world.
## More Greek myths
| Story | What happens
| Persephone | taken to the underworld; her mother Demeter (the harvest) grieves while she's gone: winter, the seasons
| Theseus | killed the Minotaur in Crete's Labyrinth; Ariadne's thread led him out
| Jason and the Argonauts | sailed for the Golden Fleece, helped (then betrayed) by Medea
| Orpheus | his music charmed Hades into freeing Eurydice; he looked back too soon and lost her
| Trojan Horse | a hollow wooden horse hiding Greek soldiers, pulled inside Troy's walls (Virgil's Aeneid: "beware of Greeks bearing gifts")
## Norse
- **Loki**: a shape-shifting trickster: father of the wolf Fenrir; mother of Odin's eight-legged horse Sleipnir
## Around the world
| Figure | From | Known for
| Anansi | West Africa (Akan, Ghana) | a spider outwitting bigger animals; his tales crossed to the Caribbean
| Ganesha | Hindu | elephant-headed remover of obstacles, honoured at new beginnings
| Quetzalcoatl | Aztec and Mesoamerica | the feathered serpent: wind, learning, the morning star
| Amaterasu | Japan | the sun goddess hid in a cave; lured out with a mirror and a party; ancestor of the emperors
| Cú Chulainn | Ireland (Ulster) | battle frenzy; held off an army alone in the Táin Bó Cúailnge
| Beowulf | Old English (set in Scandinavia, written ~1000 CE) | fought Grendel, Grendel's mother and a dragon
| Māui | Polynesia | fished up islands, slowed the sun
| Sun Wukong | China (Journey to the West) | the Monkey King
## The Trojan War
flow: the judgement of Paris (Aphrodite wins the golden apple) → Paris takes Helen to Troy → the Greeks besiege Troy for ten years → the wooden horse → Troy falls → Odysseus's ten years home; Aeneas flees to Italy
- Homer's **Iliad** (Achilles' anger), **Odyssey** (the voyage home); Virgil's **Aeneid** (Aeneas founds Rome's line)
## Where the stories come from
line: c._2100_BC Gilgamesh (Mesopotamia); c._750_BC Homer (Greece); c._700_BC Hesiod's Theogony; c._400_BC Ramayana and Mahabharata take shape; 19_BC Virgil's Aeneid (Rome); c._1000 Beowulf written down; 1100s the Táin (Ireland); 1220 Snorri's Prose Edda (Iceland); 1550s the Popol Vuh written down (Maya)
## Kinds of myth
| Kind | Explains | E.g.
| Creation | how the world began | Theogony, Genesis, Enuma Elish
| Origin | why things are so | Persephone and the seasons; Prometheus and fire
| Hero | trials and triumph | Heracles, Gilgamesh, Beowulf
| End of the world | how it ends | Ragnarök
`,

  mythology3: String.raw`
# Comparing myths: shared patterns, ancient sources, and how myths are studied.
## Shared patterns
cycle: the ordinary world → the call to adventure → crossing the threshold → trials and helpers → the ordeal → the reward → the road back → return changed | Joseph Campbell's hero's journey (The Hero with a Thousand Faces, 1949: it shaped Star Wars)
- **Flood stories** everywhere: Utnapishtim (Gilgamesh), Noah (the Bible), Deucalion (Greece), Manu (Hindu)
- **Tricksters** (Loki, Coyote, Anansi, Hermes): break rules, cause chaos, sometimes bring gifts (Coyote brings fire in many Native American stories)
## Ancient sources
| Source | Where, when | Tells
| Epic of Gilgamesh | Mesopotamia, ~2100 BC on | the oldest great epic
| Enuma Elish | Babylon | Marduk made the world from the body of Tiamat, the sea goddess he defeated
| Homer: Iliad, Odyssey | Greece, ~700s BC | Troy; Odysseus's journey
| Hesiod: Theogony | Greece, ~700 BC | the gods' family tree: Chaos → Titans → Zeus's victory
| Mahabharata | India | one of the longest poems; includes the Bhagavad Gita (Krishna counsels Arjuna)
| Popol Vuh | K'iche' Maya | creation; the Hero Twins beat the underworld lords at a ball game
| Prose Edda | Iceland, ~1220, Snorri Sturluson | most of what we know of the Norse gods
## Studying myth
t: Euhemerism :: myths grew from real people and events, exaggerated (Euhemerus, ~300 BC)
- Others: myths as nature allegories (Müller), as ritual (Frazer's Golden Bough), as shared structures (Lévi-Strauss), as the psyche (Jung's archetypes)
## Myth and archaeology
- **Troy**: Heinrich Schliemann dug at Hisarlik, Turkey, in the 1870s (roughly); now accepted as Troy
- **Atlantis**: first in Plato's Timaeus and Critias, a moral tale of a proud island power; most scholars think he made it up
- **Knossos** (Crete): Arthur Evans's excavation, the "palace of Minos" behind the Labyrinth legend
## Living traditions
- **The Dreaming** (Dreamtime): Aboriginal Australian beliefs: ancestral beings shaped the land; the stories belong to particular places, and the order they made lasts
`,
};

export default sheets;
