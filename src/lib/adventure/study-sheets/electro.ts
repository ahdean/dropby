import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  electro: String.raw`
# Charge, circuits, magnets, motors and induction.
## The quantities
| Quantity | Unit | Means
| Charge Q | coulomb (C) | ~6.24 × 10¹⁸ electrons
| Current I | amp (A) | 1 coulomb a second
| Voltage V | volt (V) | the push: energy per charge (9 V: 9 J per coulomb)
| Resistance R | ohm (Ω) | opposition to current
| Power P | watt (W) | energy per second
f: V = IR | Ohm's law
f: P = VI = I²R = {V² // R} | a 230 V kettle drawing 10 A uses 2,300 W
f: Q = It ;  E = QV
## Circuits
f: R = R₁ + R₂ | in series: 3 Ω + 6 Ω = 9 Ω
f: {1 // R} = {1 // R₁} + {1 // R₂} | in parallel: 1/3 + 1/6 = 1/2 → 2 Ω (less than either: more paths)
| Series | Parallel
| one path: the same current | many paths: the same voltage
| voltages add | currents add
| one bulb out, all out | one out, others stay on (houses)
pic: circuit | a simple circuit
- **Fuse**: a thin wire that melts if the current gets dangerous, breaking the circuit
- **Conductors**: metals (free outer electrons) · **insulators**: rubber, plastic, glass (electrons held tight)
## Charges and fields
- Like charges repel, unlike attract (a rubbed balloon sticks to a wall)
- Magnetic field lines leave **north** and loop to **south** outside a magnet
pic: magnet | field lines round a bar magnet
- **Earth's field**: molten iron flowing in the outer core (the geodynamo); shields us from the solar wind
## Motors and generators
| Device | Turns | How
| Motor | electrical energy → motion | a current-carrying coil in a magnetic field feels a turning force
| Generator | motion → electrical energy | turning a coil in a field induces a current (steam, water, wind)
| Transformer | AC voltage up or down | changing current in one coil induces voltage in another
- **Michael Faraday** discovered electromagnetic induction (1831): a moving magnet near a coil makes a current
## Light
- Light is an **electromagnetic wave**: electric and magnetic fields wiggling together at c; radio, X-rays and visible light differ only in frequency
`,

  electro2: String.raw`
# Circuit laws, capacitors, induction, and the mains.
## Kirchhoff's laws
t: Current law :: at any junction, current in = current out (conservation of charge)
t: Voltage law :: round any loop the voltages add to zero (conservation of energy)
## Capacitors
f: Q = CV ;  E = ½CV² | a capacitor stores energy in the electric field between plates (camera flashes)
f: E-field = {V // d} | 100 V across 2 cm: 5,000 V/m
| Unit | Measures | Named after
| farad (F) | capacitance | Faraday
| henry (H) | inductance | Joseph Henry
| tesla (T) | magnetic field | Nikola Tesla
| weber (Wb) | magnetic flux | Wilhelm Weber
## Forces on currents
f: F = BIL | a wire in a field feels a force at right angles to both current and field
> Fleming's left-hand rule (motors): thuMb = Motion, First finger = Field, seCond = Current
f: F = qvB | a moving charge (the Lorentz force)
## Induction
t: Lenz's law :: an induced current opposes the change that caused it: a magnet falls slowly down a copper pipe
- **Electromagnets** get stronger with more turns, more current, or an iron core (lifting scrap cars)
- **Hans Christian Ørsted** (1820): a current moves a compass needle: the first link between electricity and magnetism
## AC and the mains
f: V_peak = V_rms × √2 | UK 230 V RMS → ~325 V peak (RMS: the steady voltage giving the same power)
- **50 Hz** (UK, Europe): 50 cycles, 100 reversals a second · North America: 60 Hz, 120 V
plot: sin(x) [0,12.6] [-1.2,1.2] | alternating current: reverses twice each cycle
## Power lines
f: P_lost = I²R | high voltage means low current: cut the current tenfold, cut the losses a hundredfold
## Components
| Part | Does
| Diode | one-way current: turns AC into DC; LEDs glow
| Resistor | limits current
| Capacitor | stores charge, smooths, filters
| Inductor | resists changes in current
| Transistor | a switch or amplifier: the heart of chips
`,

  electro3: String.raw`
# Maxwell's equations, circuits that change in time, and strange materials.
## Maxwell's equations (1860s)
| Law | Equation | Says
| Gauss | ∇·E = ρ/ε₀ | flux out of a closed surface ∝ charge inside
| Gauss (magnetism) | ∇·B = 0 | no magnetic monopoles: halve a magnet, get two magnets
| Faraday | ∇×E = −∂B/∂t | a changing magnetic field makes an electric field
| Ampère–Maxwell | ∇×B = μ₀J + μ₀ε₀∂E/∂t | currents and changing E fields make B (the displacement current)
f: c = {1 // √{μ₀ε₀}} ≈ 3 × 10⁸ m/s | the speed of the waves: exactly the speed of light: light is electromagnetic
- The displacement current let changing E and B fields keep each other going as a wave
f: ε = −{dΦ // dt} | Faraday's law (with Lenz's minus sign): transformers, generators, induction hobs
## Circuits in time
f: τ = RC | a charging capacitor: ~63% after one τ, nearly full after 5τ
plot: 1-exp(-x); exp(-x) [0,5] [0,1.1] | charging (rising) and discharging (falling) with time in units of RC
f: f = {1 // 2π√{LC}} | an LC circuit oscillates: energy sloshes between the capacitor's E field and the inductor's B field (radio tuning)
f: E = ½LI² | an inductor stores energy in its field (why switching off a motor can spark)
f: Z = R + jX ;  X_L = ωL ;  X_C = −{1 // ωC} | impedance: resistance plus reactance, which depends on frequency
## Effects and energy flow
t: Skin effect :: high-frequency AC flows near a conductor's surface (stranded cables, hollow tubes)
t: Hall effect :: current through a conductor in a magnetic field gives a sideways voltage: shows the carriers' sign; phone compasses
f: S = {1 // μ₀} E × B | the Poynting vector: energy flows through the fields round a wire, not inside the metal
## Materials
| Material | Behaviour
| Diamagnetic | weakly repelled (water, a levitating frog)
| Paramagnetic | weakly attracted
| Ferromagnetic | strongly; domains line up (iron) below the Curie point
| Superconductor | zero resistance, expels magnetic fields (Meissner effect)
`,

  thermo: String.raw`
# Heat, work, entropy, engines, and the statistics of atoms.
## The laws
| Law | Says
| Zeroth | two things each in balance with a third are in balance with each other (thermometers work)
| First | energy is conserved: ΔU = Q − W (heat in minus work done)
| Second | an isolated system's entropy never decreases: heat flows hot → cold by itself
| Third | entropy → 0 at absolute zero, which can never quite be reached
> "You can't win, you can't break even, and you can't get out of the game"
## Temperature
f: T(K) = T(°C) + 273.15 | absolute zero: 0 K = −273.15 °C = −459.67 °F
f: ⟨KE⟩ = {3 // 2}kT | temperature is the average kinetic energy of random motion (hotter, faster jiggling)
- **Brownian motion**: pollen jiggling as water molecules hit it (Einstein 1905, Perrin's measurements): proof atoms are real
t: Equipartition :: each squared way to hold energy gets ½kT on average (3 directions of motion: 3/2 kT; spinning adds more)
## Gases
f: PV = nRT | the ideal gas law (T in kelvin): R = 8.31 J/(mol·K)
## Heat
f: Q = mcΔT | specific heat: water's 4.2 kJ/(kg·K) is unusually high, so oceans steady the climate
f: Q = mL | latent heat: melting ice at 0 °C breaks bonds instead of warming (a drink stays near 0 °C)
## Engines and heat pumps
f: η_Carnot = 1 − {T_cold // T_hot} | the best possible: 600 K and 300 K → 50% (set by temperatures, not engineering)
f: COP = {heat delivered // work in} | heat pumps move 3+ J of heat per J of work: they move heat, not make it
## Entropy
f: S = k log W | Boltzmann (carved on his grave in Vienna): W the number of microstates for the same overall state
- A shuffled deck stays shuffled: there are vastly more shuffled orders than sorted ones
f: P ∝ e^{−E/kT} | the Boltzmann factor: higher-energy states exponentially rarer, more so when cold (why warmth speeds reactions)
f: ΔG = ΔH − TΔS | Gibbs free energy: a change runs by itself when ΔG < 0 (even "uphill" if entropy rises enough)
## Puzzles
- **Maxwell's demon** sorts fast and slow molecules: beaten because gathering and erasing information costs entropy (Landauer: ≥ kT ln 2 per bit)
- **Heat death**: a far future at one temperature, maximum entropy, no work possible
`,

  thermo2: String.raw`
# Processes, cycles, phase changes, and the laws at work.
## The zeroth law
t: Zeroth law :: two things each in balance (equilibrium) with a third are in balance with each other: what makes thermometers work (named after the other three, as more basic still)
## Processes
| Process | Kept constant | Ideal gas
| Isothermal | temperature | PV = constant (Boyle's law: halve V, double P)
| Isobaric | pressure | V ∝ T (Charles's law)
| Isochoric | volume | P ∝ T (Gay-Lussac's law)
| Adiabatic | no heat in or out | PV^{γ} = constant: squeeze fast and it heats (bike pump); expand fast and it cools
## Cycles
| Cycle | Ideal for | Steps
| Carnot | the theoretical best | two isothermals, two adiabatics
| Otto | petrol engines | squeeze, spark, expand, exhaust: efficiency rises with compression ratio
| Diesel | diesel engines | compression ignites the fuel
| Rankine | steam power stations | boil, expand through a turbine, condense, pump
f: COP_fridge = {Q_cold // W} | good fridges move 2–4 J of heat per joule of electricity
## Entropy changes
f: ΔS = {Q // T} | 1,000 J from 400 K to 300 K: −2.5 + 3.33 = +0.83 J/K: a net rise, as the second law says
f: H = U + PV | enthalpy: at steady pressure, heat in = ΔH (chemists' favourite)
## Phases
t: Latent heat :: energy in or out at one temperature as state changes: steam scalds worse than boiling water by giving up its latent heat on your skin
t: Triple point :: ice, water and vapour together: water at 0.01 °C and ~0.6% of normal air pressure
t: Critical point :: beyond it liquid and gas can't be told apart (water: 374 °C, 218 atm)
- Higher pressure raises the boiling point: a pressure cooker at ~2 atm boils at ~120 °C
- Water is densest at **4 °C**: lakes freeze from the top; fish winter in 4 °C water at the bottom
t: Joule–Thomson effect :: many gases cool expanding through a valve: how air is liquefied
## Heat transfer
f: {dQ // dt} = −kA{dT // dx} | conduction (Fourier's law)
f: P = εσAT⁴ | radiation (Stefan–Boltzmann): twice as hot (K) radiates 16× more
`,

  thermo3: String.raw`
# Statistical mechanics: ensembles, quantum gases, phase transitions and information.
## Ensembles
| Ensemble | System | Fixed
| Microcanonical | sealed off | energy, particles, volume
| Canonical | trades energy with a heat bath | temperature, particles, volume
| Grand canonical | trades energy and particles | temperature, chemical potential, volume
f: Z = Σ_i e^{−Eᵢ/kT} | the partition function: everything follows from it
f: ⟨E⟩ = −{∂ ln Z // ∂β} ;  F = −kT ln Z ;  S = −{∂F // ∂T} | β = 1/kT
## Quantum statistics
| Particles | Statistics | Occupancy | Gives
| Fermions (electrons) | Fermi–Dirac | {1 // e^{(E−μ)/kT} + 1} | filled up to the Fermi energy: metals, white dwarfs
| Bosons (photons, helium-4) | Bose–Einstein | {1 // e^{(E−μ)/kT} − 1} | Planck's law; Bose–Einstein condensates
| Classical | Maxwell–Boltzmann | e^{−(E−μ)/kT} | ideal gases
plot: 1/(exp(4x)+1); exp(-4x) [-1.5,1.5] [0,1.2] | Fermi–Dirac occupancy (a step softened by temperature) and the Boltzmann tail
## Phase transitions
| Order | Marks | E.g.
| First | latent heat, a jump in density | boiling, melting
| Second (continuous) | no latent heat; diverging response | the Curie point (iron ~770 °C), the critical point
t: Ising model :: spins on a grid preferring to align with neighbours; Onsager solved it exactly in 2D (1944): a phase transition
## Information and entropy
f: H = −Σ p log p | Shannon's information entropy: the same maths as Gibbs's (von Neumann: "no one knows what entropy really is")
f: E_min = kT ln 2 per bit erased | Landauer's principle: settles Maxwell's demon
## Fluctuations
t: Fluctuation–dissipation :: random jiggling at equilibrium is tied to how a system responds to a push (Einstein: diffusion ∝ temperature/friction)
f: D = {kT // 6πηr} | the Stokes–Einstein relation
## Oddities
- **Third law**: a perfect crystal's entropy → 0 as T → 0; absolute zero needs infinitely many steps
- **Negative absolute temperatures**: in systems with a top energy level (spins) with more particles high than low: hotter than any positive temperature
`,
};

export default sheets;
