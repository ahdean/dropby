import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  geometry: String.raw`
# Angles, shapes, areas, volumes and Pythagoras.
## Angles
| Angles | Add up to
| On a straight line | 180° (a half turn)
| Round a point | 360°
| In a triangle | 180°
| In a quadrilateral | 360° (two triangles)
| In an n-sided polygon | (n − 2) × 180°
- Complementary angles add to 90°; supplementary to 180°
- Vertically opposite angles are equal; with parallel lines, alternate (Z) angles and corresponding (F) angles are equal
- Parallel lines never meet: they stay the same distance apart
pic: triangleAngles | the three angles of a triangle make a straight line
## Triangles
| Kind | Sides | Angles
| Equilateral | all 3 equal | all 60°
| Isosceles | 2 equal | 2 equal
| Scalene | none equal | none equal
| Right | — | one 90°
t: Similar :: same shape, maybe a different size: equal angles, sides in the same ratio
t: Congruent :: same shape and size
## Pythagoras
f: a² + b² = c² | in a right triangle, c the hypotenuse (opposite the right angle)
f: 3² + 4² = 9 + 16 = 25 = 5² | the 3-4-5 triangle: builders' square corners for millennia
- Other triples: 5-12-13, 8-15-17, 7-24-25
pic: rightTriangle | a right triangle
## Polygons
| Sides | Name | Interior angle if regular
| 3 | triangle | 60°
| 4 | square | 90°
| 5 | pentagon (penta = five) | 108°
| 6 | hexagon | 120° (720° ÷ 6)
| 8 | octagon | 135°
| 10 | decagon | 144°
- A square has 4 lines of symmetry (2 through sides' middles, 2 through corners); a regular n-gon has n
## Area and perimeter
| Shape | Area | Perimeter
| Rectangle | l × w | 2(l + w)
| Triangle | ½ × base × height (10, 6 → 30) | a + b + c
| Parallelogram | base × height | |
| Trapezium | ½(a + b)h | |
| Circle | πr² (r = 3 → 9π ≈ 28.3) | 2πr = πd (d = 10 → 10π)
- π = circumference ÷ diameter of any circle ≈ 3.14159
## Volume and surface
| Solid | Volume | Surface area
| Cube, side s | s³ (4 → 64) | 6s²
| Cuboid | l × w × h | 2(lw + lh + wh)
| Cylinder | πr²h | 2πr² + 2πrh
| Cone | ⅓πr²h | πr² + πrl
| Sphere | {4 // 3}πr³ | 4πr²
| Pyramid | ⅓ × base × height | |
- Archimedes: a sphere fills exactly ⅔ of the cylinder round it
`,

  geometry2: String.raw`
# Trigonometry, circle theorems, transformations and coordinates.
## Trigonometry
> SOH CAH TOA: sin = Opposite/Hypotenuse, cos = Adjacent/Hypotenuse, tan = Opposite/Adjacent
f: sin θ = {opp // hyp} ;  cos θ = {adj // hyp} ;  tan θ = {opp // adj} = {sin θ // cos θ}
| θ | 0° | 30° | 45° | 60° | 90°
| sin | 0 | ½ | √2/2 | √3/2 | 1
| cos | 1 | √3/2 | √2/2 | ½ | 0
| tan | 0 | 1/√3 | 1 | √3 | ∞
- In a 30-60-90 triangle the side opposite 30° is half the hypotenuse
f: sin²θ + cos²θ = 1
## Any triangle
f: {a // sin A} = {b // sin B} = {c // sin C} | the sine rule
f: c² = a² + b² − 2ab cos C | the cosine rule: Pythagoras when C = 90° (cos C = 0)
f: area = ½ab sin C
## Circles
f: arc = {θ // 360°} × 2πr | a 90° arc of radius 4: ¼ × 8π = 2π
f: sector = {θ // 360°} × πr² | a 60° sector of radius 6: ⅙ × 36π = 6π
- θ in radians: arc = rθ, sector = ½r²θ (π rad = 180°)
## Circle theorems
| Theorem | Says
| Thales | the angle in a semicircle (from a diameter's ends to the circle) is 90°
| Tangent–radius | a tangent meets the radius at 90°
| Centre angle | the angle at the centre is twice the angle at the edge
| Same segment | angles from the same chord on the same side are equal
| Cyclic quadrilateral | opposite angles add to 180°
| Two tangents | from one point they're equal in length
## Coordinates
f: d = √{(x₂ − x₁)² + (y₂ − y₁)²} | distance: (1, 2) to (4, 6) → √(9 + 16) = 5
f: midpoint = ({x₁ + x₂ // 2}, {y₁ + y₂ // 2}) | (2, 8) and (6, 4) → (4, 6)
f: x² + y² = r² ;  (x − a)² + (y − b)² = r² | a circle at the origin, or centred at (a, b)
## Transformations
| Move | Rule
| Reflect in the x-axis | (x, y) → (x, −y): (3, 5) → (3, −5)
| Reflect in the y-axis | (x, y) → (−x, y)
| Reflect in y = x | (x, y) → (y, x)
| Rotate 90° anticlockwise about O | (x, y) → (−y, x)
| Rotate 180° | (x, y) → (−x, −y)
| Translate by (a, b) | (x, y) → (x + a, y + b)
| Enlarge by k from O | (x, y) → (kx, ky)
f: lengths × k, areas × k², volumes × k³ | scale factor 3 → area × 9, volume × 27
`,

  geometry3: String.raw`
# Beyond Euclid: curved space, conics, solids, higher dimensions, fractals and maps.
## Euclid and after
- Euclid's **Elements** (c. 300 BC): 5 postulates; the fifth (parallel) postulate: through a point off a line, exactly one parallel
| Geometry | Parallels | Triangle angles add to | Curvature
| Euclidean (flat) | exactly one | 180° | zero
| Spherical (elliptic) | none | more than 180° | positive
| Hyperbolic | infinitely many | less than 180° | negative
- On a sphere: North Pole to two points a quarter of the way round the equator: three right angles, 270°
t: Geodesic :: the shortest path on a surface: on a globe, a great-circle arc (why long flights look curved on flat maps)
## Conic sections
| Slice of a cone | Equation | Eccentricity
| Circle | x² + y² = r² | 0
| Ellipse (planets' orbits) | {x² // a²} + {y² // b²} = 1 | between 0 and 1
| Parabola (a thrown ball) | y = ax² | 1
| Hyperbola | {x² // a²} − {y² // b²} = 1 | more than 1
- Studied by Apollonius over 2,000 years ago
## Solids
f: V − E + F = 2 | Euler's formula for convex polyhedra: a cube 8 − 12 + 6 = 2
| Platonic solid | Faces | Vertices | Edges
| Tetrahedron | 4 triangles | 4 | 6
| Cube | 6 squares | 8 | 12
| Octahedron | 8 triangles | 6 | 12
| Dodecahedron | 12 pentagons | 20 | 30
| Icosahedron | 20 triangles | 12 | 30
- Only 5 regular convex polyhedra exist (Euclid proved it)
pic: cube | a cube: 8 corners, 12 edges, 6 faces
## Vectors and dimensions
f: a × b ⊥ a, b ;  |a × b| = |a||b| sin θ | the cross product: at right angles to both; its length is the parallelogram's area (right-hand rule)
f: a · b = |a||b| cos θ | the dot product: 0 when perpendicular
| Shape | Dimension | Corners
| Segment | 1 | 2
| Square | 2 | 4
| Cube | 3 | 8
| Tesseract | 4 | 16 (doubling each time: 2ⁿ)
## Golden ratio and fractals
f: φ = {1 + √5 // 2} ≈ 1.618 ;  φ² = φ + 1 | cut a square from a golden rectangle: a smaller golden rectangle is left
t: Koch snowflake :: each step adds triangles, multiplying the edge by 4/3 forever: infinite perimeter, finite area
f: dimension = {log 4 // log 3} ≈ 1.26 | the Koch curve's fractal dimension
## π
- Archimedes: ⟦{223 // 71} < π < {22 // 7}⟧ · Lambert proved π irrational in the 1760s · Lindemann (1882): transcendental, so the circle can't be squared with ruler and compass
## Maps
- **Mercator**: keeps angles (a steady compass course is a straight line) but stretches areas toward the poles: Greenland looks as big as Africa (14× smaller)
- No flat map keeps both areas and angles (Gauss: the sphere's curvature can't be flattened)
`,
};

export default sheets;
