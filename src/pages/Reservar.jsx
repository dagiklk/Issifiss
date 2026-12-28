import { useEffect, useState, useRef } from "react";
import CodigoEmail from "../components/CodigoEmail.jsx";
import { prepararPrueba } from "../lib/reto.js";
import { useLocation } from "react-router-dom";
import clsx from "clsx";
import { CalendarDays, Clock3 } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext.jsx";
import { obtenerPacientePropio } from "../lib/clientePaciente.js";
import { iconoServicio } from "../lib/iconosServicio.js";
import { formatDuracion } from "../lib/clinicData.js";
import { CheckAnimado } from "../components/fx/Motion.jsx";
import { SkeletonCard } from "../components/admin/ui/Skeleton.jsx";
import { toISODate, zonedTimeToUtc } from "../utils/dateHelpers.js";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import ServicioCard from "../components/ServicioCard.jsx";
import SelectorHorario from "../components/SelectorHorario.jsx";
import FormularioPaciente from "../components/FormularioPaciente.jsx";
import Button from "../components/admin/ui/Button.jsx";
import Card from "../components/admin/ui/Card.jsx";
import Stepper from "../components/admin/ui/Stepper.jsx";

const SUPABASE_FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/crear-cita`;
const pedirPrueba = () => prepararPrueba(SUPABASE_FUNCTIONS_URL, { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` });
const STEPS = ["Tratamiento", "Horario", "Tus datos", "Confirmación"];

function proximosDias(cantidad = 21) {
  const dias = [];
  const hoy = new Date();
  // Normalizamos a medianoche: si no, "hoy" lleva la hora exacta actual y,
  // como esta función se vuelve a ejecutar en cada render, cada día generado
  // tendría un timestamp distinto en cada pasada. Eso rompe la tira de días
  // controlada de más abajo: su selección (guardada en el render anterior)
  // deja de coincidir con ningún día nuevo y salta de vuelta al primero.
  hoy.setHours(0, 0, 0, 0);
  for (let i = 0; i < cantidad; i++) {
    const d = new Date(hoy);
    d.setDate(hoy.getDate() + i);
    dias.push(d);
  }
  return dias;
}

// Lo que ya ha elegido, siempre a la vista mientras avanza.
function Resumen({ servicio, fecha, hora }) {
  const Icono = iconoServicio(servicio.nombre);
  return (
    <div className="mx-4 mb-6 flex items-center gap-3.5 rounded-3xl bg-sage-100/70 p-3.5 lg:mx-8">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-600 text-white"><Icono size={20} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold leading-snug text-ink">{servicio.nombre}</p>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-[14px] text-ink-soft">
          <span className="inline-flex items-center gap-1"><Clock3 size={13} /> {formatDuracion(servicio.duracion_minutos)}</span>
          {fecha && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays size={13} /> {fecha.toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" })}
              {hora && `, ${hora}`}
            </span>
          )}
        </p>
      </div>
      {servicio.precio != null && <span className="text-[20px] font-light tabular-nums text-ink">{Number(servicio.precio).toLocaleString("es-ES")} €</span>}
    </div>
  );
}

export default function Reservar() {
  const { session, isAdmin, signUp, login } = useAuth();
  const clienteLogueado = Boolean(session) && !isAdmin;
  const location = useLocation();
  const servicioIdPreseleccionado = location.state?.servicioId ?? null;

  const [paso, setPaso] = useState(0);
  const [servicios, setServicios] = useState(null);
  const [servicioSeleccionado, setServicioSeleccionado] = useState(null);
  const [fechaSeleccionada, setFechaSeleccionada] = useState(null);
  const [horaSeleccionada, setHoraSeleccionada] = useState(null);
  const [datosPaciente, setDatosPaciente] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorReserva, setErrorReserva] = useState(null);
  const [citaConfirmada, setCitaConfirmada] = useState(null);
  const [cuentaPendienteConfirmacion, setCuentaPendienteConfirmacion] = useState(false);

  // Login opcional dentro del propio paso "Tus datos": un cliente que ya
  // tiene cuenta pero no había iniciado sesión podía, sin darse cuenta,
  // reservar como invitado y acabar con una ficha de paciente duplicada sin
  // enlazar a su cuenta (el matching de invitados solo busca entre pacientes
  // sin cuenta, ver crear-cita). Iniciar sesión aquí evita ese duplicado.
  const [mostrarLogin, setMostrarLogin] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState(null);
  const [loginCargando, setLoginCargando] = useState(false);

  useEffect(() => {
    async function cargarServicios() {
      const { data } = await supabase
        .from("servicios")
        .select("*")
        .eq("activo", true)
        .order("precio", { ascending: true });
      const lista = data ?? [];
      setServicios(lista);

      // El servicio elegido en la landing (Home) viaja como state de router:
      // ya declaró qué quiere reservar, así que no tiene sentido hacerle
      // pasar otra vez por "Elige tu sesión" — vamos directos al horario.
      if (servicioIdPreseleccionado) {
        const encontrado = lista.find((s) => s.id === servicioIdPreseleccionado);
        if (encontrado) {
          setServicioSeleccionado(encontrado);
          setPaso(1);
        }
      }
    }
    cargarServicios();
  }, [servicioIdPreseleccionado]);

  // Cliente con cuenta: precargamos sus datos para que no tenga que
  // rellenarlos de nuevo en el paso "Tus datos".
  useEffect(() => {
    if (!clienteLogueado) return;
    let active = true;
    obtenerPacientePropio(session.user).then((propio) => {
      if (!active || !propio) return;
      setDatosPaciente((prev) => ({
        ...prev,
        nombre: prev.nombre || propio.nombre || "",
        email: prev.email || propio.email || "",
        telefono: prev.telefono || propio.telefono || "",
        // No preseleccionamos el consentimiento aunque el cliente ya tenga
        // cuenta: bajo RGPD el consentimiento debe darse de forma expresa
        // para cada tratamiento, una casilla premarcada no cuenta como
        // consentimiento válido. (Antes esto era "prev.consentimientoRGPD ||
        // true", que la forzaba a true siempre por error.)
        consentimientoRGPD: prev.consentimientoRGPD || false,
      }));
    });
    return () => {
      active = false;
    };
  }, [clienteLogueado, session]);

  // Avanzar solo al tocar "Continuar" obligaba a bajar hasta el final de la
  // pantalla tras elegir servicio/horario — en móvil, con la lista de
  // servicios o la rejilla de horas ocupando toda la pantalla, eso son dos
  // gestos (elegir + bajar a buscar el botón) para uno solo. Con un pequeño
  // retraso el usuario ve su elección resaltada un instante antes de pasar
  // al siguiente paso, en vez de saltar de golpe.
  function seleccionarServicio(servicio) {
    setServicioSeleccionado(servicio);
    setTimeout(() => setPaso(1), 320);
  }

  function seleccionarHora(hora) {
    setHoraSeleccionada(hora);
    setTimeout(() => setPaso(2), 320);
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [paso]);

  // La prueba antibots se resuelve en segundo plano mientras la persona escribe
  // sus datos, para que al confirmar no tenga que esperar.
  const pruebaRef = useRef(null);
  const [conCorreo, setConCorreo] = useState(false);
  const [verificacion, setVerificacion] = useState(null);
  const [cuentaCreada, setCuentaCreada] = useState(null);
  useEffect(() => {
    if (paso !== 2 || pruebaRef.current) return;
    pruebaRef.current = pedirPrueba().catch(() => null);
    pruebaRef.current.then((p) => p && setConCorreo(p.correo));
  }, [paso]);

  async function enviarCodigo(cuerpo) {
    try {
      const r = await fetch(SUPABASE_FUNCTIONS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...verificacion.cabeceras },
        body: JSON.stringify({ verificacion: verificacion.id, ...(cuerpo.codigo && { contrasena: datosPaciente.password || undefined }), ...cuerpo }),
      });
      return { ok: r.ok, ...(await r.json()) };
    } catch {
      return { ok: false, error: "No hemos podido conectar. Comprueba tu conexión y vuelve a intentarlo." };
    }
  }

  async function codigoCorrecto({ cita, cuenta }) {
    setCitaConfirmada(cita);
    setCuentaCreada(cuenta);
    setVerificacion(null);
    setPaso(3);
    // La cita ya está hecha: si no se pudiera entrar, solo tendrá que iniciar sesión.
    if (cuenta === "creada") login(datosPaciente.email.trim().toLowerCase(), datosPaciente.password).catch(() => {});
  }

  function dejarCodigo(elegirHora) {
    setVerificacion(null);
    if (elegirHora) {
      setHoraSeleccionada(null);
      setPaso(1);
    }
  }

  async function handleLoginInline(e) {
    e.preventDefault();
    setLoginError(null);
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Introduce tu email y contraseña");
      return;
    }
    setLoginCargando(true);
    try {
      await login(loginEmail.trim(), loginPassword);
      // Al iniciar sesión, "clienteLogueado" pasa a true y el efecto de más
      // arriba precarga sus datos; este bloque deja de renderizarse solo.
    } catch {
      setLoginError("Email o contraseña incorrectos");
    } finally {
      setLoginCargando(false);
    }
  }

  async function confirmarReserva() {
    setEnviando(true);
    setErrorReserva(null);

    // zonedTimeToUtc, no new Date()+setHours(): "horaSeleccionada" es la hora
    // local de la CLÍNICA (Europe/Madrid), no la del navegador del cliente —
    // con setHours() alguien reservando desde otro huso horario vería "10:00"
    // en la confirmación pero la cita quedaría guardada a otra hora real.
    const fechaHoraInicio = zonedTimeToUtc(toISODate(fechaSeleccionada), horaSeleccionada);

    // Si la prueba antibots falló o lleva más de 25 minutos hecha, se repite.
    let prueba;
    try {
      prueba = await pruebaRef.current;
      if (!prueba || Date.now() - prueba.pedidoEn > 25 * 60_000) prueba = await pedirPrueba();
    } catch {
      setErrorReserva("No hemos podido conectar. Comprueba tu conexión y vuelve a intentarlo.");
      setEnviando(false);
      return;
    }
    pruebaRef.current = null; // cada prueba sirve para una sola reserva
    setConCorreo(prueba.correo);

    let accessToken = clienteLogueado ? session.access_token : null;
    let cuentaPendiente = false;

    // Invitado que ha puesto contraseña: le creamos la cuenta en el mismo
    // paso, así la reserva ya queda ligada a ella y no tiene que volver a
    // rellenar sus datos la próxima vez. Si falla (p.ej. ya tenía cuenta con
    // ese email), no bloqueamos la reserva: seguimos como invitado.
    // Con el correo en marcha, la cuenta la crea crear-cita al comprobar el código.
    if (!clienteLogueado && datosPaciente.password && !prueba.correo) {
      try {
        const { session: nuevaSesion } = await signUp(datosPaciente.email.trim(), datosPaciente.password, {
          nombre: datosPaciente.nombre?.trim(),
          telefono: datosPaciente.telefono?.trim() || "",
        });
        if (nuevaSesion) {
          accessToken = nuevaSesion.access_token;
        } else {
          cuentaPendiente = true;
        }
      } catch (err) {
        console.error("No se pudo crear la cuenta, se reserva como invitado:", err);
      }
    }

    try {
      const respuesta = await fetch(SUPABASE_FUNCTIONS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken || import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          servicio_id: servicioSeleccionado.id,
          fecha_hora_inicio: fechaHoraInicio.toISOString(),
          paciente: {
            nombre: datosPaciente.nombre?.trim(),
            email: datosPaciente.email?.trim(),
            telefono: datosPaciente.telefono?.trim(),
          },
          consentimiento_rgpd: datosPaciente.consentimientoRGPD,
          notas: datosPaciente.notas,
          prueba: { reto: prueba.reto, n: prueba.n },
          web: datosPaciente.web || undefined,
        }),
      });

      const data = await respuesta.json();
      if (!respuesta.ok) {
        // 409 = alguien más acaba de reservar ese hueco (ver crear-cita): sin
        // esto, "horaSeleccionada" seguía apuntando al hueco ya no
        // disponible, y si el usuario volvía al paso 1 con "Atrás" y pulsaba
        // "Continuar" otra vez sin fijarse, repetía la misma reserva fallida.
        if (respuesta.status === 409) setHoraSeleccionada(null);
        throw new Error(data.error || "No se pudo completar la reserva");
      }

      if (data.verificacion) {
        setVerificacion({ ...data.verificacion, cabeceras: { Authorization: `Bearer ${accessToken || import.meta.env.VITE_SUPABASE_ANON_KEY}` } });
        return;
      }

      setCitaConfirmada(data.cita);
      setCuentaPendienteConfirmacion(cuentaPendiente);
      setPaso(3);
    } catch (err) {
      setErrorReserva(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="site-app min-h-dvh page-in">
      <Navbar />
      <main id="contenido" className="mx-auto max-w-3xl px-3 py-8 lg:px-8 lg:py-12">
        <Card className="overflow-hidden rounded-4xl pt-6 lg:pt-8">
          {paso < 3 && <Stepper steps={STEPS} current={paso} />}

          {paso > 0 && paso < 3 && servicioSeleccionado && (
            <Resumen servicio={servicioSeleccionado} fecha={fechaSeleccionada} hora={horaSeleccionada} />
          )}

          <div key={paso} className="paso-in px-4 pb-6 lg:px-8 lg:pb-8">
            {/* Paso 0: servicio */}
            {paso === 0 && (
              <>
                <h1 className="mb-5 font-display text-[28px] font-semibold tracking-display text-ink">Elige tu sesión</h1>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {servicios === null && [0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
                  {servicios?.map((servicio) => (
                    <ServicioCard
                      key={servicio.id}
                      servicio={servicio}
                      seleccionado={servicioSeleccionado?.id === servicio.id}
                      onSelect={seleccionarServicio}
                    />
                  ))}
                  {servicios?.length === 0 && (
                    <p className="col-span-full py-6 text-center text-[14px] text-ink-faint">
                      Ahora mismo no podemos mostrar los servicios. Recarga la página o llámanos.
                    </p>
                  )}
                </div>
              </>
            )}

            {/* Paso 1: horario */}
            {paso === 1 && (
              <>
                <h1 className="mb-5 font-display text-[28px] font-semibold tracking-display text-ink">Elige un horario</h1>

                <div className="mb-5">
                  <p className="mb-2.5 label">Día</p>
                  <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                    {proximosDias().map((dia) => {
                      const activo = fechaSeleccionada && dia.getTime() === fechaSeleccionada.getTime();
                      return (
                        <button
                          key={dia.toISOString()}
                          type="button"
                          onClick={() => {
                            setFechaSeleccionada(dia);
                            setHoraSeleccionada(null);
                          }}
                          className={clsx(
                            "flex w-[58px] shrink-0 flex-col items-center gap-0.5 rounded-[20px] py-3 transition-all duration-150 ease-out active:scale-95",
                            activo ? "bg-gradient-to-b from-sage-600 to-sage-700 text-white shadow-soft" : "glass-soft text-ink hover:border-line-strong"
                          )}
                        >
                          <span className={clsx("text-[13px] font-medium ", activo ? "text-white/85" : "text-ink-muted")}>
                            {dia.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "")}
                          </span>
                          <span className="text-[19px] font-semibold tabular-nums">{dia.getDate()}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {fechaSeleccionada && (
                  <SelectorHorario
                    fecha={fechaSeleccionada}
                    servicio={servicioSeleccionado}
                    horaSeleccionada={horaSeleccionada}
                    onSelect={seleccionarHora}
                  />
                )}

                <div className="mt-5 flex gap-2.5">
                  <Button variant="secondary" onClick={() => setPaso(0)}>
                    Atrás
                  </Button>
                </div>
              </>
            )}

            {/* Paso 2: datos del paciente */}
            {paso === 2 && verificacion && (
              <CodigoEmail email={clienteLogueado ? session.user.email : datosPaciente.email.trim()} minutos={verificacion.minutos} enviar={enviarCodigo} onListo={codigoCorrecto} onVolver={dejarCodigo} />
            )}
            {paso === 2 && !verificacion && (
              <>
                <h1 className="mb-5 font-display text-[28px] font-semibold tracking-display text-ink">Tus datos</h1>
                {clienteLogueado && datosPaciente.nombre && (
                  <p className="mb-4 rounded-xl bg-sage-50 px-3.5 py-2.5 text-[13px] text-sage-700">
                    Reservando como <strong>{datosPaciente.nombre}</strong>. Puedes corregir cualquier dato si hace falta.
                  </p>
                )}

                {!clienteLogueado && (
                  <div className="mb-4 rounded-2xl bg-white/70 p-4">
                    {!mostrarLogin ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] text-ink-soft">¿Ya tienes cuenta con nosotros?</p>
                        <button
                          type="button"
                          onClick={() => setMostrarLogin(true)}
                          className="text-[13px] font-medium text-sage-700 underline underline-offset-2"
                        >
                          Inicia sesión para reservar
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleLoginInline} className="flex flex-col gap-2.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[13px] font-medium text-ink">Inicia sesión</p>
                          <button
                            type="button"
                            onClick={() => setMostrarLogin(false)}
                            className="text-[14px] text-ink-faint underline underline-offset-2"
                          >
                            Cancelar
                          </button>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <input
                            type="email"
                            autoFocus
                            placeholder="tucorreo@ejemplo.com"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className="field field-sm"
                          />
                          <input
                            type="password"
                            placeholder="Contraseña"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            className="field field-sm"
                          />
                        </div>
                        {loginError && <p className="text-[14px] text-rose-600">{loginError}</p>}
                        <Button type="submit" variant="accent" size="sm" disabled={loginCargando}>
                          {loginCargando ? "Entrando…" : "Entrar"}
                        </Button>
                      </form>
                    )}
                  </div>
                )}

                <FormularioPaciente
                  datos={datosPaciente}
                  onChange={setDatosPaciente}
                  onSubmit={confirmarReserva}
                  enviando={enviando}
                  pedirPassword={!clienteLogueado}
                  emailObligatorio={conCorreo && !clienteLogueado}
                />
                {errorReserva && <p className="mt-3 text-[13px] text-rose-600">{errorReserva}</p>}
                <Button variant="secondary" block onClick={() => setPaso(1)} disabled={enviando} className="mt-3">
                  Atrás
                </Button>
              </>
            )}

            {/* Paso 3: confirmación */}
            {paso === 3 && citaConfirmada && (
              <div className="flex flex-col items-center py-4 text-center">
                <CheckAnimado />
                <h1 className="mt-5 font-display text-[28px] font-semibold tracking-display text-ink">Solicitud enviada</h1>
                <p className="mt-1.5 text-[14px] text-ink-muted">
                  {servicioSeleccionado.nombre} ·{" "}
                  {fechaSeleccionada.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })} ·{" "}
                  {horaSeleccionada}
                </p>
                <div className="my-5 h-px w-full bg-line" />
                <p className="text-[13px] text-ink-faint">
                  {conCorreo
                    ? "Tu fisio la revisará y te avisaremos por email en cuanto quede confirmada."
                    : "Tu fisio la revisará. En el enlace de abajo puedes ver si ya está confirmada."}
                </p>
                {conCorreo && datosPaciente.email && (
                  <p className="mt-2 text-[13px] text-ink-faint">
                    Te hemos enviado un email con el resumen de tu solicitud y el enlace para cancelarla.
                  </p>
                )}
                {cuentaCreada && (
                  <p className="mt-2 text-[13px] text-ink-faint">
                    {cuentaCreada === "creada"
                      ? "También hemos creado tu cuenta: en Mi cuenta puedes ver y cambiar tus citas."
                      : "Ya tenías una cuenta con este email, así que no hemos cambiado tu contraseña."}
                  </p>
                )}
                {!conCorreo && !clienteLogueado && datosPaciente.password && (
                  <p className="mt-2 text-[13px] text-ink-faint">
                    {cuentaPendienteConfirmacion
                      ? "Además, te hemos enviado un email para confirmar tu nueva cuenta: una vez confirmada, podrás iniciar sesión y ver tus citas en Mi cuenta."
                      : "Además, te hemos creado una cuenta con tu email: ya has iniciado sesión y puedes ver tus citas en Mi cuenta."}
                  </p>
                )}
                <p className="mt-2 text-[13px] text-ink-faint">Guarda este enlace para ver, cambiar o cancelar tu cita:</p>
                <a
                  href={`${window.location.origin}/cancelar?token=${citaConfirmada.token_cancelacion}`}
                  className="mt-1.5 break-all text-[13px] font-medium text-sage-700"
                >
                  {window.location.origin}/cancelar?token={citaConfirmada.token_cancelacion}
                </a>
              </div>
            )}
          </div>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
