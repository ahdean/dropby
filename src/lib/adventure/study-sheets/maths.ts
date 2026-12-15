import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  maths: String.raw`
# Number facts, fractions, a little algebra, shapes and a first look at calculus.
## Times tables and number facts
| × | 6 | 7 | 8 | 9 | 12
| 6 | 36 | 42 | 48 | 54 | 72
| 7 | 42 | 49 | 56 | 63 | 84
| 8 | 48 | 56 | 64 | 72 | 96
| 9 | 54 | 63 | 72 | 81 | 108
> 5, 6, 7, 8: 56 = 7 × 8 · the 9s: the digits of 9 × n add up to 9 (9 × 7 = 63)
- Signs: (−)×(−) = +, so −3 × −4 = 12 · (−)×(+) = −
f: 9! = 9 × 8 × 7 × … × 1 ;  {9! // 8!} = 9 | a factorial: multiply down to 1 (0! = 1)
f: 2⁵ = 2 × 2 × 2 × 2 × 2 = 32 | the power says how many to multiply
f: log₁₀ 1000 = 3 because 10³ = 1000 | a logarithm asks: what power of the base gives this number?
## Fractions, decimals, percentages
| Fraction | Decimal | Percent
| 1/2 | 0.5 | 50%
| 1/3 | 0.333… | 33⅓%
| 1/4 | 0.25 | 25%
| 3/4 | 0.75 | 75%
| 1/5 | 0.2 | 20%
| 1/8 | 0.125 | 12.5%
| 1/10 | 0.1 | 10%
f: {1 // 2} + {1 // 3} = {3 // 6} + {2 // 6} = {5 // 6} | add fractions over a common bottom
f: 0.1 + 0.2 = {1 // 10} + {2 // 10} = {3 // 10} | (computers get 0.30000000000000004: tenths aren't exact in binary)
f: 15% of 200 = 10% (20) + 5% (10) = 30 | split a percentage into easy pieces
## Algebra
f: 3x + 5 = 20 → 3x = 15 → x = 5 | do the same to both sides: take 5, then divide by 3
f: y = mx + b | a straight line: slope m, crossing the y-axis at b (y = 2x + 3 has slope 2)
f: (a + b)² = a² + 2ab + b² ;  (a + b)(a − b) = a² − b²
## Averages
f: mean = {sum // count} | the mean of 2, 4, 6, 8 is 20/4 = 5
- Median: the middle value in order · mode: the most common value · range: biggest − smallest
## Shapes and angles
| Sides | Name
| 3 | triangle
| 4 | quadrilateral
| 5 | pentagon
| 6 | hexagon
| 8 | octagon (like an octopus)
| 10 | decagon
- A right angle = 90° (a quarter turn) · straight line 180° · full turn 360°
- Triangle angles add to 180° · quadrilateral angles to 360°
f: a² + b² = c² | Pythagoras: c is the longest side (the hypotenuse) of a right triangle
pic: rightTriangle | the 3-4-5 triangle: 9 + 16 = 25
## Areas and solids
| Shape | Area or volume
| Rectangle | length × width (6 by 4 → 24)
| Triangle | ½ × base × height
| Circle | πr² (circumference 2πr = π × diameter)
| Cube of side s | volume s³ · 6 faces, 8 corners, 12 edges
| Cylinder | πr²h
- π ≈ 3.14159: the circumference of any circle ÷ its diameter
## Primes
- A prime has exactly two factors, 1 and itself: 2, 3, 5, 7, 11, 13, **17**, 19, 23, 29, 31, 37…
- After 13 comes 17 (14 and 16 are even, 15 = 3 × 5)
## A taste of calculus
f: {d // dx} x² = 2x ;  {d // dx} xⁿ = nxⁿ⁻¹ | the derivative: bring the power down, take one off
- The derivative is a slope (a rate of change); the integral is an area
`,

  maths2: String.raw`
# Fractions, percentages, powers, roots, ratios, rounding and the kinds of number.
## Fractions of amounts
f: {3 // 4} of 48 = (48 ÷ 4) × 3 = 36 | divide by the bottom, times by the top
f: {a // b} ÷ {c // d} = {a // b} × {d // c} | dividing: flip the second and multiply
f: {6 // 8} = {3 // 4} | simplify by dividing top and bottom by a common factor
## Percentages
f: % change = {new − old // old} × 100 | £80 → £100: the rise of £20 is 25% of £80
- Back down from £100 to £80 is only a 20% fall: the starting amount differs
f: × 1.2 | a 20% increase ·  × 0.8 a 20% decrease · × 1.05ⁿ: 5% a year for n years
- Reverse: a price after 20% off is £60, so the original is ⟦60 ÷ 0.8 = 75⟧
## Powers and roots
| Rule | Example
| aᵐ × aⁿ = aᵐ⁺ⁿ | 2³ × 2² = 2⁵
| aᵐ ÷ aⁿ = aᵐ⁻ⁿ | 10⁵ ÷ 10³ = 10²
| (aᵐ)ⁿ = aᵐⁿ | (3²)³ = 3⁶
| a⁰ = 1 | 7⁰ = 1
| a⁻ⁿ = 1/aⁿ | 10⁻² = 1/100 = 0.01
| a^{1/2} = √a | 9^{1/2} = 3
f: √144 = 12 | 144 is a perfect square (a whole number squared)
| n | 1 | 4 | 9 | 16 | 25 | 36 | 49 | 64 | 81 | 100 | 121 | 144
| √n | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
## Standard form
f: 3,400,000 = 3.4 × 10⁶ | one digit before the point, times a power of ten
f: 0.00052 = 5.2 × 10⁻⁴ | small numbers get negative powers
## Factors and multiples
f: 60 = 2² × 3 × 5 | prime factorisation: every whole number > 1 has exactly one (the fundamental theorem of arithmetic)
f: HCF(24, 36) = 12 ;  LCM(24, 36) = 72 | highest common factor, lowest common multiple
f: HCF × LCM = a × b | 12 × 72 = 24 × 36 = 864
- Find them from the factor trees: 24 = 2³·3, 36 = 2²·3²: HCF takes the lower powers (2²·3), LCM the higher (2³·3²)
## Ratio and speed
f: £60 in 2 : 3 → 5 parts of £12 → £24 and £36 | add the parts, find one part, multiply
f: speed = {distance // time} | 150 km in 2.5 h → 60 km/h
- Also: density = mass ÷ volume · pressure = force ÷ area
## Rounding
- Look at the next digit: 5 or more rounds up: 2.4651 → **2.47** (2 d.p.)
- Significant figures count from the first non-zero digit: 0.04172 → 0.042 (2 s.f.)
## Kinds of number
layers: ℕ natural: 1, 2, 3…; ℤ integers: …, −2, −1, 0, 1, 2…; ℚ rational: fractions a/b, e.g. 22/7, 0.75, 0.333…; ℝ real: also the irrationals √2, π, e | each set inside the next
t: Irrational :: can't be written as a fraction of whole numbers; its decimals never end or repeat: √2, π, e (√9 = 3 is rational; 22/7 only approximates π)
f: x = 0.333… → 10x = 3.333… → 9x = 3 → x = {1 // 3} | a recurring decimal is always a fraction
`,

  maths3: String.raw`
# Sequences and series, logarithms, remainders, the famous constants, and how to prove things.
## Sequences
t: Arithmetic :: add the same amount each time: 3, 7, 11, 15… (difference d = 4)
f: aₙ = a₁ + (n − 1)d | the nth term: 3 + 4(n − 1) = 4n − 1
t: Geometric :: multiply by the same ratio r: 3, 6, 12, 24… (r = 2)
f: aₙ = a₁·rⁿ⁻¹
t: Fibonacci :: each term the sum of the two before: 1, 1, 2, 3, 5, 8, 13, 21, 34, 55…
f: φ = {1 + √5 // 2} ≈ 1.618 | the golden ratio: neighbouring Fibonacci numbers' ratio tends to it
- Square numbers 1, 4, 9, 16 · triangular numbers 1, 3, 6, 10, 15 · cubes 1, 8, 27, 64
## Series (sums)
f: 1 + 2 + … + n = {n(n + 1) // 2} | 1 to 100: 50 pairs of 101 = 5,050 (young Gauss's trick)
f: Sₙ = {n // 2}(a₁ + aₙ) | the sum of an arithmetic series
f: a + ar + ar² + … = {a // 1 − r}   (|r| < 1) | the sum to infinity of a geometric series
f: 1 + {1 // 2} + {1 // 4} + {1 // 8} + … = {1 // 1 − ½} = 2
## Logarithms
f: log_b x = y ⟺ bʸ = x | log₂ 64 = 6 since 2⁶ = 64
| Law | Equals
| log(ab) | log a + log b (logs turn × into +: slide rules)
| log(a/b) | log a − log b
| log(aⁿ) | n log a
| log_b b | 1 ; log_b 1 = 0
| log_b x | ln x / ln b (change of base)
plot: ln(x); log(x); exp(x) [0.05,4] [-3,4] | ln x, log₁₀ x and eˣ (the inverse of ln)
## Modular arithmetic
f: 17 mod 5 = 2 | 17 = 3 × 5 + 2: the remainder ("clock arithmetic")
- 14:00 + 13 hours = 3:00 (mod 24) · used in calendars, check digits (ISBN), cryptography (RSA)
f: a ≡ b (mod n) | a and b leave the same remainder on division by n
## The famous constants
f: e = lim_{n→∞} (1 + {1 // n})ⁿ ≈ 2.71828 | the base of natural logs: compound interest, growth
f: π ≈ 3.14159 ;  φ ≈ 1.61803 ;  √2 ≈ 1.41421 ;  i = √{−1}
f: e^{iπ} + 1 = 0 | Euler's identity: e, i, π, 1 and 0, from e^{iθ} = cos θ + i sin θ
## Primes
- **Euclid's theorem**: there are infinitely many primes. Suppose a last one: multiply all the primes and add 1; no prime on the list divides it, so there's another
- Unique factorisation: every whole number > 1 is a product of primes in exactly one way
## Proof
t: Direct proof :: from what's known, step by step, to the result
t: Contradiction :: assume the opposite and reach something impossible: √2 = a/b in lowest terms ⟹ a² = 2b² ⟹ a and b are both even: impossible
t: Induction :: prove it for the first case, and that each case gives the next: then it holds for all (like dominoes)
f: P(1) true, and P(k) ⟹ P(k + 1) ⟹ P(n) for all n ≥ 1
t: Counterexample :: one case where it fails disproves "for all": n² + n + 41 is prime for n = 0…39, but not n = 40
`,
};

export default sheets;
