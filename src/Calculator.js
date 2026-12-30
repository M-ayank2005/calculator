import { useEffect, useRef, useState } from "react";
import { Copy, Delete } from "lucide-react";
import { evaluate } from "./math";

const labels = {
  AC: "All clear",
  "±": "Toggle sign",
  "%": "Percent",
  "÷": "Divide",
  "×": "Multiply",
  "−": "Subtract",
  "+": "Add",
  "=": "Equals",
  ".": "Decimal point",
  del: "Backspace",
  "2nd": "Toggle second function",
  MC: "Clear memory",
  MR: "Recall memory",
  MS: "Store in memory",
  "M+": "Add to memory",
  "M−": "Subtract from memory",
};
const functions = [
  "2nd",
  "(",
  ")",
  "sin",
  "cos",
  "tan",
  "x²",
  "xʸ",
  "√",
  "log",
  "ln",
  "|x|",
  "π",
  "e",
  "n!",
];
const alternate = [
  "2nd",
  "(",
  ")",
  "asin",
  "acos",
  "atan",
  "x³",
  "xʸ",
  "∛",
  "10ˣ",
  "eˣ",
  "|x|",
  "π",
  "e",
  "n!",
];
const codes = {
  "x²": "^2",
  "x³": "^3",
  xʸ: "^",
  "√": "sqrt(",
  "∛": "cbrt(",
  "10ˣ": "10^(",
  eˣ: "e^(",
  "|x|": "abs(",
  "n!": "fact(",
  "−": "-",
  "*": "×",
  "/": "÷",
};
const keypad = [
  "AC",
  "±",
  "%",
  "÷",
  "7",
  "8",
  "9",
  "×",
  "4",
  "5",
  "6",
  "−",
  "1",
  "2",
  "3",
  "+",
  "del",
  "0",
  ".",
  "=",
];
const segments = [
  "abcdef",
  "bc",
  "abdeg",
  "abcdg",
  "bcfg",
  "acdfg",
  "acdefg",
  "abc",
  "abcdefg",
  "abcdfg",
];
function Digits({ value }) {
  if (!/^\d{1,10}$/.test(value)) return value;
  return (
    <span className="digits" aria-hidden>
      {[...value].map((n, i) => (
        <span className="unit" key={i}>
          {[..."abcdefg"].map((id) => (
            <i
              key={id}
              className={id + (segments[n].includes(id) ? " lit" : "")}
            />
          ))}
        </span>
      ))}
    </span>
  );
}

export default function Calculator({
  mode,
  changeMode,
  save,
  copy,
  paused,
  load,
  notify,
}) {
  const [expr, setExpr] = useState("");
  const [previous, setPrevious] = useState("");
  const [second, setSecond] = useState(false);
  const [mem, setMem] = useState(null);
  const [error, setError] = useState("");
  const display = useRef();
  const last = useRef();
  let result, problem;
  try {
    result = evaluate(expr, mode);
  } catch (e) {
    problem = e.message;
  }
  useEffect(() => {
    display.current.scrollLeft = display.current.scrollWidth;
  }, [expr, paused]);
  useEffect(() => {
    if (load) {
      setExpr(load.value);
      setPrevious(load.title);
      setError("");
    }
  }, [load]);
  function press(key) {
    setError("");
    if (key === "2nd") {
      setSecond(!second);
      return;
    }
    if (key === "AC") {
      setExpr("");
      setPrevious("");
      return;
    }
    if (key === "del") {
      setExpr(expr.replace(/(?:[a-z]+\(|.)$/i, ""));
      setPrevious("");
      return;
    }
    if (key === "MC") {
      setMem(null);
      return;
    }
    if (["MS", "M+", "M−", "=", "%"].includes(key)) {
      if (problem) {
        setError(problem);
        return;
      }
      if (result == null) return;
      if (key === "=" || key === "%") {
        const value =
          key === "%" ? Number((result / 100).toPrecision(15)) : result;
        const title = key === "%" ? "(" + expr + ") ÷ 100" : expr;
        save(title, String(value));
        setPrevious(title + " =");
        setExpr(String(value));
        return;
      }
      const updated =
        key === "MS" ? result : (mem || 0) + (key === "M+" ? result : -result);
      if (!Number.isFinite(updated)) {
        setError("Memory overflow");
        return;
      }
      setMem(Number(updated.toPrecision(15)));
      return;
    }
    if (key === "±") {
      setPrevious("");
      setExpr(
        expr.startsWith("-(") &&
          expr.endsWith(")") &&
          !expr.slice(2, -1).includes(")")
          ? expr.slice(2, -1)
          : expr
            ? "-(" + expr + ")"
            : "-",
      );
      return;
    }
    let token = codes[key] || (/^[a-z]{2,}$/.test(key) ? key + "(" : key);
    if (key === "MR") {
      if (mem === null) {
        notify("Memory is empty");
        return;
      }
      token = mem < 0 ? "(" + mem + ")" : String(mem);
    }
    let base = previous && !/^[+×÷^-]/.test(token) ? "" : expr;
    if (previous && token.startsWith("^") && base.startsWith("-"))
      base = "(" + base + ")";
    if (token === "." && /\.\d*$/.test(base)) return;
    if (
      base &&
      /[\dπe)]$/.test(base) &&
      (/^[a-zπ(]/i.test(token) || key === "MR")
    )
      token = "×" + token;
    if (base.length + token.length > 400) {
      setError("Expression too long");
      return;
    }
    setPrevious("");
    setExpr(base + token);
  }
  last.current = press;
  useEffect(() => {
    if (paused) return;
    function keyboard(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        e.key === "Enter" &&
        e.target.closest?.("button") &&
        e.target.matches(":focus-visible")
      )
        return;
      const action =
        { Enter: "=", Escape: "AC", Delete: "AC", Backspace: "del", p: "π" }[
          e.key
        ] || e.key;
      if (
        !/^[0-9+*/^().%=πe-]$/.test(action) &&
        !["AC", "del"].includes(action)
      )
        return;
      e.preventDefault();
      if (e.target.closest?.("button")) e.target.blur();
      last.current(action);
    }
    function paste(e) {
      const value = e.clipboardData.getData("text").trim();
      if (value && value.length <= 400) {
        e.preventDefault();
        setExpr(value);
        setPrevious("");
        setError("");
      }
    }
    window.addEventListener("keydown", keyboard);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("keydown", keyboard);
      window.removeEventListener("paste", paste);
    };
  }, [paused]);
  const shown = expr || "0";
  const digital = /^\d{1,10}$/.test(shown);
  function button(key) {
    const type =
      key === "="
        ? "equals"
        : "+−×÷".includes(key)
          ? "operator"
          : key === "AC"
            ? "clear"
            : key === "2nd" && second
              ? "active"
              : /^[0-9.]$/.test(key)
                ? "number"
                : "";
    return (
      <button
        key={key}
        className={type}
        aria-label={labels[key] || key}
        title={labels[key]}
        onClick={(e) => {
          if (e.detail) e.currentTarget.blur();
          press(key);
        }}
      >
        {key === "del" ? <Delete /> : key}
      </button>
    );
  }
  return (
    <>
      <div className="face">
        <span>
          <b />
          SC–01
        </span>
        <span>Scientific calculator</span>
        <i />
      </div>
      <div className="lcd">
        <div className="indicators">
          {["DEG", "RAD"].map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => changeMode(m)}
            >
              {m}
            </button>
          ))}
          {mem !== null && <small>M {mem}</small>}
          <button
            title="Copy result"
            aria-label="Copy result to clipboard"
            onClick={() => copy(String(result ?? shown))}
          >
            <Copy />
          </button>
        </div>
        <div
          ref={display}
          className="display"
          aria-label="Expression"
          aria-live="polite"
          data-testid="expression"
        >
          <span className={digital ? "sr" : ""}>{shown}</span>
          {digital && <Digits value={shown} />}
        </div>
        <div className="preview" role={error ? "alert" : undefined}>
          {error ||
            previous ||
            (result != null && String(result) !== expr ? "= " + result : "")}
        </div>
      </div>
      <div className="memory">{["MC", "MR", "M+", "M−", "MS"].map(button)}</div>
      <div className="keys">
        <div className="science">
          {(second ? alternate : functions).map(button)}
        </div>
        <div className="numbers">{keypad.map(button)}</div>
      </div>
    </>
  );
}
