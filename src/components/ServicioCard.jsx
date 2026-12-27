import clsx from "clsx";
import { Check } from "lucide-react";
import { iconoServicio } from "../lib/iconosServicio.js";
import { seguirPuntero } from "./fx/Motion.jsx";
import { formatDuracion } from "../lib/clinicData.js";

export default function ServicioCard({ servicio, seleccionado = false, destacado = false, onSelect }) {
  const Icono = iconoServicio(servicio.nombre);

  return (
    <button
      type="button"
      onPointerMove={seguirPuntero}
      aria-pressed={seleccionado}
      onClick={() => onSelect?.(servicio)}
      className={clsx(
        "spotlight glass-soft glass-press flex w-full flex-col items-start gap-2 rounded-3xl p-5 text-left",
        seleccionado && "ring-2 ring-sage-600"
      )}
    >
      {destacado && !seleccionado && (
        <span className="absolute -top-2.5 right-3.5 rounded-full bg-sage-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
          Recomendado
        </span>
      )}
      <div className="flex w-full items-start justify-between gap-2">
        <span
          className={clsx(
            "flex h-11 w-11 items-center justify-center rounded-2xl",
            seleccionado || destacado ? "bg-sage-600 text-white" : "bg-sage-50 text-sage-700"
          )}
        >
          <Icono size={21} strokeWidth={1.8} />
        </span>
        {seleccionado && (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sage-600 text-white">
            <Check size={13} strokeWidth={2.6} />
          </span>
        )}
      </div>
      <h3 className="mt-1 text-[17px] font-semibold leading-snug tracking-display text-ink">{servicio.nombre}</h3>
      {servicio.descripcion && <p className="text-[14px] leading-relaxed text-ink-muted">{servicio.descripcion}</p>}
      <div className="mt-auto flex w-full items-baseline pt-2 justify-between">
        {servicio.precio != null && (
          <span className="text-[22px] font-light tabular-nums tracking-display text-ink">{Number(servicio.precio).toLocaleString("es-ES")} €</span>
        )}
        <span className="text-[13.5px] text-ink-muted">{formatDuracion(servicio.duracion_minutos)}</span>
      </div>
    </button>
  );
}
