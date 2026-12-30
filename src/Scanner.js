import { useEffect, useRef, useState } from "react";
import { Camera, Upload } from "lucide-react";
import { normalize } from "./math";

export default function Scanner({ onText }) {
  const [readerState, setReaderState] = useState("available");
  useEffect(() => {
    const service = navigator.serviceWorker;
    if (!service || process.env.NODE_ENV !== "production") return;
    function receive(event) {
      if (event.data?.readerStatus) setReaderState(event.data.readerStatus);
    }
    service.addEventListener("message", receive);
    service.ready.then((registration) =>
      registration.active?.postMessage("reader-status"),
    );
    return () => service.removeEventListener("message", receive);
  }, []);
  function downloadReader() {
    const controller = navigator.serviceWorker?.controller;
    if (!controller) {
      setReaderState("session");
      return;
    }
    setReaderState("loading");
    controller.postMessage("download-reader");
  }
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [crop, setCrop] = useState(null);
  const canvas = useRef(),
    start = useRef(),
    job = useRef(0),
    worker = useRef();
  useEffect(
    () => () => {
      job.current++;
      worker.current?.terminate();
    },
    [],
  );
  async function read(file) {
    if (!file || busy) return;
    const id = ++job.current;
    setReady(false);
    setCrop(null);
    onText("");
    setStatus("Opening image…");
    try {
      if (!file.type.startsWith("image/") || file.size > 16000000)
        throw new Error();
      const bitmap = await createImageBitmap(file);
      if (id !== job.current) {
        bitmap.close();
        return;
      }
      const target = canvas.current;
      const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
      target.width = bitmap.width * scale;
      target.height = bitmap.height * scale;
      target
        .getContext("2d")
        .drawImage(bitmap, 0, 0, target.width, target.height);
      bitmap.close();
      setReady(true);
      setStatus("Drag over one line to crop, or scan the full image.");
    } catch {
      setStatus("Choose a readable JPG or PNG under 16 MB.");
    }
  }
  function point(e) {
    const box = canvas.current.getBoundingClientRect();
    return ["X", "Y"].map((axis, i) =>
      Math.max(
        0,
        Math.min(
          1,
          (e["client" + axis] - (i ? box.top : box.left)) /
            (i ? box.height : box.width),
        ),
      ),
    );
  }
  function move(e) {
    if (!start.current) return;
    const [x, y] = point(e),
      [a, b] = start.current;
    setCrop([Math.min(a, x), Math.min(b, y), Math.abs(a - x), Math.abs(b - y)]);
  }
  async function scan() {
    setBusy(true);
    setStatus("Loading the on-device reader…");
    const id = ++job.current;
    try {
      const source = canvas.current;
      const [x, y, w, h] = (crop || [0, 0, 1, 1]).map(
        (v, i) => v * (i % 2 ? source.height : source.width),
      );
      if (w < 12 || h < 8) throw new Error();
      const input = document.createElement("canvas");
      const scale = Math.min(3, 2000 / Math.max(w, h));
      input.width = w * scale + 40;
      input.height = h * scale + 40;
      const ctx = input.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, input.width, input.height);
      ctx.filter = "grayscale(1) contrast(150%)";
      ctx.drawImage(source, x, y, w, h, 20, 20, w * scale, h * scale);
      const { createWorker, PSM } = await import("tesseract.js");
      if (id !== job.current) return;
      const path = new URL(
        process.env.PUBLIC_URL + "/local-ocr/",
        window.location.href,
      ).href;
      const reader = await createWorker("eng", 1, {
        workerBlobURL: false,
        workerPath: path + "worker.min.js",
        corePath: path + "tesseract-core-lstm.wasm.js",
        langPath: path.slice(0, -1),
      });
      if (id !== job.current) {
        reader.terminate();
        return;
      }
      worker.current = reader;
      setStatus("Reading expression…");
      await reader.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
      const { data } = await reader.recognize(input);
      if (id !== job.current) return;
      const text = normalize(data.text)
        .replace(/=\s*\??$/, "")
        .trim();
      if (!text) throw new Error();
      onText(
        text.includes("=") ? text : text.replace(/(\d)\s*x\s*(?=\d)/g, "$1×"),
      );
      setStatus("Check each digit and symbol below before solving.");
    } catch {
      if (id === job.current)
        setStatus(
          "Could not read this line. Try a tighter crop or type it below.",
        );
    } finally {
      worker.current?.terminate();
      worker.current = null;
      setBusy(false);
    }
  }
  if (!["ready", "session"].includes(readerState)) {
    return (
      <div>
        <p>
          Download the photo reader once for offline scans (up to 7 MB). Images
          stay on this device. You can type a problem below without downloading
          anything.
        </p>
        <button
          className="action"
          disabled={readerState === "loading"}
          onClick={downloadReader}
        >
          {readerState === "loading" ? "Downloading…" : "Download photo reader"}
        </button>
        {readerState === "failed" && (
          <p role="alert">Download failed. Reconnect and try again.</p>
        )}
      </div>
    );
  }
  function fileInput(camera) {
    return (
      <label className="action">
        {camera ? <Camera /> : <Upload />}
        {camera ? "Camera" : "Upload image"}
        <input
          className="sr"
          type="file"
          accept="image/*"
          capture={camera ? "environment" : undefined}
          disabled={busy}
          onChange={(e) => {
            read(e.target.files[0]);
            e.target.value = "";
          }}
        />
      </label>
    );
  }
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        read(e.dataTransfer.files[0]);
      }}
    >
      <p>
        Use one printed line. Images stay on this device. Handwriting, powers
        and stacked fractions may need correction.
      </p>
      {readerState === "session" && (
        <p>Offline storage unavailable. Scanning may download up to 7 MB.</p>
      )}
      <div className="row">
        {fileInput(true)}
        {fileInput(false)}
      </div>
      <div className="photo" hidden={!ready}>
        <canvas
          ref={canvas}
          onPointerDown={(e) => {
            if (busy) return;
            start.current = point(e);
            setCrop(null);
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={move}
          onLostPointerCapture={() => {
            start.current = null;
          }}
        />
        {crop && (
          <div
            className="crop"
            style={{
              left: crop[0] * 100 + "%",
              top: crop[1] * 100 + "%",
              width: crop[2] * 100 + "%",
              height: crop[3] * 100 + "%",
            }}
          />
        )}
      </div>
      <p role="status">{status}</p>
      {ready && (
        <div className="row">
          <button className="action" disabled={busy} onClick={scan}>
            Scan {crop ? "selection" : "image"}
          </button>
          {crop && (
            <button disabled={busy} onClick={() => setCrop(null)}>
              Reset crop
            </button>
          )}
        </div>
      )}
    </div>
  );
}
