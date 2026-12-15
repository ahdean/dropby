import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  ml: String.raw`
# Training, testing, overfitting and neural networks.
## Three kinds of learning
| Kind | Learns from | E.g.
| Supervised | labelled examples (the right answers) | spam or not spam; house prices
| Unsupervised | no labels: finds structure | k-means clustering of customers
| Reinforcement | trial and error, rewards and penalties | AlphaGo playing itself
t: Feature :: an input the model uses (size, rooms, location): good features matter as much as the model
## Training and testing
flow: data → split into training / validation / test → fit on training → tune on validation → score once on test (never seen)
- Scoring on the training data is marking your own homework
t: k-fold cross-validation :: train and test k times, each holding out a different slice; average for a steadier estimate
## Overfitting
pic: overfit | a wiggly curve through every point fits training data and predicts badly
| Problem | Means | Fix
| Underfitting (high bias) | too simple to catch the pattern | a richer model, better features
| Overfitting (high variance) | memorises noise | more data, simpler model, regularisation, dropout, early stopping
plot: (x-1.5)^2/3+0.3; 2/(x+0.5) [0,4] [0,3] | test error (U-shaped) and training error (falling) as complexity grows
t: Regularisation :: penalise big weights (L2, weight decay): nudges toward simpler models
## Learning by gradient descent
f: w ← w − η∇L(w) | step downhill on the loss; η the learning rate (too big bounces, too small crawls)
pic: descent | gradient descent down an error surface
- Stochastic gradient descent: a small random batch for each step: fast on big data
t: Backpropagation :: the chain rule at scale: the error flows back layer by layer to give each weight's gradient
pic: neuralNet | layers of neurons
## Models
| Model | Idea
| Decision tree | a series of yes/no questions: easy to read
| Random forest | many trees on random slices, averaged: usually more accurate
| Convolutional neural network | filters slide over images: edges → textures → shapes → objects
| Linear / logistic regression | a weighted sum (and a sigmoid)
## Judging a classifier
| | Actually + | Actually −
| Predicted + | true positive | false positive
| Predicted − | false negative | true negative
f: recall = {TP // TP + FN} ;  precision = {TP // TP + FP} | 90 of 100 frauds found → recall 90%; of those flagged, how many real → precision
pic: confusion | the confusion matrix
- ROC curve: true positive rate against false positive rate; AUC 0.5 = guessing, 1 = perfect
`,

  ml2: String.raw`
# Classic models, losses, features, and judging results.
## Losses
f: MSE = {1 // n}Σ(y − ŷ)² | mean squared error: regression; punishes big misses hard
f: CE = −Σ y log ŷ | cross-entropy: classification with softmax; punishes confident wrong answers
f: softmax(zᵢ) = {e^{zᵢ} // Σ e^{zⱼ}} | turns scores into probabilities
## Classic models
| Model | How | Note
| k-nearest neighbours | a vote of the k closest training points | no training; slow on big data; struggles in many dimensions
| k-means | assign to the nearest centre, move centres to their points' middle, repeat | choose k first; starts matter
| Random forest (Breiman, 2001) | many trees on random samples, voting | averaging cuts variance
| Gradient boosting (XGBoost) | add small trees one by one, each fixing earlier errors | wins on spreadsheet-like data
| Support vector machine | the boundary with the widest margin; the kernel trick for curves | |
| Naive Bayes | Bayes' rule assuming independent features | fast text classifier
## Training details
- **Learning rate**: the step size: too big bounces or blows up; too small crawls
- **Dropout** (Hinton et al., 2012): switch off random neurons each step so none is leaned on
- **Feature scaling**: put features on similar ranges, so millimetres don't swamp years in k-NN or gradient descent
f: z = {x − μ // σ} | standardising a feature
## Pitfalls
t: Data leakage :: test-set (or future) information sneaks into training: great in testing, bad in use
- Imbalanced classes: 99% accuracy can mean predicting "no" every time
## Scores
f: F1 = {2·precision·recall // precision + recall} | the harmonic mean: for rare classes
| Score | Is
| Accuracy | right ÷ all
| Precision | of flagged, really positive
| Recall | of positives, found
| AUC | ranking quality, 0.5 to 1
`,

  ml3: String.raw`
# Deep learning: architectures, training tricks, and generative models.
## Activations
| Function | Formula | Note
| Sigmoid | 1/(1 + e^{−x}) | squashes to 0–1; gradients vanish at the ends
| tanh | (eˣ − e^{−x})/(eˣ + e^{−x}) | −1 to 1
| ReLU | max(0, x) | simple, fast; no vanishing for x > 0
plot: sig(x); tanh(x); relu(x) [-4,4] [-1.2,3] | sigmoid, tanh and ReLU
## Training deep networks
- **Vanishing gradients**: gradients shrink back through many layers; fixed by ReLU, careful initial weights, residual connections
- **ResNets** (2015): skip connections add a block's input to its output: 152 layers, won ImageNet
f: y = F(x) + x | a residual block
- **Adam** (2014): momentum plus per-weight step sizes: the most-used optimiser
- **Batch normalisation** (Ioffe and Szegedy, 2015): normalise each layer's inputs over a batch: steadier, faster training
## Architectures
| Network | For | Note
| CNN | images | convolution filters
| RNN / LSTM (1997) | sequences | a hidden state passed along; LSTM gates remember longer
| Transformer (2017) | sequences | attention: replaced RNNs
| Autoencoder | compression | encoder → latent → decoder
## Generative models
| Model | Idea
| GAN (Goodfellow, 2014) | a generator against a discriminator spotting its fakes: the first realistic fake faces
| VAE | learns a latent space to sample from: encoder gives a spread, decoder turns samples into data
| Diffusion (Stable Diffusion) | learns to remove noise step by step, starting from pure noise
## Reusing and acting
t: Transfer learning :: start from a model trained on one task and adapt it (photos → skin cancer from a few thousand images)
f: Q(s, a) ← Q(s, a) + α[r + γ max Q(s′, a′) − Q(s, a)] | Q-learning: how good each action is in each state (DeepMind's DQN played Atari from pixels)
line: 1958 the perceptron; 1986 backpropagation popularised; 1997 Deep Blue beats Kasparov; 1997 LSTM; 2012 AlexNet: deep learning wins ImageNet; 2014 GANs, Adam; 2015 ResNets; 2016 AlphaGo beats Lee Sedol at Go; 2017 transformers; 2020s diffusion image models
`,

  mechanics: String.raw`
# Newton's laws, energy, momentum, rotation, gravity and orbits.
## Newton's laws
| Law | Says
| 1st | no net force → constant velocity (or rest): inertia (Galileo saw it first; friction is what stops things)
| 2nd | F = ma: 10 N on 2 kg → 5 m/s²
| 3rd | forces come in equal and opposite pairs
## Motion with constant acceleration
f: v = u + at ;  s = ut + ½at² ;  v² = u² + 2as | the suvat equations
f: s = ½gt² | dropped for 2 s (g ≈ 10): ½ × 10 × 4 = 20 m, moving at 20 m/s
- **Projectiles**: sideways and vertical motion are independent: thrown sideways and dropped together land at the same time; the path is a parabola
## Circles
f: a = {v² // r} (toward the centre) | centripetal acceleration: something must supply the inward force (string, gravity, friction)
- The "centrifugal" push on a roundabout is your own inertia carrying you straight on
## Energy and work
f: W = Fd cos θ | work: force × distance along it (carrying a box level does ~no work against gravity)
f: mgh = ½mv² ⟹ v = √{2gh} | 1 kg from 5 m: 50 J → v = 10 m/s, whatever the frictionless path
## Momentum
f: p = mv ;  Σp_before = Σp_after | conserved when no outside force acts
| Collision | Momentum | Kinetic energy
| Elastic | conserved | conserved
| Inelastic | conserved | partly lost (heat, sound, bent metal)
## Rotation
f: τ = rF ;  L = Iω | torque (a long spanner), angular momentum
- A skater pulling in their arms spins faster: L conserved, I smaller (and their energy rises: they did work)
## Oscillations
f: F = −kx | Hooke's law: a spring's pull is proportional to stretch → simple harmonic motion
f: T = 2π√{L/g} | a pendulum's period: length and gravity only, not mass (1 m → ~2 s); small swings
## Gravity and orbits
f: F = {Gm₁m₂ // r²} | inverse square: double the distance, a quarter of the pull
- **Kepler's second law**: equal areas in equal times: fastest nearest the Sun (angular momentum conserved)
f: v_esc = √{2GM/R} ≈ 11.2 km/s | escape velocity from Earth (~40,000 km/h)
## Beyond Newton
f: L = T − V ;  δ∫L dt = 0 | the Lagrangian: the path makes the action stationary: same answers, often easier
`,

  mechanics2: String.raw`
# Spinning, colliding, oscillating and orbiting.
## Rotation
f: KE_rot = ½Iω² | mirrors ½mv²
| Body (mass m, radius r) | Moment of inertia I
| Hoop | mr²
| Solid disc or cylinder | ½mr²
| Solid ball | ⅖mr²
| Hollow ball | ⅔mr²
| Rod about its centre | {1 // 12}mL²
- Rolling down a slope: the **ball** beats the hoop: the hoop puts more energy into spin
f: v = √{{2gh // 1 + I/mr²}} | speed after rolling down height h
## Collisions
- Elastic head-on, equal masses, one at rest: the first stops, the second leaves at its speed (Newton's cradle)
f: J = FΔt = Δp | impulse: airbags and crumple zones stretch Δt so the force is smaller
## Work and friction
f: W_total = ΔKE | the work–energy theorem
f: F_friction ≈ μN | depends on the pressing force and materials, not contact area
t: Centre of mass :: moves as if all the mass were there with all outside forces on it: a thrown hammer's centre follows a smooth parabola
## Oscillators
f: T = 2π√{m/k} | a mass on a spring: heavier slower, stiffer faster
plot: exp(-0.2x)*cos(2x) [0,15] [-1.1,1.1] | damped oscillation: swings die down (shock absorbers are tuned to settle without bouncing)
## Orbits
f: T² ∝ a³ | Kepler's third law: Mars at 1.52 AU → 1.52^{1.5} ≈ 1.88 years
f: v = √{GM/r} | circular orbit speed
- **Geostationary**: ~36,000 km above the equator: one orbit a day, hanging over one spot (satellite dishes)
| Orbit | Height | Period
| Low Earth (ISS) | ~400 km | ~90 min
| GPS | ~20,000 km | ~12 h
| Geostationary | ~36,000 km | 24 h
| The Moon | ~384,000 km | ~27 days
`,

  mechanics3: String.raw`
# Hamilton, chaos, rotating frames, and strange spins.
## Advanced formulations
| Formulation | Uses | Key equation
| Newtonian | forces | F = ma
| Lagrangian | generalised coordinates (a pendulum needs one: its angle) | {d // dt}{∂L // ∂q̇} = {∂L // ∂q}
| Hamiltonian | positions and momenta; H = total energy | q̇ = {∂H // ∂p}, ṗ = −{∂H // ∂q}
t: Phase space :: every position and momentum; Liouville's theorem: a cloud of states keeps its volume as it flows
f: {A, B} → {1 // iħ}[Â, B̂] | Poisson brackets become commutators: Dirac's recipe for quantising
## Chaos
t: Chaos :: deterministic but tiny starting differences grow huge: unpredictable in practice (Lorenz, weather, 1963: the butterfly effect)
- **The three-body problem**: no general formula, often chaotic: Poincaré (1880s) founded chaos theory on it
## Lagrange points
- Five spots where a small body keeps pace with two big ones; L1–L3 on the line, L4–L5 60° ahead and behind
- The **James Webb Space Telescope** sits near Sun–Earth **L2**, ~1.5 million km away
## Rotating frames
f: F_Coriolis = −2m Ω × v | turns moving air right in the north: hurricanes spin anticlockwise there, clockwise in the south
- **Foucault's pendulum** (Paris, 1851): its swing plane turns, proving Earth spins (once a day at a pole)
## Strange spins
t: Tennis racket theorem :: spin about the middle axis is unstable and flips (Dzhanibekov effect); the longest and shortest axes are steady
## Beyond small angles
- A pendulum swinging out to 90° takes ~18% longer than ⟦2π√{L/g}⟧
## Gravity's bookkeeping
f: 2⟨KE⟩ = −⟨PE⟩ | the virial theorem: Zwicky (1933) applied it to the Coma cluster: the first hint of dark matter
`,
};

export default sheets;
