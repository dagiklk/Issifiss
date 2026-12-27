import { animate } from "motion/react";
import { EASE, prefiereMenosMovimiento } from "./hooks.js";

let actual = null;

/**
 * Desplazamiento animado propio. El "smooth" nativo se cancela al cruzar la
 * escena fija de la portada (cambia de altura por el camino). "destino" es una
 * función para recalcular la posición final en cada fotograma.
 */
export function irAPosicion(destino) {
  actual?.();
  if (prefiereMenosMovimiento()) {
    window.scrollTo({ top: destino(), behavior: "instant" });
    return;
  }
  const inicio = window.scrollY;
  const c = animate(0, 1, {
    duration: 1.1,
    ease: EASE,
    onUpdate: (k) => window.scrollTo({ top: inicio + (destino() - inicio) * k, behavior: "instant" }),
    onComplete: () => parar(),
  });
  // Si la persona toca o usa la rueda, manda ella.
  const parar = () => {
    c.stop();
    window.removeEventListener("wheel", parar);
    window.removeEventListener("touchstart", parar);
    actual = null;
  };
  window.addEventListener("wheel", parar, { passive: true });
  window.addEventListener("touchstart", parar, { passive: true });
  actual = parar;
}

export function irAElemento(id) {
  const el = document.getElementById(id);
  if (!el) return;
  // La escena de "Cómo funciona" ya reserva el hueco de la barra.
  const margen = id === "como-funciona" ? 0 : 90;
  irAPosicion(() => el.getBoundingClientRect().top + window.scrollY - margen);
}
