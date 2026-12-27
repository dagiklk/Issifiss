import { useEffect, useRef } from "react";

export const EASE = [0.23, 1, 0.32, 1];
export const prefiereMenosMovimiento = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Bucle de dibujo que solo corre cuando el elemento está en pantalla y la
 * pestaña visible. Con "menos movimiento" activado dibuja un único fotograma.
 */
export function useLoop(ref, setup, deps = []) {
  const draw = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctl = setup(el);
    if (!ctl) return;
    draw.current = ctl.frame;
    let raf = 0;
    let visible = false;
    let last = 0;
    let t = 0;
    const quieto = prefiereMenosMovimiento();
    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      ctl.frame(t, dt);
      if (visible && !quieto && !document.hidden) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    const start = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(el);
    const ro = new ResizeObserver(() => {
      ctl.resize?.();
      start();
    });
    ro.observe(el);
    const onVis = () => visible && !document.hidden && start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      ctl.dispose?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return draw;
}
