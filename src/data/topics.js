/**
 * Topics, examples (matching the user's reference template layout),
 * and interactive physics formula templates.
 */

export const TOPICS = [
  {
    id: 'pre-algebra',
    label: 'Pre Algebra',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><text x="2.5" y="10" font-size="7.5" fill="currentColor" stroke="none" font-family="serif">1</text><line x1="2" y1="12" x2="7.5" y2="12"/><text x="2.5" y="19.5" font-size="7.5" fill="currentColor" stroke="none" font-family="serif">2</text><text x="9.3" y="14.5" font-size="9" fill="currentColor" stroke="none">+</text><text x="16.5" y="10" font-size="7.5" fill="currentColor" stroke="none" font-family="serif">2</text><line x1="16" y1="12" x2="21.5" y2="12"/><text x="16.5" y="19.5" font-size="7.5" fill="currentColor" stroke="none" font-family="serif">3</text></svg>`,
    description: 'Fractions, roots, exponents, PEMDAS order of operations, GCD & LCM.',
    examples: [
      { label: 'Roots & Powers', latex: '\\sqrt{1764}+13^2-\\sqrt[3]{2197}', op: 'simplify' },
      { label: 'Fraction of Value', latex: '\\frac{3}{4}\\text{ of }150', op: 'simplify' },
      { label: 'Percent of Value', latex: '25\\%\\text{ of }480', op: 'simplify' },
      { label: 'Percent Increase', latex: '200\\text{ increased by }15\\%', op: 'simplify' },
      { label: 'Fractions', latex: '\\frac{1}{2}+\\frac{2}{3}', op: 'simplify' },
      { label: 'Order of Ops', latex: '3+4\\cdot(2^3-5)', op: 'simplify' },
      { label: 'Square Root', latex: '\\sqrt{72}', op: 'simplify' },
      { label: 'Mixed Fraction', latex: '\\frac{5}{6}-\\frac{3}{8}+\\frac{1}{4}', op: 'simplify' },
      { label: 'Cube Root', latex: '\\sqrt[3]{27}+2^4', op: 'simplify' },
    ],
  },
  {
    id: 'algebra',
    label: 'Algebra',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><text x="4" y="18" font-size="16" font-style="italic" fill="currentColor" stroke="none" font-family="Georgia,serif">x</text><text x="14.5" y="10" font-size="9.5" fill="currentColor" stroke="none" font-family="sans-serif" font-weight="700">2</text></svg>`,
    description: 'Equations, inequalities, factoring, expanding, lines, and polynomials.',
    examples: [
      { label: 'Roots & Powers', latex: '\\sqrt{1764}+13^2-\\sqrt[3]{2197}', op: 'simplify' },
      { label: 'Quadratic', latex: 'x^2-x-6=0', op: 'solve' },
      { label: 'Inequality', latex: '-x+3>2x+1', op: 'inequality' },
      { label: 'Line', latex: '\\text{line } (1,2),(3,1)', op: 'line' },
      { label: 'Factor', latex: 'x^2-9', op: 'factor' },
      { label: 'Expand', latex: '(x+3)(x-5)', op: 'expand' },
      { label: 'Linear Eq', latex: '3(x-2)+4=16', op: 'solve' },
      { label: 'Quadratic Formula', latex: '2x^2+5x-3=0', op: 'quadratic' },
      { label: 'Simplify Rational', latex: '\\frac{x^2-9}{x-3}', op: 'simplify' },
    ],
  },
  {
    id: 'pre-calculus',
    label: 'Pre Calculus',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="12" y1="3" x2="12" y2="21"/><path d="M4 17c3-1 5-9 8-9s5 8 8 9" stroke-width="2"/></svg>`,
    description: 'Logarithms, exponentials, rational asymptotes, domain, and inverse functions.',
    examples: [
      { label: 'Asymptotes', latex: '\\frac{2x^2+1}{x^2-4}', op: 'asymptotes' },
      { label: 'Domain', latex: '\\frac{1}{x-3}', op: 'domain' },
      { label: 'Inverse', latex: '2x+5', op: 'inverse' },
      { label: 'Logarithm', latex: '\\log_{2}(32)', op: 'simplify' },
      { label: 'Exponential Eq', latex: 'e^{x}=7', op: 'solve' },
      { label: 'Rational Domain', latex: '\\sqrt{x-4}', op: 'domain' },
    ],
  },
  {
    id: 'calculus',
    label: 'Calculus',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><text x="2.5" y="17.5" font-size="16" fill="currentColor" stroke="none" font-family="Georgia,serif">Σ</text><path d="M19 5c-2.5 0-2.5 3-3 7s-.5 7-3 7" stroke-width="2"/></svg>`,
    description: 'Derivatives, integrals, area under a curve, limits, tangents, and extrema.',
    examples: [
      { label: 'Derivative', latex: '\\frac{d}{dx}(x^3+2\\sin(x))', op: 'derivative' },
      { label: 'Definite Integral', latex: '\\int_{0}^{3} x^2\\,dx', op: 'area' },
      { label: 'Limit', latex: '\\lim_{x\\to 1}\\frac{x^2-1}{x-1}', op: 'limit' },
      { label: 'Indefinite Integral', latex: '\\int (3x^2-4x+5)\\,dx', op: 'integral' },
      { label: 'Tangent Line', latex: 'x^2+1,\\, x=2', op: 'tangent' },
      { label: 'Critical Points', latex: 'x^3-3x^2+2', op: 'critical' },
      { label: 'Extreme Points', latex: 'x^3-6x^2+9x+1', op: 'extrema' },
    ],
  },
  {
    id: 'functions',
    label: 'Functions',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><text x="3.5" y="17.5" font-size="16" font-style="italic" fill="currentColor" stroke="none" font-family="Georgia,serif">f</text><text x="11.5" y="18.5" font-size="11.5" font-style="italic" fill="currentColor" stroke="none" font-family="Georgia,serif">x</text></svg>`,
    description: 'Line equations, inverse functions, intercepts, domain, and extreme points.',
    examples: [
      { label: 'Line from 2 Points', latex: '\\text{line } (1,2),(3,1)', op: 'line' },
      { label: 'Inverse Function', latex: '\\frac{x-1}{3}', op: 'inverse' },
      { label: 'Extreme Points', latex: 'x^2-4x+3', op: 'extrema' },
      { label: 'Domain', latex: '\\frac{x+2}{x^2-9}', op: 'domain' },
      { label: 'Asymptotes', latex: '\\frac{3x+1}{x-2}', op: 'asymptotes' },
      { label: 'Tangent', latex: 'x^3-x,\\, x=1', op: 'tangent' },
    ],
  },
  {
    id: 'linear-algebra',
    label: 'Linear Algebra',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 5C4 8 4 16 6 19M18 5c2 3 2 11 0 14"/><circle cx="9.5" cy="9.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="14.5" cy="9.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="9.5" cy="14.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="14.5" cy="14.5" r="1.3" fill="currentColor" stroke="none"/></svg>`,
    description: 'Matrices, determinant, inverse, transpose, eigenvalues, and eigenvectors.',
    examples: [
      { label: 'Eigenvalues', latex: '\\begin{bmatrix}4 & 1\\\\2 & 3\\end{bmatrix}', op: 'eigenvalues' },
      { label: 'Eigenvectors', latex: '\\begin{bmatrix}2 & 1\\\\1 & 2\\end{bmatrix}', op: 'eigenvectors' },
      { label: 'Determinant 2×2', latex: '\\begin{bmatrix}3 & 2\\\\1 & 4\\end{bmatrix}', op: 'determinant' },
      { label: 'Matrix Inverse', latex: '\\begin{bmatrix}4 & 7\\\\2 & 6\\end{bmatrix}', op: 'inverse' },
      { label: 'Determinant 3×3', latex: '\\begin{bmatrix}1 & 2 & 3\\\\0 & 4 & 5\\\\1 & 0 & 6\\end{bmatrix}', op: 'determinant' },
    ],
  },
  {
    id: 'trigonometry',
    label: 'Trigonometry',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 19L19 6v13H4z"/><path d="M16 19v-3h3" stroke-width="1.3"/><path d="M8.5 19a4.5 4.5 0 0 0-1.3-3.1" stroke-width="1.2"/></svg>`,
    description: 'Exact angles, trig identities, derivatives, equations, and inverse trig.',
    examples: [
      { label: 'Exact Value', latex: '\\sin(\\frac{\\pi}{3})+\\cos(\\frac{\\pi}{6})', op: 'simplify' },
      { label: 'Degree Angle', latex: '\\tan(45^{\\circ})+\\sec(60^{\\circ})', op: 'simplify' },
      { label: 'Trig Derivative', latex: '\\frac{d}{dx}(\\sin(x)\\cos(x))', op: 'derivative' },
      { label: 'Trig Integral', latex: '\\int_{0}^{\\pi} \\sin(x)\\,dx', op: 'area' },
      { label: 'Trig Identity', latex: '\\sin^2(x)+\\cos^2(x)', op: 'simplify' },
    ],
  },
  {
    id: 'statistics',
    label: 'Statistics',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2"><circle cx="12" cy="12" r="7.5" opacity="0.28"/><path d="M12 4.5A7.5 7.5 0 1 1 5.2 15.2" stroke-linecap="butt"/></svg>`,
    description: 'Mean, median, mode, range, variance, and standard deviation with tables.',
    examples: [
      { label: 'Full Stats', latex: '4, 8, 6, 5, 3, 2, 8, 9, 2, 5', op: 'stats' },
      { label: 'Scores', latex: '72, 85, 90, 68, 95, 85, 78', op: 'stats' },
      { label: 'Dataset', latex: '10, 12, 23, 23, 16, 23, 21, 16', op: 'stats' },
      { label: 'Simple Mean', latex: '14, 18, 22, 26, 30', op: 'stats' },
    ],
  },
  {
    id: 'physics',
    label: 'Physics',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="1.8" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.8"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-60 12 12)"/></svg>`,
    description: 'Interactive physics formula templates with step-by-step substitution and units.',
    examples: [
      { label: 'Kinematics v = u + at', latex: '\\text{physics:kinematics}', op: 'physics' },
      { label: "Newton's 2nd Law", latex: '\\text{physics:newton}', op: 'physics' },
      { label: 'Kinetic Energy', latex: '\\text{physics:kinetic}', op: 'physics' },
      { label: "Ohm's Law", latex: '\\text{physics:ohm}', op: 'physics' },
      { label: 'Wave Speed', latex: '\\text{physics:wave}', op: 'physics' },
    ],
  },
];

export const PHYSICS_FORMULAS = [
  {
    id: 'kinematics',
    name: 'Final Velocity',
    formulaLatex: 'v = u + a t',
    solveLabel: 'v',
    unit: 'm/s',
    fields: [
      { key: 'u', label: 'Initial velocity u (m/s)', defaultVal: '5' },
      { key: 'a', label: 'Acceleration a (m/s²)', defaultVal: '2.5' },
      { key: 't', label: 'Time t (s)', defaultVal: '6' },
    ],
    compute: ({ u, a, t }) => {
      const at = a * t;
      const v = u + at;
      return {
        result: v,
        steps: [
          { title: 'Start with the kinematic equation', rule: 'Formula', latex: 'v = u + a \\cdot t' },
          { title: 'Substitute the given values', rule: 'Substitution', latex: `v = ${u} + (${a})(${t})` },
          { title: 'Multiply acceleration and time', rule: 'Arithmetic', latex: `v = ${u} + ${round4(at)}` },
          { title: 'Add to initial velocity', rule: 'Result', latex: `v = ${round4(v)}\\text{ m/s}` },
        ],
      };
    },
  },
  {
    id: 'displacement',
    name: 'Displacement',
    formulaLatex: 's = u t + \\frac{1}{2} a t^2',
    solveLabel: 's',
    unit: 'm',
    fields: [
      { key: 'u', label: 'Initial velocity u (m/s)', defaultVal: '4' },
      { key: 'a', label: 'Acceleration a (m/s²)', defaultVal: '2' },
      { key: 't', label: 'Time t (s)', defaultVal: '5' },
    ],
    compute: ({ u, a, t }) => {
      const p1 = u * t;
      const t2 = t * t;
      const p2 = 0.5 * a * t2;
      const s = p1 + p2;
      return {
        result: s,
        steps: [
          { title: 'Start with the displacement equation', rule: 'Formula', latex: 's = ut + \\frac{1}{2}at^2' },
          { title: 'Substitute the given values', rule: 'Substitution', latex: `s = (${u})(${t}) + \\frac{1}{2}(${a})(${t})^2` },
          { title: 'Evaluate each term', rule: 'Arithmetic', latex: `s = ${round4(p1)} + \\frac{1}{2}(${a})(${round4(t2)}) = ${round4(p1)} + ${round4(p2)}` },
          { title: 'Sum the terms', rule: 'Result', latex: `s = ${round4(s)}\\text{ m}` },
        ],
      };
    },
  },
  {
    id: 'newton',
    name: "Newton's 2nd Law",
    formulaLatex: 'F = m a',
    solveLabel: 'F',
    unit: 'N',
    fields: [
      { key: 'm', label: 'Mass m (kg)', defaultVal: '12' },
      { key: 'a', label: 'Acceleration a (m/s²)', defaultVal: '3.5' },
    ],
    compute: ({ m, a }) => {
      const F = m * a;
      return {
        result: F,
        steps: [
          { title: "Apply Newton's Second Law", rule: 'Formula', latex: 'F = m \\cdot a' },
          { title: 'Substitute mass and acceleration', rule: 'Substitution', latex: `F = (${m})(${a})` },
          { title: 'Multiply values', rule: 'Result', latex: `F = ${round4(F)}\\text{ N}` },
        ],
      };
    },
  },
  {
    id: 'kinetic',
    name: 'Kinetic Energy',
    formulaLatex: 'KE = \\frac{1}{2} m v^2',
    solveLabel: 'KE',
    unit: 'J',
    fields: [
      { key: 'm', label: 'Mass m (kg)', defaultVal: '10' },
      { key: 'v', label: 'Velocity v (m/s)', defaultVal: '6' },
    ],
    compute: ({ m, v }) => {
      const v2 = v * v;
      const ke = 0.5 * m * v2;
      return {
        result: ke,
        steps: [
          { title: 'Write the kinetic energy formula', rule: 'Formula', latex: 'KE = \\frac{1}{2}mv^2' },
          { title: 'Substitute mass and velocity', rule: 'Substitution', latex: `KE = \\frac{1}{2}(${m})(${v})^2` },
          { title: 'Square the velocity', rule: 'Exponents', latex: `KE = \\frac{1}{2}(${m})(${round4(v2)})` },
          { title: 'Multiply through', rule: 'Result', latex: `KE = ${round4(ke)}\\text{ J}` },
        ],
      };
    },
  },
  {
    id: 'ohm',
    name: "Ohm's Law",
    formulaLatex: 'V = I R',
    solveLabel: 'V',
    unit: 'V',
    fields: [
      { key: 'I', label: 'Current I (A)', defaultVal: '2.5' },
      { key: 'R', label: 'Resistance R (Ω)', defaultVal: '12' },
    ],
    compute: ({ I, R }) => {
      const V = I * R;
      return {
        result: V,
        steps: [
          { title: "Start with Ohm's Law", rule: 'Formula', latex: 'V = I \\cdot R' },
          { title: 'Substitute current and resistance', rule: 'Substitution', latex: `V = (${I})(${R})` },
          { title: 'Calculate voltage', rule: 'Result', latex: `V = ${round4(V)}\\text{ V}` },
        ],
      };
    },
  },
  {
    id: 'wave',
    name: 'Wave Speed',
    formulaLatex: 'v = f \\lambda',
    solveLabel: 'v',
    unit: 'm/s',
    fields: [
      { key: 'f', label: 'Frequency f (Hz)', defaultVal: '440' },
      { key: 'lam', label: 'Wavelength λ (m)', defaultVal: '0.78' },
    ],
    compute: ({ f, lam }) => {
      const v = f * lam;
      return {
        result: v,
        steps: [
          { title: 'Use the wave speed equation', rule: 'Formula', latex: 'v = f \\cdot \\lambda' },
          { title: 'Substitute frequency and wavelength', rule: 'Substitution', latex: `v = (${f})(${lam})` },
          { title: 'Multiply values', rule: 'Result', latex: `v = ${round4(v)}\\text{ m/s}` },
        ],
      };
    },
  },
];

function round4(n) {
  return Number.isInteger(n) ? n : Number(n.toFixed(4));
}
