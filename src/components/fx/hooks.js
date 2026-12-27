import { useEffect, useRef, useState } from "react";

export const EASE = [0.23, 1, 0.32, 1];
export const prefiereMenosMovimiento = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Un único observador para toda la página: cada animación de entrada es CSS
// puro (la ejecuta la GPU); JavaScript solo avisa de que el elemento se ve.
let observador = null;
const avisos = new WeakMap();
function observar(el, fn) {
  observador ??= new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        observador.unobserve(e.target);
        avisos.get(e.target)?.();
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );
  avisos.set(el, fn);
  observador.observe(el);
  return () => observador.unobserve(el);
}

export function useVisto() {
  const ref = useRef(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => observar(ref.current, () => setVisto(true)), []);
  return [ref, visto];
}

/**
 * Bucle de dibujo que solo corre con el elemento en pantalla y la pestaña
 * visible. "fps" limita los efectos lentos, que no necesitan 60.
 */
export function useLoop(ref, setup, { fps = 60 } = {}) {
  const draw = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Se prepara la primera vez que está cerca de verse, no al abrir la página.
    let ctl = null;
    let listo = false;
    const preparar = () => {
      if (listo) return ctl;
      listo = true;
      ctl = setup(el);
      if (ctl) draw.current = ctl.frame;
      return ctl;
    };
    const quieto = prefiereMenosMovimiento();
    const paso = fps >= 60 ? 0 : 1000 / fps - 2;
    let raf = 0, visible = false, last = 0, t = 0;
    const tick = (now) => {
      raf = 0;
      if (now - last >= paso) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        t += dt;
        ctl.frame(t, dt);
      }
      if (visible && !quieto && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && preparar()) start();
    }, { rootMargin: "200px" });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      if (!ctl) return;
      ctl.resize?.();
      start();
    });
    ro.observe(el);
    const onVis = () => ctl && visible && !document.hidden && start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      ctl?.dispose?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return draw;
}
