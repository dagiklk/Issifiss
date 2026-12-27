import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { addDays, format, startOfWeek } from "date-fns";
import { CalendarCheck, CalendarPlus, ChevronRight, Search, Sparkles, Users2, Clock3 } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAppointments } from "../../context/AppointmentsContext.jsx";
import { patientFullName } from "../../lib/clinicData.js";
import {
  displayNameFromSession,
  formatLongDate,
  formatWeekdayShort,
  greetingForHour,
  relativeDayLabel,
  toISODate,
} from "../../utils/dateHelpers.js";
import { CountUp } from "../../components/fx/Motion.jsx";
import Avatar from "../../components/admin/ui/Avatar.jsx";
import StatusBadge from "../../components/admin/ui/StatusBadge.jsx";
import Card from "../../components/admin/ui/Card.jsx";
import Sheet from "../../components/admin/ui/Sheet.jsx";
import AppointmentDetail from "../../components/admin/appointments/AppointmentDetail.jsx";
import AppointmentCard from "../../components/admin/appointments/AppointmentCard.jsx";
import EmptyState from "../../components/admin/ui/EmptyState.jsx";

function StatTile({ label, value, icon: Icon }) {
  return (
    <Card className="min-w-0 flex-1 p-4 lg:p-6">
      <div className="flex items-center gap-2 text-sage-700">
        <Icon size={15} strokeWidth={1.8} className="hidden shrink-0 sm:block" />
        <span className="truncate text-[13px] font-medium text-ink-muted">{label}</span>
      </div>
      <p className="mt-1 text-[34px] font-light tracking-display text-ink lg:text-[44px]"><CountUp value={value} /></p>
    </Card>
  );
}

function QuickAction({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-1 flex-col items-center gap-2 glass-soft glass-press rounded-3xl py-5"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
        <Icon size={18} strokeWidth={1.9} />
      </span>
      <span className="text-[14px] font-semibold text-ink">{label}</span>
    </button>
  );
}

export default function Panel() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { citas, getByFecha, updateStatus, slotsForDate } = useAppointments();
  const [openCita, setOpenCita] = useState(null);

  const today = toISODate(new Date());
  const nowHHmm = format(new Date(), "HH:mm");
  const name = displayNameFromSession(user);

  const todays = useMemo(
    () => getByFecha(today).filter((c) => c.estado !== "cancelada").sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)),
    [getByFecha, today]
  );
  const next = todays.find((c) => c.horaInicio >= nowHHmm && c.estado !== "completada");
  const sinCitasHoy = todays.length === 0;

  // Si hoy no hay ninguna cita, buscamos la próxima futura (cualquier día) en
  // todas las citas, para que desde el inicio se sepa cuándo es sin tener que
  // entrar a la agenda. Solo se calcula en ese caso: si hoy sí hay citas
  // (aunque ya hayan pasado todas), el hueco de "sin más citas hoy" se deja
  // como estaba.
  const proximaGlobal = useMemo(() => {
    if (!sinCitasHoy) return null;
    return citas
      .filter((c) => !["cancelada", "completada", "no_asistio"].includes(c.estado))
      .filter((c) => c.fecha > today)
      .sort((a, b) => (a.fecha + a.horaInicio).localeCompare(b.fecha + b.horaInicio))[0];
  }, [citas, sinCitasHoy, today]);
  const pacientesHoy = new Set(todays.map((c) => c.pacienteId)).size;
  const slotsHoy = slotsForDate(today, 30).length;
  const libresHoy = Math.max(slotsHoy - todays.length, 0);

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekCounts = weekDays.map((d) => {
    const iso = toISODate(d);
    return { day: d, count: getByFecha(iso).filter((c) => c.estado !== "cancelada").length };
  });
  const maxCount = Math.max(1, ...weekCounts.map((w) => w.count));

  const actividad = todays.filter((c) => c.estado === "completada").slice(-4).reverse();

  return (
    <div className="mx-auto max-w-5xl pb-8">
      <div className="px-4 pt-[max(1.25rem,env(safe-area-inset-top))] lg:px-8 lg:pt-8">
        <p className="text-[15px] font-semibold text-sage-700">{greetingForHour()}, {name}</p>
        <h1 className="mt-0.5 font-display text-[32px] font-light tracking-display leading-tight text-ink lg:text-[46px]">
          {formatLongDate(today)}
        </h1>
      </div>

      {/* Next appointment */}
      <div className="mt-5 px-4 lg:px-8">
        <p className="mb-2 label">
          {sinCitasHoy && proximaGlobal ? "Hoy no hay citas · tu próxima cita es" : "Tu próxima cita"}
        </p>
        {next ? (
          <button
            onClick={() => setOpenCita(next)}
            className="flex w-full items-center gap-4 glass-tint glass-press rounded-4xl p-6 text-left lg:p-8"
          >
            <Avatar name={patientFullName(next.paciente)} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[22px] font-semibold tracking-display text-white lg:text-[26px]">{patientFullName(next.paciente)}</p>
              <p className="mt-0.5 text-[14px] text-white/85">{next.tratamiento?.nombre}</p>
              <div className="mt-2.5 flex items-center gap-2">
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-[14px] font-semibold tabular-nums text-white">
                  {next.horaInicio}
                </span>
                <StatusBadge status={next.estado} claro />
              </div>
            </div>
            <ChevronRight size={20} className="shrink-0 text-white/85" />
          </button>
        ) : sinCitasHoy && proximaGlobal ? (
          <button
            onClick={() => setOpenCita(proximaGlobal)}
            className="flex w-full items-center gap-4 glass-tint glass-press rounded-4xl p-6 text-left lg:p-8"
          >
            <Avatar name={patientFullName(proximaGlobal.paciente)} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[22px] font-semibold tracking-display text-white lg:text-[26px]">{patientFullName(proximaGlobal.paciente)}</p>
              {proximaGlobal.tratamiento?.nombre && (
                <p className="mt-0.5 text-[14px] text-white/85">{proximaGlobal.tratamiento.nombre}</p>
              )}
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-[14px] font-semibold capitalize text-white">
                  {relativeDayLabel(proximaGlobal.fecha)}
                </span>
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-[14px] font-semibold tabular-nums text-white">
                  {proximaGlobal.horaInicio}
                </span>
                <StatusBadge status={proximaGlobal.estado} claro />
              </div>
            </div>
            <ChevronRight size={20} className="shrink-0 text-white/85" />
          </button>
        ) : (
          <Card className="p-6">
            <EmptyState
              icon={CalendarCheck}
              title={sinCitasHoy ? "Hoy no hay citas" : "Sin más citas hoy"}
              description={sinCitasHoy ? "No tienes ninguna cita programada todavía." : "Tu agenda de hoy está completa. Buen trabajo."}
              className="py-4"
            />
          </Card>
        )}
      </div>

      {/* Stats */}
      <div className="mt-5 flex gap-3 px-4 lg:px-8">
        <StatTile label="Citas hoy" value={todays.length} icon={Sparkles} />
        <StatTile label="Pacientes" value={pacientesHoy} icon={Users2} />
        <StatTile label="Huecos" value={libresHoy} icon={Clock3} />
      </div>

      {/* Quick actions */}
      <div className="mt-5 flex gap-3 px-4 lg:px-8">
        <QuickAction icon={CalendarPlus} label="Nueva cita" onClick={() => navigate("/admin/citas/nueva")} />
        <QuickAction icon={CalendarCheck} label="Ver agenda" onClick={() => navigate("/admin/agenda")} />
        <QuickAction icon={Search} label="Pacientes" onClick={() => navigate("/admin/pacientes")} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 px-4 lg:grid-cols-2 lg:px-8">
        {/* Weekly overview */}
        <Card className="p-6">
          <p className="mb-4 text-[17px] font-semibold tracking-display text-ink">Resumen semanal</p>
          <div className="flex items-end justify-between gap-2" style={{ height: 190 }}>
            {weekCounts.map(({ day, count }, i) => (
              <div key={day.toISOString()} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-[136px] w-full flex-col items-center justify-end gap-1.5">
                  <span className="text-[13px] font-semibold tabular-nums text-ink">{count || ""}</span>
                  <div
                    className={"bar-grow w-full max-w-[34px] rounded-xl transition-[height] duration-700 ease-out " + (toISODate(day) === today ? "bg-gradient-to-t from-sage-700 to-sage-500" : count ? "bg-sage-300" : "bg-ink/[0.08]")}
                    style={{ height: `${count ? Math.max((count / maxCount) * 80, 10) : 4}%`, animationDelay: `${i * 60}ms` }}
                  />
                </div>
                <span className="text-[14px] font-medium text-ink-muted">{formatWeekdayShort(day)}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent activity */}
        <Card className="p-6">
          <p className="mb-3 text-[17px] font-semibold tracking-display text-ink">Actividad reciente</p>
          {actividad.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-ink-faint">Aún no hay sesiones completadas hoy.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {actividad.map((c) => (
                <AppointmentCard key={c.id} cita={c} compact onClick={() => setOpenCita(c)} />
              ))}
            </div>
          )}
        </Card>
      </div>

      <Sheet open={!!openCita} onOpenChange={(v) => !v && setOpenCita(null)} title="Detalle de la cita">
        {openCita && <AppointmentDetail cita={openCita} onClose={() => setOpenCita(null)} onStatusChange={updateStatus} />}
      </Sheet>
    </div>
  );
}
