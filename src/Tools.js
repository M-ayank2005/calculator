import { useState } from "react";
import { ArrowLeftRight, Minus, Plus } from "lucide-react";
import Scanner from "./Scanner";
import { compile, evaluate, solve } from "./math";

export function Solver({ photo, mode, save, sendResult, copy }) {
  const [text, setText] = useState("");
  const [solution, setSolution] = useState(null);
  function edit(value) {
    setText(value);
    setSolution(null);
  }
  function submit(e) {
    e.preventDefault();
    try {
      if (!text.trim()) throw new Error("Enter a calculation first");
      const answer = text.includes("=")
        ? solve(text, mode)
        : { value: evaluate(text, mode), steps: [] };
      answer.answer = answer.answer ?? String(answer.value);
      setSolution(answer);
      save(text, answer.answer);
    } catch (e) {
      setSolution({ error: e.message });
    }
  }
  return (
    <>
      <h1>{photo ? "Photo solve" : "Equation solver"}</h1>
      {photo ? (
        <Scanner onText={edit} />
      ) : (
        <p>
          Solve a linear or quadratic equation in x, or evaluate an expression.
          Use ^ for powers and * for multiplication.
        </p>
      )}
      <form onSubmit={submit}>
        <label>
          Expression · {mode}
          <input
            value={text}
            maxLength={390}
            onChange={(e) => edit(e.target.value)}
            placeholder="2x + 5 = 17"
            spellCheck={false}
          />
        </label>
        <div className="row">
          <button className="action orange">Solve</button>
          {!photo &&
            ["3x − 8 = 10", "x² − 5x + 6 = 0"].map((s) => (
              <button
                className="sample"
                type="button"
                key={s}
                onClick={() => edit(s)}
              >
                {s}
              </button>
            ))}
        </div>
      </form>
      {solution &&
        (solution.error ? (
          <p role="alert">{solution.error}</p>
        ) : (
          <div className="answer">
            <strong>{solution.answer}</strong>
            {solution.steps.map((s) => (
              <p key={s}>{s}</p>
            ))}
            <div className="row">
              <button onClick={() => copy(solution.answer)}>Copy answer</button>
              {(
                solution.roots ??
                (solution.value != null ? [solution.value] : [])
              ).map((r) => (
                <button key={r} onClick={() => sendResult(String(r))}>
                  Use {r}
                </button>
              ))}
            </div>
          </div>
        ))}
    </>
  );
}
const categories = {
  Length: {
    m: 1,
    km: 1000,
    cm: 0.01,
    mm: 0.001,
    miles: 1609.344,
    feet: 0.3048,
    inches: 0.0254,
    yards: 0.9144,
  },
  Mass: { kg: 1, g: 0.001, mg: 0.000001, lb: 0.45359237, oz: 0.028349523125 },
  Temperature: { "°C": 1, "°F": 5 / 9, K: 1 },
  Speed: { "km/h": 1, "m/s": 3.6, mph: 1.609344 },
  Area: {
    "m²": 1,
    "km²": 1e6,
    "ft²": 0.09290304,
    acres: 4046.8564224,
    hectares: 1e4,
  },
  Volume: { litres: 1, ml: 0.001, "US gallons": 3.785411784, "m³": 1000 },
  Time: { seconds: 1, minutes: 60, hours: 3600, days: 86400 },
  Data: {
    bytes: 1,
    KB: 1000,
    MB: 1e6,
    GB: 1e9,
    KiB: 1024,
    MiB: 1048576,
    GiB: 1073741824,
  },
};
export function convert(value, category, from, to) {
  const units = categories[category],
    offset = { "°F": 32, K: 273.15 };
  return Number(
    (
      ((value - (offset[from] || 0)) * units[from]) / units[to] +
      (offset[to] || 0)
    ).toPrecision(12),
  );
}
export function Converter({ copy, sendResult }) {
  const [category, setCategory] = useState("Length");
  const [pair, setPair] = useState(["m", "km"]);
  const [value, setValue] = useState("1");
  const result = convert(value, category, ...pair);
  const options = (obj) =>
    Object.keys(obj).map((k) => <option key={k}>{k}</option>);
  function unit(i) {
    return (
      <label>
        {i ? "To" : "From"}
        <select
          value={pair[i]}
          onChange={(e) =>
            setPair(pair.map((k, j) => (i === j ? e.target.value : k)))
          }
        >
          {options(categories[category])}
        </select>
      </label>
    );
  }
  return (
    <>
      <h1>Unit converter</h1>
      <label>
        Category
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPair(Object.keys(categories[e.target.value]).slice(0, 2));
          }}
        >
          {options(categories)}
        </select>
      </label>
      <label>
        Amount
        <input
          type="number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <div className="row units">
        {unit(0)}
        <button
          aria-label="Swap units"
          onClick={() => setPair([...pair].reverse())}
        >
          <ArrowLeftRight />
        </button>
        {unit(1)}
      </div>
      {value !== "" && Number.isFinite(result) && (
        <div className="answer">
          <strong>
            {result} {pair[1]}
          </strong>
          <div className="row">
            <button onClick={() => copy(String(result))}>Copy</button>
            <button onClick={() => sendResult(String(result))}>
              Use in calculator
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function Graph({ mode, changeMode }) {
  const [expr, setExpr] = useState("x^2 - 4");
  const [scale, setScale] = useState(1);
  const [point, setPoint] = useState(0);
  let path = "",
    error = "",
    value,
    pen = false;
  try {
    const fn = compile(expr, mode);
    for (let i = -300; i <= 300; i++) {
      try {
        const y = (-fn((i * scale) / 30) * 30) / scale;
        if (Math.abs(y) > 170) {
          pen = false;
          continue;
        }
        path += (pen ? "L" : "M") + i + " " + y.toFixed(3);
        pen = true;
      } catch (e) {
        error = e.message;
        pen = false;
      }
    }
    try {
      value = fn(point);
    } catch {}
  } catch (e) {
    error = e.message;
  }
  return (
    <>
      <h1>Function graph</h1>
      <label>
        f(x)
        <input
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          maxLength={150}
        />
      </label>
      <div className="row">
        {["sin(x)", "x^2 - 4", "1/x"].map((s) => (
          <button className="sample" key={s} onClick={() => setExpr(s)}>
            {s}
          </button>
        ))}
        <button onClick={() => changeMode(mode === "DEG" ? "RAD" : "DEG")}>
          {mode}
        </button>
      </div>
      <svg
        className="plot"
        viewBox="-300 -150 600 300"
        role="img"
        aria-label={"Graph of " + expr}
      >
        <defs>
          <pattern
            id="grid"
            width="30"
            height="30"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 30V0H30"
              fill="none"
              stroke="currentColor"
              opacity=".25"
            />
          </pattern>
        </defs>
        <rect x="-300" y="-150" width="600" height="300" fill="url(#grid)" />
        <path d="M-300 0H300 M0 -150V150" stroke="currentColor" />
        <path d={path} fill="none" stroke="#e9511b" strokeWidth="3" />
        {value !== undefined && (
          <circle
            r="5"
            cx={(point * 30) / scale}
            cy={(-value * 30) / scale}
            fill="currentColor"
          />
        )}
      </svg>
      {!path && <p role="alert">{error || "Outside this view. Zoom out."}</p>}
      <div className="row">
        <button
          aria-label="Zoom out"
          onClick={() => setScale(Math.min(1024, scale * 2))}
        >
          <Minus />
        </button>
        {scale} per square
        <button
          aria-label="Zoom in"
          onClick={() => setScale(Math.max(1 / 128, scale / 2))}
        >
          <Plus />
        </button>
      </div>
      <label>
        x = {point} · f(x) = {value ?? "undefined"}
        <input
          type="range"
          min={-10 * scale}
          max={10 * scale}
          step={scale / 20}
          value={point}
          onChange={(e) => setPoint(+e.target.value)}
        />
      </label>
    </>
  );
}
