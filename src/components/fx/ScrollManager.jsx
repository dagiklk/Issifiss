import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { irAElemento } from "./scroll.js";

/** Sube arriba al cambiar de página y lleva a la sección si hay #ancla. */
export default function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const t = setTimeout(() => irAElemento(hash.slice(1)), 60);
    return () => clearTimeout(t);
  }, [pathname, hash, key]);
  return null;
}
