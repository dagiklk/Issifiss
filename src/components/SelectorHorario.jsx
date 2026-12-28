import { useEffect, useState } from "react";
import clsx from "clsx";
import { supabase } from "../lib/supabaseClient";
import { horaEnMadrid, isPastSlot, toISODate, zonedTimeToUtc } from "../utils/dateHelpers.js";
import { Skeleton } from "./admin/ui/Skeleton.jsx";
import { minutosDesde, seSolapaConOcupadas, slotsForDia } from "../lib/clinicData.js";

/**
 * Props:
 *  - fecha: objeto Date del día elegido
 *  - servicio: { id, duracion_minutos }
 *  - horaSeleccionada: string "HH:MM" | null
 *  - onSelect: (horaStr) => void
 */
export default function SelectorHorario({ fecha, servicio, horaSeleccionada, onSelect }) {
  const [slots, setSlots] = useState([]);
  const [ocupados, setOcupados] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!fecha || !servicio) return;
    let active = true;

    async function cargarDisponibilidad() {
      setCargando(true);
      setFallo(false);
      const diaSemana = fecha.getDay(); // 0=domingo ... 6=sábado

      // 1. Franjas de disponibilidad configuradas para ese día de la semana
      const { data: franjas, error: errorFranjas } = await supabase
        .from("disponibilidad")
        .select("dia_semana, hora_inicio, hora_fin")
        .eq("dia_semana", diaSemana)
        .eq("activo", true);

      const todosLosSlots = slotsForDia(franjas, diaSemana, servicio.duracion_minutos);

      // 2. Citas activas ya existentes ese día, para marcar huecos ocupados
      // Límites del día y hora extraída en zona horaria de la clínica
      // (Europe/Madrid), no en la del dispositivo que mira la pantalla: con
      // fecha.setHours() alguien en otro huso horario podía consultar/leer
      // el día equivocado, sobre todo cerca de medianoche en Madrid.
      const fechaISO = toISODate(fecha);
      const inicioDia = zonedTimeToUtc(fechaISO, "00:00");
      const finDia = zonedTimeToUtc(fechaISO, "23:59");

      // "citas" no es legible por visitantes anónimos (RLS); usamos la vista
      // pública "franjas_ocupadas", que expone inicio Y fin de las citas
      // activas. Antes solo se pedía "fecha_hora_inicio" y se marcaba
      // ocupada una hora candidata solo si coincidía EXACTA con el inicio de
      // otra cita — así, una cita de 60 min a las 10:00 no bloqueaba un hueco
      // de 20 min a las 10:20 (que sí cae dentro de esos 60 minutos), y el
      // paciente solo se enteraba del solape al enviar el formulario.
      const { data: citas, error: errorCitas } = await supabase
        .from("franjas_ocupadas")
        .select("fecha_hora_inicio, fecha_hora_fin")
        .gte("fecha_hora_inicio", inicioDia.toISOString())
        .lte("fecha_hora_inicio", finDia.toISOString());

      const horasOcupadas = (citas ?? []).map((c) => ({
        inicio: minutosDesde(horaEnMadrid(new Date(c.fecha_hora_inicio))),
        fin: minutosDesde(horaEnMadrid(new Date(c.fecha_hora_fin))),
      }));

      if (!active) return;
      // Sin saber qué está ocupado no se ofrecen horas: saldrían todas libres.
      setFallo(Boolean(errorFranjas || errorCitas));
      setSlots(todosLosSlots);
      setOcupados(horasOcupadas);
      setCargando(false);
    }

    cargarDisponibilidad();
    return () => {
      active = false;
    };
    // Dependencias por valor, no por identidad: "servicio" a veces llega como
    // un objeto literal nuevo en cada render de quien llama (p.ej. Cancelar.jsx
    // al reprogramar), lo que con [fecha, servicio] relanzaba esta consulta
    // en cada tecleo/click aunque el día y el servicio elegidos no cambiaran.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha?.getTime(), servicio?.id, servicio?.duracion_minutos, intento]);

  if (cargando) {
    return (
      <div role="status" aria-label="Buscando horarios" className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-12 rounded-2xl" />)}
      </div>
    );
  }

  if (fallo) {
    return (
      <div role="alert" className="py-4 text-center text-[14px] text-ink-muted">
        No hemos podido cargar las horas.{" "}
        <button type="button" onClick={() => setIntento((n) => n + 1)} className="font-semibold text-sage-700 underline underline-offset-2">
          Volver a intentarlo
        </button>
      </div>
    );
  }

  if (slots.length === 0) {
    return <p className="py-4 text-center text-[14px] text-ink-faint">Ese día no hay horas libres. Prueba con otro.</p>;
  }

  const morning = slots.filter((h) => h < "14:00");
  const afternoon = slots.filter((h) => h >= "14:00");

  const Group = ({ title, items }) =>
    items.length > 0 && (
      <div className="mb-4">
        <p className="mb-2.5 label">{title}</p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {items.map((hora) => {
            const ocupado = seSolapaConOcupadas(ocupados, hora, servicio.duracion_minutos);
            const pasado = !ocupado && isPastSlot(fecha, hora);
            const seleccionado = horaSeleccionada === hora;
            return (
              <button
                key={hora}
                type="button"
                aria-pressed={seleccionado}
                aria-label={ocupado ? `${hora}, ocupada` : undefined}
                disabled={ocupado || pasado}
                onClick={() => onSelect(hora)}
                className={clsx(
                  "h-12 rounded-2xl text-[15px] font-medium tabular-nums transition-all duration-150 ease-out active:scale-95",
                  ocupado && "cursor-not-allowed bg-canvas-sunken text-ink-faint line-through",
                  pasado && "cursor-not-allowed bg-ink/[0.05] text-ink-faint/70",
                  !ocupado && !pasado && seleccionado && "bg-gradient-to-b from-sage-600 to-sage-700 text-white shadow-soft",
                  !ocupado && !pasado && !seleccionado && "glass-soft text-ink hover:border-sage-300 hover:bg-sage-50/50"
                )}
              >
                {hora}
              </button>
            );
          })}
        </div>
      </div>
    );

  return (
    <div>
      <Group title="Mañana" items={morning} />
      <Group title="Tarde" items={afternoon} />
    </div>
  );
}
