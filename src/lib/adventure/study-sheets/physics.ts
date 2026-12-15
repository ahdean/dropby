import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  physics: String.raw`
# Forces, motion, energy, electricity, waves and light.
## Newton's laws
| Law | Says
| 1st: inertia | things keep doing what they're doing unless a force acts
| 2nd | F = ma: the same push speeds a light thing more than a heavy one
| 3rd | every action has an equal and opposite reaction (push a wall, it pushes back)
f: F = ma | force (N) = mass (kg) × acceleration (m/s²)
f: W = mg | weight; g ≈ 9.8 m/s² near Earth: every second of falling adds ~9.8 m/s
- With no air, heavy and light objects fall together (Galileo; a hammer and feather on the Moon)
- Thrown straight up: at the top its speed is zero for an instant, but gravity still pulls
f: p = mv | momentum: conserved in collisions (a slow truck = a fast tennis ball)
## Energy
f: KE = ½mv² | kinetic energy: of movement
f: PE = mgh | gravitational potential energy: of height
f: W = Fd ;  P = {E // t} | work = force × distance · power = energy per second (watts)
- Energy is conserved: it changes form, never appears or vanishes
f: E = mc² | mass and energy: a tiny mass holds huge energy (stars, reactors)
## Units
| Quantity | Unit | Note
| Force | newton (N) | lifts ~100 g (a small apple)
| Energy | joule (J) | 1 kcal ≈ 4,184 J
| Power | watt (W) | 1 J per second
| Frequency | hertz (Hz) | cycles per second: concert A 440 Hz; mains 50/60 Hz
| Temperature | kelvin (K) | 0 K = −273.15 °C: absolute zero, the least possible motion
| Charge · current · voltage | coulomb · amp · volt | |
## Electricity
f: V = IR | Ohm's law: voltage = current × resistance
f: P = IV = I²R
- **Transformer**: changes AC voltage: up for power lines (less loss), down for homes; needs alternating current
## Waves
f: v = fλ | wave speed = frequency × wavelength
| Wave | Needs a medium? | Speed
| Light (EM wave) | no: crosses empty space | 3 × 10⁸ m/s
| Sound | yes: a vibration passed between particles | ~340 m/s in air
pic: wave | wavelength and amplitude
## Light
- **Refraction**: light bends going from air into water (a straw looks bent)
- **Reflection**: angle in = angle out
- **Photon**: a packet of light; its energy depends on frequency (colour): ⟦E = hf⟧
`,

  physics2: String.raw`
# Waves, light, heat, pressure, floating and orbits.
## Waves
f: v = fλ | 340 Hz sound in air (340 m/s): λ ≈ 1 m
| Medium | Speed of sound
| Air | ~340 m/s
| Water | ~1,500 m/s
| Steel | ~5,000 m/s
| Vacuum | none: no particles to carry it
t: Doppler effect :: waves bunch up ahead of a moving source: a siren sounds higher coming, lower going; astronomers see galaxies' light redshifted
t: Transverse wave :: vibrates across the direction of travel (light, water ripples) · longitudinal: along it (sound)
## Light and lenses
t: Total internal reflection :: light hitting glass's edge beyond the critical angle bounces back in: optical fibres carry the internet under the oceans
f: n₁ sin θ₁ = n₂ sin θ₂ | Snell's law of refraction
| Lens | Does | Used in
| Convex (converging) | brings parallel rays to a focus | magnifiers, glasses for long sight, cameras, eyes
| Concave (diverging) | spreads rays apart | glasses for short sight
f: {1 // f} = {1 // u} + {1 // v} | the thin-lens equation
## Heat
| Way | How | Needs matter?
| Conduction | particle to particle | yes (metals conduct well)
| Convection | warm fluid rises, cool sinks (sea breezes, pans, Earth's mantle) | yes
| Radiation | infrared waves | no: the Sun's heat crosses space
f: efficiency = {useful energy out // energy in} × 100% | no machine reaches 100%; old filament bulbs ~5%
f: E = mgh | lifting 1 kg by 1 m stores ~9.8 J
## Pressure and floating
f: P = {F // A} | pressure = force ÷ area: sharp knives, snowshoes
f: P = ρgh | pressure under a liquid grows with depth
t: Archimedes' principle :: the upthrust equals the weight of fluid displaced: a thing floats if it weighs less than the water it would push aside (a steel ship's hull is full of air)
f: ρ = {m // V} | density: water 1,000 kg/m³
## Orbits
- A satellite **is** falling, but moving sideways so fast it keeps missing the Earth
- Gravity at the Space Station's height is ~90% of ours; astronauts float because they and the station fall together
f: F = {GMm // r²} | Newton's law of gravitation
`,

  physics3: String.raw`
# Waves in depth, fields, resonance, and the road to modern physics.
## Wave behaviour
t: Diffraction :: waves spreading through a gap or round an edge, strongest when the gap is about a wavelength: you hear round corners (sound λ ~1 m) but can't see round them (light λ ~0.5 μm)
t: Interference :: waves adding (crest on crest) or cancelling (crest on trough): Young's double slit (1801) showed light is a wave
t: Polarisation :: light vibrating in one direction; glare from water and roads is mostly horizontally polarised, so polarising sunglasses block it
## Standing waves and resonance
f: L = n{λ // 2} → fₙ = n{v // 2L} | a string fixed at both ends: whole numbers of half-wavelengths fit
- n = 1: the fundamental; higher n: harmonics: they give each instrument its sound
t: Resonance :: pushing at the natural frequency makes the swings grow (a swing; soldiers break step on bridges; Tacoma Narrows, 1940)
## The electromagnetic spectrum
layers: Radio (km–cm): broadcasting; Microwaves (cm–mm): ovens, Wi-Fi, radar; Infrared: heat, remotes; Visible (700–400 nm): ROYGBIV; Ultraviolet: sunburn; X-rays: bones; Gamma rays (< 0.01 nm): nuclear decay | longest wavelength to shortest: all light, all at c in a vacuum
## Fields
f: F = k{q₁q₂ // r²} | Coulomb's law: inverse square, like gravity, but charges push as well as pull, and it's vastly stronger
f: F = G{m₁m₂ // r²} | Newton's gravitation
f: I = {P // 4πr²} | the inverse-square law for light: twice as far, a quarter as bright
## Heat and work
f: W = PΔV | a gas expanding at steady pressure does work (steam pushing a piston)
f: ΔU = Q − W | the first law of thermodynamics
t: Black body :: absorbs all light and glows by its temperature alone; explaining it led Planck to quanta (1900)
## Rotation
f: L = Iω | angular momentum: a spinning top resists falling; gravity's torque makes its axis precess
- Ice skaters pull their arms in and spin faster: L is conserved
## Motion through air
t: Terminal velocity :: drag balances weight, so it stops speeding up: a skydiver ~200 km/h flat; a parachute makes it safe
## Transformers
f: {V_s // V_p} = {N_s // N_p} | turns ratio: 230 V → 23 V with 1,000 primary turns needs 100 secondary
## Toward modern physics
line: 1801 Young's double slit; 1865 Maxwell: light is an electromagnetic wave; 1900 Planck's quanta; 1905 Einstein: photons and special relativity; 1913 Bohr's atom; 1925 quantum mechanics
`,
};

export default sheets;
