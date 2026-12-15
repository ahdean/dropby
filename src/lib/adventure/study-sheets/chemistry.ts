import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  chemistry: String.raw`
# Elements, atoms, bonds, acids and reactions.
## Atoms
| Number | Counts | Decides
| Atomic number Z | protons | which element (C 6, O 8, Au 79)
| Mass number A | protons + neutrons | the isotope
| Electrons | = protons in a neutral atom | how it bonds
t: Isotopes :: same element, different numbers of neutrons: carbon-12 and carbon-14
t: Valence electrons :: those in the outer shell: they decide bonding
- Shells hold 2, 8, 8… electrons (first 20 elements)
pic: atom | protons and neutrons in the nucleus, electrons around
## The periodic table
| Group | Name | Behaviour
| 1 | alkali metals (Li, Na, K) | the most reactive metals: fizz, even burst into flame in water
| 2 | alkaline earth metals (Mg, Ca) | reactive
| 3–12 | transition metals (Fe, Cu, Au) | strong, coloured compounds, catalysts
| 17 | halogens (F, Cl, Br, I) | reactive non-metals
| 18 | noble gases (He, Ne, Ar) | very unreactive: full outer shells
- Hydrogen is the most common element in the universe (~¾ of normal matter)
| Symbol | Element (Latin)
| Na | sodium (natrium)
| K | potassium (kalium)
| Fe | iron (ferrum)
| Ag · Au | silver · gold
## Bonds
| Bond | How | E.g.
| Ionic | electrons handed over; ions attract | NaCl (table salt)
| Covalent | electrons shared | H₂O, CO₂, CH₄
| Metallic | a sea of shared electrons | copper, iron
## Formulas
| Formula | Name
| NaCl | sodium chloride (salt)
| H₂O · H₂O₂ | water · hydrogen peroxide (breaks into water + oxygen: bleaches)
| CO₂ | carbon dioxide
| HCl · NaOH | hydrochloric acid · sodium hydroxide
| CaCO₃ | calcium carbonate (chalk, limestone)
## Acids and bases
pic: ph | the pH scale: each step is 10×
| pH | Example
| 1–2 | stomach acid, lemon juice
| 7 | pure water (neutral)
| 8–9 | baking soda
| 13 | bleach
f: acid + base → salt + water | neutralisation: HCl + NaOH → NaCl + H₂O
## Reactions
t: Catalyst :: speeds a reaction up without being used up, by an easier path (lower activation energy): enzymes, catalytic converters
f: iron + oxygen + water → hydrated iron oxide (rust) | salt speeds it; paint or zinc (galvanising) slows it
f: 1 mole = 6.02 × 10²³ particles | Avogadro's number: a mole of carbon-12 weighs 12 g
## States
| State | Shape | Volume
| Solid | fixed | fixed
| Liquid | takes the container's | fixed
| Gas | fills the container | fills the container
`,

  chemistry2: String.raw`
# Moles, equations, bonds, rates, equilibrium and redox.
## Moles
f: n = {m // M} | moles = mass ÷ molar mass: 36 g of water ÷ 18 g/mol = 2 mol
f: c = {n // V} | concentration (mol/L)
f: PV = nRT | the ideal gas law: 1 mol of gas fills ~24 L at room temperature
## Equations
f: 2H₂ + O₂ → 2H₂O | balanced: 4 H and 2 O on each side
f: CH₄ + 2O₂ → CO₂ + 2H₂O | burning methane
flow: write the formulas → count each atom on both sides → change the big numbers in front (never the formulas) → check again
## Bonds and shapes
t: Ionic bond :: one atom gives electrons to another; the ions attract (Na⁺ Cl⁻)
t: Electronegativity :: how hard an atom pulls shared electrons: fluorine the most; a big difference makes a bond polar or ionic
| Electron pairs round the centre | Shape | Angle | E.g.
| 2 | linear | 180° | CO₂
| 3 | trigonal planar | 120° | BF₃
| 4 | tetrahedral | 109.5° | CH₄
| 4 (one lone pair) | pyramidal | 107° | NH₃
| 4 (two lone pairs) | bent | 104.5° | H₂O
## Rates
- Faster with: higher temperature (more collisions have enough energy: +10 °C roughly doubles the rate), higher concentration, more surface area, a catalyst
## Equilibrium
f: N₂ + 3H₂ ⇌ 2NH₃ | the Haber process: ammonia for fertiliser that feeds half the world (Fritz Haber, Nobel 1918)
t: Le Chatelier's principle :: a disturbed equilibrium shifts to counteract it: more pressure favours fewer gas molecules (more ammonia); heat favours the endothermic direction
## Energy changes
| Reaction | Heat | ΔH | E.g.
| Exothermic | gives out | negative | burning, hand warmers
| Endothermic | takes in | positive | ammonium nitrate dissolving (instant cold packs), photosynthesis
## Redox
> OIL RIG: Oxidation Is Loss (of electrons), Reduction Is Gain
- Rusting iron is oxidised: Fe → Fe³⁺ + 3e⁻
t: Electrolysis :: electricity splits compounds: water → hydrogen + oxygen; aluminium from melted aluminium oxide (huge amounts of electricity)
## pH
f: pH = −log₁₀[H⁺] | each step is ×10: pH 3 has 100× the H⁺ of pH 5
`,

  chemistry3: String.raw`
# Electron orbitals, energetics, buffers, kinetics, cells and spectra.
## Orbitals
| Subshell | Orbitals | Holds
| s | 1 | 2
| p | 3 | 6
| d | 5 | 10
| f | 7 | 14
flow: 1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p | the filling order (Aufbau)
f: Na: 1s² 2s² 2p⁶ 3s¹ | one 3s electron, easily lost: why sodium is so reactive
## Periodic trends
| Trend | Across a period → | Down a group ↓
| Ionisation energy | rises (more protons pull) | falls (outer electrons farther, shielded)
| Atomic radius | shrinks | grows
| Electronegativity | rises | falls
## Energetics
t: Hess's law :: a reaction's enthalpy change is the same whatever the route: unknown energies from known ones
f: ΔG = ΔH − TΔS | Gibbs energy: a reaction can go by itself when ΔG < 0
## Kinetics
f: rate = k[A]ⁿ | order n: first order depends on [A]¹ (radioactive decay: a steady half-life)
f: k = Ae^{−Eₐ/RT} | the Arrhenius equation: a little warmth lifts many more molecules over the barrier Eₐ
plot: exp(-1/x) [0.05,3] [0,0.75] | how the rate grows with temperature (Arrhenius shape)
## Equilibrium
f: K = {[C]ᶜ[D]ᵈ // [A]ᵃ[B]ᵇ} | large K: products strongly favoured; K says where the balance lies, not how fast; catalysts don't change it
## Buffers
t: Buffer :: a weak acid and its salt: resists pH change when a little acid or base is added; blood: carbonic acid/bicarbonate, pH 7.4
f: pH = pKₐ + log{[A⁻] // [HA]} | the Henderson–Hasselbalch equation
## Electrochemical cells
flow: anode (oxidation) → electrons through the wire → cathode (reduction) | a galvanic cell: "An Ox, Red Cat"
f: E°cell = E°cathode − E°anode | the Daniell cell (zinc–copper): about 1.1 V
## Intermolecular forces
| Force | Strength | E.g.
| London (dispersion) | weakest | noble gases, methane
| Dipole–dipole | middle | HCl
| Hydrogen bonds (H on N, O, F) | strongest | water boils at 100 °C; H₂S (heavier) at −60 °C
## Colour and spectra
- **Transition metal** compounds are coloured: d electrons absorb some colours (copper sulfate blue; chromium makes rubies red, emeralds green)
- **Spectroscopy**: each element absorbs and emits its own wavelengths: helium found in the Sun's spectrum (1868) before on Earth
f: E = hf = {hc // λ} | each spectral line is an electron jumping between levels
`,
};

export default sheets;
