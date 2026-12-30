function tokenize(raw) {
  const tokens = [];
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Numbers
    if (/\d/.test(ch) || ch === ".") {
      const match = raw.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!match) throw new Error("Invalid number");
      i += match[0].length;
      if (raw[i] === ".") throw new Error("Too many decimal points");
      tokens.push({ type: "num", val: Number(match[0]) });
      continue;
    }

    // π constant
    if (ch === "π") {
      tokens.push({ type: "constant", val: Math.PI });
      i++;
      continue;
    }

    // Identifiers: function names and constant 'e'
    if (/[a-zA-Z]/.test(ch)) {
      let name = "";
      while (i < raw.length && /[a-zA-Z]/.test(raw[i])) name += raw[i++];
      if (name === "x") tokens.push({ type: "variable" });
      else if (name === "pi") tokens.push({ type: "constant", val: Math.PI });
      else if (name === "e") {
        tokens.push({ type: "constant", val: Math.E });
      } else {
        tokens.push({ type: "fn", val: name.toLowerCase() });
      }
      continue;
    }

    // Operators & parentheses
    if (ch === "+") {
      tokens.push({ type: "op", val: "+" });
      i++;
      continue;
    }
    if (ch === "-") {
      tokens.push({ type: "op", val: "-" });
      i++;
      continue;
    }
    if (ch === "×" || ch === "*") {
      tokens.push({ type: "op", val: "*" });
      i++;
      continue;
    }
    if (ch === "÷" || ch === "/") {
      tokens.push({ type: "op", val: "/" });
      i++;
      continue;
    }
    if (ch === "^") {
      tokens.push({ type: "op", val: "^" });
      i++;
      continue;
    }
    if (ch === "%") {
      tokens.push({ type: "op", val: "%" });
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i++;
      continue;
    }
    throw new Error("Unexpected character " + ch);
  }
  const output = [];
  for (const token of tokens) {
    const prev = output[output.length - 1];
    if (
      ["num", "constant", "variable", "rparen"].includes(prev?.type) &&
      ["variable", "constant", "fn", "lparen", "num"].includes(token.type) &&
      !(token.type === "num" && prev.type === "num")
    )
      output.push({ type: "op", val: "*" });
    output.push(token);
  }
  return output;
}

class Parser {
  constructor(tokens, angleMode) {
    this.t = tokens;
    this.i = 0;
    this.deg = angleMode !== "RAD";
  }

  peek() {
    return this.t[this.i];
  }
  next() {
    return this.t[this.i++];
  }

  toRad(a) {
    return this.deg ? (a * Math.PI) / 180 : a;
  }
  fromRad(a) {
    return this.deg ? (a * 180) / Math.PI : a;
  }

  parse() {
    const val = this.expr();
    if (this.i < this.t.length) throw new Error("Unexpected character");
    return val;
  }

  expr() {
    return this.addSub();
  }

  binary(op, a, b) {
    if ((op === "/" || op === "%") && b === 0)
      throw new Error("Division by zero");
    const result = {
      "+": () => a + b,
      "-": () => a - b,
      "*": () => a * b,
      "/": () => a / b,
      "%": () => a % b,
      "^": () => a ** b,
    }[op]();
    if (!Number.isFinite(result)) throw new Error("Result is not finite");
    return result;
  }

  chain(next, ops) {
    let value = next.call(this);
    while (ops.includes(this.peek()?.val)) {
      const op = this.next().val;
      value = this.binary(op, value, next.call(this));
    }
    return value;
  }
  addSub() {
    return this.chain(this.mulDiv, ["+", "-"]);
  }
  mulDiv() {
    return this.chain(this.unary, ["*", "/", "%"]);
  }
  unary() {
    if (this.peek()?.val === "-") {
      this.next();
      return this.binary("-", this.number(0), this.unary());
    }
    if (this.peek()?.val === "+") {
      this.next();
      return this.unary();
    }
    const base = this.call();
    if (this.peek()?.val !== "^") return base;
    this.next();
    return this.binary("^", base, this.unary());
  }
  number(value) {
    return value;
  }

  call() {
    if (this.peek()?.type === "fn") {
      const name = this.next().val;
      if (this.peek()?.type !== "lparen")
        throw new Error(`Expected '(' after ${name}`);
      this.next(); // consume (
      const arg = this.expr();
      if (this.peek()?.type !== "rparen") throw new Error("Missing closing )");
      this.next(); // consume )
      return this.applyFn(name, arg);
    }
    return this.primary();
  }

  applyFn(name, arg) {
    switch (name) {
      case "sin":
        return Math.sin(this.toRad(arg));
      case "cos":
        return Math.cos(this.toRad(arg));
      case "tan": {
        const r = this.toRad(arg);
        if (Math.abs(Math.cos(r)) < 1e-14)
          throw new Error("Undefined (tangent at 90°/270°)");
        return Math.tan(r);
      }
      case "asin":
        if (arg < -1 || arg > 1)
          throw new Error("Domain error: |x| ≤ 1 required for asin");
        return this.fromRad(Math.asin(arg));
      case "acos":
        if (arg < -1 || arg > 1)
          throw new Error("Domain error: |x| ≤ 1 required for acos");
        return this.fromRad(Math.acos(arg));
      case "atan":
        return this.fromRad(Math.atan(arg));
      case "sqrt":
        if (arg < 0) throw new Error("Domain error: √ requires x ≥ 0");
        return Math.sqrt(arg);
      case "cbrt":
        return Math.cbrt(arg);
      case "log":
        if (arg <= 0) throw new Error("Domain error: log requires x > 0");
        return Math.log10(arg);
      case "ln":
        if (arg <= 0) throw new Error("Domain error: ln requires x > 0");
        return Math.log(arg);
      case "abs":
        return Math.abs(arg);
      case "fact": {
        if (!Number.isInteger(arg) || arg < 0)
          throw new Error("Factorial requires a non-negative integer");
        if (arg > 170) throw new Error("Factorial overflow (n > 170)");
        let r = 1;
        for (let k = 2; k <= arg; k++) r *= k;
        return r;
      }
      default:
        throw new Error(`Unknown function: ${name}`);
    }
  }

  primary() {
    const tok = this.peek();
    if (!tok) throw new Error("Unexpected end of expression");
    if (tok.type === "num" || tok.type === "constant") {
      this.next();
      return this.number(tok.val);
    }
    if (tok.type === "variable") {
      this.next();
      if (this.x === undefined) throw new Error("Use Equations or Graph for x");
      return this.x;
    }
    if (tok.type === "lparen") {
      this.next();
      const val = this.expr();
      if (this.peek()?.type !== "rparen") throw new Error("Missing closing )");
      this.next();
      return val;
    }
    throw new Error(`Unexpected token: ${tok.val}`);
  }
}

export function normalize(text) {
  return text
    .trim()
    .replace(/[−–—]/g, "-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/√\s*\(/g, "sqrt(")
    .replace(/√(\d+(?:\.\d+)?)/g, "sqrt($1)")
    .replace(/X/g, "x");
}

function tokensFor(text) {
  if (text.length > 400) throw new Error("Limit expressions to 400 characters");
  return tokenize(normalize(text));
}
function round(value) {
  if (!Number.isFinite(value)) throw new Error("Result is not finite");
  return Number(value.toPrecision(15));
}
export function evaluate(expr, mode = "DEG") {
  if (!expr?.trim()) return null;
  return round(new Parser(tokensFor(expr), mode).parse());
}
export function compile(expr, mode) {
  const tokens = tokensFor(expr);
  return (x) => {
    const parser = new Parser(tokens, mode);
    parser.x = x;
    return round(parser.parse());
  };
}

// Keep polynomial coefficients in ascending order [constant, linear, quadratic].
class Polynomial extends Parser {
  x = [0, 1, 0];
  number(value) {
    return [value, 0, 0];
  }
  applyFn(name, [n, b, a]) {
    if (a || b) throw new Error("Use Graph for functions of x");
    return this.number(super.applyFn(name, n));
  }
  binary(op, left, right) {
    const [c, b, a] = left,
      [f, e, d] = right;
    if (op === "+" || op === "-")
      return left.map((v, i) => super.binary(op, v, right[i]));
    if (op === "*") {
      if ((a && (d || e)) || (b && d)) throw new Error("Maximum degree is two");
      return [c * f, b * f + c * e, a * f + b * e + c * d];
    }
    if (d || e)
      throw new Error("Variable denominators and exponents are unsupported");
    if (op === "/") return left.map((v) => super.binary("/", v, f));
    if (!a && !b) return this.number(super.binary(op, c, f));
    if (op === "^" && f === 2) return this.binary("*", left, left);
    if (op === "^" && f === 1) return left;
    if (op === "^" && f === 0) return this.number(1);
    throw new Error("Use a linear or quadratic equation");
  }
}

export function solve(text, mode = "DEG") {
  const sides = normalize(text).split("=");
  if (sides.length !== 2 || sides.some((side) => !side.trim()))
    throw new Error("Enter both sides of an equation");
  const parser = new Polynomial(
    tokensFor("(" + sides[0] + ")-(" + sides[1] + ")"),
    mode,
  );
  const [c, b, a] = parser.parse().map(round);
  if (!a && !b)
    return {
      answer: c ? "No solution" : "All real numbers",
      steps: ["Collect like terms to get 0 = " + -c],
    };
  if (!a) {
    const value = round(-c / b);
    return {
      answer: "x = " + value,
      value,
      steps: [
        "Collect like terms: " + b + "x = " + -c,
        "Divide both sides by " + b,
      ],
    };
  }
  const delta = round(b * b - 4 * a * c);
  const steps = [
    "Collect terms: a = " + a + ", b = " + b + ", c = " + c,
    "Discriminant b² − 4ac = " + delta,
  ];
  if (delta < 0) return { answer: "No real roots", steps };
  steps.push("Use x = (−b ± √" + delta + ") / (" + 2 * a + ")");
  const q = -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(delta));
  const roots =
    delta === 0
      ? [round(-b / (2 * a))]
      : [round(q / a), round(c / q)].sort((x, y) => x - y);
  return { answer: "x = " + roots.join(" or "), steps, roots };
}
