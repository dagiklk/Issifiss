import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { CalendarCheck2, Check } from "lucide-react";
import Runner from "../fx/Runner.jsx";
import Ultrasound from "../fx/Ultrasound.jsx";
import { BlurText } from "../fx/Motion.jsx";
import { irAPosicion } from "../fx/scroll.js";

const PASOS = [
  { titulo: "Reserva online", texto: "Elige servicio, día y hora. Sin llamadas, en menos de un minuto." },
  { titulo: "Consulta con ecografía", texto: "Exploramos la zona y la vemos en directo con el ecógrafo, sin moverte de la camilla." },
  { titulo: "Plan de tratamiento", texto: "Sales sabiendo qué te pasa y cuáles son los siguientes pasos." },
];
const esOrdenador = () => window.matchMedia("(min-width: 1024px)").matches;

function Tarjeta({ paso }) {
  if (paso === 0)
    return (
      <div className="flex items-center gap-3 p-3 pr-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-600 text-white"><CalendarCheck2 size={19} /></span>
        <span className="text-[13px] leading-tight text-ink-muted">
          <b className="block text-[15px] font-semibold text-ink">Martes, 10:00</b>
          Solicitud enviada
        </span>
      </div>
    );
  if (paso === 1)
    return (
      <div className="w-[136px] p-2 lg:w-[210px]">
        <div className="overflow-hidden rounded-xl bg-[#071a1c] p-1.5"><Ultrasound className="aspect-[5/4]" /></div>
        <p className="px-1.5 pb-1 pt-2 text-[12px] text-ink-muted">Recreación</p>
      </div>
    );
  return (
    <ul className="flex flex-col gap-2 p-4 pr-5 text-[14px] font-medium text-ink">
      {["Tratamiento", "Ejercicio", "Seguimiento"].map((x) => (
        <li key={x} className="flex items-center gap-2.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sage-600 text-white"><Check size={12} strokeWidth={3} /></span>
          {x}
        </li>
      ))}
    </ul>
  );
}

/**
 * Ordenador: escena fija que avanza al bajar por la página.
 * Móvil: nada se queda pegado. La página se desliza con normalidad y los pasos
 * son un carrusel nativo que se pasa con el dedo.
 */
export default function ComoFunciona() {
  const seccion = useRef(null);
  const carrusel = useRef(null);
  const [paso, setPaso] = useState(0);

  useEffect(() => {
    let raf = 0;
    const leer = () => {
      raf = 0;
      if (!esOrdenador()) return;
      const el = seccion.current;
      const v = (window.scrollY - el.offsetTop) / (el.offsetHeight - window.innerHeight);
      setPaso(v < 0.34 ? 0 : v < 0.68 ? 1 : 2);
    };
    const onScroll = () => (raf ||= requestAnimationFrame(leer));
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  function alDeslizar() {
    if (esOrdenador()) return;
    const c = carrusel.current;
    setPaso(Math.max(0, Math.min(2, Math.round((c.scrollLeft / (c.scrollWidth - c.clientWidth || 1)) * 2))));
  }

  function irA(i) {
    if (!esOrdenador()) {
      const c = carrusel.current;
      c.scrollTo({ left: ((c.scrollWidth - c.clientWidth) * i) / 2, behavior: "smooth" });
      return;
    }
    const el = seccion.current;
    irAPosicion(() => el.offsetTop + (el.offsetHeight - window.innerHeight) * [0.05, 0.5, 0.9][i]);
  }

  return (
    <section id="como-funciona" ref={seccion} className="relative pt-14 lg:h-[260vh] lg:pt-0">
      <div className="lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden lg:pt-[88px]">
        <div className="mx-auto flex max-w-6xl flex-col lg:grid lg:h-full lg:grid-cols-[1fr_1.1fr] lg:grid-rows-[1fr_auto_1fr] lg:gap-x-10 lg:px-8 lg:pb-10">
          <BlurText partes={[["De la reserva"], ["al movimiento", true]]} className="px-5 text-[40px] text-ink lg:col-start-1 lg:self-end lg:px-0 lg:pb-8 lg:text-[56px]" />
          <div className="relative mt-4 h-[430px] lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:h-auto lg:min-h-0">
            <Runner modo={paso} />
            <div key={paso} className="aparece glass absolute right-4 top-4 rounded-3xl lg:right-0 lg:top-[14%]">
              <Tarjeta paso={paso} />
            </div>
          </div>
          <ol
            ref={carrusel}
            onScroll={alDeslizar}
            className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-5 py-2 lg:col-start-1 lg:row-start-2 lg:mt-0 lg:snap-none lg:flex-col lg:gap-1.5 lg:overflow-visible lg:p-0"
          >
            {PASOS.map((p, i) => {
              const activo = i === paso;
              return (
                <li key={p.titulo} className="w-[84%] shrink-0 snap-center lg:w-auto">
                  <button
                    type="button"
                    onClick={() => irA(i)}
                    aria-current={activo ? "step" : undefined}
                    className={clsx(
                      "flex h-full w-full gap-4 rounded-3xl border p-5 text-left lg:py-4 lg:transition-colors lg:duration-500",
                      activo ? "glass-soft" : "glass-soft lg:border-transparent lg:bg-none lg:shadow-none lg:hover:bg-white/40"
                    )}
                  >
                    <span className={clsx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold transition-colors duration-300", activo ? "bg-sage-600 text-white" : "bg-ink/[0.07] text-ink-muted")}>{i + 1}</span>
                    <span className="min-w-0 flex-1 pt-0.5">
                      <span className={clsx("block text-[19px] font-semibold lg:text-[20px]", activo ? "text-ink" : "text-ink-muted")}>{p.titulo}</span>
                      <span className={clsx("pliegue on text-[15.5px] leading-relaxed text-ink-muted lg:text-[16px]", !activo && "lg:!visible lg:!grid-rows-[0fr] lg:!opacity-0")}>
                        <span>{p.texto}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-4 flex justify-center gap-2 lg:hidden" aria-hidden>
            {PASOS.map((p, i) => (
              <span key={p.titulo} className={clsx("h-2 rounded-full transition-all duration-300", i === paso ? "w-7 bg-sage-600" : "w-2 bg-ink/20")} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
