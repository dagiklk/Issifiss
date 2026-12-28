import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { LogOut } from "lucide-react";
import Navbar from "../../components/Navbar.jsx";
import Footer from "../../components/Footer.jsx";
import Card from "../../components/admin/ui/Card.jsx";
import Button from "../../components/admin/ui/Button.jsx";
import { SkeletonCard } from "../../components/admin/ui/Skeleton.jsx";
import StatusBadge from "../../components/admin/ui/StatusBadge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { supabase } from "../../lib/supabaseClient.js";
import { obtenerPacientePropio } from "../../lib/clientePaciente.js";

const inputClass =
  "field";
const inputDisabledClass =
  "field";

function CitaRow({ cita, cancelable }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 last:border-b-0">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-ink">{cita.servicios?.nombre || "Sesión"}</p>
        <p className="text-[14px] text-ink-muted">
          {new Date(cita.fecha_hora_inicio).toLocaleString("es-ES", {
            weekday: "short",
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Europe/Madrid",
          })}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        <StatusBadge status={cita.estado} />
        {cancelable && (
          <Link to={`/cancelar?token=${cita.token_cancelacion}`} className="text-[14px] font-medium text-sage-700 underline underline-offset-2">
            Cambiar / cancelar
          </Link>
        )}
      </div>
    </div>
  );
}

export default function MiCuenta() {
  const { user, logout, updatePassword } = useAuth();
  const [paciente, setPaciente] = useState(null);
  const [form, setForm] = useState({ nombre: "", telefono: "", dni: "" });
  const [citas, setCitas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState(null);
  const [passwords, setPasswords] = useState({ actual: "", nueva: "", confirmar: "" });
  const [errorPassword, setErrorPassword] = useState(null);
  const [cambiandoPassword, setCambiandoPassword] = useState(false);

  useEffect(() => {
    let active = true;
    async function cargar() {
      try {
        const propio = await obtenerPacientePropio(user);
        if (!active || !propio) return;
        setPaciente(propio);
        setForm({ nombre: propio.nombre || "", telefono: propio.telefono || "", dni: propio.dni || "" });

        const { data } = await supabase
          .from("citas")
          .select("id, fecha_hora_inicio, estado, token_cancelacion, servicios(nombre)")
          .eq("paciente_id", propio.id)
          .order("fecha_hora_inicio", { ascending: false });
        if (!active) return;
        setCitas(data || []);
      } catch (err) {
        if (active) setErrorCarga(err.message || "No se pudieron cargar tus datos");
      } finally {
        if (active) setCargando(false);
      }
    }
    cargar();
    return () => {
      active = false;
    };
  }, [user]);

  // Sin esto, cancelar/reprogramar una cita desde otra pestaña (p.ej.
  // /cancelar?token=... abierto aparte) o desde el móvil dejaba esta lista
  // desactualizada hasta recargar la página a mano — el panel de admin ya
  // se mantiene al día así (AppointmentsContext.jsx), aquí faltaba.
  useEffect(() => {
    if (!paciente?.id) return;

    async function recargarCitas() {
      const { data } = await supabase
        .from("citas")
        .select("id, fecha_hora_inicio, estado, token_cancelacion, servicios(nombre)")
        .eq("paciente_id", paciente.id)
        .order("fecha_hora_inicio", { ascending: false });
      setCitas(data || []);
    }

    const channel = supabase
      .channel(`mi-cuenta-citas-${paciente.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "citas", filter: `paciente_id=eq.${paciente.id}` },
        recargarCitas
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [paciente?.id]);

  async function guardarPerfil(e) {
    e.preventDefault();
    if (!paciente) return;
    setGuardando(true);
    try {
      const { error } = await supabase
        .from("pacientes")
        .update({
          nombre: form.nombre.trim(),
          telefono: form.telefono.trim() || null,
          dni: form.dni.trim().toUpperCase() || null,
        })
        .eq("id", paciente.id);
      if (error) throw error;
      toast.success("Datos actualizados");
    } catch (err) {
      toast.error(err.message || "No se pudieron guardar los cambios");
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarPassword(e) {
    e.preventDefault();
    setErrorPassword(null);

    if (!passwords.actual) {
      setErrorPassword("Introduce tu contraseña actual");
      return;
    }
    if (!passwords.nueva || passwords.nueva.length < 8) {
      setErrorPassword("La contraseña debe tener al menos 8 caracteres");
      return;
    }
    if (passwords.nueva !== passwords.confirmar) {
      setErrorPassword("Las contraseñas no coinciden");
      return;
    }

    setCambiandoPassword(true);
    try {
      // Reautenticamos con la contraseña actual antes de cambiarla: una
      // sesión abierta (móvil compartido, sesión olvidada en un ordenador
      // público...) no debería bastar por sí sola para tomar la cuenta
      // cambiando la contraseña sin volver a demostrar que la conoces.
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: passwords.actual,
      });
      if (reauthError) {
        setErrorPassword("La contraseña actual no es correcta");
        return;
      }

      await updatePassword(passwords.nueva);
      setPasswords({ actual: "", nueva: "", confirmar: "" });
      toast.success("Contraseña actualizada");
    } catch (err) {
      setErrorPassword(err.message || "No se pudo actualizar la contraseña");
    } finally {
      setCambiandoPassword(false);
    }
  }

  const ahora = Date.now();
  const proximas = citas.filter((c) => c.estado !== "cancelada" && new Date(c.fecha_hora_inicio).getTime() >= ahora);
  const pasadas = citas.filter((c) => !proximas.includes(c));

  return (
    <div className="site-app min-h-dvh page-in">
      <Navbar />
      <main id="contenido" className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8 lg:px-8 lg:py-12">
        <div>
          <h1 className="font-display text-[36px] font-semibold tracking-display text-ink">Mi cuenta</h1>
          <p className="mt-1 text-[14px] text-ink-muted">Tus datos y tu historial de citas.</p>
        </div>

        {cargando ? (
          <div className="flex flex-col gap-3"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
        ) : errorCarga ? (
          <p className="text-[14px] text-rose-600">{errorCarga}</p>
        ) : (
          <>
            <div>
              <div className="mb-2.5 flex items-center justify-between px-1">
                <p className="label">Próximas citas</p>
                <Button as={Link} to="/reservar" variant="accent" size="sm">
                  Reservar cita
                </Button>
              </div>
              <Card className="overflow-hidden p-0">
                {proximas.length === 0 ? (
                  <p className="px-4 py-4 text-[14px] text-ink-faint">No tienes citas próximas.</p>
                ) : (
                  proximas.map((c) => <CitaRow key={c.id} cita={c} cancelable={c.estado !== "cancelada"} />)
                )}
              </Card>
            </div>

            <Card className="p-6">
              <p className="mb-4 label">Tus datos</p>
              <form onSubmit={guardarPerfil} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="micuenta-nombre-completo" className="label mb-1.5 block">Nombre completo</label>
                  <input id="micuenta-nombre-completo" autoComplete="name"
                    className={inputClass}
                    value={form.nombre}
                    onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="micuenta-email" className="label mb-1.5 block">Email</label>
                    <input id="micuenta-email" autoComplete="email" className={inputDisabledClass} type="email" value={user?.email || ""} disabled readOnly />
                    <p className="mt-1.5 text-[13px] text-ink-faint">El email no se puede cambiar aquí.</p>
                  </div>
                  <div>
                    <label htmlFor="micuenta-telefono" className="label mb-1.5 block">Teléfono</label>
                    <input id="micuenta-telefono" autoComplete="tel"
                      className={inputClass}
                      type="tel"
                      value={form.telefono}
                      onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="micuenta-dni-nif" className="label mb-1.5 block">DNI/NIF</label>
                  <input id="micuenta-dni-nif"
                    className={inputClass}
                    type="text"
                    value={form.dni}
                    onChange={(e) => setForm((p) => ({ ...p, dni: e.target.value.toUpperCase() }))}
                    placeholder="12345678A"
                  />
                  <p className="mt-1.5 text-[13px] text-ink-faint">Lo necesitamos para poder emitirte factura de tus sesiones.</p>
                </div>
                <Button type="submit" variant="secondary" disabled={guardando} className="self-start">
                  {guardando ? "Guardando…" : "Guardar cambios"}
                </Button>
              </form>
            </Card>

            <Card className="p-6">
              <p className="mb-4 label">Cambiar contraseña</p>
              <form onSubmit={cambiarPassword} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="micuenta-contrasena-actual" className="label mb-1.5 block">Contraseña actual</label>
                  <input id="micuenta-contrasena-actual" autoComplete="current-password"
                    className={inputClass}
                    type="password"
                    value={passwords.actual}
                    onChange={(e) => setPasswords((p) => ({ ...p, actual: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="micuenta-nueva-contrasena" className="label mb-1.5 block">Nueva contraseña</label>
                    <input id="micuenta-nueva-contrasena" autoComplete="new-password"
                      className={inputClass}
                      type="password"
                      placeholder="Mínimo 8 caracteres"
                      value={passwords.nueva}
                      onChange={(e) => setPasswords((p) => ({ ...p, nueva: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="micuenta-confirmar-contrasena" className="label mb-1.5 block">Confirmar contraseña</label>
                    <input id="micuenta-confirmar-contrasena" autoComplete="new-password"
                      className={inputClass}
                      type="password"
                      value={passwords.confirmar}
                      onChange={(e) => setPasswords((p) => ({ ...p, confirmar: e.target.value }))}
                    />
                  </div>
                </div>
                {errorPassword && <p role="alert" className="text-[14px] text-rose-600">{errorPassword}</p>}
                <Button type="submit" variant="secondary" disabled={cambiandoPassword} className="self-start">
                  {cambiandoPassword ? "Actualizando…" : "Actualizar contraseña"}
                </Button>
              </form>
            </Card>

            {pasadas.length > 0 && (
              <div>
                <p className="mb-2.5 px-1 label">Historial</p>
                <Card className="overflow-hidden p-0">
                  {pasadas.map((c) => (
                    <CitaRow key={c.id} cita={c} cancelable={false} />
                  ))}
                </Card>
              </div>
            )}

            <Button variant="danger" block onClick={logout}>
              <LogOut size={16} strokeWidth={2} className="-ml-1" />
              Cerrar sesión
            </Button>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
