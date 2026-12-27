import { prefiereMenosMovimiento } from "./hooks.js";

let parar = null;

/**
 * Desplazamiento animado hasta una posición. "destino" es una función para
 * recalcularla por el camino. Si la persona toca o usa la rueda, manda ella.
 */
export function irAPosicion(destino) {
  parar?.();
  const mover = (y) => window.scrollTo({ top: y, behavior: "instant" });
  if (prefiereMenosMovimiento()) return mover(destino());
  const inicio = window.scrollY;
  const t0 = performance.now();
  let raf;
  const eventos = ["wheel", "touchstart", "keydown"];
  parar = () => {
    cancelAnimationFrame(raf);
    eventos.forEach((e) => window.removeEventListener(e, parar));
    parar = null;
  };
  eventos.forEach((e) => window.addEventListener(e, parar, { passive: true }));
  const f = (t) => {
    const k = Math.min(1, (t - t0) / 900);
    mover(inicio + (destino() - inicio) * (1 - Math.pow(1 - k, 4)));
    if (k < 1) raf = requestAnimationFrame(f);
    else parar?.();
  };
  raf = requestAnimationFrame(f);
}

export function irAElemento(id) {
  const el = document.getElementById(id);
  if (!el) return;
  // En ordenador, la escena de "Cómo funciona" ya reserva el hueco de la barra.
  const margen = id === "como-funciona" && window.innerWidth >= 1024 ? 0 : 90;
  irAPosicion(() => el.getBoundingClientRect().top + window.scrollY - margen);
}
