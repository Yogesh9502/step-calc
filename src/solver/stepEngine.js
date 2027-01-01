/**
 * StepCalc Step-by-Step Symbolic & Numeric Math Engine.
 * Powered 100% by free open-source client-side libraries: nerdamer v2.1 + mathjs.
 * Zero paid APIs, zero server dependencies.
 */

import nerdamer from 'nerdamer';
import * as math from 'mathjs';
import {
  cleanLatex,
  latexToAscii,
  extractMatrix,
  extractDefiniteIntegral,
  extractIndefiniteIntegral,
  extractDerivative,
  extractSecondDerivative,
  extractLimit,
  extractSummation,
  extractLinePoints,
  extractInequality,
  extractNumberList,
  extractOfExpression,
  extractPercentChange,
} from '../utils/latexToExpr.js';

function numFmt(n) {
  if (!Number.isFinite(n)) return String(n);
  if (Math.abs(n) < 1e-10) return '0';
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  return Number(n.toFixed(4)).toString();
}

function toTexSafe(exprStr) {
  try {
    return nerdamer(exprStr).toTeX().replace(/\\cdot\s*/g, ' \\cdot ');
  } catch {
    try {
      return math.parse(exprStr).toTex();
    } catch {
      return exprStr;
    }
  }
}

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x || 1;
}

function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

function fracLatex(num, den) {
  if (den === 1) return `${num}`;
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  const n = num / g;
  const d = den / g;
  if (d === 1) return `${n}`;
  return n < 0 ? `-\\frac{${Math.abs(n)}}{${d}}` : `\\frac{${n}}{${d}}`;
}

function detectVariable(expr) {
  const cleaned = expr.replace(
    /\b(sin|cos|tan|cot|csc|sec|asin|acos|atan|sinh|cosh|tanh|log10|log|sqrt|cbrt|abs|exp|pi|Infinity|e)\b/g,
    ''
  );
  const m = cleaned.match(/\b([xyztnuvw])\b/) || cleaned.match(/([a-zA-Z])/);
  return m ? m[1] : 'x';
}

function parseRealFraction(expr) {
  try {
    const val = math.evaluate(expr);
    if (typeof val === 'number' && Number.isFinite(val)) {
      const f = math.fraction(val);
      return { value: val, n: Number(f.s) * Number(f.n), d: Number(f.d) };
    }
  } catch {}
  return null;
}

function approxExpr(expr) {
  try {
    const v = math.evaluate(expr);
    if (typeof v === 'number' && Number.isFinite(v)) {
      return numFmt(v);
    }
  } catch {}
  return null;
}

function extractPolyCoeffs(expr, v = 'x') {
  try {
    const expanded = nerdamer(`expand(${expr})`).text();
    const degVal = Number(nerdamer(`deg(${expanded}, ${v})`).text());
    if (!Number.isFinite(degVal) || degVal < 0 || degVal > 4) return null;
    const raw = nerdamer(`coeffs(${expanded}, ${v})`).text();
    const cleaned = raw.replace(/^\[|\]$/g, '');
    const items = cleaned.split(',').map((s) => s.trim());
    const coeffs = items.map((s) => Number(nerdamer(s).evaluate().text()));
    if (coeffs.some((c) => !Number.isFinite(c))) return null;
    return { deg: degVal, coeffs, expanded }; // [c0, c1, c2, ...]
  } catch {
    return null;
  }
}

/* ==========================================================================
   Main Entry Point
   ========================================================================== */

export function solveProblem(rawLatex, forcedOp = '') {
  const input = cleanLatex(rawLatex);
  if (!input) {
    throw new Error('Please enter a math problem or choose an example below.');
  }

  // 0. Check Quant natural-language expressions ("200 increased by 15%", "3/4 of 150", "25% of 480")
  const pctChange = extractPercentChange(input);
  if (pctChange) {
    return solvePercentChange(pctChange);
  }

  const ofParts = extractOfExpression(input);
  if (ofParts) {
    return solveOfExpression(ofParts, input);
  }

  // 0b. Bare fraction / decimal / percentage -> show all 3 equivalents when simplifying
  if ((!forcedOp || forcedOp === 'simplify') && /^(\d*\.?\d+\s*\\?%|\d+\.\d+)$/.test(input)) {
    return solveSingleEquivalent(input);
  }

  // 1. Check Matrix Operations
  const matrix = extractMatrix(input);
  if (matrix) {
    const matOp = forcedOp || 'determinant';
    if (matOp === 'eigenvalues' || matOp === 'eigenvectors') {
      return solveEigen(matrix, matOp === 'eigenvectors');
    }
    if (matOp === 'inverse') {
      return solveMatrixInverse(matrix);
    }
    return solveMatrixDeterminant(matrix);
  }

  // 2. Check Statistics list
  const numList = extractNumberList(input);
  if (numList && (forcedOp === 'stats' || !forcedOp)) {
    return solveStatistics(numList);
  }

  // 3. Check Line through 2 points
  const linePts = extractLinePoints(input);
  if (linePts || forcedOp === 'line') {
    if (!linePts) {
      throw new Error('For line equations, enter two points like: (1, 2), (3, 1)');
    }
    return solveLineFromPoints(linePts);
  }

  // 4. Check Calculus Templates inside input
  const defInt = extractDefiniteIntegral(input);
  if (defInt) {
    return solveDefiniteIntegral(defInt.integrand, defInt.variable, defInt.lower, defInt.upper);
  }

  const indefInt = extractIndefiniteIntegral(input);
  if (indefInt) {
    return solveIndefiniteIntegral(indefInt.integrand, indefInt.variable);
  }

  const secondDeriv = extractSecondDerivative(input);
  if (secondDeriv) {
    return solveDerivative(secondDeriv.expr, secondDeriv.variable, 2);
  }

  const deriv = extractDerivative(input);
  if (deriv) {
    return solveDerivative(deriv.expr, deriv.variable, 1);
  }

  const lim = extractLimit(input);
  if (lim) {
    return solveLimit(lim.expr, lim.variable, lim.point, lim.pointLatex);
  }

  const sum = extractSummation(input);
  if (sum) {
    return solveSummation(sum.expr, sum.variable, sum.lower, sum.upper);
  }

  // 5. Check Inequality
  const ineq = extractInequality(input);
  if (ineq) {
    return solveInequality(ineq.lhs, ineq.op, ineq.rhs);
  }

  // 6. Handle explicit comma-separated "expr, x=a" for tangent / limit / area
  if (forcedOp === 'tangent') {
    return solveTangent(input);
  }

  if (forcedOp === 'area') {
    return solveAreaShortcut(input);
  }

  if (forcedOp === 'limit') {
    return solveLimitShortcut(input);
  }

  // 7. Standard equation vs expression
  const ascii = latexToAscii(input);
  const v = detectVariable(ascii);

  if (ascii.includes('=') && forcedOp !== 'inverse' && forcedOp !== 'tangent') {
    const [rawLhs, rawRhs] = ascii.split('=');
    const lhs = rawLhs.trim();
    const rhs = rawRhs.trim();
    if (/^[fgyh](\(x\))?$/i.test(lhs) && rhs && forcedOp !== 'solve' && forcedOp !== 'quadratic') {
      if (forcedOp === 'derivative') return solveDerivative(rhs, v, 1);
      if (forcedOp === 'integral') return solveIndefiniteIntegral(rhs, v);
      if (forcedOp === 'domain') return solveDomain(rhs, v);
      if (forcedOp === 'asymptotes') return solveAsymptotes(rhs, v);
      if (forcedOp === 'critical' || forcedOp === 'extrema') return solveCriticalPoints(rhs, v, forcedOp === 'extrema');
      if (forcedOp === 'factor') return solveFactor(rhs, v);
      if (forcedOp === 'expand') return solveExpand(rhs);
      if (forcedOp === 'simplify') return solveSimplify(rhs);
    }
    return solveEquation(lhs, rhs, v, forcedOp === 'quadratic');
  }

  // 8. Forced Operations on expression
  switch (forcedOp) {
    case 'factor':
      return solveFactor(ascii, v);
    case 'expand':
      return solveExpand(ascii);
    case 'derivative':
      return solveDerivative(ascii, v, 1);
    case 'integral':
      return solveIndefiniteIntegral(ascii, v);
    case 'inverse':
      return solveInverseFunction(ascii, v);
    case 'domain':
      return solveDomain(ascii, v);
    case 'asymptotes':
      return solveAsymptotes(ascii, v);
    case 'critical':
      return solveCriticalPoints(ascii, v, false);
    case 'extrema':
      return solveCriticalPoints(ascii, v, true);
    case 'quadratic':
      return solveEquation(ascii, '0', v, true);
    case 'solve':
      return solveEquation(ascii, '0', v, false);
    case 'simplify':
      if (!/[a-zA-Z]/.test(ascii.replace(/\b(pi|e|sin|cos|tan|cot|csc|sec|log|log10|sqrt|cbrt|abs|exp|asin|acos|atan)\b/g, ''))) {
        return solveArithmetic(input, ascii);
      }
      return solveSimplify(ascii);
    default:
      // Auto-detect best action: if expression contains variable, simplify; else evaluate arithmetic
      if (/[a-zA-Z]/.test(ascii.replace(/\b(pi|e|sin|cos|tan|cot|csc|sec|log|log10|sqrt|cbrt|abs|exp|asin|acos|atan)\b/g, ''))) {
        return solveSimplify(ascii);
      }
      return solveArithmetic(input, ascii);
  }
}

/* ==========================================================================
   Arithmetic & Fraction Step-by-Step
   ========================================================================== */

function primeFactorize(n) {
  let num = Math.abs(Math.round(n));
  const map = new Map();
  let d = 2;
  while (d * d <= num) {
    while (num % d === 0) {
      map.set(d, (map.get(d) || 0) + 1);
      num /= d;
    }
    d = d === 2 ? 3 : d + 2;
  }
  if (num > 1) map.set(num, (map.get(num) || 0) + 1);
  return [...map.entries()]; // [[prime, exp], ...]
}

function formatPrimeFactorsLatex(factors) {
  return factors.map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`)).join(' \\cdot ');
}

function splitTopLevelLatexTerms(raw) {
  const s = cleanLatex(raw);
  const terms = [];
  let depthBrace = 0;
  let depthBracket = 0;
  let depthParen = 0;
  let start = 0;
  let currentSign = '+';

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '{') depthBrace++;
    else if (ch === '}') depthBrace = Math.max(0, depthBrace - 1);
    else if (ch === '[') depthBracket++;
    else if (ch === ']') depthBracket = Math.max(0, depthBracket - 1);
    else if (ch === '(') depthParen++;
    else if (ch === ')') depthParen = Math.max(0, depthParen - 1);
    else if ((ch === '+' || ch === '-') && depthBrace === 0 && depthBracket === 0 && depthParen === 0) {
      const piece = s.slice(start, i).trim();
      if (piece) {
        terms.push({ sign: currentSign, latex: piece });
      }
      currentSign = ch;
      start = i + 1;
    }
  }
  const tail = s.slice(start).trim();
  if (tail) terms.push({ sign: currentSign, latex: tail });
  return terms;
}

function explainNumericTerm(termLatex) {
  const clean = termLatex.trim();

  // Square root: \sqrt{n}
  const sqM = clean.match(/^\\sqrt\{(\d+)\}$/);
  if (sqM) {
    const n = Number(sqM[1]);
    if (n >= 0 && n <= 1e9) {
      const factors = primeFactorize(n);
      let out = 1;
      let rem = 1;
      const outParts = [];
      const remParts = [];
      for (const [p, e] of factors) {
        const pairs = Math.floor(e / 2);
        const left = e % 2;
        if (pairs > 0) {
          out *= Math.pow(p, pairs);
          outParts.push(pairs === 1 ? `${p}` : `${p}^{${pairs}}`);
        }
        if (left > 0) {
          rem *= p;
          remParts.push(`${p}`);
        }
      }
      const valLatex = rem === 1 ? `${out}` : out === 1 ? `\\sqrt{${rem}}` : `${out}\\sqrt{${rem}}`;
      const numVal = Math.sqrt(n);
      const substeps = [];
      if (n > 1 && factors.length > 0) {
        substeps.push({
          text: `Prime factorize ${n}`,
          latex: `${n} = ${formatPrimeFactorsLatex(factors)}`,
        });
        substeps.push({
          text: 'Apply the square root rule: pull out each pair of prime factors',
          latex:
            rem === 1
              ? `\\sqrt{${n}} = \\sqrt{${formatPrimeFactorsLatex(factors)}}${outParts.length > 1 ? ` = ${outParts.join(' \\cdot ')}` : ''} = ${out}`
              : `\\sqrt{${n}} = \\sqrt{${formatPrimeFactorsLatex(factors)}} = ${out}\\sqrt{${rem}}`,
        });
      } else {
        substeps.push({
          text: 'Direct evaluation',
          latex: `\\sqrt{${n}} = ${valLatex}`,
        });
      }
      return {
        headerLatex: `\\sqrt{${n}} = ${valLatex}`,
        valueLatex: valLatex,
        numericValue: numVal,
        isExactInt: rem === 1,
        rule: 'Square Root',
        substeps,
      };
    }
  }

  // Nth root: \sqrt[k]{n}
  const nthM = clean.match(/^\\sqrt\[(\d+)\]\{(\d+)\}$/);
  if (nthM) {
    const k = Number(nthM[1]);
    const n = Number(nthM[2]);
    if (k >= 2 && n >= 0 && n <= 1e9) {
      const factors = primeFactorize(n);
      let out = 1;
      let rem = 1;
      const outParts = [];
      for (const [p, e] of factors) {
        const groups = Math.floor(e / k);
        const left = e % k;
        if (groups > 0) {
          out *= Math.pow(p, groups);
          outParts.push(groups === 1 ? `${p}` : `${p}^{${groups}}`);
        }
        if (left > 0) {
          rem *= Math.pow(p, left);
        }
      }
      const valLatex = rem === 1 ? `${out}` : out === 1 ? `\\sqrt[${k}]{${rem}}` : `${out}\\sqrt[${k}]{${rem}}`;
      const numVal = Math.pow(n, 1 / k);
      const rootName = k === 3 ? 'Cube Root' : `${k}th Root`;
      const substeps = [
        {
          text: `Prime factorize ${n}`,
          latex: `${n} = ${formatPrimeFactorsLatex(factors)}`,
        },
        {
          text: `Group prime factors in sets of ${k} and bring them outside the radical`,
          latex:
            rem === 1
              ? `\\sqrt[${k}]{${n}} = \\sqrt[${k}]{${formatPrimeFactorsLatex(factors)}}${outParts.length > 1 ? ` = ${outParts.join(' \\cdot ')}` : ''} = ${out}`
              : `\\sqrt[${k}]{${n}} = ${out}\\sqrt[${k}]{${rem}}`,
        },
      ];
      return {
        headerLatex: `\\sqrt[${k}]{${n}} = ${valLatex}`,
        valueLatex: valLatex,
        numericValue: numVal,
        isExactInt: rem === 1,
        rule: rootName,
        substeps,
      };
    }
  }

  // Integer power: a^b or a^{b}
  const powM = clean.match(/^(\d+)\^\{?(\d+)\}?$/);
  if (powM) {
    const base = Number(powM[1]);
    const exp = Number(powM[2]);
    const val = Math.pow(base, exp);
    if (Number.isFinite(val) && exp >= 0 && exp <= 12) {
      const multStr =
        exp === 0 ? '1' : exp <= 6 ? Array(exp).fill(String(base)).join(' \\times ') : `${base}^{${exp}}`;
      return {
        headerLatex: `${base}^{${exp}} = ${numFmt(val)}`,
        valueLatex: numFmt(val),
        numericValue: val,
        isExactInt: Number.isInteger(val),
        rule: 'Exponent',
        substeps: [
          {
            text: `Multiply ${base} by itself ${exp} ${exp === 1 ? 'time' : 'times'}`,
            latex: `${base}^{${exp}} = ${multStr} = ${numFmt(val)}`,
          },
        ],
      };
    }
  }

  // Logarithm with numeric base: \log_{b}(n)
  const logM = clean.match(/^\\log_\{?(\d+)\}?\s*\((\d+)\)$/);
  if (logM) {
    const b = Number(logM[1]);
    const x = Number(logM[2]);
    const val = Math.log(x) / Math.log(b);
    const cleanVal = Math.abs(val - Math.round(val)) < 1e-9 ? Math.round(val) : Number(val.toFixed(4));
    return {
      headerLatex: `\\log_{${b}}(${x}) = ${cleanVal}`,
      valueLatex: `${cleanVal}`,
      numericValue: val,
      isExactInt: Number.isInteger(cleanVal),
      rule: 'Logarithm',
      substeps: [
        {
          text: `Find the power k such that ${b}^k = ${x}`,
          latex: `${b}^{${cleanVal}} = ${x} \\implies \\log_{${b}}(${x}) = ${cleanVal}`,
        },
      ],
    };
  }

  // Simple reducible fraction: \frac{a}{b}
  const frM = clean.match(/^\\frac\{(\d+)\}\{(\d+)\}$/);
  if (frM) {
    const a = Number(frM[1]);
    const b = Number(frM[2]);
    const g = gcd(a, b);
    const valLatex = fracLatex(a, b);
    if (g > 1) {
      return {
        headerLatex: `\\frac{${a}}{${b}} = ${valLatex}`,
        valueLatex: valLatex,
        numericValue: a / b,
        isExactInt: b / g === 1,
        rule: 'Simplify Fraction',
        substeps: [
          {
            text: `Divide numerator and denominator by GCD(${a}, ${b}) = ${g}`,
            latex: `\\frac{${a} \\div ${g}}{${b} \\div ${g}} = ${valLatex}`,
          },
        ],
      };
    }
    return {
      headerLatex: `${valLatex}`,
      valueLatex: valLatex,
      numericValue: a / b,
      isExactInt: b === 1,
      rule: 'Fraction',
      substeps: null,
    };
  }

  // Plain integer/decimal constant
  const numOnly = Number(clean);
  if (Number.isFinite(numOnly) && /^\d+(\.\d+)?$/.test(clean)) {
    return {
      headerLatex: clean,
      valueLatex: clean,
      numericValue: numOnly,
      isExactInt: Number.isInteger(numOnly),
      rule: 'Constant',
      substeps: null,
    };
  }

  // Generic numeric sub-expression fallback
  try {
    const subAscii = latexToAscii(clean);
    const sym = nerdamer(subAscii).evaluate();
    const valTex = sym.toTeX();
    const valNum = Number(math.evaluate(subAscii));
    return {
      headerLatex: `${clean} = ${valTex}`,
      valueLatex: valTex,
      numericValue: Number.isFinite(valNum) ? valNum : NaN,
      isExactInt: Number.isInteger(valNum),
      rule: 'Evaluate Term',
      substeps: [
        {
          text: 'Evaluate this sub-expression',
          latex: `${clean} = ${valTex}`,
        },
      ],
    };
  } catch {
    return null;
  }
}

function solveArithmetic(rawLatex, ascii) {
  const cleanedRaw = cleanLatex(rawLatex);
  const steps = [];
  const flow = [];

  // 1. Simple 2-fraction add/sub: \frac{a}{b} \pm \frac{c}{d}
  const fracMatch = cleanedRaw.match(
    /^(-?)\\frac\{(\d+)\}\{(\d+)\}\s*([+\-])\s*\\frac\{(\d+)\}\{(\d+)\}$/
  );
  if (fracMatch) {
    const s1 = fracMatch[1] === '-' ? -1 : 1;
    const a = s1 * Number(fracMatch[2]);
    const b = Number(fracMatch[3]);
    const op = fracMatch[4];
    const c = Number(fracMatch[5]);
    const d = Number(fracMatch[6]);
    const L = lcm(b, d);
    const m1 = L / b;
    const m2 = L / d;
    const n1 = a * m1;
    const n2 = c * m2;
    const num = op === '+' ? n1 + n2 : n1 - n2;
    const g = gcd(num, L);
    const finalTex = fracLatex(num, L);

    steps.push({
      title: 'Find the least common denominator (LCD)',
      rule: 'LCD Rule',
      explanation: `Compute the LCM of denominators ${b} and ${d}.`,
      latex: `\\operatorname{lcm}(${b}, ${d}) = ${L}`,
      defaultOpen: true,
    });
    steps.push({
      title: 'Convert each fraction to an equivalent fraction',
      rule: 'Equivalent Fractions',
      explanation: `Multiply the first fraction by ${m1}/${m1} and the second by ${m2}/${m2}.`,
      latex: `${fracLatex(a, b)} ${op} ${fracLatex(c, d)} = \\frac{${a} \\cdot ${m1}}{${L}} ${op} \\frac{${c} \\cdot ${m2}}{${L}} = \\frac{${n1}}{${L}} ${op} \\frac{${n2}}{${L}}`,
    });
    steps.push({
      title: 'Combine the numerators over the common denominator',
      rule: 'Combine Fractions',
      latex: `\\frac{${n1} ${op} ${n2}}{${L}} = \\frac{${num}}{${L}}`,
    });
    if (g > 1) {
      steps.push({
        title: 'Reduce to lowest terms',
        rule: `Divide by GCD (${g})`,
        latex: `\\frac{${num} \\div ${g}}{${L} \\div ${g}} = ${finalTex}`,
      });
    }
    return {
      actionLabel: 'simplify',
      category: 'Pre Algebra • Fraction Arithmetic',
      problemLatex: cleanedRaw,
      answerLatex: finalTex,
      approx: numFmt(num / L),
      steps,
    };
  }

  // 2. Mixed term-by-term decomposition (e.g. \sqrt{1764} + 13^2 - \sqrt[3]{2197})
  const terms = splitTopLevelLatexTerms(cleanedRaw);
  if (terms.length >= 2) {
    const analyzed = terms.map((t) => ({ ...t, info: explainNumericTerm(t.latex) }));
    const hasRich = analyzed.some((a) => a.info && a.info.substeps && a.info.substeps.length > 0);
    if (hasRich && analyzed.every((a) => a.info !== null)) {
      flow.push({ type: 'expr', latex: cleanedRaw });

      analyzed.forEach((item, idx) => {
        if (item.info.substeps && item.info.substeps.length > 0) {
          flow.push({
            type: 'accordion',
            headerLatex: item.info.headerLatex,
            rule: item.info.rule,
            substeps: item.info.substeps,
            defaultOpen: idx === 0,
          });
          steps.push({
            title: item.info.rule,
            rule: item.info.rule,
            latex: item.info.headerLatex,
            substeps: item.info.substeps,
          });
        }
      });

      // Assemble running line: = 42 + 169 - 13
      const combinedTermsLatex = analyzed
        .map((item, i) => {
          const val = item.info.valueLatex;
          if (i === 0) return item.sign === '-' ? `-${val}` : val;
          return `${item.sign} ${val}`;
        })
        .join(' ');

      let finalTex = '';
      let numericSum = NaN;
      try {
        const sym = nerdamer(ascii).evaluate();
        finalTex = sym.toTeX();
        numericSum = Number(math.evaluate(ascii));
      } catch {
        numericSum = math.evaluate(ascii);
        finalTex = numFmt(numericSum);
      }

      const plainCombine = analyzed
        .map((item, i) => {
          const v = Number.isFinite(item.info.numericValue) ? numFmt(item.info.numericValue) : item.info.valueLatex;
          if (i === 0) return item.sign === '-' ? `-${v}` : v;
          return `${item.sign} ${v}`;
        })
        .join(' ');

      flow.push({ type: 'equation', latex: `= ${combinedTermsLatex}` });
      flow.push({
        type: 'caption',
        text: `Add / combine the numbers: ${plainCombine} = ${numFmt(numericSum)}`,
      });
      flow.push({ type: 'result', latex: `= ${finalTex}` });

      steps.push({
        title: 'Substitute simplified terms back into the expression',
        rule: 'Substitution',
        latex: `= ${combinedTermsLatex}`,
      });
      steps.push({
        title: 'Combine the numbers',
        rule: 'Arithmetic',
        explanation: `${plainCombine} = ${numFmt(numericSum)}`,
        latex: `= ${finalTex}`,
      });

      const approxVal =
        Number.isFinite(numericSum) && String(numFmt(numericSum)) !== finalTex.replace(/\\cdot/g, '*')
          ? numFmt(numericSum)
          : null;

      return {
        actionLabel: 'simplify',
        category: 'Pre Algebra • Step-by-Step Simplify',
        problemLatex: cleanedRaw,
        answerLatex: finalTex,
        approx: approxVal && approxVal !== finalTex ? approxVal : null,
        steps,
        flow,
      };
    }
  }

  // 3. Single root / power / log term (e.g. \sqrt{72} or \sqrt[3]{2197})
  const singleInfo = explainNumericTerm(cleanedRaw);
  if (singleInfo && singleInfo.substeps && singleInfo.substeps.length > 0 && terms.length === 1) {
    flow.push({ type: 'expr', latex: cleanedRaw });
    flow.push({
      type: 'accordion',
      headerLatex: singleInfo.headerLatex,
      rule: singleInfo.rule,
      substeps: singleInfo.substeps,
      defaultOpen: true,
    });
    flow.push({ type: 'result', latex: `= ${singleInfo.valueLatex}` });

    return {
      actionLabel: 'simplify',
      category: `Pre Algebra • ${singleInfo.rule}`,
      problemLatex: cleanedRaw,
      answerLatex: singleInfo.valueLatex,
      approx:
        Number.isFinite(singleInfo.numericValue) && numFmt(singleInfo.numericValue) !== singleInfo.valueLatex
          ? numFmt(singleInfo.numericValue)
          : null,
      steps: [
        {
          title: singleInfo.rule,
          rule: singleInfo.rule,
          latex: singleInfo.headerLatex,
          substeps: singleInfo.substeps,
        },
      ],
      flow,
    };
  }

  // 4. General arithmetic evaluation with exact + decimal
  let exactTex = '';
  let approxVal = null;
  try {
    const sym = nerdamer(ascii).evaluate();
    exactTex = sym.toTeX();
    approxVal = approxExpr(ascii);
  } catch {
    const val = math.evaluate(ascii);
    exactTex = typeof val === 'number' ? numFmt(val) : String(val);
    approxVal = typeof val === 'number' ? numFmt(val) : null;
  }

  steps.push({
    title: 'Interpret the expression',
    rule: 'Order of Operations (PEMDAS)',
    explanation: 'Evaluate parentheses, exponents, multiplication/division, and addition/subtraction in order.',
    latex: cleanedRaw,
  });

  try {
    const node = math.parse(ascii);
    if (node.isOperatorNode && (node.args || []).length === 2) {
      const leftVal = math.evaluate(node.args[0].toString());
      const rightVal = math.evaluate(node.args[1].toString());
      if (Number.isFinite(leftVal) && Number.isFinite(rightVal)) {
        steps.push({
          title: 'Evaluate sub-expressions',
          rule: 'PEMDAS',
          latex: `${node.args[0].toTex()} = ${numFmt(leftVal)}, \\quad ${node.args[1].toTex()} = ${numFmt(rightVal)}`,
        });
        steps.push({
          title: 'Combine the results',
          rule: 'Arithmetic',
          latex: `${numFmt(leftVal)} ${node.op === '*' ? '\\cdot' : node.op} ${numFmt(rightVal)} = ${exactTex}`,
        });
      }
    } else {
      steps.push({
        title: 'Compute exact value',
        rule: 'Evaluate',
        latex: `${cleanedRaw} = ${exactTex}`,
      });
    }
  } catch {
    steps.push({
      title: 'Compute result',
      rule: 'Evaluate',
      latex: `${cleanedRaw} = ${exactTex}`,
    });
  }

  return {
    actionLabel: 'simplify',
    category: 'Pre Algebra • Evaluate',
    problemLatex: cleanedRaw,
    answerLatex: exactTex,
    approx: approxVal && approxVal !== exactTex ? approxVal : null,
    steps,
  };
}

/* ==========================================================================
   Equations (Linear, Quadratic, Polynomial / General)
   ========================================================================== */

function solveEquation(lhs, rhs, v = 'x', forceQuadratic = false) {
  const steps = [];
  const diffExpr = `(${lhs}) - (${rhs})`;
  const problemTex = `${toTexSafe(lhs)} = ${toTexSafe(rhs)}`;

  const poly = extractPolyCoeffs(diffExpr, v);

  // Linear equation: a*x + b = 0
  if (poly && poly.deg === 1 && !forceQuadratic) {
    const [b, a] = poly.coeffs;
    steps.push({
      title: 'Move all terms to the left side',
      rule: 'Standard Form',
      explanation: `Subtract the right-hand side from both sides and simplify.`,
      latex: `${toTexSafe(poly.expanded)} = 0`,
    });
    if (Math.abs(b) > 1e-10) {
      steps.push({
        title: `Isolate the ${v} term`,
        rule: 'Addition/Subtraction Property',
        explanation: `Move the constant term ${numFmt(b)} to the right side.`,
        latex: `${numFmt(a)}${v} = ${numFmt(-b)}`,
      });
    }
    const sol = -b / a;
    const f = parseRealFraction(`${-b}/(${a})`);
    const solTex = f && Math.abs(f.d) <= 1000 ? fracLatex(f.n, f.d) : numFmt(sol);

    steps.push({
      title: `Divide both sides by ${numFmt(a)}`,
      rule: 'Division Property',
      latex: `${v} = \\frac{${numFmt(-b)}}{${numFmt(a)}} = ${solTex}`,
    });

    const lhsCheck = safeEvalSub(lhs, v, sol);
    const rhsCheck = safeEvalSub(rhs, v, sol);

    return {
      category: 'Algebra • Linear Equation',
      problemLatex: problemTex,
      answerLatex: `${v} = ${solTex}`,
      approx: Math.abs(sol - Math.round(sol)) > 1e-8 ? numFmt(sol) : null,
      steps,
      verifyLatex: lhsCheck !== null && rhsCheck !== null
        ? `\\text{At } ${v}=${solTex}:\\quad \\text{LHS} = ${numFmt(lhsCheck)},\\; \\text{RHS} = ${numFmt(rhsCheck)} \\;\\checkmark`
        : null,
      plot: {
        title: `Graph of y = ${lhs} - (${rhs})`,
        curves: [{ expr: diffExpr, label: `f(${v})`, color: '#c81e3a' }],
        points: [{ x: sol, y: 0, label: `(${numFmt(sol)}, 0)`, color: '#0d7a5f' }],
        xMin: Math.floor(sol - 5),
        xMax: Math.ceil(sol + 5),
      },
    };
  }

  // Quadratic equation: a*x^2 + b*x + c = 0
  if (poly && poly.deg === 2) {
    const [c, b, a] = poly.coeffs;
    const disc = b * b - 4 * a * c;

    steps.push({
      title: 'Rewrite in standard quadratic form',
      rule: 'Standard Form',
      explanation: `Collect all terms on one side so the equation matches ax² + bx + c = 0.`,
      latex: `${toTexSafe(poly.expanded)} = 0`,
    });
    steps.push({
      title: 'Identify quadratic coefficients',
      rule: 'Coefficients',
      latex: `a = ${numFmt(a)}, \\quad b = ${numFmt(b)}, \\quad c = ${numFmt(c)}`,
    });
    steps.push({
      title: 'Calculate the discriminant Δ = b² − 4ac',
      rule: 'Discriminant',
      explanation:
        disc > 0
          ? 'Since Δ > 0, there are two distinct real solutions.'
          : disc === 0
          ? 'Since Δ = 0, there is one repeated real solution.'
          : 'Since Δ < 0, there are two complex conjugate solutions.',
      latex: `\\Delta = (${numFmt(b)})^2 - 4(${numFmt(a)})(${numFmt(c)}) = ${numFmt(b * b)} - (${numFmt(4 * a * c)}) = ${numFmt(disc)}`,
    });

    if (!forceQuadratic && disc >= 0) {
      const sqrtD = Math.sqrt(disc);
      if (Math.abs(sqrtD - Math.round(sqrtD)) < 1e-8) {
        try {
          const factored = nerdamer(`factor(${poly.expanded})`).toTeX();
          if (factored.includes(')')) {
            steps.push({
              title: 'Factor the quadratic expression',
              rule: 'Factoring',
              explanation: 'Since Δ is a perfect square, we can factor directly over integers/rationals.',
              latex: `${factored} = 0`,
            });
          }
        } catch {}
      }
    }

    steps.push({
      title: 'Apply the Quadratic Formula',
      rule: 'Quadratic Formula',
      latex: `${v} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a} = \\frac{-(${numFmt(b)}) \\pm \\sqrt{${numFmt(disc)}}}{2(${numFmt(a)})}`,
    });

    let answerLatex = '';
    let plotPoints = [];
    let verifyLatex = null;
    let approx = null;

    if (disc > 0) {
      const sd = Math.sqrt(disc);
      const r1 = (-b + sd) / (2 * a);
      const r2 = (-b - sd) / (2 * a);
      const f1 = parseRealFraction(`(${-b + sd})/(${2 * a})`);
      const f2 = parseRealFraction(`(${-b - sd})/(${2 * a})`);
      const cleanInt = Math.abs(sd - Math.round(sd)) < 1e-8;
      const t1 = cleanInt && f1 && f1.d <= 1000 ? fracLatex(f1.n, f1.d) : numFmt(r1);
      const t2 = cleanInt && f2 && f2.d <= 1000 ? fracLatex(f2.n, f2.d) : numFmt(r2);

      steps.push({
        title: 'Split into the two solutions',
        rule: 'Zero-Product / ± Branches',
        latex: `${v}_1 = \\frac{${numFmt(-b)} + ${numFmt(sd)}}{${numFmt(2 * a)}} = ${t1}, \\qquad ${v}_2 = \\frac{${numFmt(-b)} - ${numFmt(sd)}}{${numFmt(2 * a)}} = ${t2}`,
      });
      answerLatex = `${v} = ${t1}, \\quad ${v} = ${t2}`;
      approx = `${v} ≈ ${numFmt(r1)}, ${numFmt(r2)}`;
      const c1 = safeEvalSub(diffExpr, v, r1);
      const c2 = safeEvalSub(diffExpr, v, r2);
      if (c1 !== null && c2 !== null) {
        verifyLatex = `f(${numFmt(r1)}) = ${numFmt(c1)}, \\quad f(${numFmt(r2)}) = ${numFmt(c2)} \\;\\checkmark`;
      }
      const vx = -b / (2 * a);
      const vy = safeEvalSub(diffExpr, v, vx);
      plotPoints = [
        { x: r1, y: 0, label: `(${numFmt(r1)}, 0)`, color: '#0d7a5f' },
        { x: r2, y: 0, label: `(${numFmt(r2)}, 0)`, color: '#0d7a5f' },
        { x: vx, y: vy, label: `Vertex (${numFmt(vx)}, ${numFmt(vy)})`, color: '#1d4ed8' },
      ];
      const pad = Math.max(Math.abs(r1 - r2) * 0.7, 3);
      return {
        category: 'Algebra • Quadratic Equation',
        problemLatex: problemTex,
        answerLatex,
        approx,
        steps,
        verifyLatex,
        plot: {
          title: `Parabola y = ${poly.expanded}`,
          curves: [{ expr: diffExpr, label: `y = f(${v})`, color: '#c81e3a' }],
          points: plotPoints,
          xMin: Math.min(r1, r2) - pad,
          xMax: Math.max(r1, r2) + pad,
        },
      };
    } else if (disc === 0) {
      const r = -b / (2 * a);
      answerLatex = `${v} = ${numFmt(r)}`;
      steps.push({
        title: 'Simplify the single repeated root',
        rule: 'Double Root',
        latex: `${v} = \\frac{${numFmt(-b)}}{${numFmt(2 * a)}} = ${numFmt(r)}`,
      });
      return {
        category: 'Algebra • Quadratic Equation',
        problemLatex: problemTex,
        answerLatex,
        steps,
        plot: {
          title: `Parabola y = ${poly.expanded}`,
          curves: [{ expr: diffExpr, label: `y = f(${v})`, color: '#c81e3a' }],
          points: [{ x: r, y: 0, label: `Double root (${numFmt(r)}, 0)`, color: '#0d7a5f' }],
          xMin: r - 5,
          xMax: r + 5,
        },
      };
    } else {
      const re = -b / (2 * a);
      const im = Math.sqrt(-disc) / Math.abs(2 * a);
      answerLatex = `${v} = ${numFmt(re)} \\pm ${numFmt(im)}i`;
      steps.push({
        title: 'Simplify using the imaginary unit i = √(−1)',
        rule: 'Complex Roots',
        latex: `${v} = \\frac{${numFmt(-b)} \\pm ${numFmt(Math.sqrt(-disc))}i}{${numFmt(2 * a)}} = ${answerLatex}`,
      });
      return {
        category: 'Algebra • Quadratic Equation (Complex)',
        problemLatex: problemTex,
        answerLatex,
        steps,
      };
    }
  }

  // General symbolic solve using nerdamer
  steps.push({
    title: 'Move all terms to one side',
    rule: 'Standard Form',
    latex: `${toTexSafe(diffExpr)} = 0`,
  });

  let rawSols = [];
  try {
    const solSet = nerdamer.solve(`${lhs}=${rhs}`, v);
    const solStr = solSet.toString().replace(/^\{|\}$/g, '').trim();
    rawSols = solStr ? solStr.split(',').map((s) => s.trim()) : [];
  } catch {}

  if (rawSols.length === 0) {
    throw new Error(`Could not find a symbolic solution for ${v} in this equation.`);
  }

  const solTexList = rawSols.map((s) => `${v} = ${toTexSafe(s)}`);
  steps.push({
    title: `Solve symbolically for ${v}`,
    rule: 'Symbolic Solver',
    latex: solTexList.join(', \\quad '),
  });

  return {
    category: 'Algebra • Equation Solver',
    problemLatex: problemTex,
    answerLatex: solTexList.join(', \\quad '),
    steps,
  };
}

/* ==========================================================================
   Inequalities (explicitly explains flipping sign!)
   ========================================================================== */

function solveInequality(lhs, op, rhs) {
  const steps = [];
  const v = detectVariable(`${lhs} ${rhs}`);
  const opLatex = { '>': '>', '<': '<', '>=': '\\ge', '<=': '\\le' }[op];
  const flipMap = { '>': '<', '<': '>', '>=': '\\le', '<=': '\\ge' };
  const flipAscii = { '>': '<', '<': '>', '>=': '<=', '<=': '>=' };

  const poly = extractPolyCoeffs(`(${lhs}) - (${rhs})`, v);
  if (!poly || poly.deg !== 1) {
    // Fallback to roots
    return {
      category: 'Algebra • Inequality',
      problemLatex: `${toTexSafe(lhs)} ${opLatex} ${toTexSafe(rhs)}`,
      answerLatex: `${toTexSafe(poly ? poly.expanded : `${lhs}-(${rhs})`)} ${opLatex} 0`,
      steps: [
        {
          title: 'Move all terms to the left-hand side',
          rule: 'Standard Form',
          latex: `${toTexSafe(lhs)} - (${toTexSafe(rhs)}) ${opLatex} 0`,
        },
        {
          title: 'Simplify expression',
          rule: 'Simplify',
          latex: `${toTexSafe(`(${lhs})-(${rhs})`)} ${opLatex} 0`,
        },
      ],
    };
  }

  const [b, a] = poly.coeffs; // a*x + b op 0
  steps.push({
    title: 'Move all variable and constant terms to the left side',
    rule: 'Collect Like Terms',
    explanation: `Subtract the right-hand side (${rhs.replace(/\*/g, '')}) from both sides and combine like terms.`,
    latex: `${toTexSafe(poly.expanded)} ${opLatex} 0`,
  });

  steps.push({
    title: `Isolate the ${v} term`,
    rule: 'Addition/Subtraction Property',
    explanation: `Move ${numFmt(b)} to the right-hand side.`,
    latex: `${numFmt(a)}${v} ${opLatex} ${numFmt(-b)}`,
  });

  let finalOp = op;
  let finalOpTex = opLatex;
  let flipNote = null;

  if (a < 0) {
    finalOp = flipAscii[op];
    finalOpTex = flipMap[op];
    flipNote = `Because we divide both sides by a negative number (${numFmt(a)}), reverse the inequality sign from ${op} to ${finalOp === '<=' ? '≤' : finalOp === '>=' ? '≥' : finalOp}.`;
  }

  const boundary = -b / a;
  const f = parseRealFraction(`${-b}/(${a})`);
  const bTex = f && f.d <= 1000 ? fracLatex(f.n, f.d) : numFmt(boundary);
  const bLabel = f && f.d <= 1000 && f.d !== 1 ? `${f.n}/${f.d}` : numFmt(boundary);

  steps.push({
    title: `Divide both sides by ${numFmt(a)}`,
    rule: a < 0 ? 'Flip Sign Rule' : 'Division Property',
    latex: `${v} ${finalOpTex} ${bTex}`,
    note: flipNote,
  });

  const interval =
    finalOp === '<'
      ? `\\left(-\\infty,\\; ${bTex}\\right)`
      : finalOp === '<='
      ? `\\left(-\\infty,\\; ${bTex}\\right]`
      : finalOp === '>'
      ? `\\left(${bTex},\\; \\infty\\right)`
      : `\\left[${bTex},\\; \\infty\\right)`;

  steps.push({
    title: 'Write in interval notation',
    rule: 'Interval Notation',
    latex: `${v} \\in ${interval}`,
  });

  return {
    category: 'Algebra • Linear Inequality',
    problemLatex: `${toTexSafe(lhs)} ${opLatex} ${toTexSafe(rhs)}`,
    answerLatex: `${v} ${finalOpTex} ${bTex} \\qquad \\text{or} \\qquad ${interval}`,
    approx: Math.abs(boundary - Math.round(boundary)) > 1e-8 ? `${v} ${finalOp} ${numFmt(boundary)}` : null,
    steps,
    plot: {
      type: 'numberline',
      boundary,
      op: finalOp,
      boundaryLabel: bLabel,
      label: `${v} ${finalOp === '<=' ? '≤' : finalOp === '>=' ? '≥' : finalOp} ${bLabel}`,
    },
  };
}

/* ==========================================================================
   Line Through Two Points: line (x1, y1), (x2, y2)
   ========================================================================== */

function solveLineFromPoints({ x1, y1, x2, y2 }) {
  const X1 = Number(math.evaluate(x1));
  const Y1 = Number(math.evaluate(y1));
  const X2 = Number(math.evaluate(x2));
  const Y2 = Number(math.evaluate(y2));
  const steps = [];

  if (Math.abs(X2 - X1) < 1e-10) {
    return {
      category: 'Algebra • Vertical Line Equation',
      problemLatex: `\\text{line } (${numFmt(X1)}, ${numFmt(Y1)}),\\; (${numFmt(X2)}, ${numFmt(Y2)})`,
      answerLatex: `x = ${numFmt(X1)}`,
      steps: [
        {
          title: 'Check the x-coordinates',
          rule: 'Vertical Line',
          explanation: 'Both points share the same x-value, so the slope is undefined.',
          latex: `x_1 = x_2 = ${numFmt(X1)} \\implies x = ${numFmt(X1)}`,
        },
      ],
    };
  }

  const dy = Y2 - Y1;
  const dx = X2 - X1;
  const m = dy / dx;
  const mFrac = parseRealFraction(`(${dy})/(${dx})`);
  const mTex = mFrac && mFrac.d <= 1000 ? fracLatex(mFrac.n, mFrac.d) : numFmt(m);

  const b = Y1 - m * X1;
  const bFrac = parseRealFraction(`${Y1} - (${m})*(${X1})`);
  const bTex = bFrac && bFrac.d <= 1000 ? fracLatex(bFrac.n, bFrac.d) : numFmt(b);

  steps.push({
    title: 'Find the slope m using the slope formula',
    rule: 'Slope Formula',
    latex: `m = \\frac{y_2 - y_1}{x_2 - x_1} = \\frac{${numFmt(Y2)} - (${numFmt(Y1)})}{${numFmt(X2)} - (${numFmt(X1)})} = \\frac{${numFmt(dy)}}{${numFmt(dx)}} = ${mTex}`,
  });

  steps.push({
    title: 'Substitute point (x₁, y₁) and slope m into point-slope form',
    rule: 'Point-Slope Form',
    latex: `y - y_1 = m(x - x_1) \\implies y - (${numFmt(Y1)}) = ${mTex}\\left(x - (${numFmt(X1)})\\right)`,
  });

  const slopeIntercept = `y = ${m === 1 ? '' : m === -1 ? '-' : mTex}x ${b >= 0 ? '+' : ''} ${b === 0 ? '' : bTex}`.replace(/\+\s*$/, '').trim();

  steps.push({
    title: 'Solve for y (slope-intercept form y = mx + b)',
    rule: 'Slope-Intercept Form',
    latex: slopeIntercept,
  });

  const xInt = Math.abs(m) > 1e-10 ? -b / m : null;
  steps.push({
    title: 'Find the intercepts',
    rule: 'Intercepts',
    latex: `y\\text{-intercept: } \\left(0,\\; ${bTex}\\right)` + (xInt !== null ? `, \\qquad x\\text{-intercept: } \\left(${numFmt(xInt)},\\; 0\\right)` : ''),
  });

  return {
    category: 'Functions • Line Equation',
    problemLatex: `\\text{line } (${numFmt(X1)}, ${numFmt(Y1)}),\\; (${numFmt(X2)}, ${numFmt(Y2)})`,
    answerLatex: slopeIntercept,
    steps,
    plot: {
      title: `Line through (${numFmt(X1)}, ${numFmt(Y1)}) and (${numFmt(X2)}, ${numFmt(Y2)})`,
      curves: [{ expr: `${m}*x + (${b})`, label: `y = ${numFmt(m)}x + ${numFmt(b)}`, color: '#c81e3a' }],
      points: [
        { x: X1, y: Y1, label: `(${numFmt(X1)}, ${numFmt(Y1)})`, color: '#0d7a5f' },
        { x: X2, y: Y2, label: `(${numFmt(X2)}, ${numFmt(Y2)})`, color: '#0d7a5f' },
        { x: 0, y: b, label: `(0, ${numFmt(b)})`, color: '#1d4ed8' },
      ],
      xMin: Math.min(X1, X2, 0) - 3,
      xMax: Math.max(X1, X2, 0) + 3,
    },
  };
}

/* ==========================================================================
   Simplify, Factor, Expand
   ========================================================================== */

function solveSimplify(expr) {
  const simplified = nerdamer(`simplify(${expr})`);
  const resTex = simplified.toTeX();
  const resText = simplified.text();
  const steps = [
    {
      title: 'Analyze the expression',
      rule: 'Input',
      latex: toTexSafe(expr),
    },
  ];
  try {
    const factored = nerdamer(`factor(${expr})`).text();
    if (factored !== expr && factored !== resText) {
      steps.push({
        title: 'Factor numerator / terms where possible',
        rule: 'Factoring',
        latex: toTexSafe(factored),
      });
    }
  } catch {}
  steps.push({
    title: 'Combine like terms and cancel common factors',
    rule: 'Algebraic Simplification',
    latex: `${toTexSafe(expr)} = ${resTex}`,
  });

  const approx = approxExpr(resText);
  return {
    category: 'Algebra • Simplify',
    problemLatex: toTexSafe(expr),
    answerLatex: resTex,
    approx: approx && approx !== resText ? approx : null,
    steps,
  };
}

function solveFactor(expr, v = 'x') {
  const factored = nerdamer(`factor(${expr})`);
  const resTex = factored.toTeX();
  const steps = [
    {
      title: 'Write the original expression',
      rule: 'Input',
      latex: toTexSafe(expr),
    },
  ];

  const poly = extractPolyCoeffs(expr, v);
  if (poly && poly.deg === 2) {
    const [c, b, a] = poly.coeffs;
    steps.push({
      title: 'Identify quadratic coefficients',
      rule: 'Standard Form',
      latex: `a = ${numFmt(a)}, \\quad b = ${numFmt(b)}, \\quad c = ${numFmt(c)}`,
    });
    if (Math.abs(b) < 1e-10 && a > 0 && c < 0) {
      steps.push({
        title: 'Recognize difference of squares a² − b² = (a − b)(a + b)',
        rule: 'Difference of Squares',
        latex: `\\left(${numFmt(Math.sqrt(a))}${v}\\right)^2 - \\left(${numFmt(Math.sqrt(-c))}\\right)^2 = ${resTex}`,
      });
    } else {
      steps.push({
        title: 'Find factors that multiply to a·c and add to b',
        rule: 'AC Factoring',
        explanation: `Look for two numbers whose product is ${numFmt(a * c)} and sum is ${numFmt(b)}.`,
        latex: `${toTexSafe(expr)} = ${resTex}`,
      });
    }
  } else {
    steps.push({
      title: 'Factor out GCF and irreducible polynomial factors',
      rule: 'Factorization',
      latex: `${toTexSafe(expr)} = ${resTex}`,
    });
  }

  return {
    category: 'Algebra • Factor',
    problemLatex: `\\text{factor}\\left(${toTexSafe(expr)}\\right)`,
    answerLatex: resTex,
    steps,
    verifyLatex: `\\text{Check by expanding: } ${resTex} = ${nerdamer(`expand(${factored.text()})`).toTeX()} \\;\\checkmark`,
  };
}

function solveExpand(expr) {
  const expanded = nerdamer(`expand(${expr})`);
  const resTex = expanded.toTeX();
  const steps = [
    {
      title: 'Write the factored / grouped expression',
      rule: 'Input',
      latex: toTexSafe(expr),
    },
    {
      title: 'Apply the distributive property (FOIL for binomials)',
      rule: 'Distributive Law',
      explanation: 'Multiply every term in the first factor by every term in the next factor.',
      latex: `\\text{expand}\\left(${toTexSafe(expr)}\\right) \\longrightarrow ${resTex}`,
    },
    {
      title: 'Combine like terms',
      rule: 'Simplify',
      latex: resTex,
    },
  ];
  return {
    category: 'Algebra • Expand',
    problemLatex: `\\text{expand}\\left(${toTexSafe(expr)}\\right)`,
    answerLatex: resTex,
    steps,
  };
}

/* ==========================================================================
   Calculus: Derivatives, Integrals, Limits, Tangents, Extrema
   ========================================================================== */

function solveDerivative(expr, v = 'x', order = 1) {
  const steps = [];
  const d1 = nerdamer(`diff(${expr}, ${v})`);
  let finalExpr = d1;

  steps.push({
    title: 'Identify the differentiation problem',
    rule: order === 2 ? '2nd Derivative' : 'Differentiation',
    latex: order === 2 ? `\\frac{d^2}{d${v}^2}\\left(${toTexSafe(expr)}\\right)` : `\\frac{d}{d${v}}\\left(${toTexSafe(expr)}\\right)`,
  });

  // Term-by-term rule breakdown using mathjs AST if top-level is sum/diff
  try {
    const terms = splitAdditiveTerms(expr);
    if (terms.length > 1) {
      const substeps = terms.map((t) => {
        const dt = nerdamer(`diff(${t.expr}, ${v})`).toTeX();
        const rule = guessDerivativeRule(t.expr, v);
        return {
          text: `${rule}: derivative of term`,
          latex: `\\frac{d}{d${v}}\\left(${toTexSafe(t.expr)}\\right) = ${dt}`,
        };
      });
      steps.push({
        title: 'Apply the Sum / Difference Rule term by term',
        rule: 'Sum Rule',
        explanation: 'Differentiate each additive term separately and keep the signs.',
        latex: terms.map((t) => `\\frac{d}{d${v}}\\left(${toTexSafe(t.expr)}\\right)`).join(' + '),
        substeps,
      });
    } else {
      steps.push({
        title: `Apply ${guessDerivativeRule(expr, v)}`,
        rule: guessDerivativeRule(expr, v),
        latex: `\\frac{d}{d${v}}\\left(${toTexSafe(expr)}\\right) = ${d1.toTeX()}`,
      });
    }
  } catch {}

  steps.push({
    title: 'Combine and simplify the first derivative',
    rule: 'Simplify',
    latex: `f'(${v}) = ${d1.toTeX()}`,
  });

  if (order === 2) {
    finalExpr = nerdamer(`diff(${d1.text()}, ${v})`);
    steps.push({
      title: `Differentiate again with respect to ${v}`,
      rule: 'Second Derivative',
      latex: `f''(${v}) = \\frac{d}{d${v}}\\left(${d1.toTeX()}\\right) = ${finalExpr.toTeX()}`,
    });
  }

  return {
    category: `Calculus • ${order === 2 ? 'Second ' : ''}Derivative`,
    problemLatex: order === 2 ? `\\frac{d^2}{d${v}^2}\\left(${toTexSafe(expr)}\\right)` : `\\frac{d}{d${v}}\\left(${toTexSafe(expr)}\\right)`,
    answerLatex: finalExpr.toTeX(),
    steps,
    plot: {
      title: 'Original Function & Derivative',
      curves: [
        { expr, label: `f(${v})`, color: '#1d4ed8' },
        { expr: finalExpr.text(), label: order === 2 ? `f''(${v})` : `f'(${v})`, color: '#c81e3a', dashed: true },
      ],
      xMin: -5,
      xMax: 5,
    },
  };
}

function solveIndefiniteIntegral(expr, v = 'x') {
  const res = nerdamer(`integrate(${expr}, ${v})`);
  const steps = [
    {
      title: 'Set up the indefinite integral',
      rule: 'Antiderivative',
      latex: `\\int \\left(${toTexSafe(expr)}\\right)\\,d${v}`,
    },
  ];
  const terms = splitAdditiveTerms(expr);
  if (terms.length > 1) {
    steps.push({
      title: 'Integrate term by term (Linearity)',
      rule: 'Sum & Power Rule',
      latex: terms.map((t) => `\\int ${toTexSafe(t.expr)}\\,d${v}`).join(' + '),
      substeps: terms.map((t) => ({
        text: 'Antiderivative of term',
        latex: `\\int ${toTexSafe(t.expr)}\\,d${v} = ${nerdamer(`integrate(${t.expr}, ${v})`).toTeX()}`,
      })),
    });
  } else {
    steps.push({
      title: 'Apply standard integration rules',
      rule: 'Integration Rule',
      latex: `\\int ${toTexSafe(expr)}\\,d${v} = ${res.toTeX()}`,
    });
  }
  steps.push({
    title: 'Add the constant of integration C',
    rule: 'Constant C',
    latex: `${res.toTeX()} + C`,
  });

  const check = nerdamer(`diff(${res.text()}, ${v})`).toTeX();
  return {
    category: 'Calculus • Indefinite Integral',
    problemLatex: `\\int \\left(${toTexSafe(expr)}\\right)\\,d${v}`,
    answerLatex: `${res.toTeX()} + C`,
    steps,
    verifyLatex: `\\text{Check: } \\frac{d}{d${v}}\\left(${res.toTeX()} + C\\right) = ${check} \\;\\checkmark`,
  };
}

function solveDefiniteIntegral(expr, v, lower, upper) {
  const anti = nerdamer(`integrate(${expr}, ${v})`);
  const def = nerdamer(`defint(${expr}, ${v}, ${lower}, ${upper})`);
  const aNum = Number(math.evaluate(lower));
  const bNum = Number(math.evaluate(upper));
  const Fa = nerdamer(anti.text(), { [v]: lower }).evaluate().toTeX();
  const Fb = nerdamer(anti.text(), { [v]: upper }).evaluate().toTeX();
  const ansTex = def.toTeX();

  const steps = [
    {
      title: 'Find the antiderivative F(x)',
      rule: 'Power / Trig Rule',
      latex: `F(${v}) = \\int ${toTexSafe(expr)}\\,d${v} = ${anti.toTeX()}`,
    },
    {
      title: 'Apply the Fundamental Theorem of Calculus',
      rule: 'F(b) − F(a)',
      latex: `\\int_{${toTexSafe(lower)}}^{${toTexSafe(upper)}} ${toTexSafe(expr)}\\,d${v} = \\Big[${anti.toTeX()}\\Big]_{${toTexSafe(lower)}}^{${toTexSafe(upper)}} = F(${toTexSafe(upper)}) - F(${toTexSafe(lower)})`,
    },
    {
      title: 'Evaluate at the upper and lower limits',
      rule: 'Substitution',
      latex: `F(${toTexSafe(upper)}) = ${Fb}, \\qquad F(${toTexSafe(lower)}) = ${Fa}`,
    },
    {
      title: 'Subtract to find the exact area / value',
      rule: 'Result',
      latex: `${Fb} - (${Fa}) = ${ansTex}`,
    },
  ];

  const approx = approxExpr(def.text());
  return {
    category: 'Calculus • Definite Integral / Area',
    problemLatex: `\\int_{${toTexSafe(lower)}}^{${toTexSafe(upper)}} ${toTexSafe(expr)}\\,d${v}`,
    answerLatex: ansTex,
    approx: approx && approx !== ansTex ? approx : null,
    steps,
    plot:
      Number.isFinite(aNum) && Number.isFinite(bNum)
        ? {
            title: `Shaded Area from ${v}=${numFmt(aNum)} to ${v}=${numFmt(bNum)}`,
            curves: [{ expr, label: `f(${v})`, color: '#c81e3a' }],
            shade: [Math.min(aNum, bNum), Math.max(aNum, bNum)],
          }
        : null,
  };
}

function solveAreaShortcut(raw) {
  const parts = cleanLatex(raw).split(',');
  if (parts.length === 3) {
    const expr = latexToAscii(parts[0]);
    const v = detectVariable(expr);
    return solveDefiniteIntegral(expr, v, latexToAscii(parts[1]), latexToAscii(parts[2]));
  }
  const expr = latexToAscii(raw);
  const v = detectVariable(expr);
  return solveDefiniteIntegral(expr, v, '0', '1');
}

function solveLimit(expr, v, point, pointLatex) {
  const steps = [];
  const lim = nerdamer(`limit(${expr}, ${v}, ${point})`);
  const ansTex = lim.toTeX();
  steps.push({
    title: 'Set up the limit problem',
    rule: 'Limit',
    latex: `\\lim_{${v} \\to ${pointLatex || toTexSafe(point)}} \\left(${toTexSafe(expr)}\\right)`,
  });

  // Check direct substitution
  const direct = safeEvalSub(expr, v, Number(point));
  if (direct !== null && Number.isFinite(direct)) {
    steps.push({
      title: `Substitute ${v} = ${pointLatex || point} directly`,
      rule: 'Direct Substitution',
      latex: `\\left.${toTexSafe(expr)}\\right|_{${v}=${pointLatex || point}} = ${ansTex}`,
    });
  } else {
    steps.push({
      title: 'Direct substitution gives an indeterminate form (0/0 or ∞/∞)',
      rule: 'Indeterminate Check',
      explanation: 'Simplify by factoring and canceling common terms, or apply L’Hôpital’s Rule.',
      latex: `\\text{simplify}\\left(${toTexSafe(expr)}\\right) = ${nerdamer(`simplify(${expr})`).toTeX()}`,
    });
    steps.push({
      title: 'Evaluate the simplified limit',
      rule: 'Limit Result',
      latex: `\\lim_{${v} \\to ${pointLatex || toTexSafe(point)}} \\left(${toTexSafe(expr)}\\right) = ${ansTex}`,
    });
  }

  return {
    category: 'Calculus • Limit',
    problemLatex: `\\lim_{${v} \\to ${pointLatex || toTexSafe(point)}} ${toTexSafe(expr)}`,
    answerLatex: ansTex,
    steps,
  };
}

function solveLimitShortcut(raw) {
  const parts = cleanLatex(raw).split(',');
  const expr = latexToAscii(parts[0]);
  const v = detectVariable(expr);
  const point = parts[1] ? latexToAscii(parts[1].replace(/^[a-zA-Z]\s*=/, '')) : '0';
  return solveLimit(expr, v, point, point);
}

function solveSummation(expr, v, lower, upper) {
  const res = nerdamer(`sum(${expr}, ${v}, ${lower}, ${upper})`);
  const a = Number(lower);
  const b = Number(upper);
  const terms = [];
  if (Number.isInteger(a) && Number.isInteger(b) && b - a >= 0 && b - a <= 8) {
    for (let k = a; k <= b; k++) {
      terms.push(nerdamer(expr, { [v]: String(k) }).evaluate().toTeX());
    }
  }
  const steps = [
    {
      title: 'Write out the summation',
      rule: 'Sigma Notation',
      latex: `\\sum_{${v}=${lower}}^{${upper}} ${toTexSafe(expr)}`,
    },
  ];
  if (terms.length > 0) {
    steps.push({
      title: 'Expand terms for each index value',
      rule: 'Expand Sum',
      latex: terms.join(' + ') + ` = ${res.toTeX()}`,
    });
  } else {
    steps.push({
      title: 'Evaluate the closed-form sum',
      rule: 'Summation Formula',
      latex: res.toTeX(),
    });
  }
  return {
    category: 'Calculus • Summation',
    problemLatex: `\\sum_{${v}=${lower}}^{${upper}} ${toTexSafe(expr)}`,
    answerLatex: res.toTeX(),
    steps,
  };
}

function solveTangent(raw) {
  const s = cleanLatex(raw);
  const parts = s.split(',');
  const expr = latexToAscii(parts[0]);
  const v = detectVariable(expr);
  let x0 = 1;
  if (parts[1]) {
    const cleaned = parts[1].replace(/^[a-zA-Z]\s*=/, '').trim();
    x0 = Number(math.evaluate(latexToAscii(cleaned)));
  }
  if (!Number.isFinite(x0)) {
    throw new Error('Provide the curve and point like: x^2 + 1, x = 2');
  }

  const y0 = safeEvalSub(expr, v, x0);
  const deriv = nerdamer(`diff(${expr}, ${v})`);
  const m = safeEvalSub(deriv.text(), v, x0);
  const b = y0 - m * x0;
  const lineTex = `y = ${m === 1 ? '' : m === -1 ? '-' : numFmt(m)}${v} ${b >= 0 ? '+' : '-'} ${numFmt(Math.abs(b))}`;

  return {
    category: 'Calculus • Tangent Line',
    problemLatex: `\\text{tangent to } ${toTexSafe(expr)} \\text{ at } ${v} = ${numFmt(x0)}`,
    answerLatex: lineTex,
    steps: [
      {
        title: `Find the point on the curve at ${v} = ${numFmt(x0)}`,
        rule: 'Point of Tangency',
        latex: `f(${numFmt(x0)}) = ${numFmt(y0)} \\implies \\left(${numFmt(x0)},\\; ${numFmt(y0)}\\right)`,
      },
      {
        title: 'Compute the first derivative f′(x)',
        rule: 'Derivative',
        latex: `f'(${v}) = ${deriv.toTeX()}`,
      },
      {
        title: 'Evaluate the slope at the point',
        rule: 'Slope m = f′(x₀)',
        latex: `m = f'(${numFmt(x0)}) = ${numFmt(m)}`,
      },
      {
        title: 'Use point-slope form y − y₀ = m(x − x₀)',
        rule: 'Tangent Equation',
        latex: `y - (${numFmt(y0)}) = ${numFmt(m)}(${v} - (${numFmt(x0)})) \\implies ${lineTex}`,
      },
    ],
    plot: {
      title: `Curve & Tangent Line at ${v} = ${numFmt(x0)}`,
      curves: [
        { expr, label: `f(${v})`, color: '#1d4ed8' },
        { expr: `${m}*x + (${b})`, label: 'Tangent', color: '#c81e3a', dashed: true },
      ],
      points: [{ x: x0, y: y0, label: `(${numFmt(x0)}, ${numFmt(y0)})`, color: '#0d7a5f' }],
      xMin: x0 - 4,
      xMax: x0 + 4,
    },
  };
}

function solveCriticalPoints(expr, v = 'x', classifyExtrema = true) {
  const d1 = nerdamer(`diff(${expr}, ${v})`);
  const d2 = nerdamer(`diff(${d1.text()}, ${v})`);
  const steps = [
    {
      title: 'Compute the first derivative f′(x)',
      rule: 'First Derivative',
      latex: `f'(${v}) = ${d1.toTeX()}`,
    },
    {
      title: 'Set f′(x) = 0 to find critical numbers',
      rule: 'Critical Points',
      latex: `${d1.toTeX()} = 0`,
    },
  ];

  let solStr = '';
  try {
    solStr = nerdamer.solve(`${d1.text()}=0`, v).toString().replace(/^\{|\}$/g, '').trim();
  } catch {}
  const xs = solStr
    ? solStr
        .split(',')
        .map((s) => Number(nerdamer(s.trim()).evaluate().text()))
        .filter((n) => Number.isFinite(n))
    : [];

  if (xs.length === 0) {
    return {
      category: 'Calculus • Critical Points',
      problemLatex: `f(${v}) = ${toTexSafe(expr)}`,
      answerLatex: `\\text{No real critical points}`,
      steps,
    };
  }

  const pts = [];
  const substeps = [];
  if (classifyExtrema) {
    steps.push({
      title: 'Compute the second derivative f″(x)',
      rule: 'Second Derivative Test',
      latex: `f''(${v}) = ${d2.toTeX()}`,
    });
  }

  for (const x of xs) {
    const y = safeEvalSub(expr, v, x);
    const dd = safeEvalSub(d2.text(), v, x);
    let kind = 'Critical point';
    if (classifyExtrema && dd !== null) {
      if (dd > 1e-8) kind = 'Local Minimum';
      else if (dd < -1e-8) kind = 'Local Maximum';
      else kind = 'Inflection / Saddle';
    }
    pts.push({ x, y, label: `${kind} (${numFmt(x)}, ${numFmt(y)})`, color: kind.includes('Max') ? '#c81e3a' : '#0d7a5f' });
    substeps.push({
      text: `${kind} at ${v} = ${numFmt(x)}`,
      latex: `f(${numFmt(x)}) = ${numFmt(y)}` + (classifyExtrema && dd !== null ? `, \\quad f''(${numFmt(x)}) = ${numFmt(dd)}` : ''),
    });
  }

  steps.push({
    title: classifyExtrema ? 'Classify each critical point' : 'Evaluate f(x) at each critical point',
    rule: classifyExtrema ? 'Classification' : 'Coordinates',
    latex: pts.map((p) => `\\left(${numFmt(p.x)},\\; ${numFmt(p.y)}\\right)`).join(', \\quad '),
    substeps,
  });

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  return {
    category: `Calculus • ${classifyExtrema ? 'Extreme' : 'Critical'} Points`,
    problemLatex: `f(${v}) = ${toTexSafe(expr)}`,
    answerLatex: pts.map((p) => `\\left(${numFmt(p.x)}, ${numFmt(p.y)}\\right)`).join(', \\quad '),
    steps,
    plot: {
      title: `Graph of f(${v}) with ${classifyExtrema ? 'Extrema' : 'Critical Points'}`,
      curves: [{ expr, label: `f(${v})`, color: '#1d4ed8' }],
      points: pts,
      xMin: minX - 3,
      xMax: maxX + 3,
    },
  };
}

/* ==========================================================================
   Functions: Inverse, Domain, Asymptotes
   ========================================================================== */

function solveInverseFunction(expr, v = 'x') {
  const swapped = expr.replace(new RegExp(`\\b${v}\\b`, 'g'), 'y');
  const sol = nerdamer.solve(`${v} = ${swapped}`, 'y').toString().replace(/^\{|\}$/g, '').trim();
  const invTex = toTexSafe(sol.split(',')[0].trim());
  const invAscii = sol.split(',')[0].trim();

  return {
    category: 'Functions • Inverse Function',
    problemLatex: `f(${v}) = ${toTexSafe(expr)}`,
    answerLatex: `f^{-1}(${v}) = ${invTex}`,
    steps: [
      { title: `Replace f(${v}) with y`, rule: 'Notation', latex: `y = ${toTexSafe(expr)}` },
      { title: `Swap ${v} and y`, rule: 'Inverse Rule', latex: `${v} = ${toTexSafe(swapped)}` },
      { title: 'Solve for y', rule: 'Isolate y', latex: `y = ${invTex}` },
      { title: `Replace y with f⁻¹(${v})`, rule: 'Result', latex: `f^{-1}(${v}) = ${invTex}` },
    ],
    plot: {
      title: 'Function f(x), Inverse f⁻¹(x), and Line y = x',
      curves: [
        { expr, label: `f(${v})`, color: '#1d4ed8' },
        { expr: invAscii.replace(/y/g, 'x'), label: `f⁻¹(${v})`, color: '#c81e3a' },
        { expr: 'x', label: 'y = x', color: '#94a3b8', dashed: true, width: 1.4, includeInBounds: false },
      ],
      xMin: -6,
      xMax: 6,
    },
  };
}

function solveDomain(expr, v = 'x') {
  const steps = [];
  const restrictions = [];
  const fracMatch = expr.match(/^\(\((.+)\)\/\((.+)\)\)$/) || expr.match(/^([^/]+)\/([^/]+)$/);

  if (fracMatch) {
    const den = fracMatch[2];
    steps.push({
      title: 'Set the denominator equal to zero to find excluded values',
      rule: 'No Division by Zero',
      latex: `${toTexSafe(den)} = 0`,
    });
    try {
      const sols = nerdamer.solve(`${den}=0`, v).toString().replace(/^\{|\}$/g, '').trim();
      if (sols) {
        const list = sols.split(',').map((s) => s.trim());
        restrictions.push(...list.map((s) => `${v} \\neq ${toTexSafe(s)}`));
        steps.push({
          title: 'Exclude values that make the denominator zero',
          rule: 'Restrictions',
          latex: restrictions.join(', \\quad '),
        });
      }
    } catch {}
  }

  const sqrtMatch = expr.match(/sqrt\(([^)]+)\)/);
  if (sqrtMatch) {
    const inside = sqrtMatch[1];
    steps.push({
      title: 'Ensure the expression under the square root is non-negative',
      rule: 'Radical Domain',
      latex: `${toTexSafe(inside)} \\ge 0`,
    });
    const ineq = solveInequality(inside, '>=', '0');
    return {
      category: 'Pre Calculus • Domain',
      problemLatex: `f(${v}) = ${toTexSafe(expr)}`,
      answerLatex: ineq.answerLatex,
      steps: [...steps, ...ineq.steps],
      plot: ineq.plot,
    };
  }

  const ans = restrictions.length > 0 ? restrictions.join(', \\; ') : `(-\\infty, \\infty)`;
  if (steps.length === 0) {
    steps.push({
      title: 'Check for division by zero, even roots, or logarithms',
      rule: 'Domain Analysis',
      explanation: 'No domain restrictions found—the function is defined for all real numbers.',
      latex: `${v} \\in (-\\infty, \\infty)`,
    });
  }

  return {
    category: 'Pre Calculus • Domain',
    problemLatex: `f(${v}) = ${toTexSafe(expr)}`,
    answerLatex: ans,
    steps,
  };
}

function solveAsymptotes(expr, v = 'x') {
  const m = expr.match(/^\(\((.+)\)\/\((.+)\)\)$/) || expr.match(/^([^/]+)\/([^/]+)$/);
  if (!m) {
    return {
      category: 'Pre Calculus • Asymptotes',
      problemLatex: `f(${v}) = ${toTexSafe(expr)}`,
      answerLatex: `\\text{No rational asymptotes detected}`,
      steps: [
        {
          title: 'Check rational form P(x)/Q(x)',
          rule: 'Rational Check',
          explanation: 'Enter a fraction like (2x^2 + 1)/(x^2 - 4) to compute vertical and horizontal asymptotes.',
          latex: toTexSafe(expr),
        },
      ],
    };
  }
  const num = m[1];
  const den = m[2];
  const steps = [];
  const vert = [];
  const vertNums = [];
  try {
    const sols = nerdamer.solve(`${den}=0`, v).toString().replace(/^\{|\}$/g, '').trim();
    if (sols) {
      for (const s of sols.split(',')) {
        const val = Number(nerdamer(s.trim()).evaluate().text());
        if (Number.isFinite(val)) {
          vert.push(`${v} = ${numFmt(val)}`);
          vertNums.push(val);
        }
      }
    }
  } catch {}
  steps.push({
    title: 'Find vertical asymptotes by solving denominator = 0',
    rule: 'Vertical Asymptotes',
    latex: vert.length > 0 ? `${toTexSafe(den)} = 0 \\implies ${vert.join(', \\quad ')}` : '\\text{None}',
  });

  const pNum = extractPolyCoeffs(num, v);
  const pDen = extractPolyCoeffs(den, v);
  let horiz = 'None';
  const horizNums = [];
  if (pNum && pDen) {
    if (pNum.deg < pDen.deg) {
      horiz = 'y = 0';
      horizNums.push(0);
    } else if (pNum.deg === pDen.deg) {
      const ratio = pNum.coeffs[pNum.deg] / pDen.coeffs[pDen.deg];
      horiz = `y = ${numFmt(ratio)}`;
      horizNums.push(ratio);
    }
    steps.push({
      title: 'Compare degrees of numerator and denominator',
      rule: 'Horizontal Asymptotes',
      explanation: `deg(num) = ${pNum.deg}, deg(den) = ${pDen.deg}.`,
      latex: `\\text{Horizontal Asymptote: } ${horiz}`,
    });
  }

  return {
    category: 'Pre Calculus • Asymptotes',
    problemLatex: `f(${v}) = ${toTexSafe(expr)}`,
    answerLatex: `${vert.length ? `\\text{Vertical: } ${vert.join(',\\; ')}` : '\\text{Vertical: None}'} \\qquad \\text{Horizontal: } ${horiz}`,
    steps,
    plot: {
      title: 'Rational Function with Asymptotes',
      curves: [{ expr, label: `f(${v})`, color: '#c81e3a' }],
      verticalAsymptotes: vertNums,
      horizontalAsymptotes: horizNums,
      xMin: -7,
      xMax: 7,
      yMin: -8,
      yMax: 8,
    },
  };
}

/* ==========================================================================
   Linear Algebra: Determinant, Inverse, Eigenvalues, Eigenvectors
   ========================================================================== */

function matrixToLatex(M) {
  return `\\begin{bmatrix}${M.map((r) => r.map((x) => (typeof x === 'number' ? numFmt(x) : x)).join(' & ')).join('\\\\')}\\end{bmatrix}`;
}

function solveMatrixDeterminant(M) {
  const n = M.length;
  const detVal = math.det(M);
  const steps = [];
  if (n === 2) {
    const [[a, b], [c, d]] = M;
    steps.push({
      title: 'Use the 2×2 determinant formula ad − bc',
      rule: '2×2 Determinant',
      latex: `\\det${matrixToLatex(M)} = (${a})(${d}) - (${b})(${c}) = ${numFmt(a * d)} - (${numFmt(b * c)}) = ${numFmt(detVal)}`,
    });
  } else {
    steps.push({
      title: 'Expand by cofactors along the first row',
      rule: `${n}×${n} Determinant`,
      latex: `\\det${matrixToLatex(M)} = ${numFmt(detVal)}`,
    });
  }
  return {
    category: 'Linear Algebra • Determinant',
    problemLatex: `\\det${matrixToLatex(M)}`,
    answerLatex: `${numFmt(detVal)}`,
    steps,
  };
}

function solveMatrixInverse(M) {
  const n = M.length;
  const detVal = math.det(M);
  if (Math.abs(detVal) < 1e-10) {
    throw new Error('This matrix is singular (det = 0) and does not have an inverse.');
  }
  const inv = math.inv(M);
  const steps = [
    {
      title: 'Compute the determinant det(A)',
      rule: 'Determinant',
      latex: `\\det(A) = ${numFmt(detVal)} \\neq 0 \\quad (\\text{invertible})`,
    },
  ];
  if (n === 2) {
    const [[a, b], [c, d]] = M;
    steps.push({
      title: 'Apply the 2×2 inverse formula',
      rule: 'Adjugate / det(A)',
      latex: `A^{-1} = \\frac{1}{${numFmt(detVal)}}\\begin{bmatrix}${d} & ${-b}\\\\${-c} & ${a}\\end{bmatrix} = ${matrixToLatex(inv)}`,
    });
  } else {
    steps.push({
      title: 'Compute A⁻¹ via Gauss-Jordan / adjugate method',
      rule: 'Matrix Inverse',
      latex: `A^{-1} = ${matrixToLatex(inv)}`,
    });
  }
  return {
    category: 'Linear Algebra • Matrix Inverse',
    problemLatex: `${matrixToLatex(M)}^{-1}`,
    answerLatex: matrixToLatex(inv),
    steps,
  };
}

function solveEigen(M, includeVectors = false) {
  if (M.length !== 2 || M[0].length !== 2) {
    throw new Error('Step-by-step eigenvalues/eigenvectors currently supports 2×2 matrices.');
  }
  const [[a, b], [c, d]] = M.map((r) => r.map(Number));
  const trace = a + d;
  const detVal = a * d - b * c;
  const disc = trace * trace - 4 * detVal;
  const steps = [
    {
      title: 'Form the characteristic equation det(A − λI) = 0',
      rule: 'Characteristic Equation',
      latex: `\\det\\begin{bmatrix}${a}-\\lambda & ${b}\\\\${c} & ${d}-\\lambda\\end{bmatrix} = 0`,
    },
    {
      title: 'Expand the determinant into a quadratic in λ',
      rule: 'Characteristic Polynomial',
      latex: `\\lambda^2 - (${numFmt(trace)})\\lambda + (${numFmt(detVal)}) = 0`,
    },
  ];

  if (disc < 0) {
    const re = trace / 2;
    const im = Math.sqrt(-disc) / 2;
    return {
      category: 'Linear Algebra • Eigenvalues',
      problemLatex: matrixToLatex(M),
      answerLatex: `\\lambda_1 = ${numFmt(re)} + ${numFmt(im)}i,\\; \\lambda_2 = ${numFmt(re)} - ${numFmt(im)}i`,
      steps,
    };
  }

  const l1 = (trace + Math.sqrt(disc)) / 2;
  const l2 = (trace - Math.sqrt(disc)) / 2;
  steps.push({
    title: 'Solve for λ using the quadratic formula',
    rule: 'Eigenvalues',
    latex: `\\lambda = \\frac{${numFmt(trace)} \\pm \\sqrt{${numFmt(disc)}}}{2} \\implies \\lambda_1 = ${numFmt(l1)},\\; \\lambda_2 = ${numFmt(l2)}`,
  });

  if (!includeVectors) {
    return {
      category: 'Linear Algebra • Eigenvalues',
      problemLatex: `\\text{eigenvalues}${matrixToLatex(M)}`,
      answerLatex: `\\lambda_1 = ${numFmt(l1)}, \\quad \\lambda_2 = ${numFmt(l2)}`,
      steps,
    };
  }

  const vecTex = [];
  for (const lam of [l1, l2]) {
    const r1a = a - lam;
    const r1b = b;
    let vx = 1;
    let vy = 0;
    if (Math.abs(r1b) > 1e-8) {
      vx = r1b;
      vy = -r1a;
    } else if (Math.abs(c) > 1e-8) {
      vx = d - lam;
      vy = -c;
    } else if (Math.abs(r1a) < 1e-8) {
      vx = 1;
      vy = 0;
    } else {
      vx = 0;
      vy = 1;
    }
    const scale = Math.abs(vx) > 1e-8 ? vx : vy;
    vx /= scale;
    vy /= scale;
    const vStr = `\\begin{bmatrix}${numFmt(vx)}\\\\${numFmt(vy)}\\end{bmatrix}`;
    vecTex.push(`\\lambda=${numFmt(lam)}:\\; v=${vStr}`);
    steps.push({
      title: `Solve (A − ${numFmt(lam)}I)v = 0`,
      rule: 'Eigenvector',
      latex: `\\begin{bmatrix}${numFmt(a - lam)} & ${numFmt(b)}\\\\${numFmt(c)} & ${numFmt(d - lam)}\\end{bmatrix}v = 0 \\implies v = ${vStr}`,
    });
  }

  return {
    category: 'Linear Algebra • Eigenvectors',
    problemLatex: `\\text{eigenvectors}${matrixToLatex(M)}`,
    answerLatex: vecTex.join(', \\qquad '),
    steps,
  };
}

/* ==========================================================================
   Statistics
   ========================================================================== */

function solveStatistics(nums) {
  const n = nums.length;
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((acc, x) => acc + x, 0);
  const mean = sum / n;
  const mid = Math.floor(n / 2);
  const median = n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  const counts = new Map();
  for (const x of nums) counts.set(x, (counts.get(x) || 0) + 1);
  const maxC = Math.max(...counts.values());
  const modes = maxC > 1 ? [...counts.entries()].filter(([, c]) => c === maxC).map(([v]) => v) : [];

  const sqDiffs = nums.map((x) => (x - mean) ** 2);
  const sumSq = sqDiffs.reduce((a, b) => a + b, 0);
  const popVar = sumSq / n;
  const sampleVar = n > 1 ? sumSq / (n - 1) : 0;
  const popSd = Math.sqrt(popVar);
  const sampleSd = Math.sqrt(sampleVar);

  return {
    category: 'Statistics • Descriptive Analysis',
    problemLatex: `\\{${nums.join(',\\; ')}\\}`,
    answerLatex: `\\bar{x} = ${numFmt(mean)}, \\quad \\text{median} = ${numFmt(median)}, \\quad s = ${numFmt(sampleSd)}`,
    steps: [
      {
        title: 'Sort the dataset in ascending order',
        rule: 'Ordering',
        explanation: `Total observations n = ${n}.`,
        latex: `\\{${sorted.join(',\\; ')}\\}`,
      },
      {
        title: 'Compute the Mean (average)',
        rule: 'Mean x̄ = Σx / n',
        latex: `\\bar{x} = \\frac{${nums.join('+')}}{${n}} = \\frac{${numFmt(sum)}}{${n}} = ${numFmt(mean)}`,
      },
      {
        title: 'Find the Median & Mode',
        rule: 'Center',
        latex: `\\text{Median} = ${numFmt(median)}, \\quad \\text{Mode} = ${modes.length ? modes.join(',\\; ') : '\\text{None}'}, \\quad \\text{Range} = ${numFmt(sorted[n - 1] - sorted[0])}`,
      },
      {
        title: 'Compute Variance and Standard Deviation',
        rule: 'Spread',
        latex: `\\sum (x_i - \\bar{x})^2 = ${numFmt(sumSq)} \\implies s^2 = ${numFmt(sampleVar)},\\; s = ${numFmt(sampleSd)} \\quad (\\sigma = ${numFmt(popSd)})`,
      },
    ],
  };
}

/* ==========================================================================
   Helpers
   ========================================================================== */

function safeEvalSub(expr, v, val) {
  try {
    const out = math.evaluate(expr, { [v]: val });
    return typeof out === 'number' && Number.isFinite(out) ? out : null;
  } catch {
    return null;
  }
}

function splitAdditiveTerms(expr) {
  const s = expr.replace(/\s+/g, '');
  const terms = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if ((ch === '+' || ch === '-') && depth === 0 && i > 0) {
      terms.push({ expr: s.slice(start, i) });
      start = ch === '+' ? i + 1 : i;
    }
  }
  terms.push({ expr: s.slice(start) });
  return terms.filter((t) => t.expr.length > 0);
}

function guessDerivativeRule(expr, v) {
  if (/sin|cos|tan|sec|csc|cot/.test(expr)) return 'Trig Rule';
  if (/log/.test(expr)) return 'Logarithm Rule';
  if (/e\^/.test(expr)) return 'Exponential Rule';
  if (!expr.includes(v)) return 'Constant Rule';
  if (/\)\*\(|[a-z]\*sin|[a-z]\*cos/.test(expr)) return 'Product Rule';
  return 'Power Rule';
}

/* ==========================================================================
   Quant Helpers: "3/4 of 150", "25% of 480", "200 increased by 15%", Equivalents
   ========================================================================== */

function fmtPartLatex(part) {
  const s = part.trim();
  if (s.includes('\\')) return s;
  const pct = s.match(/^([\d.]+)%$/);
  if (pct) return `${pct[1]}\\%`;
  const fr = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (fr) return `\\frac{${fr[1]}}{${fr[2]}}`;
  return s;
}

function solveOfExpression(parts, originalLatex) {
  const asciiParts = parts.map((p) => latexToAscii(p));
  const values = asciiParts.map((a) => {
    const v = Number(math.evaluate(a));
    if (!Number.isFinite(v)) {
      throw new Error(`Could not evaluate "${a}" inside the "of" expression.`);
    }
    return v;
  });

  const product = values.reduce((acc, v) => acc * v, 1);
  const fProd = parseRealFraction(String(product));
  const exactFrac = fProd && fProd.d > 1 && fProd.d <= 1000 ? fracLatex(fProd.n, fProd.d) : null;
  const prodText = numFmt(product);
  const problemLatex = parts.map(fmtPartLatex).join(' \\text{ of } ');
  const multLatex = parts.map(fmtPartLatex).join(' \\times ');

  const flow = [{ type: 'expr', latex: problemLatex }];
  const steps = [];

  // Helpful Quant equivalent cards for each fraction / percentage / decimal factor
  parts.forEach((rawPart, idx) => {
    if (idx === parts.length - 1) return; // last operand is usually the base number
    const pClean = rawPart.trim();
    const val = values[idx];
    const f = parseRealFraction(asciiParts[idx]);
    const pctStr = numFmt(val * 100) + '\\%';
    const frTex = f && f.d <= 1000 ? fracLatex(f.n, f.d) : numFmt(val);
    const isPct = /%$/.test(pClean) || /\\%$/.test(pClean);
    const isFrac = pClean.includes('/') || pClean.includes('\\frac');

    if (isPct || isFrac || (val > 0 && val < 1)) {
      const rule = isPct ? 'Percentage → Fraction' : isFrac ? 'Fraction Hint' : 'Decimal → Fraction';
      const substeps = [
        {
          text: 'Fraction ↔ Decimal ↔ Percentage equivalent',
          latex: `${frTex} = ${numFmt(val)} = ${pctStr}`,
        },
      ];
      if (isPct && f && f.d <= 1000) {
        const numPct = pClean.replace(/\\?%$/, '');
        substeps.push({
          text: 'Divide by 100 and reduce to lowest terms',
          latex: `${numPct}\\% = \\frac{${numPct}}{100} = ${frTex}`,
        });
      }
      flow.push({
        type: 'accordion',
        headerLatex: `${fmtPartLatex(pClean)} = ${frTex} \\;(${pctStr})`,
        rule,
        substeps,
        defaultOpen: idx === 0,
      });
      steps.push({
        title: rule,
        rule,
        latex: `${fmtPartLatex(pClean)} = ${frTex} = ${numFmt(val)} = ${pctStr}`,
        substeps,
      });
    }
  });

  // Explicit "of means multiply" step
  flow.push({ type: 'equation', latex: `= ${multLatex}` });
  steps.push({
    title: 'Replace "of" with multiplication (×)',
    rule: 'Of = Multiply',
    latex: multLatex,
  });

  // Mental math shortcut when 2 parts and first is a clean fraction a/b
  if (parts.length === 2) {
    const f0 = parseRealFraction(asciiParts[0]);
    const base = values[1];
    if (f0 && f0.d > 1 && f0.d <= 20 && f0.n >= 1 && f0.n < f0.d) {
      const unitPart = base / f0.d;
      const multNum = f0.n * base;
      flow.push({
        type: 'accordion',
        headerLatex: `\\frac{${f0.n} \\times ${numFmt(base)}}{${f0.d}} = \\frac{${numFmt(multNum)}}{${f0.d}} = ${prodText}`,
        rule: 'Multiply & Divide',
        substeps: [
          {
            text: `Multiply numerator ${f0.n} × ${numFmt(base)}`,
            latex: `${f0.n} \\times ${numFmt(base)} = ${numFmt(multNum)}`,
          },
          {
            text: `Divide by denominator ${f0.d}`,
            latex: `${numFmt(multNum)} \\div ${f0.d} = ${prodText}` + (exactFrac ? ` = ${exactFrac}` : ''),
          },
          {
            text: `Mental shortcut: find 1/${f0.d} first, then multiply by ${f0.n}`,
            latex: `\\frac{1}{${f0.d}} \\text{ of } ${numFmt(base)} = ${numFmt(unitPart)} \\implies ${f0.n} \\times ${numFmt(unitPart)} = ${prodText}`,
          },
        ],
        defaultOpen: true,
      });
    }
  } else {
    const numericExpr = values.map(numFmt).join(' \\times ');
    flow.push({ type: 'caption', text: `Multiply the values: ${values.map(numFmt).join(' × ')} = ${prodText}` });
    flow.push({ type: 'equation', latex: `= ${numericExpr}` });
  }

  flow.push({ type: 'result', latex: `= ${prodText}` + (exactFrac ? ` \\quad \\left(${exactFrac}\\right)` : '') });
  steps.push({
    title: 'Evaluate the product',
    rule: 'Result',
    latex: `${multLatex} = ${prodText}` + (exactFrac ? ` = ${exactFrac}` : ''),
  });

  return {
    actionLabel: 'calculate',
    category: 'Quants • Fraction / Percentage of Value',
    problemLatex,
    answerLatex: prodText + (exactFrac ? ` \\quad \\left(${exactFrac}\\right)` : ''),
    approx: exactFrac ? prodText : null,
    steps,
    flow,
    verifyLatex: `${parts.length === 2 ? `\\text{Check: } ${numFmt(values[0])} \\times ${numFmt(values[1])} = ${prodText}` : `\\text{Result: } ${prodText}`} \\;\\checkmark`,
  };
}

function solvePercentChange({ base, direction, pct }) {
  const factor = direction === 'increased' ? 1 + pct / 100 : 1 - pct / 100;
  const delta = (base * pct) / 100;
  const finalVal = base * factor;
  const fPct = parseRealFraction(`${pct}/100`);
  const fTex = fPct && fPct.d <= 1000 ? fracLatex(fPct.n, fPct.d) : numFmt(pct / 100);
  const sign = direction === 'increased' ? '+' : '-';

  const flow = [
    { type: 'expr', latex: `${numFmt(base)} \\text{ ${direction} by } ${numFmt(pct)}\\%` },
    {
      type: 'accordion',
      headerLatex: `${numFmt(pct)}\\% \\text{ of } ${numFmt(base)} = ${numFmt(delta)}`,
      rule: 'Change Amount',
      substeps: [
        {
          text: 'Convert percentage to fraction & decimal',
          latex: `${numFmt(pct)}\\% = ${fTex} = ${numFmt(pct / 100)}`,
        },
        {
          text: `Find ${numFmt(pct)}% of ${numFmt(base)}`,
          latex: `${numFmt(pct / 100)} \\times ${numFmt(base)} = ${numFmt(delta)}`,
        },
      ],
      defaultOpen: true,
    },
    {
      type: 'accordion',
      headerLatex: `\\text{Multiplier} = ${numFmt(factor)}`,
      rule: 'Direct Shortcut',
      substeps: [
        {
          text: `Multiply directly by (1 ${sign} ${numFmt(pct / 100)})`,
          latex: `${numFmt(base)} \\times ${numFmt(factor)} = ${numFmt(finalVal)}`,
        },
      ],
      defaultOpen: false,
    },
    { type: 'equation', latex: `= ${numFmt(base)} ${sign} ${numFmt(delta)}` },
    { type: 'result', latex: `= ${numFmt(finalVal)}` },
  ];

  return {
    actionLabel: 'calculate',
    category: `Quants • Percentage ${direction === 'increased' ? 'Increase' : 'Decrease'}`,
    problemLatex: `${numFmt(base)} \\text{ ${direction} by } ${numFmt(pct)}\\%`,
    answerLatex: numFmt(finalVal),
    steps: [
      { title: 'Find percentage change amount', rule: 'Change', latex: `${numFmt(pct)}\\% \\text{ of } ${numFmt(base)} = ${numFmt(delta)}` },
      { title: `${direction === 'increased' ? 'Add to' : 'Subtract from'} original value`, rule: 'Result', latex: `${numFmt(base)} ${sign} ${numFmt(delta)} = ${numFmt(finalVal)}` },
    ],
    flow,
  };
}

function solveSingleEquivalent(input) {
  const isPct = /%$/.test(input);
  const rawNum = Number(input.replace(/\\?%$/, ''));
  if (!Number.isFinite(rawNum)) return solveArithmetic(input, latexToAscii(input));
  const dec = isPct ? rawNum / 100 : rawNum;
  const pct = dec * 100;
  const f = parseRealFraction(String(dec));
  const frTex = f && f.d <= 10000 ? fracLatex(f.n, f.d) : numFmt(dec);

  return {
    actionLabel: 'convert',
    category: 'Quants • Fraction ↔ Decimal ↔ % Equivalent',
    problemLatex: isPct ? `${numFmt(rawNum)}\\%` : numFmt(rawNum),
    answerLatex: `${frTex} \\quad = \\quad ${numFmt(dec)} \\quad = \\quad ${numFmt(pct)}\\%`,
    steps: [
      {
        title: isPct ? 'Convert percentage to decimal (÷ 100)' : 'Convert decimal to percentage (× 100)',
        rule: 'Conversion',
        latex: isPct ? `${numFmt(rawNum)}\\% = \\frac{${numFmt(rawNum)}}{100} = ${numFmt(dec)}` : `${numFmt(dec)} \\times 100 = ${numFmt(pct)}\\%`,
      },
      {
        title: 'Write as a simplified fraction',
        rule: 'Lowest Terms',
        latex: `${numFmt(dec)} = ${frTex}`,
      },
    ],
    flow: [
      { type: 'expr', latex: isPct ? `${numFmt(rawNum)}\\%` : numFmt(rawNum) },
      {
        type: 'accordion',
        headerLatex: `\\text{Fraction} = ${frTex}`,
        rule: 'Exact Fraction',
        substeps: [
          {
            text: isPct ? 'Write over 100 and divide by GCD' : 'Convert decimal to fraction in lowest terms',
            latex: isPct ? `\\frac{${numFmt(rawNum)}}{100} = ${frTex}` : `${numFmt(dec)} = ${frTex}`,
          },
        ],
        defaultOpen: true,
      },
      {
        type: 'accordion',
        headerLatex: `\\text{Percentage} = ${numFmt(pct)}\\%`,
        rule: 'Percentage',
        substeps: [
          { text: 'Multiply the decimal form by 100', latex: `${numFmt(dec)} \\times 100 = ${numFmt(pct)}\\%` },
        ],
        defaultOpen: true,
      },
      { type: 'result', latex: `${frTex} = ${numFmt(dec)} = ${numFmt(pct)}\\%` },
    ],
  };
}

