import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  quantum: String.raw`
# Wavefunctions, uncertainty, quantised energy, tunnelling and entanglement.
## Light and matter as waves and particles
f: E = hf | a photon's energy: dim ultraviolet frees electrons from a metal, bright red can't (the photoelectric effect; Einstein's Nobel)
f: λ = {h // p} | de Broglie: matter waves; electrons' short wavelengths make electron microscopes sharp
- **Double slit**: electrons fired one at a time each land at a spot, yet build up interference fringes; watch which slit and the fringes vanish
## The wavefunction
f: iħ{∂ψ // ∂t} = Ĥψ | the Schrödinger equation: how ψ evolves (quantum's F = ma)
f: P(x) = |ψ(x)|² | the Born rule (1926): probabilities, not single outcomes
- **Observables** are operators; measurement results are their eigenvalues (energy: the Hamiltonian's)
## Uncertainty
f: Δx·Δp ≥ {ħ // 2} | position and momentum can't both be sharp: a squeezed wave needs many wavelengths
## Quantised energies
| System | Energies | Note
| Particle in a box | Eₙ ∝ n² | whole numbers of half-wavelengths fit; lowest isn't zero (zero-point energy); smaller quantum dots glow bluer
| Harmonic oscillator | Eₙ = (n + ½)ħω | evenly spaced from ½ħω: molecular vibrations, field modes
| Hydrogen atom | Eₙ = −{13.6 eV // n²} | Bohr's model (1913) explained its spectral lines
plot: sin(x)^2; sin(2x)^2; sin(3x)^2 [0,3.1416] [0,1.1] | |ψ|² in a box for n = 1, 2, 3
## Tunnelling
- The wavefunction leaks through a barrier it couldn't climb; the chance falls exponentially with width: the Sun's fusion, alpha decay, the scanning tunnelling microscope
## Spin and Pauli
- **Spin**: built-in angular momentum, always "up" or "down" along any axis (Stern–Gerlach, 1922: a silver beam split in two)
- **Pauli exclusion**: no two electrons share a state: shells fill one by one: the periodic table; matter doesn't collapse
## Superposition and entanglement
- A **qubit** is a blend of 0 and 1 until measured; quantum computers exploit interference of amplitudes
- **Entanglement**: linked results no advance plan can explain (Bell; Aspect, Clauser, Zeilinger: Nobel 2022); no messages, but quantum cryptography
- **Schrödinger's cat**: meant as criticism; **decoherence** explains why big things never look superposed
`,

  quantum2: String.raw`
# Operators, spin, identical particles, and quantum information.
## Operators
f: [x̂, p̂] = x̂p̂ − p̂x̂ = iħ | the order of measuring matters → the uncertainty principle
f: ⟨A⟩ = ⟨ψ|Â|ψ⟩ | the expectation value: an average over many identical systems (sideways spin: ⟨S_z⟩ = 0, never itself measured)
- **Stationary states** (one energy) have unchanging probabilities; superpositions of different energies change as their phases turn at different rates
## Spin
- Measuring spin along an axis gives only **up or down** (Stern–Gerlach)
| Quantum number | Symbol | Values
| Principal | n | 1, 2, 3…
| Orbital | l | 0 … n − 1 (s, p, d, f)
| Magnetic | mₗ | −l … +l
| Spin | mₛ | ±½
## Identical particles
| | Bosons | Fermions
| Spin | whole (0, 1…) | half (½…)
| Share a state? | yes: lasers pack photons; condensates | no: Pauli; atomic shells
| E.g. | photons, helium-4, Higgs | electrons, protons, neutrons
- **Bose–Einstein condensate** (1995): rubidium at ~170 nK: many atoms in the lowest state
## Quantum information
| Result | Says | Use
| Bell's theorem | no local hidden variables reproduce quantum predictions | tests of nature (Nobel 2022)
| No-cloning | an unknown state can't be copied | quantum key distribution: eavesdroppers are noticed
| Teleportation | sends a state using entanglement + an ordinary message | no faster-than-light signalling
| Grover's algorithm | searches N items in ~√N steps | a million items in ~1,000
| Shor's algorithm | factors fast | breaks RSA
- **Decoherence**: contact with surroundings spreads quantum information, so big superpositions look like either-or mixtures
f: |ψ⟩ = α|0⟩ + β|1⟩, |α|² + |β|² = 1 | a qubit
`,

  quantum3: String.raw`
# Approximations, symmetry, and quantum fields.
## Approximations
| Method | When | Gives
| Perturbation theory | a small change from a solvable problem | fine details of spectra: Stark (electric) and Zeeman (magnetic: sunspots' fields) splitting
| Variational principle | any trial wavefunction | an energy ≥ the true ground state: quantum chemistry
| WKB | the potential changes slowly vs the wavelength | tunnelling rates: alpha decay (Gamow, 1928)
| Fermi's golden rule | transitions | jump rates: decay, absorption
f: Γ = {2π // ħ}|⟨f|V|i⟩|²ρ(E) | Fermi's golden rule
f: E₀ ≤ ⟨ψ|Ĥ|ψ⟩ | the variational bound
## Symmetry
t: Noether's theorem (1918) :: every symmetry gives a conservation law
| Symmetry | Conserved
| Time | energy
| Space (translation) | momentum
| Rotation | angular momentum
| Phase (gauge) | charge
- A spin-½ particle needs **720°** to return exactly: 360° flips its wavefunction's sign (seen with neutrons)
## Strange effects
- **Aharonov–Bohm**: electrons shifted by potentials where the fields are zero (round a shielded coil)
f: α = {e² // 4πε₀ħc} ≈ {1 // 137} | the fine-structure constant: electromagnetism's strength (Feynman's "great mystery")
## Mixtures and fields
t: Density matrix :: describes mixtures and parts of entangled systems (half an entangled pair alone is mixed)
f: ρ = Σ pᵢ|ψᵢ⟩⟨ψᵢ|
t: Quantum field theory :: particles are ripples of fields filling space: one electron field, so all electrons are identical
- **The Born rule** (1926; Born's Nobel 1954): probability = |amplitude|²
`,

  cosmology: String.raw`
# The Big Bang, the cosmic background, dark matter and dark energy.
## Expansion
f: v = H₀d | Hubble's law: twice as far, twice as fast: an evenly expanding universe
f: 1 + z = {a_now // a_then} | redshift: light stretched by expanding space (z = 1: the universe was half its size)
- The **Hubble tension**: nearby measurements ~73 km/s/Mpc vs the CMB's ~67: perhaps new physics
f: age ≈ 13.8 billion years | from the expansion rate and the CMB
- Observable universe radius ~**46 billion light-years**: space kept expanding while light travelled
## The cosmic timeline
line: 10⁻³⁵_s inflation: exponential growth; 10⁻⁶_s quarks join into protons and neutrons; 1_s neutrinos decouple; 3_min hydrogen and helium made (~¼ helium by mass); 380,000_yr recombination: atoms form, light streams free (the CMB); 0.2–0.5_Gyr first stars and galaxies; 9.2_Gyr the Sun forms; 13.8_Gyr now
## The cosmic microwave background
- Found by accident by Penzias and Wilson (1965); now **2.7 K**; ripples of ~1 part in 100,000: the seeds of galaxies
- Mapped by **COBE** (Nobel 2006), **WMAP** and **Planck**
## What the universe is made of
bars: Dark energy 68; Dark matter 27; Ordinary matter 5 | the cosmic energy budget (%)
- **Dark matter**: galaxies spin too fast and bend light too much for their visible matter (Vera Rubin's rotation curves): ~85% of matter; unknown
- **Dark energy**: 1998 supernovae looked too faint: the expansion is **speeding up**
## The theory
t: Friedmann equations (1922) :: from general relativity: how expansion depends on contents
f: H² = {8πG // 3}ρ − {kc² // a²} + {Λc² // 3}
t: Inflation (Alan Guth) :: a split-second exponential growth: explains flatness and evenness; quantum jitters seeded galaxies
- **Flatness problem**: why the density is so near critical: inflation drives it there
## Structure and distances
- **The cosmic web**: filaments, walls and huge voids, grown by gravity from slightly denser patches
- **Standard candles**: Cepheids, type Ia supernovae: known brightness → distance
`,

  cosmology2: String.raw`
# The expanding universe: who found it, and the evidence.
## The discoverers
line: 1917 Einstein adds the cosmological constant for a static universe (later "my biggest blunder"); 1922 Friedmann's expanding solutions; 1927 Georges Lemaître, priest and physicist: expansion from a "primeval atom"; 1929 Hubble's redshifts back it; 1949 Fred Hoyle coins "Big Bang" on BBC radio, mocking it; 1965 Penzias and Wilson find the CMB (they first blamed pigeon droppings; Nobel 1978): the steady state sinks; 1998 accelerating expansion
## The CMB
- Released at **recombination** (~380,000 years): electrons joined nuclei, the fog cleared
f: T_then/T_now = 1 + z ≈ 1,100 | ~3,000 K then, 2.7 K now
## The ΛCDM model
| Part | Share
| Dark energy (Λ) | ~68%
| Dark matter (cold) | ~27%
| Ordinary matter | ~5%
## Puzzles and evidence
- **Horizon problem**: opposite sides of the sky match without ever touching: inflation: they touched before being flung apart
- **Olbers' paradox**: why is the night dark? A finite age and expansion: light from far enough hasn't reached us
- **Baryon acoustic oscillations**: sound waves in the young universe left a favoured galaxy spacing ~490 million light-years: a cosmic ruler
## Eras
| Era | When
| Dark ages | after recombination, before stars
| Cosmic dawn | first stars, a few hundred million years
| Reionisation | done by ~1 billion years
## Redshift
f: z = 1 ⟹ the universe has doubled in size since the light left
`,

  cosmology3: String.raw`
# Open questions: inflation, dark matter, antimatter, and the far future.
## Inflation's tests
- Predicts near-**flatness** and ripples of nearly every size equally strong: both confirmed in the CMB
- **B-mode polarisation** from inflation's gravitational waves: BICEP2's 2014 claim turned out to be galactic dust
- **Eternal inflation**: inflation may bud off many universes: debated, perhaps unobservable
## Dark matter
| Idea | Status
| WIMPs | decades of underground detectors: nothing yet
| Axions | being searched for
| MOND (Milgrom, 1983) | changes gravity at low accelerations: fits galaxies, struggles with clusters and the CMB
- **The Bullet Cluster**: after two clusters collided, the lensing-mapped mass passed through while the hot gas lagged: mass separate from gas
## Matter vs antimatter
- **Baryon asymmetry**: the Big Bang should have made equal amounts; an imbalance of ~1 part in a billion survived as everything we see
## History and now
- **Reionisation**: the first stars' light stripped hydrogen of electrons, largely done by ~1 billion years
- **Webb's** most distant galaxies shine from ~300 million years after the Big Bang, surprisingly bright
- CMB ripples: ~**1 part in 100,000**; Planck (2018): age 13.8 billion years
## Possible endings
| End | If
| Heat death (Big Freeze) | expansion continues: everything cools (favoured)
| Big Rip | dark energy grows: galaxies, stars, atoms torn apart (data don't favour)
| Big Crunch | expansion reverses
`,
};

export default sheets;
