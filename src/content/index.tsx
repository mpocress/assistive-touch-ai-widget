import { createRoot } from "react-dom/client";
import { Widget } from "./Widget";
import widgetCSS from "./widget.css?inline";

function mount() {
  if (document.getElementById("ai-widget-root")) return;

  const host = document.createElement("div");
  host.id = "ai-widget-root";
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });

  const styleEl = document.createElement("style");
  styleEl.textContent = widgetCSS;
  shadow.appendChild(styleEl);

  const container = document.createElement("div");
  shadow.appendChild(container);

  createRoot(container).render(<Widget />);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount);
} else {
  mount();
}
