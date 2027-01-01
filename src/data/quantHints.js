/**
 * Comprehensive Quantitative Aptitude (Quants) Cheat Sheet & Study Hints.
 * Designed for quick reference across CAT / SSC / Banking / Placements / GATE / GRE.
 */

export const QUANT_FRACTIONS = [
  { frac: '1/1', dec: '1', pct: '100%', note: 'Whole' },
  { frac: '1/2', dec: '0.5', pct: '50%', note: 'Half' },
  { frac: '1/3', dec: '0.3333', pct: '33.33%', note: '1/3 recurring' },
  { frac: '2/3', dec: '0.6667', pct: '66.67%', note: '2 × 1/3' },
  { frac: '1/4', dec: '0.25', pct: '25%', note: 'Quarter' },
  { frac: '3/4', dec: '0.75', pct: '75%', note: '3 quarters' },
  { frac: '1/5', dec: '0.2', pct: '20%', note: 'Base fifth' },
  { frac: '2/5', dec: '0.4', pct: '40%', note: '2 × 1/5' },
  { frac: '3/5', dec: '0.6', pct: '60%', note: '3 × 1/5' },
  { frac: '4/5', dec: '0.8', pct: '80%', note: '4 × 1/5' },
  { frac: '1/6', dec: '0.1667', pct: '16.67%', note: 'Half of 1/3' },
  { frac: '5/6', dec: '0.8333', pct: '83.33%', note: '1 − 1/6' },
  { frac: '1/7', dec: '0.1429', pct: '14.28%', note: 'Cyclic 142857' },
  { frac: '2/7', dec: '0.2857', pct: '28.57%', note: '2 × 14.28%' },
  { frac: '3/7', dec: '0.4286', pct: '42.86%', note: '3 × 14.28%' },
  { frac: '4/7', dec: '0.5714', pct: '57.14%', note: '4 × 14.28%' },
  { frac: '5/7', dec: '0.7143', pct: '71.43%', note: '5 × 14.28%' },
  { frac: '6/7', dec: '0.8571', pct: '85.71%', note: '1 − 1/7' },
  { frac: '1/8', dec: '0.125', pct: '12.5%', note: 'Half of 1/4' },
  { frac: '3/8', dec: '0.375', pct: '37.5%', note: '3 × 12.5%' },
  { frac: '5/8', dec: '0.625', pct: '62.5%', note: '5 × 12.5%' },
  { frac: '7/8', dec: '0.875', pct: '87.5%', note: '1 − 1/8' },
  { frac: '1/9', dec: '0.1111', pct: '11.11%', note: 'Multiples of 11.11%' },
  { frac: '2/9', dec: '0.2222', pct: '22.22%', note: '2 × 11.11%' },
  { frac: '4/9', dec: '0.4444', pct: '44.44%', note: '4 × 11.11%' },
  { frac: '5/9', dec: '0.5556', pct: '55.56%', note: '5 × 11.11%' },
  { frac: '7/9', dec: '0.7778', pct: '77.78%', note: '7 × 11.11%' },
  { frac: '8/9', dec: '0.8889', pct: '88.89%', note: '1 − 1/9' },
  { frac: '1/10', dec: '0.1', pct: '10%', note: 'Shift decimal left' },
  { frac: '3/10', dec: '0.3', pct: '30%', note: '3 × 10%' },
  { frac: '7/10', dec: '0.7', pct: '70%', note: '7 × 10%' },
  { frac: '9/10', dec: '0.9', pct: '90%', note: '1 − 1/10' },
  { frac: '1/11', dec: '0.0909', pct: '9.09%', note: 'Multiples of 9.09%' },
  { frac: '2/11', dec: '0.1818', pct: '18.18%', note: '2 × 9.09%' },
  { frac: '3/11', dec: '0.2727', pct: '27.27%', note: '3 × 9.09%' },
  { frac: '1/12', dec: '0.0833', pct: '8.33%', note: 'Half of 1/6' },
  { frac: '5/12', dec: '0.4167', pct: '41.67%', note: '5 × 8.33%' },
  { frac: '7/12', dec: '0.5833', pct: '58.33%', note: '7 × 8.33%' },
  { frac: '11/12', dec: '0.9167', pct: '91.67%', note: '1 − 1/12' },
  { frac: '1/13', dec: '0.0769', pct: '7.69%', note: '≈ 7.7%' },
  { frac: '1/14', dec: '0.0714', pct: '7.14%', note: 'Half of 1/7' },
  { frac: '1/15', dec: '0.0667', pct: '6.67%', note: '1/3 × 1/5' },
  { frac: '1/16', dec: '0.0625', pct: '6.25%', note: 'Half of 1/8' },
  { frac: '3/16', dec: '0.1875', pct: '18.75%', note: '3 × 6.25%' },
  { frac: '1/17', dec: '0.0588', pct: '5.88%', note: '≈ 5.9%' },
  { frac: '1/18', dec: '0.0556', pct: '5.56%', note: 'Half of 1/9' },
  { frac: '1/19', dec: '0.0526', pct: '5.26%', note: '≈ 5.25%' },
  { frac: '1/20', dec: '0.05', pct: '5%', note: 'Half of 10%' },
];

export const SQUARES_1_TO_30 = Array.from({ length: 30 }, (_, i) => {
  const n = i + 1;
  return { n, sq: n * n };
});

export const CUBES_1_TO_20 = Array.from({ length: 20 }, (_, i) => {
  const n = i + 1;
  return { n, cu: n * n * n };
});

export const CUBE_UNIT_HINTS = [
  { ends: '1', root: '1' },
  { ends: '2', root: '8' },
  { ends: '3', root: '7' },
  { ends: '4', root: '4' },
  { ends: '5', root: '5' },
  { ends: '6', root: '6' },
  { ends: '7', root: '3' },
  { ends: '8', root: '2' },
  { ends: '9', root: '9' },
  { ends: '0', root: '0' },
];

export const QUANT_SECTIONS = [
  {
    id: 'percent-profit',
    title: 'Percentages & Profit / Loss',
    tag: 'High Frequency',
    items: [
      {
        title: 'Successive % Change',
        formula: '\\text{Net \\%} = a + b + \\frac{ab}{100}',
        hint: 'Use negative sign for decrease. Example: +20% then −10% ⇒ 20 − 10 − 2 = +8%.',
        tryExpr: '200 increased by 15%',
      },
      {
        title: 'Equal +x% and −x% Change',
        formula: '\\text{Net Change} = -\\frac{x^2}{100}\\%',
        hint: 'Always a net LOSS. E.g. +20% then −20% = −4% loss.',
      },
      {
        title: 'A is x% more than B ⇒ B is less than A by',
        formula: '\\frac{x}{100 + x} \\times 100\\%',
        hint: 'Shortcut: if A is 1/4 (25%) more than B, B is 1/5 (20%) less than A!',
      },
      {
        title: 'Profit % & Loss %',
        formula: 'P\\% = \\frac{SP - CP}{CP} \\times 100, \\quad L\\% = \\frac{CP - SP}{CP} \\times 100',
        hint: 'Always calculate Profit/Loss on CP (Cost Price) unless told otherwise.',
      },
      {
        title: 'Discount % & Markup',
        formula: 'SP = MP\\left(1 - \\frac{D}{100}\\right), \\quad \\frac{MP}{CP} = \\frac{100 + P\\%}{100 - D\\%}',
        hint: 'Discount is always calculated on MP (Marked Price).',
      },
      {
        title: 'Equivalent Successive Discounts',
        formula: 'D_{\\text{eff}} = d_1 + d_2 - \\frac{d_1 d_2}{100}',
        hint: '20% and 10% off ≠ 30% off. Effective discount = 20 + 10 − 2 = 28%.',
      },
      {
        title: 'A% of B = B% of A (Flip Trick!)',
        formula: 'a\\% \\text{ of } b = b\\% \\text{ of } a',
        hint: '16% of 25 is hard — flip it to 25% (1/4) of 16 = 4!',
        tryExpr: '25% of 480',
      },
    ],
  },
  {
    id: 'si-ci',
    title: 'Simple & Compound Interest',
    tag: 'Banking / SSC',
    items: [
      {
        title: 'Simple Interest (SI)',
        formula: 'SI = \\frac{P \\cdot R \\cdot T}{100}, \\quad A = P + SI',
        hint: 'Interest is same every year on the original principal P.',
      },
      {
        title: 'Compound Interest (CI)',
        formula: 'A = P\\left(1 + \\frac{R}{100}\\right)^T, \\quad CI = A - P',
        hint: 'Half-yearly: R/2, 2T. Quarterly: R/4, 4T.',
      },
      {
        title: 'CI − SI Difference (2 Years)',
        formula: 'CI_2 - SI_2 = P\\left(\\frac{R}{100}\\right)^2',
        hint: 'Huge time-saver! For P=1000, R=10%, diff = 1000 × 0.01 = 10.',
      },
      {
        title: 'CI − SI Difference (3 Years)',
        formula: 'CI_3 - SI_3 = P\\left(\\frac{R}{100}\\right)^2 \\left(3 + \\frac{R}{100}\\right)',
        hint: 'Also written as P·R²(300 + R) / 100³.',
      },
      {
        title: 'Rule of 72 (Doubling Time)',
        formula: 'T_{\\text{double}} \\approx \\frac{72}{R}',
        hint: 'At 8% CI, money roughly doubles in 72 / 8 = 9 years.',
      },
    ],
  },
  {
    id: 'ratio-mixtures',
    title: 'Ratios, Averages & Mixtures',
    tag: 'Core',
    items: [
      {
        title: 'Weighted Average',
        formula: '\\bar{x}_w = \\frac{n_1 a_1 + n_2 a_2}{n_1 + n_2}',
        hint: 'Mean always lies between the smallest and largest value.',
      },
      {
        title: 'Sum of First n Natural Numbers',
        formula: 'S_n = \\frac{n(n+1)}{2}, \\quad \\text{Avg} = \\frac{n+1}{2}',
        hint: 'Average of any arithmetic progression = (First + Last) / 2.',
      },
      {
        title: 'Rule of Alligation (Mixture Ratio)',
        formula: '\\frac{\\text{Qty}_{\\text{cheap}}}{\\text{Qty}_{\\text{dear}}} = \\frac{D - M}{M - C}',
        hint: 'Where C = cheaper price, D = dearer price, M = mean mixture price.',
      },
      {
        title: 'Repeated Replacement Formula',
        formula: 'Q_{\\text{left}} = Q_0 \\left(1 - \\frac{x}{V}\\right)^n',
        hint: 'When x litres are removed & replaced with water n times from volume V.',
      },
      {
        title: 'Partnership Profit Ratio',
        formula: '\\frac{P_1}{P_2} = \\frac{I_1 \\times T_1}{I_2 \\times T_2}',
        hint: 'Profit splits in the ratio of (Investment × Time).',
      },
    ],
  },
  {
    id: 'speed-work',
    title: 'Speed, Distance, Boats & Work',
    tag: 'Must Know',
    items: [
      {
        title: 'km/h ↔ m/s Conversion',
        formula: '1\\text{ km/h} = \\frac{5}{18}\\text{ m/s}, \\quad 1\\text{ m/s} = \\frac{18}{5}\\text{ km/h}',
        hint: 'Shortcut: 36 km/h = 10 m/s, 54 km/h = 15 m/s, 72 km/h = 20 m/s, 90 km/h = 25 m/s!',
      },
      {
        title: 'Average Speed (Equal Distance)',
        formula: 'S_{\\text{avg}} = \\frac{2ab}{a + b}',
        hint: 'Harmonic mean — NEVER just (a+b)/2 unless times are equal!',
      },
      {
        title: 'Relative Speed',
        formula: '\\text{Opposite: } S_1 + S_2, \\qquad \\text{Same dir: } |S_1 - S_2|',
        hint: 'Train passing pole: D = L_train. Train passing platform: D = L_train + L_platform.',
      },
      {
        title: 'Boats & Streams',
        formula: 'D = B + S, \\quad U = B - S, \\quad B = \\frac{D+U}{2}, \\quad S = \\frac{D-U}{2}',
        hint: 'B = boat in still water, S = stream speed, D = downstream, U = upstream.',
      },
      {
        title: 'Time & Work (Combined)',
        formula: 'T_{A+B} = \\frac{A \\cdot B}{A + B}, \\quad \\frac{1}{T} = \\frac{1}{A} + \\frac{1}{B}',
        hint: 'Prefer the LCM method: set Total Work = LCM(days) for instant integer efficiencies.',
      },
      {
        title: 'Man-Days-Hours (MDH Rule)',
        formula: '\\frac{M_1 D_1 H_1}{W_1} = \\frac{M_2 D_2 H_2}{W_2}',
        hint: 'Work W goes in the denominator; everything else in the numerator.',
      },
    ],
  },
  {
    id: 'number-system',
    title: 'Number System & Divisibility',
    tag: 'Foundations',
    items: [
      {
        title: 'Divisibility by 3 & 9',
        formula: '\\text{Sum of digits divisible by } 3 \\text{ or } 9',
        hint: 'Same rule also gives the remainder when divided by 3 or 9.',
      },
      {
        title: 'Divisibility by 4 & 8',
        formula: '4: \\text{ last 2 digits}, \\qquad 8: \\text{ last 3 digits}',
        hint: 'For 2ⁿ, check only the last n digits.',
      },
      {
        title: 'Divisibility by 11',
        formula: '|(\\text{Sum at odd places}) - (\\text{Sum at even places})| \\in \\{0, 11, 22, \\dots\\}',
        hint: 'Example: 1331 ⇒ (1+3) − (3+1) = 0 ⇒ divisible by 11.',
      },
      {
        title: 'Divisibility by 7 (Osculator Rule)',
        formula: '\\text{Rest of number} - 2 \\times (\\text{last digit})',
        hint: 'Repeat until small. Example: 343 ⇒ 34 − 2(3) = 28 (divisible by 7).',
      },
      {
        title: 'HCF & LCM Relation',
        formula: '\\text{HCF}(a,b) \\times \\text{LCM}(a,b) = a \\times b',
        hint: 'Valid for 2 numbers only. For fractions: HCF = HCF(N)/LCM(D), LCM = LCM(N)/HCF(D).',
      },
      {
        title: 'Unit Digit Cyclicity',
        formula: '0,1,5,6 \\to \\text{cycle } 1; \\; 4,9 \\to \\text{cycle } 2; \\; 2,3,7,8 \\to \\text{cycle } 4',
        hint: 'Divide exponent by cycle length; remainder 0 means use the full cycle (4 or 2).',
      },
    ],
  },
  {
    id: 'algebra-series',
    title: 'Algebra Identities & Progressions',
    tag: 'Formulas',
    items: [
      {
        title: 'Square Identities',
        formula: '(a\\pm b)^2 = a^2 \\pm 2ab + b^2, \\quad a^2 - b^2 = (a-b)(a+b)',
        hint: 'Mental calc: 98² = (100−2)² = 10000 − 400 + 4 = 9604!',
        tryExpr: '(x+3)(x-5)',
      },
      {
        title: 'Cube Identities',
        formula: 'a^3 + b^3 = (a+b)(a^2 - ab + b^2), \\quad a^3 - b^3 = (a-b)(a^2 + ab + b^2)',
        hint: 'If a + b + c = 0, then a³ + b³ + c³ = 3abc!',
      },
      {
        title: 'Quadratic Roots Shortcut',
        formula: '\\alpha + \\beta = -\\frac{b}{a}, \\quad \\alpha \\beta = \\frac{c}{a}',
        hint: 'Discriminant Δ = b² − 4ac decides real distinct (>0), equal (=0), or complex (<0).',
        tryExpr: 'x^2-x-6=0',
      },
      {
        title: 'Arithmetic Progression (AP)',
        formula: 'a_n = a + (n-1)d, \\quad S_n = \\frac{n}{2}(2a + (n-1)d)',
        hint: 'Also S_n = n × (First + Last) / 2.',
      },
      {
        title: 'Geometric Progression (GP)',
        formula: 'a_n = a r^{n-1}, \\quad S_\\infty = \\frac{a}{1-r} \\; (|r|<1)',
        hint: 'Sum of n terms = a(rⁿ − 1)/(r − 1).',
      },
      {
        title: 'Sum of Squares & Cubes',
        formula: '\\sum k^2 = \\frac{n(n+1)(2n+1)}{6}, \\quad \\sum k^3 = \\left(\\frac{n(n+1)}{2}\\right)^2',
        hint: 'Remember: sum of cubes = (sum of first n numbers)²!',
      },
    ],
  },
  {
    id: 'geometry-trig',
    title: 'Geometry, Mensuration & Trig',
    tag: 'Visual',
    items: [
      {
        title: 'Famous Pythagorean Triplets',
        formula: '(3,4,5),\\; (5,12,13),\\; (8,15,17),\\; (7,24,25),\\; (20,21,29)',
        hint: 'Multiples also work! e.g. 2×(3,4,5) = (6,8,10), 3×(3,4,5) = (9,12,15).',
      },
      {
        title: 'Triangle & Circle Areas',
        formula: 'A_{\\triangle} = \\frac{1}{2}bh, \\; A_{\\text{eq}} = \\frac{\\sqrt{3}}{4}a^2, \\; A_{\\bigcirc} = \\pi r^2',
        hint: 'Circumference = 2πr. Diagonal of square = a√2.',
      },
      {
        title: '3D Volumes',
        formula: 'V_{\\text{cyl}} = \\pi r^2 h, \\; V_{\\text{cone}} = \\frac{1}{3}\\pi r^2 h, \\; V_{\\text{sphere}} = \\frac{4}{3}\\pi r^3',
        hint: 'Cone volume is always exactly 1/3 of a cylinder with same r and h.',
      },
      {
        title: 'Trig Special Values',
        formula: '\\sin 30^\\circ = \\tfrac{1}{2}, \\; \\sin 45^\\circ = \\tfrac{1}{\\sqrt{2}}, \\; \\sin 60^\\circ = \\tfrac{\\sqrt{3}}{2}',
        hint: 'Cosine runs backwards; tan θ = sin θ / cos θ; sin²θ + cos²θ = 1.',
        tryExpr: '\\sin(\\frac{\\pi}{3})+\\cos(\\frac{\\pi}{6})',
      },
    ],
  },
  {
    id: 'pnc-prob',
    title: 'P&C and Probability',
    tag: 'Scoring',
    items: [
      {
        title: 'Permutation vs Combination',
        formula: '^nP_r = \\frac{n!}{(n-r)!}, \\quad ^nC_r = \\frac{n!}{r!(n-r)!}',
        hint: 'Order matters ⇒ Permutation (P). Selection/group only ⇒ Combination (C).',
      },
      {
        title: 'Useful Combination Shortcuts',
        formula: '^nC_r = {^nC_{n-r}}, \\quad \\sum_{r=0}^n {^nC_r} = 2^n',
        hint: 'Example: ¹⁰C₈ = ¹⁰C₂ = (10 × 9) / 2 = 45!',
      },
      {
        title: 'Complementary Probability',
        formula: 'P(\\text{at least one}) = 1 - P(\\text{none})',
        hint: 'Almost always faster than adding every single winning case!',
      },
      {
        title: 'Quick Sample Spaces',
        formula: '\\text{Coins: } 2^n, \\quad \\text{Dice: } 6^n, \\quad \\text{Cards: } 52',
        hint: '52 cards = 4 suits × 13 ranks (26 red, 26 black, 12 face cards, 4 aces).',
      },
    ],
  },
];
