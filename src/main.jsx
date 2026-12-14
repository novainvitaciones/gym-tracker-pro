import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(<App />);

// PWA: solo cuando la app está en un hosting propio (https). En visores con sandbox se ignora.
if ("serviceWorker" in navigator && location.protocol === "https:" && !window.claude) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
