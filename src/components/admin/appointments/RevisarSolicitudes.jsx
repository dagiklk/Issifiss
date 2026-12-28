import { useState } from "react";
import { toast } from "sonner";
import Button from "../ui/Button.jsx";
import { useAppointments } from "../../../context/AppointmentsContext.jsx";
import { patientFullName } from "../../../lib/clinicData.js";
import { formatShortDate } from "../../../utils/dateHelpers.js";

// Cancelar de una vez las solicitudes falsas que vienen del mismo sitio.
export default function RevisarSolicitudes({ citas, onListo }) {
  const { cancelarPendientes } = useAppointments();
  const [elegidas, setElegidas] = useState(() => new Set());
  const [cancelando, setCancelando] = useState(false);
  const todas = elegidas.size === citas.length;

  function alternar(id) {
    setElegidas((prev) => {
      const s = new Set(prev);
      if (!s.delete(id)) s.add(id);
      return s;
    });
  }

  async function cancelar() {
    setCancelando(true);
    try {
      await cancelarPendientes([...elegidas]);
      toast.success(elegidas.size === 1 ? "Solicitud cancelada" : `${elegidas.size} solicitudes canceladas`);
      onListo();
    } catch {
      toast.error("No se pudieron cancelar. Comprueba tu conexión y vuelve a intentarlo.");
      setCancelando(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setElegidas(todas ? new Set() : new Set(citas.map((c) => c.id)))}
        className="mb-2 h-11 text-[14px] font-semibold text-sage-700"
      >
        {todas ? "Quitar todas" : "Marcar todas"}
      </button>
      <ul className="overflow-hidden rounded-3xl bg-white/70">
        {citas.map((c) => (
          <li key={c.id} className="border-b border-line last:border-b-0">
            <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
              <input type="checkbox" className="h-5 w-5 shrink-0 accent-sage-600" checked={elegidas.has(c.id)} onChange={() => alternar(c.id)} />
              <span className="min-w-0">
                <span className="block truncate text-[14.5px] font-medium text-ink">{patientFullName(c.paciente)}</span>
                <span className="block truncate text-[13px] text-ink-muted">
                  {formatShortDate(c.fecha)}, {c.horaInicio} · {c.paciente?.telefono || c.paciente?.email}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <Button variant="danger" block className="mt-4" disabled={!elegidas.size || cancelando} onClick={cancelar}>
        {cancelando ? "Cancelando…" : elegidas.size ? `Cancelar ${elegidas.size}` : "Cancelar las marcadas"}
      </Button>
    </div>
  );
}
