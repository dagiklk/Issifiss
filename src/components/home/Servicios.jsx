import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import { BlurText, seguirPuntero } from "../fx/Motion.jsx";
import { EASE } from "../fx/hooks.js";
import { formatDuracion } from "../../lib/clinicData.js";
import { iconoServicio } from "../../lib/iconosServicio.js";
import { SkeletonCard } from "../admin/ui/Skeleton.jsx";

export default function Servicios({ servicios, esDestacado }) {
  const navigate = useNavigate();
  return (
    <section id="servicios" className="px-4 py-20 lg:px-8 lg:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-col justify-between gap-4 lg:mb-14 lg:flex-row lg:items-end">
          <BlurText partes={[["Elige"], ["tu sesión", true]]} className="text-[44px] text-ink lg:text-[68px]" />
          <p className="max-w-sm text-[16px] leading-relaxed text-ink-muted">Pulsa en un servicio y te llevamos directamente a sus horarios libres.</p>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {servicios === null && Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}
          {servicios?.map((s, i) => {
            const Icono = iconoServicio(s.nombre);
            const top = esDestacado(s);
            return (
              <motion.button
                key={s.id}
                type="button"
                onPointerMove={seguirPuntero}
                onClick={() => navigate("/reservar", { state: { servicioId: s.id } })}
                initial={{ opacity: 0, y: 36, filter: "blur(10px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.8, ease: EASE, delay: (i % 3) * 0.08 }}
                className={clsx("group rounded-4xl text-left", top && "sm:col-span-2")}
              >
                <span
                  className={clsx(
                    "spotlight glass-press flex h-full flex-col rounded-4xl p-6 lg:p-7",
                    top ? "glass-tint" : "glass-soft"
                  )}
                >
                  <span className="flex items-start justify-between">
                    <span className={clsx("flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-500 ease-out group-hover:-rotate-6 group-hover:scale-110", top ? "bg-white/20" : "bg-sage-100 text-sage-700")}>
                      <Icono size={23} strokeWidth={1.8} />
                    </span>
                    {top ? (
                      <span className="rounded-full bg-white/20 px-3 py-1.5 text-[13px] font-medium">Para tu primera visita</span>
                    ) : (
                      <ArrowUpRight size={20} className="text-ink-faint transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sage-700" />
                    )}
                  </span>
                  <span className={clsx("mt-6 block font-semibold tracking-display", top ? "max-w-md text-[26px] leading-tight lg:text-[32px]" : "text-[20px] leading-snug text-ink")}>{s.nombre}</span>
                  {s.descripcion && (
                    <span className={clsx("mt-2 block text-[15px] leading-relaxed", top ? "max-w-lg text-white/85" : "text-ink-muted")}>{s.descripcion}</span>
                  )}
                  <span className="mt-auto flex items-baseline justify-between pt-6">
                    {s.precio != null && (
                      <span className={clsx("font-light tabular-nums tracking-display", top ? "text-[40px]" : "text-[32px] text-ink")}>
                        {Number(s.precio).toLocaleString("es-ES")} €
                      </span>
                    )}
                    <span className={clsx("text-[14px]", top ? "text-white/85" : "text-ink-muted")}>{formatDuracion(s.duracion_minutos)}</span>
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>
        {servicios?.length === 0 && (
          <p className="py-6 text-center text-ink-muted">Ahora mismo no podemos mostrar los servicios. Recarga la página o llámanos.</p>
        )}
      </div>
    </section>
  );
}
