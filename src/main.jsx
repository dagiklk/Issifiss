import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/onest";
import "./index.css";
import App, { precargarRuta } from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

const raiz = document.getElementById("root");
const app = (
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// Tras publicar una versión nueva, una pestaña abierta puede pedir un archivo
// que ya no existe: se recarga una vez para coger la versión actual.
window.addEventListener("vite:preloadError", (e) => {
  try {
    const ultima = Number(sessionStorage.getItem("recarga") || 0);
    if (Date.now() - ultima < 30_000) return;
    sessionStorage.setItem("recarga", String(Date.now()));
  } catch {
    return; // sin almacenamiento no se puede evitar un bucle: lo recoge ErrorBoundary
  }
  e.preventDefault();
  window.location.reload();
});

// La portada y los textos legales llegan ya pintados (scripts/prerender.mjs):
// solo hay que activarlos.
if (raiz.hasChildNodes()) Promise.resolve(precargarRuta(window.location.pathname)).finally(() => hydrateRoot(raiz, app));
else createRoot(raiz).render(app);
