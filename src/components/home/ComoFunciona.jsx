import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import clsx from "clsx";
import { CalendarCheck2, Check } from "lucide-react";
import Runner from "../fx/Runner.jsx";
import Ultrasound from "../fx/Ultrasound.jsx";
import { BlurText } from "../fx/Motion.jsx";
import { irAPosicion } from "../fx/scroll.js";
import { EASE } from "../fx/hooks.js";

const PASOS = [
  { titulo: "Reserva online", texto: "Elige servicio, día y hora. Sin llamadas, en menos de un minuto." },
  { titulo: "Consulta con ecografía", texto: "Exploramos la zona y la vemos en directo con el ecógrafo, sin moverte de la camilla." },
  { titulo: "Plan de tratamiento", texto: "Sales sabiendo qué te pasa y cuáles son los siguientes pasos." },
];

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
      <div className="w-[150px] p-2 lg:w-[210px]">
        <div className="overflow-hidden rounded-xl bg-[#071a1c] p-1.5"><Ultrasound className="aspect-[5/4]" /></div>
        <p className="px-1.5 pb-1 pt-2 text-[12px] text-ink-muted">Recreación animada</p>
      </div>
    );
  return (
    <ul className="flex flex-col gap-2 p-4 pr-6 text-[14px] font-medium text-ink">
      {["Tratamiento", "Ejercicio", "Vuelta a la actividad"].map((x, i) => (
        <motion.li key={x} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.15 }} className="flex items-center gap-2.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sage-600 text-white"><Check size={12} strokeWidth={3} /></span>
          {x}
        </motion.li>
      ))}
    </ul>
  );
}

/** Escena fija: al bajar, la figura pasa de la molestia a la exploración y a correr. */
export default function ComoFunciona() {
  const ref = useRef(null);
  const [paso, setPaso] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setPaso(v < 0.34 ? 0 : v < 0.68 ? 1 : 2));

  function irA(i) {
    const el = ref.current;
    const recorrido = el.offsetHeight - window.innerHeight;
    irAPosicion(() => el.offsetTop + recorrido * [0.05, 0.5, 0.9][i]);
  }

  return (
    <section id="como-funciona" ref={ref} className="relative h-[300vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden pt-[84px] lg:pt-[88px]">
        <div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-x-10 px-5 pb-6 lg:grid-cols-[1fr_1.1fr] lg:grid-rows-[1fr_auto_1fr] lg:px-8 lg:pb-10">
          <BlurText
            partes={[["De la reserva"], ["al movimiento", true]]}
            className="text-[34px] text-ink lg:col-start-1 lg:self-end lg:pb-8 lg:text-[56px]"
          />
          <div className="relative min-h-0 lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <Runner modo={paso} />
            <div className={clsx("absolute right-0 lg:top-[14%]", paso === 2 ? "top-[50%]" : "top-0")}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={paso}
                  initial={{ opacity: 0, scale: 0.86, filter: "blur(12px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.94, filter: "blur(8px)" }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="glass rounded-3xl"
                >
                  <Tarjeta paso={paso} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
          <ol className="flex flex-col gap-1.5 lg:col-start-1 lg:row-start-2">
            {PASOS.map((p, i) => {
              const activo = i === paso;
              return (
                <li key={p.titulo}>
                  <button
                    type="button"
                    onClick={() => irA(i)}
                    aria-current={activo ? "step" : undefined}
                    className={clsx(
                      "flex w-full gap-4 rounded-3xl border px-4 py-3 text-left transition-colors duration-500 lg:px-5 lg:py-4",
                      activo ? "glass-soft" : "border-transparent hover:bg-white/40"
                    )}
                  >
                    <span
                      className={clsx(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold transition-colors duration-500",
                        activo ? "bg-sage-600 text-white" : "bg-ink/[0.07] text-ink-muted"
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 self-center">
                      <span className={clsx("block text-[17px] font-semibold lg:text-[20px]", activo ? "text-ink" : "text-ink-muted")}>{p.titulo}</span>
                      <motion.span
                        initial={false}
                        animate={{ height: activo ? "auto" : 0, opacity: activo ? 1 : 0 }}
                        transition={{ duration: 0.5, ease: EASE }}
                        className="block overflow-hidden text-[14.5px] leading-relaxed text-ink-muted lg:text-[16px]"
                      >
                        {p.texto}
                      </motion.span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
