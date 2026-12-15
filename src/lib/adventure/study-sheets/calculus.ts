import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  calculus: String.raw`
# The maths of change: slopes (derivatives), areas (integrals) and the limits that join them.
## What a derivative is
t: Derivative :: the rate of change at an instant: the slope of the tangent line to the curve
f: f′(x) = lim_{h→0} {f(x + h) − f(x) // h} | the slope of a chord, as the chord shrinks to a tangent
f: {dy // dx} = f′(x) = ẏ | Leibniz's, Lagrange's and Newton's ways of writing it
pic: tangent | the tangent touches the curve and has its slope there
- ⟦f′ > 0⟧ rising · ⟦f′ < 0⟧ falling · ⟦f′ = 0⟧ flat (a peak, a dip or a level step)
- ⟦f″ > 0⟧ curving up, like a cup ∪ · ⟦f″ < 0⟧ curving down, like a cap ∩
- A point of inflection: where ⟦f″⟧ changes sign (the curve changes its bend)
## Derivatives to know
| f(x) | f′(x)
| c (any constant) | 0
| xⁿ | n·xⁿ⁻¹
| eˣ | eˣ
| aˣ | aˣ ln a
| ln x | 1/x
| sin x | cos x
| cos x | −sin x
| tan x | sec² x
f: (f + g)′ = f′ + g′ ;  (c·f)′ = c·f′ | sums and multiples, term by term
f: {d // dx} f(g(x)) = f′(g(x))·g′(x) | the chain rule: differentiate the outside, keep the inside, × the inside's derivative
f: {d // dx}(x² + 1)³ = 3(x² + 1)²·2x = 6x(x² + 1)² | the chain rule at work
f: {d // dx} x³ = 3x² | the power rule: bring the power down, lower it by one
> Trig derivatives need angles in radians (π rad = 180°)
> eˣ is its own derivative: that's what makes e ≈ 2.718 special
## Limits
f: lim_{x→a} f(x) = L | f(x) gets as close as you like to L as x nears a
f: lim_{x→0} {sin x // x} = 1 | because sin x ≈ x for small angles (in radians)
f: lim_{x→∞} {1 // x} = 0 ;  lim_{n→∞} (1 + 1/n)ⁿ = e
- Continuous at a: no jump or hole, ⟦lim_{x→a} f(x) = f(a)⟧
- Differentiable ⇒ continuous (but |x| is continuous with a corner at 0, no derivative there)
## Integrals
t: Antiderivative :: a function F with F′ = f, written ⟦∫ f(x) dx = F(x) + C⟧
f: ∫ xⁿ dx = {x^{n+1} // n + 1} + C   (n ≠ −1) | raise the power by one, divide by the new power
f: ∫ 2x dx = x² + C | C: the constant of integration (any constant differentiates to 0)
f: ∫ eˣ dx = eˣ + C ;  ∫ cos x dx = sin x + C ;  ∫ {1 // x} dx = ln|x| + C
t: Definite integral :: ⟦∫_a^b f(x) dx⟧, the signed area between the curve and the x-axis from a to b (area below the axis counts as negative)
f: ∫_a^b f(x) dx = F(b) − F(a) | the fundamental theorem of calculus: integrating undoes differentiating
f: ∫_0^1 x dx = {1 // 2} | the area of a triangle with base 1 and height 1
pic: area | the area under a curve: a sum of thinner and thinner strips (a Riemann sum)
## Motion
flow: position s(t) → velocity v = s′(t) → acceleration a = v′ = s″(t)
- Going back: ⟦∫ a dt⟧ gives velocity, ⟦∫ v dt⟧ gives the distance moved
- Thrown up: ⟦s = ut − ½gt²⟧, ⟦v = u − gt⟧, ⟦a = −g⟧ (g ≈ 9.8 m/s²)
## Highest and lowest points
- At a smooth peak or trough the derivative is 0: the tangent is flat
- ⟦f″ < 0⟧ there: a maximum · ⟦f″ > 0⟧: a minimum · ⟦f″ = 0⟧: look closer
- On a closed interval, check the ends too
plot: x^3 - 3x; 3x^2 - 3 [-2.5,2.5] [-5,8] | f = x³ − 3x and f′: f′ = 0 where f turns (x = ±1)
## Who and when
line: c._250_BC Archimedes finds areas by exhaustion; 1665 Newton's "fluxions"; 1675 Leibniz writes ∫ and dy/dx; 1684 Leibniz publishes first; 1734 Berkeley mocks "ghosts of departed quantities"; 1821 Cauchy makes limits rigorous
- Newton (England) and Leibniz (Germany) invented calculus independently in the late 1600s; we use Leibniz's notation
`,

  calculus2: String.raw`
# The rules for differentiating anything, the ways to integrate, and what they're for.
## Differentiation rules
f: (uv)′ = u′v + uv′ | the product rule: (x sin x)′ = sin x + x cos x
f: ({u // v})′ = {u′v − uv′ // v²} | the quotient rule: "low d-high minus high d-low, over low squared" (u′v first)
f: (f(g(x)))′ = f′(g(x))·g′(x) | the chain rule
| f | f′
| tan x | sec² x = 1/cos² x
| sec x | sec x tan x
| cot x | −csc² x
| arcsin x | 1/√{1 − x²}
| arctan x | 1/(1 + x²)
| aˣ | aˣ ln a
| logₐ x | 1/(x ln a)
> tan x climbs ever more steeply toward 90°, where its slope sec² x blows up
## Implicit differentiation
- Differentiate both sides with respect to x; y is a function of x, so each y-term picks up a factor y′
f: x² + y² = 25 ⟹ 2x + 2y·y′ = 0 ⟹ y′ = −{x // y} | the slope of the circle at the point (x, y)
f: {d // dx}(y²) = 2y·{dy // dx} ;  {d // dx}(xy) = y + x{dy // dx}
## Related rates
t: Related rates :: two quantities joined by an equation; differentiate it with respect to time t to join their rates
- A ladder of length L slides down a wall: ⟦x² + y² = L²⟧ ⟹ ⟦2x·ẋ + 2y·ẏ = 0⟧ ⟹ ⟦ẏ = −(x/y)·ẋ⟧
- A balloon: ⟦V = {4 // 3}πr³⟧ ⟹ ⟦V̇ = 4πr²·ṙ⟧
flow: draw it, name the variables → the equation linking them → d/dt of both sides → put in the numbers last
## Optimisation
flow: the quantity to make biggest/smallest → in one variable → differentiate → set = 0 → solve → check ends and f″
- A box from a square sheet of side a, cutting squares of side x from the corners: ⟦V = x(a − 2x)²⟧, ⟦V′ = 0⟧ at ⟦x = a/6⟧
- A fence round a rectangle of fixed perimeter: the square gives the most area
## L'Hôpital's rule
f: lim {f(x) // g(x)} = lim {f′(x) // g′(x)} | when the limit looks like 0/0 or ∞/∞: differentiate top and bottom separately
f: lim_{x→0} {sin x // x} = lim_{x→0} {cos x // 1} = 1
f: lim_{x→∞} {x // eˣ} = lim {1 // eˣ} = 0 | exponentials beat powers
## Integrals to know
| ∫ f dx | =
| xⁿ (n ≠ −1) | xⁿ⁺¹/(n + 1) + C
| 1/x | ln|x| + C
| eˣ | eˣ + C
| cos x | sin x + C
| sin x | −cos x + C
| sec² x | tan x + C
| 1/(1 + x²) | arctan x + C
| 1/√{1 − x²} | arcsin x + C
> ∫ 1/x is the one power the usual rule can't do (it would divide by 0): it gives a logarithm
## Techniques of integration
f: ∫ u dv = uv − ∫ v du | integration by parts: the product rule backwards
f: ∫ x eˣ dx = x eˣ − eˣ + C | take u = x, dv = eˣ dx
> Pick u by LIATE: Logs, Inverse trig, Algebraic, Trig, Exponentials
f: ∫ f(g(x))·g′(x) dx = ∫ f(u) du | substitution u = g(x): the chain rule backwards
f: ∫ 2x cos(x²) dx = sin(x²) + C
f: {1 // x(x + 1)} = {1 // x} − {1 // x + 1} | partial fractions split a fraction to integrate it
## The fundamental theorem
f: {d // dx} ∫_a^x f(t) dt = f(x) | differentiation undoes integration…
f: ∫_a^b f(x) dx = F(b) − F(a) | …so an area needs only an antiderivative
f: ∫_0^3 x² dx = [{x³ // 3}]_0^3 = {27 // 3} = 9
plot: x^2 [0,3.2] [0,10] | y = x²: the area under it from 0 to 3 is 9
## What integrals are for
f: A = ∫_a^b (f(x) − g(x)) dx | the area between two curves (f on top)
f: V = ∫_a^b π f(x)² dx | the volume of a solid of revolution (discs)
f: f̄ = {1 // b − a} ∫_a^b f(x) dx | the average value of f
- Work = ⟦∫ F dx⟧ · distance = ⟦∫ |v| dt⟧ · mass = ⟦∫ density dV⟧
`,

  calculus3: String.raw`
# Infinite series, functions of several variables, and differential equations.
## Series: does it add up?
t: Series :: an infinite sum ⟦Σ aₙ⟧; it converges if its partial sums tend to a limit, and diverges otherwise
f: 1 + r + r² + r³ + … = {1 // 1 − r}   (|r| < 1) | the geometric series
f: Σ_{n=1}^∞ {1 // n} = 1 + {1 // 2} + {1 // 3} + … = ∞ | the harmonic series: it grows like ln n, slowly but forever
f: Σ_{n=1}^∞ {1 // n²} = {π² // 6} | the Basel problem, solved by Euler (1734)
f: Σ {1 // nᵖ} converges ⟺ p > 1 | the p-series
- The ratio test: ⟦L = lim |aₙ₊₁/aₙ|⟧: L < 1 converges, L > 1 diverges, L = 1 can't tell
- The terms must shrink to 0, but that isn't enough (the harmonic series)
f: 1 − {1 // 2} + {1 // 3} − {1 // 4} + … = ln 2 | an alternating series converges if its terms fall to 0
## Taylor series
f: f(x) = Σ_{n=0}^∞ {f^{(n)}(a) // n!}(x − a)ⁿ | the Taylor series about a (Maclaurin when a = 0)
f: eˣ = 1 + x + {x² // 2!} + {x³ // 3!} + …
f: sin x = x − {x³ // 3!} + {x⁵ // 5!} − …
f: cos x = 1 − {x² // 2!} + {x⁴ // 4!} − …
f: {1 // 1 − x} = 1 + x + x² + …   (|x| < 1)
f: ln(1 + x) = x − {x² // 2} + {x³ // 3} − …
f: e^{iθ} = cos θ + i sin θ | Euler's formula, straight from the series (θ = π gives e^{iπ} + 1 = 0)
plot: sin(x); x; x - x^3/6 [-4,4] [-2,2] | sin x and its first two Taylor polynomials
## Several variables
f: {∂f // ∂x} | the partial derivative: treat the other variables as constants
f: f = x²y ⟹ {∂f // ∂x} = 2xy, {∂f // ∂y} = x²
f: ∇f = ({∂f // ∂x}, {∂f // ∂y}, {∂f // ∂z}) | the gradient points uphill, the steepest way; its length is that steepest slope
- Gradient descent steps the other way (−∇f) to find a minimum: how neural networks learn
f: ∬_R f(x, y) dA | a double integral: the volume under the surface z = f(x, y)
- ⟦∬_R 1 dA⟧ is the area of R · integrating a density over a solid gives its mass
f: ∫_{−∞}^{∞} e^{−x²} dx = √π | the Gaussian integral: why √π is in the normal distribution's formula
## Vector calculus
f: ∇·F | divergence: how much a flow spreads out from a point
f: ∇×F | curl: how much it swirls round a point
f: ∯_S F·dS = ∭_V ∇·F dV | the divergence theorem: the flow out through a closed surface = the divergence added up inside
f: ∮_C F·dr = ∬_S (∇×F)·dS | Stokes' theorem: the circulation round the edge = the curl added up over the surface
- Both grow out of the fundamental theorem of calculus; Maxwell's equations are written with them
## Differential equations
f: y′ = ky ⟹ y = Ceᵏˣ | growth in proportion to size (k > 0): populations, compound interest; decay (k < 0): radioactivity, cooling
f: y″ = −ω²y ⟹ y = A cos ωx + B sin ωx | oscillation: simple harmonic motion (a mass on a spring, a pendulum)
f: y′ = ry(1 − y/K) | logistic growth: levels off at the carrying capacity K
plot: exp(0.5x); exp(-0.5x); 4sig(x) [-4,4] [0,5] | growth, decay and logistic growth
t: Euler's method :: step along the slope: ⟦yₙ₊₁ = yₙ + h·f(xₙ, yₙ)⟧; smaller steps h are more accurate (Runge–Kutta methods do better)
## Fourier series
f: f(x) = {a₀ // 2} + Σ_{n=1}^∞ (aₙ cos nx + bₙ sin nx) | any repeating function, as a sum of sines and cosines
- Joseph Fourier, 1807, for the flow of heat; now behind MP3s, JPEGs and all signal processing
`,
};

export default sheets;
