import { createRoot } from "react-dom/client";
import { App } from "./app";

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);

// True HMR: WebSocket push from the server on any src change.
// Full reload by default; a Fast-Refresh module diff can slot in here later.
declare global {
  interface Window {
    __hmr_seq?: number;
  }
}

try {
  const ws = new WebSocket(`ws://${location.host}/__hmr/ws`);
  ws.onmessage = (ev) => {
    try {
      const msg = JSON.parse(ev.data as string);
      if (msg.type === "reload") {
        location.reload();
      }
    } catch {
      /* ignore malformed frames */
    }
  };
  ws.onclose = () => {
    // server restarted — retry the socket, then the page will get a push
    setTimeout(() => location.reload(), 500);
  };
} catch {
  /* WebSocket unsupported — fallback to no auto-reload */
}