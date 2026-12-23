# ∇ Vector Field Lab

An interactive, browser-based playground for **vector calculus**, **linear maps** and the physics that
grows out of them. Type any field, watch its gradient, divergence, curl or Laplacian in 3D, trace
streamlines, drop test bodies into the flow and see how a matrix acts on space.

Everything runs locally with **no installation, no build step and no internet**. Three.js is vendored
and the math engine is self-contained.

<p align="center">
  <a href="https://lorenzrutkevich.github.io/vector-field-lab/">
    <img src="assets/fields.gif" width="820" alt="Bodies dropped into a vector field, advected by the flow and spinning with the local vorticity">
  </a>
</p>

<p align="center">
  <b><a href="https://lorenzrutkevich.github.io/vector-field-lab/">▶ Open the live demo</a></b>
</p>

## Run it

Open the [live demo](https://lorenzrutkevich.github.io/vector-field-lab/) or grab the repo and
double-click `index.html` (or `start.bat` on Windows). It opens in your default browser and works
completely offline.

> If your browser is strict about local files, serve the folder instead: run `python -m http.server`
> here and open `http://localhost:8000`.

The count in the top bar (`✓ passed/total`) is the built-in self-test suite, run in your browser on every
load, just after the first picture is drawn. It stays quiet while everything passes and turns red if
anything fails.

## Twenty-seven labs

Three groups, switched at the top left: **Math** (Functions, Sequences, Matrix, Fields, Manifolds,
Fourier, Complex), **Physics** (Phase, Kepler, Rigid body, Chaos, Modes, Scatter, Charges, Minkowski,
Quantum, Spin, Atom, Waves) and **Optics** (Refraction, Polarization, Rays, Diffraction, Interference,
Fourier optics, Dispersion, Light quanta).

### Math

<img src="assets/functions.png" width="820" alt="Functions lab showing the surface f = sin(x)cos(y)">

- **Functions**: scalar `f(x)`, `f(x,y)`, `f(x,y,z)` and vector maps, with exact value, gradient,
  Jacobian, Hessian and Taylor polynomial from automatic differentiation. Drag the expansion point and
  watch the Taylor approximation peel away. Constraints clip the graph or trace a curve on it, with the
  **Lagrange candidates** ∇f = λ∇g marked. Dedicated sections analyse **continuity** (Lipschitz ⊂
  uniformly continuous ⊂ continuous, each verdict with its reason) and the **total derivative**
  (tangent plane, remainder test, directional probe).
- **Fields**: enter `F = (Fx, Fy, Fz)` or a scalar `f` and display ∇f, ∇·F, ∇×F, ∇² or |F|. Overlay
  streamlines, compute line integrals ∮F·dr and drop bodies that either follow the flow
  (spinning with ω = ½∇×F) or obey Newton. The **field designer** generates random fields whose
  property holds as an identity, built from a potential rather than checked numerically.
- **Matrix**: a 3×3 matrix acting on space. Deformed unit cube, basis images, eigenvectors and the
  animated flow `x(t) = exp(tA)`, plus determinant, trace, rank, eigen-decomposition, inverse and `exp(A)`.
- **Manifolds**: parametric surfaces coloured by Gaussian curvature (fundamental forms, K, H, principal
  curvatures, Gauss-Bonnet), level sets as real isosurfaces with tangent planes and curves with the
  Frenet frame, curvature and torsion.
- **Sequences**, **Fourier**, **Complex**: the ε-N game and uniform vs pointwise convergence; Fourier
  series with the Gibbs overshoot and the transform with Δx·Δk; domain colouring with a numeric
  Cauchy-Riemann check.

### Physics

<img src="assets/charges.png" width="820" alt="Charges lab: quadrupole field lines, equipotentials and the Gauss sphere">

- **Charges**: point charges with k = 1. Field arrows, field lines, equipotentials and a movable
  **Gauss sphere** whose numerically integrated flux ∮E·dA is checked live against 4π·Q_enclosed.
- **Rigid body**: build a body from primitives, let the app assemble and diagonalise the inertia tensor,
  then spin it. Torque-free Euler equations, exact SO(3) orientation, conserved L and the
  **Dzhanibekov flip** on the unstable middle axis.

<img src="assets/rigid-body.gif" width="820" alt="A T-handle tumbling about its unstable middle axis, showing the Dzhanibekov flip">

- **Minkowski**: a 1+1 spacetime diagram where a Lorentz boost is the hyperbolic rotation `Λ = exp(φK)`,
  the same exp-of-a-generator as `R = exp(θK)` in the Matrix lab. Calibration hyperbolae, lines of
  simultaneity, causal shading, worldlines, events and scenarios from time dilation to the twin paradox.

<img src="assets/minkowski.png" width="820" alt="Minkowski spacetime diagram with boosted axes, light cone and calibration hyperbolae">

- **Quantum**: the 1-D time-independent Schrödinger equation for any potential `V(x)`, solved by
  diagonalising the finite-difference Hamiltonian. Energy levels and wavefunctions, exact wave-packet
  evolution in the eigenbasis (spreading, bouncing, tunnelling) and superposition beats.

<img src="assets/quantum.png" width="820" alt="Quantum lab: Morse potential with eigenstates drawn on their energy levels">

- **Kepler**, **Phase**, **Chaos**: central-force orbits with the Laplace-Runge-Lenz vector and
  perihelion precession as soon as p ≠ 2; the phase plane with direction field, classified fixed points
  and energy contours; the double pendulum with a Poincaré section that dissolves into dust.
- **Modes**, **Waves**, **Scatter**: normal modes from the generalized eigenvalue problem
  (K − ω²M)φ = 0, including chain dispersion and band gaps; wave, heat and free Schrödinger evolution of
  the *same* initial bump, exact in time via sine modes; classical scattering with the exact deflection
  integral and dσ/dΩ from the b → θ Jacobian.
- **Spin**, **Atom**: a qubit precessing on the Bloch sphere with projective measurement and the real
  hydrogen orbitals as a probability cloud or signed |ψ|² isosurface.

### Optics

Eight labs follow R. Gross, *Physik III: Optik und Quantenphänomene* (TU München), with the script's
notation and sign conventions. All of them draw on one 2-D canvas in true wavelength colours and are
animated, draggable and explained as you go. Every view has presets that say what to look for, a live
readout and an explanation box that changes with what you are looking at.

- **Refraction**: the exact Maxwell solution for a light beam at an interface, built from plane waves
  that each carry their own Fresnel coefficients. The beam splits into a reflected and a refracted
  beam, standing-wave fringes appear where incident and reflected light overlap, R∥ vanishes at the
  **Brewster angle**, and beyond θc the transmitted beam turns into an **evanescent wave**. Metals work
  too, with a complex index. A Huygens view shows the wavelets and their envelope, and a Fermat view
  races photons along every path. The Fresnel curves (R, T, r, t, phase) follow the angle live.
- **Polarization** (3-D): the E-vector along the beam through polarisers, λ/4 and λ/2 plates,
  retarders and optical rotators, using the Jones calculus. It shows the polarisation ellipse on a
  screen, the states on the Poincaré sphere, and Malus' law (including the three-polariser paradox).
- **Rays**: thin-lens imaging with principal rays, intermediate images, the system's principal planes
  and its ABCD matrix (magnifier, projector, camera, Kepler/Galilei telescope, microscope); a spherical
  mirror with its caustic against a parabola; exact ray tracing with Sellmeier dispersion and Fresnel
  partial reflections (spherical and chromatic aberration, prism with minimum deviation, fibre and
  numerical aperture); the rainbow with the primary and secondary bows and Alexander's dark band.
- **Diffraction**: a Huygens–Fresnel ripple tank behind slits and gratings, with path-difference
  construction and phasors; Fraunhofer patterns (slit, double slit, grating, Airy) with white light,
  resolving power and photon-by-photon buildup; 2-D apertures by FFT and Babinet's principle; the
  Rayleigh and Sparrow criteria; Fresnel zones and the Poisson spot.
- **Interference**: a Michelson interferometer with rings or straight fringes and a coherence envelope
  (the interferogram is the Fourier transform of the spectrum); Fabry–Pérot with phasor sum, Airy
  function and finesse; thin films in true interference colours (soap film, oil, anti-reflection
  coating, Newton's rings); spatial coherence (van Cittert–Zernike).
- **Fourier optics**: Abbe's 4f imaging, showing object, Fourier plane and image. Filters include
  pupil (NA), dark field, Abbe–Porter slits, Zernike phase contrast and Schlieren, with coherent or
  incoherent illumination.
- **Dispersion**: phase and group velocity of wave packets for seven dispersion relations; the Lorentz
  oscillator with n(ω) and κ(ω); "why light slows down", built layer by layer from re-radiating
  charges; second-harmonic generation with phase matching and quasi-phase-matching.
- **Light quanta**: Planck's law with Wien, Rayleigh–Jeans and the perceived colour of the radiator;
  the photoelectric effect (photocell, I(U), Millikan plot); Compton scattering; three- and four-level
  laser rate equations with threshold and clamping.

## Expression syntax

- **Variables** `x`, `y`, `z` and time `t`. **Shortcuts** `r`, `rho`, `phi`, `theta`, `r2`.
  **Constants** `pi`, `tau`, `e`. Power is `^`, products may be implicit (`2x`, `3sin(x)`, `xy` = `x·y`).
- **Absolute value** with bars: `|x-y|`. **Norms** with `||a, b, …||`, switchable between Euclidean,
  1-norm, max-norm and general p-norm.
- **Comparisons** `<` `<=` `>` `>=` `==` `!=` return 1 or 0, so `x^2+y^2 < 1` plots a disk and
  `1 < x^2+y^2 < 4` an annulus. **Piecewise** via `if(cond, a, b)` and `cases(…)`, which evaluate only
  the active branch, so `if(||x,y|| != 0, x*y/||x,y||, 0)` is exactly 0 at the origin.
- **Functions**: `sin cos tan asin acos atan atan2 sinh cosh tanh exp ln log10 log2 sqrt cbrt abs sign
  floor ceil round min max mod clamp step smoothstep hypot gauss sinc`.
- Every number box (sliders, matrix cells, ranges) also accepts constant expressions like `pi/4` or `sqrt(2)`.

Examples: `-y/rho^2` · `x/r^3` · `exp(-(x^2+y^2+z^2))` · `sin(x - t)`.

## Controls and interface

| | |
|---|---|
| Mouse | drag to **orbit**, right-drag or Shift+drag to **pan**, wheel to **zoom** |
| Touch | one finger orbits, two fingers pinch-zoom and pan |
| Keys | **Space** play / pause · **R** reset the view · **[** hide or show the side panel · **?** help · **Esc** close help |

The top bar is one row: the group switch (Math / Physics / Optics), the labs of that group, and on the
right the view actions (reset, save as PNG), the language (**English / German**, help manual included)
and the theme. Without a saved choice the theme follows the system's light / dark setting. Saving
downloads the current view as a high-resolution PNG captioned with the expression.

The address names the open lab (`index.html#quantum`), so a reload stays where you were and a link
opens the lab it names.

In the side panel, click a section heading to fold it (remembered per lab), drag the panel's edge to
resize it, or hide it altogether to give the plot the whole window.

The chrome is deliberately colourless: every colour on screen is data (a colormap, an axis, a curve, a
wavelength). The renderer only redraws when something changed, so an idle or paused lab uses no GPU.

## How it's built

Plain ES5 JavaScript and [Three.js](https://threejs.org) (r128, vendored). No frameworks, no dependencies.

| Area | Files |
|---|---|
| Math core | `parser.js`, `autodiff.js`, `diffcheck.js`, `continuity.js`, `fieldmath.js`, `linalg.js`, `manifolds.js`, `fourier.js`, `seqlab.js`, `cplx.js` |
| Optics | `optics.js` (Fresnel, Jones, ABCD, Planck, FFT, Bessel, CIE colour), `ui/optview.js` (2-D canvas, charts), `i18n-optics.js` |
| Physics | `quantum.js`, `minkowski.js`, `dynamics.js`, `waves.js`, `modes.js`, `scatter.js`, `bodies.js`, `rigid.js`, `rigidshapes.js`, `emcharges.js`, `spin.js`, `atom.js`, `kepler.js`, `dpend.js` |
| Rendering | `scene.js`, `controls.js`, `colormaps.js` |
| Interface | `ui/kit.js` (helpers, state, registry), `ui/core.js` (orchestration), `ui/<lab>.js` (one per lab) |
| Content | `presets.js`, `design.js`, `i18n.js`, `tests.js` |

Every lab lives in one file under `src/ui/` and registers itself as it loads:

```js
K.lab({
  key: 'kepler', label: 'Kepler', flat: true,
  panel: buildKeplerPanel,   // build the side panel
  enter: function () { … },  // called when the tab is selected
  frame: function () { … },  // one animation step (only the active lab's runs)
  togglePlay: toggleKeplerPlay
});
```

`ui/core.js` drives all of them through that single table, so tab switching, the animation frame, panel
building and the Space key are each one loop instead of a 27-way branch. Adding a lab means adding
a file and a `<script>` tag and nothing in `core.js` changes. The Optics labs set `canvas: true` and draw
on a shared 2-D canvas (`ui/optview.js`); each one also brings its German strings (`OV.i18n`), its help
section (`OV.addHelp`) and its self-tests (`VF.extraTests`), so a lab stays one self-contained file.

The math core is covered by in-app self-tests spanning the parser, linear algebra, field operators,
automatic differentiation, line integrals, manifold geometry, Lorentz boosts, the Schrödinger
eigensolver, RK4 dynamics, Fourier analysis, every field-designer property, exact PDE mode evolution and
scattering against closed forms. They run on every load and report to the count in the top bar.

## License

[Vector Field Lab License 1.0](LICENSE), the PolyForm Noncommercial License 1.0.0 plus Share Alike and
Grant Back terms. Copyright 2026 [Lorenz Rutkevich](https://github.com/LorenzRutkevich).

In short: free for students, teachers, universities, research and personal use. If you fork it and share
your fork, it stays under this same license with source included and the original author keeps the right
to use your improvements. Commercial use needs a separate license.

Three.js (`vendor/three.min.js`) is a separate work under the MIT License and keeps its own terms.
