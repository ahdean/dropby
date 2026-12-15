import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  architecture: String.raw`
# Columns, arches, domes and skyscrapers, and the people who built them.
## The classical orders
| Order | Capital (top) | Feel
| Doric | plain cushion | sturdy, no base (the Parthenon)
| Ionic | scrolls (volutes) | slender, elegant
| Corinthian | carved acanthus leaves | the richest
| Tuscan (Roman) | plain, smooth shaft | simplest
- **The Parthenon** (Athens, 440s–430s BC): a temple to Athena; its columns swell and lean in slightly so it looks straight
## Arches, vaults and domes
t: Keystone :: the wedge at the top that locks an arch; until it's in, a wooden frame (centring) holds it up
- **The Pantheon** (Rome, c. AD 125): the largest unreinforced concrete dome, lighter stone higher up, an open oculus
- **Florence Cathedral's dome** (Filippo Brunelleschi, 1436): two shells, herringbone brickwork, built without a full wooden frame
## Medieval styles
| Romanesque (c. 1000–1150) | Gothic (from c. 1140)
| thick walls, round arches | pointed arches, ribbed vaults
| small windows (walls carry the roof) | flying buttresses take the push, so walls thin and fill with stained glass
| Durham Cathedral | Chartres, Notre-Dame de Paris
## World landmarks
| Building | Who | When
| Taj Mahal, Agra | Shah Jahan, a tomb for Mumtaz Mahal: white marble inlaid, minarets, a garden | 1632–48
| Sagrada Família, Barcelona | Antoni Gaudí: nature's shapes, columns branching like trees | from 1882, still building
| Fallingwater, Pennsylvania | Frank Lloyd Wright: "organic architecture", terraces over a waterfall | late 1930s
| Guggenheim Bilbao | Frank Gehry: curving titanium ("the Bilbao effect") | 1997
## Modern architecture
- **Skyscrapers** came from steel frames (walls became a "curtain" hung on the frame) and Otis's safe passenger lifts
- **Louis Sullivan** (Chicago, 1896): "form follows function"
- **The Bauhaus** (Walter Gropius, 1919–33): simple, useful forms and new materials; closed by the Nazis
- **Mies van der Rohe**: "less is more": glass and steel boxes (the Seagram Building)
- **Le Corbusier**: "a house is a machine for living in" · **Adolf Loos**: "ornament and crime"
## Structures
t: Cantilever :: a beam fixed at one end only, sticking out (balconies, diving boards); the fixed end resists all the bending
t: Column and beam (post and lintel) :: the simplest frame: Stonehenge, Greek temples
`,

  architecture2: String.raw`
# Styles through history, and the world's landmark buildings.
## A timeline of styles
line: 2560_BC Egyptian pyramids; 440s_BC Greek classical: the Parthenon; 70–80 Roman: the Colosseum (~50,000 for gladiators and shows); 537 Byzantine: Hagia Sophia (cathedral, mosque, museum, mosque again); 1000 Romanesque; 1140 Gothic; 1100s Angkor Wat, Cambodia: the largest religious monument (Hindu, later Buddhist); 1400s Renaissance; 1400s Machu Picchu: Inca stones fitted without mortar; 1600s Baroque; 1750 Neoclassical (the US Capitol: order, democracy); 1890 Art Nouveau; 1920s Art Deco (the Chrysler Building: bold geometry); 1920s Modernism; 1950s Brutalism; 1970s Postmodernism; 1990s Deconstructivism
## Modern landmarks
| Building | Architect | Note
| Villa Savoye (1931) | Le Corbusier | his "five points": pilotis lifting the house, roof garden, free plan, ribbon windows, free façade
| Sydney Opera House (1973) | Jørn Utzon | sail-like shells that took years to engineer
| Barbican, London | Chamberlin, Powell and Bon | Brutalism: béton brut, raw concrete
| London Aquatics Centre | Zaha Hadid | the first woman to win the Pritzker Prize (2004)
| Burj Khalifa, Dubai (2010) | SOM (Adrian Smith) | 828 m: the tallest building
## Tallest through time
bars: Great Pyramid 146; Lincoln Cathedral 160; Eiffel Tower 300; Empire State 381; Petronas 452; Taipei 101 508; Burj Khalifa 828 | metres
## Kinds of building
t: Vernacular architecture :: local, traditional ways with local materials: igloos, adobe, thatch: each suits its climate
| Style | Marks
| Baroque | drama, curves, gilding (St Peter's square)
| Neoclassical | Greek and Roman columns, pediments
| Art Nouveau | flowing plant-like lines (Gaudí, Horta)
| Art Deco | stepped, geometric, glamorous
| Brutalism | raw concrete, bold blocks
| High-tech | structure on show (Centre Pompidou, the Lloyd's building)
`,

  architecture3: String.raw`
# How buildings stand up, ideas about cities, and building greener.
## The Roman rules
- **Vitruvius** (De architectura): good building needs **firmness, commodity and delight**: strength, usefulness, beauty
## Forces
| Structure | Works by | E.g.
| Arch, dome, vault | compression (pushing) | the Pantheon
| Cable, tent, suspension bridge | tension (pulling) | Munich's 1972 Olympic roof (a cable net)
| Beam | bending: top squeezed, bottom stretched | floors
| Truss, geodesic dome | triangles (rigid shapes) | Buckminster Fuller's domes; the Eden Project
t: Catenary arch :: Gaudí hung chains (the perfect shape for pulling) and flipped them: the perfect arch for pushing
f: y = a cosh(x/a) | the catenary
plot: cosh(x) [-2,2] [0,4] | a hanging chain's curve (flip it for an arch)
## Shaking and safety
- **Base isolation**: flexible bearings soak up earthquakes (Japan, New Zealand, California)
- Tuned mass dampers: huge swinging weights (Taipei 101)
## Ideas about design
| Idea | Who | Says
| "Less is more" | Mies van der Rohe | modernism
| "Less is a bore" | Robert Venturi | postmodernism: playful history and ornament
| The Modulor | Le Corbusier | proportions from the body and the golden ratio
| Feng shui | China | arranging spaces for the flow of qi: facing, water, land
| Biophilic design | today | plants, daylight, wood: lower stress, faster hospital recovery
## Cities
- **Jane Jacobs**, The Death and Life of Great American Cities (1961): busy streets mixing homes, shops and work; fought a motorway through Lower Manhattan
- Garden cities (Ebenezer Howard, 1898) · the 15-minute city
## Building greener
| Approach | Does
| Passive house (German standard) | insulation and airtightness: ~90% less heating energy
| Cross-laminated timber | tall timber towers (Mjøstårnet, 85 m) store carbon instead of emitting it like concrete
| Green roofs | insulation, rainwater, habitat
| Orientation and shading | sun in winter, shade in summer
`,

  linalg: String.raw`
# Vectors, matrices, determinants and eigenvalues.
## Vectors
t: Vector :: a size and a direction, written as a column of numbers (velocity, force); a plain number is a scalar
f: |v| = √{v₁² + v₂² + v₃²} | length
f: a·b = a₁b₁ + a₂b₂ = |a||b| cos θ | the dot product: (1, 2)·(3, 4) = 3 + 8 = 11; zero exactly when perpendicular
t: Linearly independent :: none is a combination of the others; in 3D at most three, and any three independent vectors make a basis
## Matrices
f: (m×n)(n×p) = (m×p) | the inner sizes must match: 2×3 times 3×4 → 2×4
f: (AB)ᵢⱼ = row i of A · column j of B
- **AB ≠ BA** in general: rotate then stretch differs from stretch then rotate
f: I = [[1, 0; 0, 1]] | the identity: leaves every vector unchanged
f: Aᵀ: rows ↔ columns | a symmetric matrix equals its transpose (real symmetric → real eigenvalues)
- A matrix's columns show where the basis vectors land
f: [[0, −1; 1, 0]] | a 90° anticlockwise turn: (1, 0) → (0, 1), (0, 1) → (−1, 0)
f: [[cos θ, −sin θ; sin θ, cos θ]] | rotation by θ
## Determinants and inverses
f: det[[a, b; c, d]] = ad − bc | [[2, 1; 1, 3]] → 6 − 1 = 5: how much areas are scaled
f: [[a, b; c, d]]^{−1} = {1 // ad − bc}[[d, −b; −c, a]]
- Invertible exactly when **det ≠ 0** (zero: space squashed flat, can't be undone)
## Solving Ax = b
flow: write the augmented matrix → subtract multiples of rows to clear below the diagonal → back substitution from the bottom up | Gaussian elimination
t: Rank :: the number of independent rows = independent columns: the dimension of the column space
## Eigenvalues
f: Av = λv | an eigenvector is only stretched, by its eigenvalue λ
f: det(A − λI) = 0 | the characteristic equation gives the λs
f: [[2, 0; 0, 5]] → λ = 2, 5 | a diagonal matrix's eigenvalues are its diagonal
- Uses: PageRank (an eigenvector of the web's link matrix), vibrations of bridges, stability
## Least squares and the SVD
f: AᵀAx̂ = Aᵀb | least squares: the best fit when Ax = b can't be met exactly (the line of best fit)
f: A = UΣVᵀ | the SVD: a rotation, a stretch along the axes, another rotation; keep the biggest stretches to compress images
`,

  linalg2: String.raw`
# Subspaces, bases, projections, and factorising matrices.
## Subspaces
t: Subspace :: contains 0 and stays closed under adding and scaling (a plane through the origin; not one missing it)
| Subspace of A (m×n) | Is | Dimension
| Column space C(A) | all Ax | r (the rank)
| Null space N(A) | all x with Ax = 0 | n − r
| Row space C(Aᵀ) | combinations of the rows | r
| Left null space N(Aᵀ) | all y with Aᵀy = 0 | m − r
f: rank + nullity = n (the number of columns) | rank–nullity: each input direction is kept or squashed to 0
- A non-zero null space means Ax = b's solutions aren't unique
## Bases and dimension
t: Basis :: independent vectors that span the space: every vector is a combination in exactly one way
- Dimension = vectors in a basis: ℝ³ is 3; the 2×2 matrices are 4 (four one-entry matrices)
## Projections
f: proj_a b = {a·b // a·a} a | the nearest point on the line through a; the remainder is perpendicular to a
f: P = A(AᵀA)^{−1}Aᵀ | projection onto the column space
## Orthogonality
f: QᵀQ = I ⟹ Q^{−1} = Qᵀ | an orthogonal matrix: perpendicular unit columns; rotations and reflections keep lengths
flow: take a vector → subtract its projections on the earlier ones → scale to length 1 → repeat | Gram–Schmidt: gives QR (A = QR)
## Factorisations
| Factorisation | Form | From
| LU | lower × upper triangular | Gaussian elimination: quick for many right-hand sides
| QR | orthogonal × upper triangular | Gram–Schmidt
| Eigen | PDP⁻¹ | eigenvectors
| SVD | UΣVᵀ | any matrix
## Determinant rules
| Change | Determinant
| Swap two rows | flips sign
| Add a multiple of one row to another | unchanged
| Multiply a row by k | × k
| Triangular matrix | product of the diagonal (so: eliminate, multiply the pivots)
f: det(AB) = det A · det B ;  det Aᵀ = det A
f: xᵢ = {det Aᵢ // det A} | Cramer's rule: elegant, slow for big systems
`,

  linalg3: String.raw`
# Eigen-decompositions, definite matrices, and how they're used.
## Diagonalising
f: A = PDP^{−1} ⟹ Aⁿ = PDⁿP^{−1} | possible when the eigenvectors make a basis: powers become easy
f: A = QΛQᵀ | the spectral theorem: a real symmetric matrix has real eigenvalues and perpendicular eigenvectors: turn, stretch, turn back
f: tr A = Σλᵢ ;  det A = Πλᵢ | trace = sum, determinant = product of eigenvalues
- When eigenvectors run short ([[1, 1; 0, 1]], a shear, has one direction): the **Jordan normal form**
t: Cayley–Hamilton :: every square matrix satisfies its own characteristic equation: put A into det(λI − A) and get 0
## Positive definite
f: xᵀAx > 0 for all x ≠ 0 ⟺ all λ > 0 | at a function's minimum, the Hessian (second derivatives) is positive definite
## Dynamics
f: x′ = Ax ⟹ x(t) = e^{At}x(0) | the matrix exponential
| Eigenvalues | Solutions
| Negative real parts | decay to 0: stable
| Positive real parts | grow: unstable
| Imaginary parts | oscillate
f: π = πP, eigenvalue 1 | a Markov chain's long-run distribution (PageRank: a random surfer)
## Data and computing
t: PCA :: principal component analysis: the directions of most variance (the top eigenvectors of the covariance matrix); keep a few to compress
f: A⁺ = VΣ⁺Uᵀ | the Moore–Penrose pseudoinverse: the least-squares answer of smallest length, for any matrix
f: κ(A) = {σ_max // σ_min} | the condition number: how much errors are magnified (the identity: 1, the best)
- **The QR algorithm** (Francis, Kublanovskaya, ~1960): the standard way to compute all eigenvalues: a top algorithm of the 20th century
`,
};

export default sheets;
