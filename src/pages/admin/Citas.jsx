import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarSearch, Plus } from "lucide-react";
import clsx from "clsx";
import PageHeader from "../../components/admin/layout/PageHeader.jsx";
import Tabs from "../../components/admin/ui/Tabs.jsx";
import Button from "../../components/admin/ui/Button.jsx";
import SearchInput from "../../components/admin/ui/SearchInput.jsx";
import RevisarSolicitudes from "../../components/admin/appointments/RevisarSolicitudes.jsx";
import Sheet from "../../components/admin/ui/Sheet.jsx";
import EmptyState from "../../components/admin/ui/EmptyState.jsx";
import AppointmentCard from "../../components/admin/appointments/AppointmentCard.jsx";
import AppointmentDetail from "../../components/admin/appointments/AppointmentDetail.jsx";
import { useAppointments } from "../../context/AppointmentsContext.jsx";
import { capitalize, formatLongDate, toISODate } from "../../utils/dateHelpers.js";
import { gruposSospechosos, patientFullName } from "../../lib/clinicData.js";

const ESTADOS = [
  { value: "todas", label: "Todas" },
  { value: "confirmada", label: "Confirmadas" },
  { value: "pendiente", label: "Pendientes" },
  { value: "completada", label: "Completadas" },
  { value: "no_asistio", label: "No asistió" },
  { value: "cancelada", label: "Canceladas" },
];

export default function Citas() {
  const navigate = useNavigate();
  const { citas, updateStatus } = useAppointments();
  const [tab, setTab] = useState("hoy");
  const [estado, setEstado] = useState("todas");
  const [query, setQuery] = useState("");
  const [openCita, setOpenCita] = useState(null);
  const [revisar, setRevisar] = useState(null);
  const sospechosos = useMemo(() => gruposSospechosos(citas), [citas]);

  const today = toISODate(new Date());

  const filtered = useMemo(() => {
    let list = citas;
    if (tab === "hoy") list = list.filter((c) => c.fecha === today);
    if (tab === "proximas") list = list.filter((c) => c.fecha > today || (c.fecha === today));
    if (tab === "pasadas") list = list.filter((c) => c.fecha < today);
    if (estado !== "todas") list = list.filter((c) => c.estado === estado);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((c) => patientFullName(c.paciente).toLowerCase().includes(q));
    }
    const sorted = [...list].sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio));
    return tab === "pasadas" ? sorted.reverse() : sorted;
  }, [citas, tab, estado, query, today]);

  const counts = {
    hoy: citas.filter((c) => c.fecha === today).length,
    proximas: citas.filter((c) => c.fecha >= today).length,
    pasadas: citas.filter((c) => c.fecha < today).length,
  };

  const grouped = useMemo(() => {
    if (tab === "hoy") return [{ label: null, items: filtered }];
    const byDate = new Map();
    filtered.forEach((c) => {
      if (!byDate.has(c.fecha)) byDate.set(c.fecha, []);
      byDate.get(c.fecha).push(c);
    });
    return Array.from(byDate.entries()).map(([fecha, items]) => ({ label: capitalize(formatLongDate(fecha)), items }));
  }, [filtered, tab]);

  return (
    <div className="mx-auto max-w-5xl pb-8">
      <PageHeader
        title="Citas"
        actions={
          <Button variant="accent" size="sm" aria-label="Nueva cita" onClick={() => navigate("/admin/citas/nueva")}>
            <Plus size={15} strokeWidth={2.4} className="-ml-0.5" />
            <span className="hidden sm:inline">Nueva cita</span>
          </Button>
        }
      />

      <div className="px-4 pb-3 lg:px-8">
        <Tabs
          items={[
            { value: "hoy", label: "Hoy", count: counts.hoy },
            { value: "proximas", label: "Próximas", count: counts.proximas },
            { value: "pasadas", label: "Pasadas", count: counts.pasadas },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {sospechosos.length > 0 && (
        <div className="px-4 pb-3 lg:px-8">
          {sospechosos.map((g) => (
            <div key={g[0].origen} role="status" className="mb-2 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-amber-50 p-4">
              <p className="min-w-0 flex-1 text-[14.5px] leading-snug text-ink">
                <strong className="font-semibold">{g.length} solicitudes sin confirmar vienen de la misma conexión.</strong> Comprueba que sean de verdad.
              </p>
              <Button variant="secondary" size="sm" onClick={() => setRevisar(g)}>Revisar</Button>
            </div>
          ))}
        </div>
      )}

      <div className="px-4 pb-3 lg:px-8">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar por paciente" />
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-4 lg:px-8">
        {ESTADOS.map((e) => (
          <button
            key={e.value}
            onClick={() => setEstado(e.value)}
            className={clsx(
              "shrink-0 rounded-full border px-3 py-1.5 text-[14px] font-medium transition-colors duration-150",
              estado === e.value ? "border-transparent bg-ink text-white" : "glass-soft text-ink-muted hover:border-line-strong"
            )}
          >
            {e.label}
          </button>
        ))}
      </div>

      <div className="px-4 lg:px-8">
        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarSearch}
            title="Sin resultados"
            description="No hay citas que coincidan con estos filtros."
          />
        ) : (
          <div className="flex flex-col gap-5">
            {grouped.map((group, i) => (
              <div key={group.label || i}>
                {group.label && <p className="mb-2 text-[14px] font-medium text-ink-faint">{group.label}</p>}
                <div className="flex flex-col gap-2">
                  {group.items.map((c) => (
                    <AppointmentCard key={c.id} cita={c} onClick={() => setOpenCita(c)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Sheet open={!!openCita} onOpenChange={(v) => !v && setOpenCita(null)} title="Detalle de la cita">
        {openCita && <AppointmentDetail cita={openCita} onClose={() => setOpenCita(null)} onStatusChange={updateStatus} />}
      </Sheet>

      <Sheet open={!!revisar} onOpenChange={(v) => !v && setRevisar(null)} title="Solicitudes de la misma conexión" description="Marca las que quieras cancelar.">
        {revisar && <RevisarSolicitudes citas={revisar} onListo={() => setRevisar(null)} />}
      </Sheet>
    </div>
  );
}
