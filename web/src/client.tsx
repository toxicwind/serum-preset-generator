import { createRoot } from "react-dom/client";
import { App } from "./app";

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);

// live-reload lite: poll the server stamp; reload when assets change
(async function watch() {
  try {
    const stamp = await (await fetch("/__hmr?t=" + Date.now())).text();
    if (sessionStorage.getItem("hmr0") === null) sessionStorage.setItem("hmr0", stamp);
    else if (sessionStorage.getItem("hmr0") !== stamp) location.reload();
  } catch {
    /* server briefly restarting — keep watching */
  }
  setTimeout(watch, 1200);
})();