import { useEffect, useState } from "react";

export default function OfflineStatus() {
  const [status, setStatus] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const service = navigator.serviceWorker;
    if (!service) {
      setStatus("unavailable");
      return;
    }
    function receive(event) {
      if (event.data?.offlineStatus) setStatus(event.data.offlineStatus);
    }
    function prepare() {
      setOnline(true);
      service.ready.then((registration) =>
        registration.active?.postMessage("prepare-offline"),
      );
    }
    function disconnected() {
      setOnline(false);
    }
    service.addEventListener("message", receive);
    window.addEventListener("online", prepare);
    window.addEventListener("offline", disconnected);
    service
      .register(process.env.PUBLIC_URL + "/sw.js", { updateViaCache: "none" })
      .then(() => {
        setStatus("preparing");
        service.ready.then((registration) =>
          registration.active?.postMessage("prepare-offline"),
        );
      })
      .catch(() => setStatus("unavailable"));
    return () => {
      service.removeEventListener("message", receive);
      window.removeEventListener("online", prepare);
      window.removeEventListener("offline", disconnected);
    };
  }, []);
  if (!status) return null;
  const label = {
    preparing: "Saving offline…",
    ready: online ? "Offline ready" : "Offline",
    unavailable: "Offline unavailable",
  }[status];
  return (
    <small role="status" className={"connection " + status}>
      {label}
    </small>
  );
}
