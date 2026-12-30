import OfflineStatus from './OfflineStatus';
import { useState, useRef, useEffect } from "react";
import {
  Calculator as Calc,
  ScanLine,
  Variable,
  ChartSpline,
  ArrowLeftRight,
  History,
  Keyboard,
  Sun,
  Moon,
  X,
  Trash2,
  Copy,
} from "lucide-react";
import Calculator from "./Calculator";
import { Solver, Graph, Converter } from "./Tools";
export { evaluate } from "./math";

const tabs = {
  Calculator: Calc,
  "Photo solve": ScanLine,
  Equations: Variable,
  Graph: ChartSpline,
  Convert: ArrowLeftRight,
};
function usePreference(name, fallback) {
  const key = "forma." + name;
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue];
}
export default function App() {
  const [dark, setDark] = usePreference(
    "dark",
    window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [history, setHistory] = usePreference("history", []);
  const [mode, changeMode] = usePreference("mode", "DEG");
  const [tab, setTab] = useState("Calculator");
  const [panel, setPanel] = useState("");
  const [load, setLoad] = useState(null);
  const [message, notify] = useState("");
  const dialog = useRef();
  useEffect(() => {
    if (panel) dialog.current.showModal();
  }, [panel]);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => notify(""), 2100);
      return () => clearTimeout(timer);
    }
  }, [message]);
  const isCalc = tab === "Calculator";
  function save(title, value) {
    setHistory((old) => [{ title, value, mode }, ...old].slice(0, 50));
  }
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      notify("Copied");
    } catch {
      notify("Clipboard unavailable");
    }
  }
  function sendResult(value, title = "Result") {
    setLoad({ value, title });
    setTab("Calculator");
    dialog.current.close();
  }
  const props = { mode, changeMode, save, sendResult, copy };
  return (
    <div className={"app" + (dark ? " dark" : "")}>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => setTab("Calculator")}>
            <img src={process.env.PUBLIC_URL + "/forma.svg"} alt="" />
            Forma
          </button>
          <OfflineStatus />
          <button

            className="shortcut"
            title="Keyboard shortcuts"
            aria-label="Keyboard shortcuts"
            onClick={() => setPanel("Shortcuts")}
          >
            <Keyboard />
          </button>
          <button aria-label="History" onClick={() => setPanel("History")}>
            <History />
            <span>History</span>
          </button>
          <button
            aria-label={dark ? "Light mode" : "Dark mode"}
            title={dark ? "Light mode" : "Dark mode"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      <main>
        <nav>
          {Object.entries(tabs).map(([name, Icon]) => (
            <button
              key={name}
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <section
          className="case"
          role="application"
          aria-label="Scientific Calculator"
          hidden={!isCalc}
        >
          <Calculator
            {...props}
            paused={!isCalc || !!panel}
            load={load}
            notify={notify}
          />
        </section>
        {!isCalc && (
          <section className="tool" key={tab}>
            {tab === "Graph" ? (
              <Graph {...props} />
            ) : tab === "Convert" ? (
              <Converter {...props} />
            ) : (
              <Solver {...props} photo={tab === "Photo solve"} />
            )}
          </section>
        )}
      </main>
      <dialog ref={dialog} onClose={() => setPanel("")} aria-label={panel}>
        <div className="row">
          <h1>{panel}</h1>
          <button aria-label="Close" onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        {panel === "History" ? (
          <>
            <p>The last 50 calculations on this device.</p>
            {history.length === 0 ? (
              <p>No calculations yet.</p>
            ) : (
              <>
                {history.map(({ title, value, mode }, i) => (
                  <div className="entry" key={i}>
                    <button
                      onClick={() => {
                        if (Number.isFinite(Number(value)))
                          sendResult(value, title);
                        else copy(value);
                      }}
                    >
                      <small>
                        {mode} · {title}
                      </small>
                      {value}
                    </button>
                    <button
                      aria-label="Copy answer"
                      onClick={() => copy(value)}
                    >
                      <Copy />
                    </button>
                  </div>
                ))}
                <button className="row" onClick={() => setHistory([])}>
                  <Trash2 />
                  Clear history
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <p>Use the keypad or paste a complete expression.</p>
            {Object.entries({
              Calculate: "Enter or =",
              Clear: "Esc or Delete",
              "Remove last input": "Backspace",
              "Multiply and divide": "* /",
              Power: "^",
              Pi: "P",
              "Percent of current result": "%",
              Paste: "Ctrl / ⌘ + V",
            }).map(([name, key]) => (
              <p className="row" key={name}>
                {name}
                <kbd>{key}</kbd>
              </p>
            ))}
          </>
        )}
        {message && <p role="status">{message}</p>}
      </dialog>
      {!panel && message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </div>
  );
}
