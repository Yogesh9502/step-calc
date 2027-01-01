# StepCalc — Personal Step-by-Step Math Calculator

A free, self-contained step-by-step math calculator website built with open-source libraries (**MathLive**, **KaTeX**, **nerdamer**, **mathjs**, **Vite**) — zero paid APIs, zero server dependencies, and hosted free forever on GitHub Pages.

## Features

- **Topic Explorer**: Pre Algebra, Algebra, Pre Calculus, Calculus, Functions, Linear Algebra, Trigonometry, Statistics, and Physics.
- **Visual Template Keypad**: 10 tabs (`Basic`, `αβγ`, `ΑΒΓ`, `sin cos`, `≥ ÷ →`, `x̄ ℂ ∀`, `∑ ∫ ∏`, Matrix, `H₂O`, NumPad) with fillable placeholder boxes (`□²`, `x^□`, `√□`, `ⁿ√□`, fractions, `log_□`, `∫`, `d/dx`, `lim`, `∑`, matrices, etc.) and a **Full pad** toggle.
- **Quick Actions & See All Dropdown**: `simplify`, `solve for`, `inverse`, `tangent`, `line`, `area`, `asymptotes`, `critical points`, `derivative`, `domain`, `eigenvalues`, `eigenvectors`, `expand`, `extreme points`, `factor`, `integral`, `limit`, `quadratic formula`, `inequality`, `determinant`, and `statistics`.
- **Worked Step-by-Step Solutions**: Rendered in crisp KaTeX with rule badges, substeps, flip-sign inequality callouts, verification checks, and **Copy LaTeX / Copy Steps**.
- **Interactive SVG Graphs & Number Lines**: Plots curves, roots, vertices, tangent lines, asymptotes, shaded integral area, and inequality rays.
- **Physics Formula Templates**: Interactive substitution cards for kinematics, displacement, Newton's 2nd Law, kinetic energy, Ohm's Law, and wave speed.
- **Personal Passcode Lock & Session Privacy**: Local PBKDF2-SHA256 salted passcode gate (no data sent to any server; session history clears automatically when you lock or refresh).

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Built output in `dist/` deploys automatically to **GitHub Pages** via `.github/workflows/deploy.yml` on every push to `main`.
