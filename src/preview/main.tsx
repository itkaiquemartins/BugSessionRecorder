import { installChromeMock, startFakeLiveFeed } from "./chrome-mock";
installChromeMock();
if (new URLSearchParams(window.location.search).has("livefeed")) {
  startFakeLiveFeed();
}

import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "@/sidepanel/App";
import "@/styles/globals.css";

document.documentElement.classList.add("dark");

// Frame the panel at a realistic side-panel width so the design is judged in context.
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <div style={{ width: 400, height: "100vh", margin: "0 auto", borderLeft: "1px solid rgba(255,255,255,0.08)" }}>
      <App />
    </div>
  </React.StrictMode>,
);
