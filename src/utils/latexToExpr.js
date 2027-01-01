/**
 * Converts MathLive / KaTeX LaTeX strings into clean structured forms
 * that nerdamer & mathjs can process reliably.
 */

export function cleanLatex(raw) {
  return String(raw || '')
    .replace(/\\placeholder\{\}/g, '')
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\!/g, '')
    .replace(/\\:/g, ' ')
    .replace(/\\quad/g, ' ')
    .trim();
}

export function extractMatrix(latex) {
  const m = latex.match(/\\begin\{[bpv]?matrix\}([\s\S]*?)\\end\{[bpv]?matrix\}/);
  if (!m) return null;
  const rows = m[1]
    .split(/\\\\/)
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) =>
      r
        .split('&')
        .map((cell) => latexToAscii(cell.trim()))
        .map((c) => {
          const val = Number(c);
          return Number.isFinite(val) ? val : c;
        })
    );
  return rows;
}

export function extractDefiniteIntegral(latex) {
  const s = cleanLatex(latex);
  const m = s.match(
    /\\int_\{([^}]+)\}\^\{([^}]+)\}\s*([\s\S]*?)\s*d([a-zA-Z])$/
  ) || s.match(/\\int_([^{\s]+)\^([^{\s]+)\s*([\s\S]*?)\s*d([a-zA-Z])$/);
  if (!m) return null;
  return {
    lower: latexToAscii(m[1]),
    upper: latexToAscii(m[2]),
    integrand: latexToAscii(m[3].trim()),
    integrandLatex: m[3].trim(),
    variable: m[4],
  };
}

export function extractIndefiniteIntegral(latex) {
  const s = cleanLatex(latex);
  const m = s.match(/\\int\s*([\s\S]*?)\s*d([a-zA-Z])$/);
  if (!m || s.includes('\\int_')) return null;
  return {
    integrand: latexToAscii(m[1].trim()),
    integrandLatex: m[1].trim(),
    variable: m[2],
  };
}

export function extractDerivative(latex) {
  const s = cleanLatex(latex);
  const m = s.match(/\\frac\{d\}\{d([a-zA-Z])\}\s*\(([\s\S]+)\)$/) ||
    s.match(/\\frac\{d\}\{d([a-zA-Z])\}\s*([\s\S]+)$/) ||
    s.match(/\\frac\{\\partial\}\{\\partial\s*([a-zA-Z])\}\s*\(([\s\S]+)\)$/);
  if (!m) return null;
  return {
    variable: m[1],
    expr: latexToAscii(m[2].trim()),
    exprLatex: m[2].trim(),
  };
}

export function extractSecondDerivative(latex) {
  const s = cleanLatex(latex);
  const m = s.match(/\\frac\{d\^2\}\{d([a-zA-Z])\^2\}\s*\(([\s\S]+)\)$/) ||
    s.match(/\\frac\{d\^2\}\{d([a-zA-Z])\^2\}\s*([\s\S]+)$/);
  if (!m) return null;
  return {
    variable: m[1],
    expr: latexToAscii(m[2].trim()),
    exprLatex: m[2].trim(),
  };
}

export function extractLimit(latex) {
  const s = cleanLatex(latex);
  const m = s.match(/\\lim_\{([a-zA-Z])\s*\\to\s*([^}]+)\}\s*([\s\S]+)$/);
  if (!m) return null;
  return {
    variable: m[1],
    point: latexToAscii(m[2].trim()),
    pointLatex: m[2].trim(),
    expr: latexToAscii(m[3].trim()),
    exprLatex: m[3].trim(),
  };
}

export function extractSummation(latex) {
  const s = cleanLatex(latex);
  const m = s.match(/\\sum_\{([a-zA-Z])=([^}]+)\}\^\{([^}]+)\}\s*([\s\S]+)$/);
  if (!m) return null;
  return {
    variable: m[1],
    lower: latexToAscii(m[2].trim()),
    upper: latexToAscii(m[3].trim()),
    expr: latexToAscii(m[4].trim()),
    exprLatex: m[4].trim(),
  };
}

export function extractLinePoints(raw) {
  const s = cleanLatex(raw)
    .replace(/\\text\{[^}]*\}/g, ' ')
    .replace(/\bline\b/i, ' ')
    .trim();
  const pts = [...s.matchAll(/\(\s*([^,()]+)\s*,\s*([^,()]+)\s*\)/g)];
  if (pts.length !== 2) return null;
  const x1 = latexToAscii(pts[0][1]);
  const y1 = latexToAscii(pts[0][2]);
  const x2 = latexToAscii(pts[1][1]);
  const y2 = latexToAscii(pts[1][2]);
  return { x1, y1, x2, y2 };
}

export function extractInequality(raw) {
  const s = cleanLatex(raw)
    .replace(/\\ge/g, '>=')
    .replace(/\\geq/g, '>=')
    .replace(/\\le/g, '<=')
    .replace(/\\leq/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=');
  const m = s.match(/^([\s\S]+?)(>=|<=|>|<)([\s\S]+)$/);
  if (!m) return null;
  return {
    lhs: latexToAscii(m[1]),
    op: m[2],
    rhs: latexToAscii(m[3]),
  };
}

export function extractNumberList(raw) {
  const s = cleanLatex(raw)
    .replace(/\\text\{[^}]*\}/g, '')
    .replace(/^stats\s*\(/i, '')
    .replace(/\)$/, '')
    .trim();
  if (!s.includes(',')) return null;
  const parts = s.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isFinite(n))) return null;
  return nums;
}

/** Convert braced LaTeX argument recursively. */
function replaceCommandWithArgs(input, cmd, numArgs, replacer) {
  let str = input;
  const needle = '\\' + cmd;
  let safety = 0;
  while (str.includes(needle) && safety++ < 60) {
    const idx = str.indexOf(needle);
    // Ensure not a prefix of a longer command (e.g. \in vs \int)
    const after = str[idx + needle.length] || '';
    if (/[a-zA-Z]/.test(after) && after !== '{') {
      // avoid infinite loop
      break;
    }
    let pos = idx + needle.length;
    const args = [];
    let ok = true;
    for (let a = 0; a < numArgs; a++) {
      while (str[pos] === ' ') pos++;
      if (str[pos] === '{') {
        let depth = 0;
        const start = pos + 1;
        while (pos < str.length) {
          if (str[pos] === '{') depth++;
          else if (str[pos] === '}') {
            depth--;
            if (depth === 0) break;
          }
          pos++;
        }
        if (depth !== 0) {
          ok = false;
          break;
        }
        args.push(str.slice(start, pos));
        pos++;
      } else if (pos < str.length) {
        args.push(str[pos]);
        pos++;
      } else {
        ok = false;
        break;
      }
    }
    if (!ok) break;
    str = str.slice(0, idx) + replacer(...args) + str.slice(pos);
  }
  return str;
}

export function latexToAscii(raw) {
  let s = cleanLatex(raw);
  if (!s) return '';

  // Remove \text{...} wrappers keeping content
  s = replaceCommandWithArgs(s, 'text', 1, (a) => ` ${a.trim()} `);
  s = replaceCommandWithArgs(s, 'mathrm', 1, (a) => ` ${a.trim()} `);
  s = replaceCommandWithArgs(s, 'operatorname', 1, (a) => ` ${a.trim()} `);

  // Natural-language "of" -> multiplication (handles MathLive "\frac{3}{4}of150" too)
  s = s.replace(/\\?\b(of)\b/gi, ' * ');
  s = s.replace(/(\}|\)|\d|%|\\?%)\s*o\s*\\?cdot?\s*f\s*(\d|\\frac|\(|\\sqrt)/gi, '$1 * $2');
  s = s.replace(/(\}|\)|\d|%|\\?%)\s*of\s*(\d|\\frac|\(|\\sqrt)/gi, '$1 * $2');

  // Fractions: \frac{a}{b} -> ((a)/(b))
  s = replaceCommandWithArgs(s, 'frac', 2, (a, b) => `((${a})/(${b}))`);
  s = replaceCommandWithArgs(s, 'dfrac', 2, (a, b) => `((${a})/(${b}))`);

  // Roots: \sqrt[n]{x} and \sqrt{x}
  s = s.replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, '(($2)^(1/($1)))');
  s = replaceCommandWithArgs(s, 'sqrt', 1, (a) => `sqrt(${a})`);

  // Degrees: 45^{\circ} -> (45*pi/180)
  s = s.replace(/(\d+(?:\.\d+)?)\s*\^\s*\{\s*\\circ\s*\}/g, '(($1)*pi/180)');
  s = s.replace(/(\d+(?:\.\d+)?)\s*\^\\circ/g, '(($1)*pi/180)');
  s = s.replace(/(\d+(?:\.\d+)?)\s*°/g, '(($1)*pi/180)');

  // Logs with base: \log_{b}(x) -> (log(x)/log(b))
  s = s.replace(/\\log_\{([^}]+)\}\s*\(([^)]+)\)/g, '(log($2)/log($1))');
  s = s.replace(/\\log_([0-9a-zA-Z]+)\s*\(([^)]+)\)/g, '(log($2)/log($1))');

  // Named functions
  s = s
    .replace(/\\ln\b/g, 'log')
    .replace(/\\log\b/g, 'log10')
    .replace(/\\sin\^2\s*\(([^)]+)\)/g, '(sin($1))^2')
    .replace(/\\cos\^2\s*\(([^)]+)\)/g, '(cos($1))^2')
    .replace(/\\tan\^2\s*\(([^)]+)\)/g, '(tan($1))^2')
    .replace(/\\sin\b/g, 'sin')
    .replace(/\\cos\b/g, 'cos')
    .replace(/\\tan\b/g, 'tan')
    .replace(/\\cot\b/g, 'cot')
    .replace(/\\csc\b/g, 'csc')
    .replace(/\\sec\b/g, 'sec')
    .replace(/\\arcsin\b/g, 'asin')
    .replace(/\\arccos\b/g, 'acos')
    .replace(/\\arctan\b/g, 'atan')
    .replace(/\\sinh\b/g, 'sinh')
    .replace(/\\cosh\b/g, 'cosh')
    .replace(/\\tanh\b/g, 'tanh')
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi\b/g, 'pi')
    .replace(/\\theta\b/g, 'theta')
    .replace(/\\alpha\b/g, 'alpha')
    .replace(/\\beta\b/g, 'beta')
    .replace(/\\gamma\b/g, 'gamma')
    .replace(/\\infty/g, 'Infinity')
    .replace(/\\%/g, '/100')
    .replace(/%/g, '/100')
    .replace(/·/g, '*')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/−/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');

  // Absolute value |...|
  s = s.replace(/\|([^|]+)\|/g, 'abs($1)');

  // Curly braces left from exponents x^{2} -> x^(2)
  s = s.replace(/\{/g, '(').replace(/\}/g, ')');

  // Handle implicit multiplication carefully: 2x -> 2*x, )x -> )*x, )( -> )*(, x( -> x*( (not fn names)
  const fnNames = new Set([
    'sin', 'cos', 'tan', 'cot', 'csc', 'sec',
    'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh',
    'log', 'log10', 'sqrt', 'cbrt', 'abs', 'exp',
  ]);
  s = s.replace(/(\d)([a-zA-Z(])/g, '$1*$2');
  s = s.replace(/(\))(\d|[a-zA-Z(])/g, '$1*$2');
  s = s.replace(/([a-zA-Z]+)\(/g, (full, word) => {
    if (fnNames.has(word)) return full;
    if (word === 'pi' || word === 'theta') return `${word}*(`;
    if (word.length === 1) return `${word}*(`;
    return full;
  });

  // Clean accidental duplicate spaces or spaces around operators
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

/**
 * Parse natural-language Quant "of" expressions such as:
 *   "3/4 of 150", "\frac{3}{4} \text{ of } 150", "25% of 480", "20% of 50% of 400"
 */
export function extractOfExpression(raw) {
  let s = cleanLatex(raw);
  if (!s) return null;
  s = replaceCommandWithArgs(s, 'text', 1, (a) => ` ${a.trim()} `);
  s = replaceCommandWithArgs(s, 'mathrm', 1, (a) => ` ${a.trim()} `);
  s = replaceCommandWithArgs(s, 'operatorname', 1, (a) => ` ${a.trim()} `);
  // Handle MathLive splitting "of" into "o f" or "of" glued between fraction/percent and number
  s = s.replace(/(\}|\)|\d|\\?%)\s*o\s*\\?cdot?\s*f\s*(\d|\\frac|\(|\\sqrt|-)/gi, '$1 of $2');
  s = s.replace(/(\}|\)|\d|\\?%)\s*of\s*(\d|\\frac|\(|\\sqrt|-)/gi, '$1 of $2');
  s = s.replace(/\s+/g, ' ').trim();

  if (!/\bof\b/i.test(s)) return null;
  const parts = s.split(/\s+of\s+/i).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  return parts;
}

/**
 * Parse "200 increased by 15%" / "200 decreased by 15%"
 */
export function extractPercentChange(raw) {
  let s = cleanLatex(raw);
  if (!s) return null;
  s = replaceCommandWithArgs(s, 'text', 1, (a) => ` ${a.trim()} `);
  s = replaceCommandWithArgs(s, 'mathrm', 1, (a) => ` ${a.trim()} `);
  s = s.replace(/\s+/g, ' ').trim();

  const m = s.match(/^([\d.,]+)\s+(increased|decreased)\s+by\s+([\d.,]+)\s*\\?%$/i);
  if (!m) return null;
  return {
    base: Number(m[1].replace(/,/g, '')),
    direction: m[2].toLowerCase(),
    pct: Number(m[3].replace(/,/g, '')),
  };
}

export function safeNerdamerTeX(exprOrObj) {
  try {
    if (typeof exprOrObj === 'string') return exprOrObj;
    return exprOrObj.toTeX();
  } catch {
    return String(exprOrObj);
  }
}

export function escapeLatexText(str) {
  return String(str).replace(/([_%&#{}])/g, '\\$1');
}
