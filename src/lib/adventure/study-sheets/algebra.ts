import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  algebra: String.raw`
# Expressions, equations, factoring, straight lines and functions.
## Expressions
f: 3(x + 4) = 3x + 12 | expand: multiply every term inside
f: (x + 2)² = x² + 4x + 4 | don't forget the middle term: (x + 2)(x + 2)
f: (a + b)² = a² + 2ab + b² ;  (a − b)² = a² − 2ab + b²
f: a² − b² = (a − b)(a + b) | difference of two squares: x² − 9 = (x − 3)(x + 3)
f: (2x)³ = 2³x³ = 8x³ | the 2 is cubed too
## Powers
| Rule | Example
| xᵃ·xᵇ = xᵃ⁺ᵇ | x³·x⁴ = x⁷
| xᵃ/xᵇ = xᵃ⁻ᵇ | x⁵/x² = x³
| (xᵃ)ᵇ = xᵃᵇ | (x²)³ = x⁶
| x⁰ = 1 (x ≠ 0) | since xⁿ/xⁿ = 1
| x⁻ⁿ = 1/xⁿ | 2⁻³ = 1/8
## Solving equations
flow: get the x terms on one side → undo + and − → undo × and ÷ → check by putting it back
f: 2x − 7 = 11 → 2x = 18 → x = 9
f: x² = 49 → x = 7 or x = −7 | both square to 49
f: |x| = 5 → x = 5 or x = −5 | |x| is the distance from 0
f: x + y = 10, x − y = 2 → (add) 2x = 12 → x = 6, y = 4 | simultaneous equations by elimination
## Quadratics
f: ax² + bx + c = 0 ⟹ x = {−b ± √{b² − 4ac} // 2a} | the quadratic formula
| b² − 4ac | Solutions
| > 0 | two
| = 0 | one (a repeated root)
| < 0 | none (real)
## Straight lines
f: y = mx + b | m: the slope (gradient), b: the y-intercept (where x = 0)
f: m = {y₂ − y₁ // x₂ − x₁} | rise over run: (1, 2) to (3, 8) → 6/2 = 3
- y = 4x − 3 crosses the y-axis at −3 · linear means a straight-line graph: no powers or roots of x
plot: 2x+1; -0.5x+3; 3 [-4,4] [-4,8] | y = 2x + 1, y = −½x + 3 (perpendicular), y = 3 (flat: slope 0)
## Functions
f: f(x) = 2x + 1 ⟹ f(3) = 2·3 + 1 = 7 | put the input in for x
t: Domain · range :: the inputs allowed · the outputs that come out
## Proportion
f: 5 apples cost $3 → 15 cost 3 × $3 = $9 | direct proportion: y = kx
- Inverse proportion: y = k/x (twice the workers, half the time)
`,

  algebra2: String.raw`
# Inequalities, factoring, indices, simultaneous equations and functions.
## Inequalities
f: 3x − 4 < 11 → 3x < 15 → x < 5
f: −2x > 6 → x < −3 | multiplying or dividing by a negative flips the sign
- On a number line: ○ for < or > (not included), ● for ≤ or ≥
## Factoring quadratics
f: x² + 5x + 6 = (x + 2)(x + 3) | two numbers that multiply to 6 and add to 5
f: x² − 5x = x(x − 5) = 0 → x = 0 or x = 5 | factor out x; dividing by x would lose x = 0
f: 2x² + 7x + 3 = (2x + 1)(x + 3) | when a ≠ 1: find factors of ac = 6 that add to 7 (6 and 1)
## Completing the square
f: x² + 6x + 2 = (x + 3)² − 9 + 2 = (x + 3)² − 7 | halve the x coefficient, square it, take it off
- The curve's lowest point (vertex) is then (−3, −7)
f: y = a(x − h)² + k | vertex form: vertex (h, k)
plot: x^2+6x+2 [-7,1] [-8,10] | y = x² + 6x + 2: vertex (−3, −7)
## The discriminant
f: Δ = b² − 4ac | x² + 2x + 5: 4 − 20 = −16 < 0: no real solutions (the parabola never touches the x-axis; the roots are complex)
## Fractional indices
f: a^{m/n} = (ⁿ√a)ᵐ | 8^{2/3}: the cube root of 8 is 2, and 2² = 4
f: a^{1/2} = √a ;  a^{−1} = 1/a
## Simultaneous equations
f: 2x + y = 7, x − y = 2 → (add) 3x = 9 → x = 3, y = 1 | elimination
- Substitution: make one letter the subject, put it in the other
- Graphically: the solution is where the lines cross
## Rearranging formulas
f: A = πr² → r = √{A/π} | do the same to both sides until r is alone
f: v = u + at → t = {v − u // a}
## Functions
f: f(g(x)) | composition: g first, then f: f(x) = x², g(x) = x + 1: f(g(2)) = f(3) = 9, but g(f(2)) = 5
f: f(x) = 2x + 3 → f⁻¹(x) = {x − 3 // 2} | the inverse undoes it: swap x and y, solve for y
- The graph of f⁻¹ is f's reflected in the line y = x
## Lines
f: m₁·m₂ = −1 | perpendicular lines: slopes 2 and −½
- Parallel lines have equal slopes
f: y − y₁ = m(x − x₁) | the line with slope m through (x₁, y₁)
`,

  algebra3: String.raw`
# Complex numbers, polynomials, exponentials, logs and series.
## Complex numbers
f: i² = −1 | i is a square root of −1: with it, every polynomial equation has a solution
f: z = a + bi ;  z̄ = a − bi | the conjugate
f: (2 + 3i)(2 − 3i) = 4 − 9i² = 4 + 9 = 13 | a number times its conjugate is real: a² + b²
f: |a + bi| = √{a² + b²} | the modulus: |3 + 4i| = 5 (Pythagoras on the complex plane)
f: z = r(cos θ + i sin θ) = re^{iθ} | polar form
- i, i² = −1, i³ = −i, i⁴ = 1: the powers of i go round in fours
## Polynomials
t: Remainder theorem :: dividing p(x) by (x − a) leaves p(a): x³ − 2x + 5 ÷ (x − 1) leaves 1 − 2 + 5 = 4
t: Factor theorem :: (x − a) is a factor ⟺ p(a) = 0
t: Fundamental theorem of algebra :: a degree-n polynomial has exactly n roots, counting complex ones and repeats (x³ − 1 = 0: 1 and two complex roots)
## The binomial theorem
f: (a + b)ⁿ = Σ_{k=0}^{n} {n // k}aⁿ⁻ᵏbᵏ | the coefficients are a row of Pascal's triangle
f: (a + b)³ = a³ + 3a²b + 3ab² + b³ | row 1, 3, 3, 1
layers: 1; 1 1; 1 2 1; 1 3 3 1; 1 4 6 4 1; 1 5 10 10 5 1 | Pascal's triangle: each number the sum of the two above
## Exponentials and logs
f: 2ˣ = 32 → x = 5 | or, for any number, x = {log 32 // log 2}
f: A = P(1 + r)ⁿ | compound interest: £1,000 at 10% for 2 years → 1,000 × 1.1² = £1,210
f: ln x = 0 ⟺ x = e⁰ = 1
f: log(ab) = log a + log b ;  log aⁿ = n log a
plot: 2^x; log(x)/log(2) [-3,5] [-3,6] | y = 2ˣ and its inverse y = log₂ x
## Series
f: Sₙ = {a(rⁿ − 1) // r − 1} | a geometric series: 2 + 4 + … (10 terms) = 2(2¹⁰ − 1) = 2,046
f: Sₙ = {n // 2}(2a + (n − 1)d) | an arithmetic series
## Graphs
t: Asymptote :: a line a curve approaches without touching: y = 1/x has x = 0 and y = 0 (a hyperbola)
plot: 1/x [-4,4] [-5,5] | y = 1/x
## Partial fractions
f: {1 // x(x + 1)} = {1 // x} − {1 // x + 1} | check: ((x + 1) − x)/(x(x + 1)): how many integrals get done
f: {A // x − a} + {B // x − b} | the form for distinct linear factors
`,
};

export default sheets;
