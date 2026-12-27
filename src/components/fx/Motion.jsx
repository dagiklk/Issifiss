import { useEffect, useRef, useState } from "react";
import { prefiereMenosMovimiento, useVisto } from "./hooks.js";

/** Aparición al entrar en pantalla (CSS: ver .entra en index.css). */
export function Reveal({ children, delay = 0, className = "", as: C = "div" }) {
  const [ref, visto] = useVisto();
  return (
    <C ref={ref} className={`entra ${visto ? "ya" : ""} ${className}`} style={delay ? { transitionDelay: `${delay}s` } : undefined}>
      {children}
    </C>
  );
}

/**
 * Titular que aparece palabra a palabra. "partes" alterna peso fino y
 * seminegrita: [["Recupera tu"], ["movimiento", true]].
 */
export function BlurText({ as: Tag = "h2", partes, className = "", alCargar = false }) {
  const [ref, visto] = useVisto();
  let i = 0;
  return (
    <Tag ref={ref} className={`display palabras ${alCargar || visto ? "ya" : ""} ${className}`}>
      {partes.map(([texto, fuerte, salto], p) => (
        <span key={p}>
          {texto.split(" ").map((w) => {
            const n = i++;
            return [
              <span key={n} className="palabra" style={{ animationDelay: `${n * 0.07}s` }}>
                {fuerte ? <strong>{w}</strong> : w}
              </span>,
              " ",
            ];
          })}
          {salto && <br />}
        </span>
      ))}
    </Tag>
  );
}

/** Número que cuenta hasta su valor. */
export function CountUp({ value, decimals = 0, format, className = "" }) {
  const [ref, visto] = useVisto();
  const desde = useRef(0);
  const [n, setN] = useState(value);
  useEffect(() => {
    if (!visto || prefiereMenosMovimiento()) {
      setN(value);
      return;
    }
    const a = desde.current;
    const t0 = performance.now();
    let raf;
    const f = (t) => {
      const k = Math.min(1, (t - t0) / 900);
      const x = a + (value - a) * (1 - Math.pow(1 - k, 4));
      desde.current = x;
      setN(x);
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [visto, value]);
  return (
    <span ref={ref} className={"tabular-nums " + className}>
      {format ? format(n) : n.toLocaleString("es-ES", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
    </span>
  );
}

/** Guarda la posición del puntero para el reflejo .spotlight. */
export function seguirPuntero(e) {
  if (e.pointerType === "touch") return;
  const el = e.currentTarget;
  const b = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - b.left}px`);
  el.style.setProperty("--my", `${e.clientY - b.top}px`);
}

/** Tarjeta que se inclina en 3D siguiendo el puntero. */
export function Tilt({ children, className, max = 7 }) {
  const ref = useRef(null);
  function mover(e) {
    if (e.pointerType === "touch" || prefiereMenosMovimiento()) return;
    const b = ref.current.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width - 0.5;
    const y = (e.clientY - b.top) / b.height - 0.5;
    ref.current.style.transform = `perspective(1100px) rotateX(${-y * max}deg) rotateY(${x * max}deg)`;
  }
  return (
    <div
      ref={ref}
      onPointerMove={mover}
      onPointerLeave={() => (ref.current.style.transform = "")}
      className={className}
      style={{ transition: "transform .5s cubic-bezier(.23,1,.32,1)" }}
    >
      {children}
    </div>
  );
}

/** Marca de verificación que se dibuja sola. */
export function CheckAnimado() {
  return (
    <span className="relative mx-auto flex h-20 w-20 items-center justify-center">
      <span className="ping-soft absolute inset-3 rounded-full bg-sage-600 opacity-40" />
      <span className="pop relative flex h-20 w-20 items-center justify-center rounded-full bg-sage-600 text-white shadow-raised">
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden>
          <path className="draw" pathLength="1" d="M9 19l6.5 6.5L28 12" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </span>
  );
}
