import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App, { precargarRuta } from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";

export { etiquetasSeo, PAGINAS_PUBLICAS, SITE_URL } from "./lib/seo.js";
export { datosEstructurados } from "./lib/datosEstructurados.js";

export async function render(url) {
  await precargarRuta(url);
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </StaticRouter>
    </React.StrictMode>
  );
}
