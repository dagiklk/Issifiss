import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { EASE } from "./hooks.js";

/** Aparición al entrar en pantalla: sube y se enfoca. */
export function Reveal({ children, delay = 0, y = 24, className, as = "div" }) {
  const C = motion[as];
  return (
    <C
      className={className}
      initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </C>
  );
}

/**
 * Titular que se enfoca palabra a palabra. "partes" alterna peso fino y
 * seminegrita: [["Recupera tu"], ["movimiento", true]].
 */
export function BlurText({ as: Tag = "h2", partes, className = "", delay = 0, alCargar = false }) {
  const ref = useRef(null);
  const visto = useInView(ref, { once: true, amount: 0.4 });
  const quieto = useReducedMotion();
  const ver = alCargar || visto;
  let i = 0;
  return (
    <Tag ref={ref} className={"display " + className}>
      {partes.map(([texto, fuerte, salto], p) => (
        <span key={p}>
          {texto.split(" ").map((w) => {
            const n = i++;
            const palabra = (
              <motion.span
                key={n}
                className="inline-block will-change-transform"
                initial={quieto ? false : { opacity: 0, y: "0.35em", filter: "blur(14px)" }}
                animate={ver ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
                transition={{ duration: 0.9, ease: EASE, delay: delay + n * 0.07 }}
              >
                {fuerte ? <strong>{w}</strong> : w}
              </motion.span>
            );
            return [palabra, " "];
          })}
          {salto && <br />}
        </span>
      ))}
    </Tag>
  );
}

/** Número que cuenta hasta su valor. */
export function CountUp({ value, decimals = 0, format, className }) {
  const ref = useRef(null);
  const visto = useInView(ref, { once: true });
  const quieto = useReducedMotion();
  const desde = useRef(0);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!visto) return;
    if (quieto) {
      setN(value);
      return;
    }
    const c = animate(desde.current, value, {
      duration: 1,
      ease: EASE,
      onUpdate: (x) => {
        desde.current = x;
        setN(x);
      },
    });
    return () => c.stop();
  }, [visto, value, quieto]);
  const txt = format
    ? format(n)
    : n.toLocaleString("es-ES", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <span ref={ref} className={"tabular-nums " + (className || "")}>
      {txt}
    </span>
  );
}

/** Guarda la posición del puntero para el reflejo .spotlight e inclina la tarjeta. */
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
  const quieto = useReducedMotion();
  function mover(e) {
    if (quieto || e.pointerType === "touch") return;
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
      style={{ transition: "transform .5s cubic-bezier(.23,1,.32,1)", transformStyle: "preserve-3d" }}
    >
      {children}
    </div>
  );
}

/** Marca de verificación que se dibuja sola. */
export function CheckAnimado({ tono = "sage", children }) {
  const c = tono === "rose" ? "bg-rose-500" : "bg-sage-600";
  return (
    <span className="relative mx-auto flex h-20 w-20 items-center justify-center">
      <span className={`ping-soft absolute inset-3 rounded-full ${c} opacity-40`} />
      <span className={`pop relative flex h-20 w-20 items-center justify-center rounded-full ${c} text-white shadow-raised`}>
        {children || (
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden>
            <path className="draw" pathLength="1" d="M9 19l6.5 6.5L28 12" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
    </span>
  );
}
