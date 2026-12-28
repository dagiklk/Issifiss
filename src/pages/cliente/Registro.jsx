import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckAnimado } from "../../components/fx/Motion.jsx";
import Navbar from "../../components/Navbar.jsx";
import Footer from "../../components/Footer.jsx";
import Card from "../../components/admin/ui/Card.jsx";
import Button from "../../components/admin/ui/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { obtenerPacientePropio } from "../../lib/clientePaciente.js";

const inputClass =
  "field";

// DNI (8 dígitos + letra) o NIE (X/Y/Z + 7 dígitos + letra). No se comprueba
// la letra de control: basta con el formato para evitar que se cuele un
// valor claramente inválido, sin rechazar DNIs/NIEs reales por un cálculo
// de letra hecho a mano mal.
const DNI_REGEX = /^[0-9XYZxyz][0-9]{7}[A-Za-z]$/;

export default function ClienteRegistro() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [datos, setDatos] = useState({ nombre: "", email: "", telefono: "", dni: "", password: "", confirmarPassword: "" });
  const [consentimiento, setConsentimiento] = useState(false);
  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(false);
  const [confirmacionPendiente, setConfirmacionPendiente] = useState(false);

  function actualizar(campo, valor) {
    setDatos((prev) => ({ ...prev, [campo]: valor }));
  }

  function validar() {
    const nuevos = {};
    if (!datos.nombre.trim()) nuevos.nombre = "Introduce tu nombre";
    if (!datos.email.trim()) nuevos.email = "Introduce tu email";
    if (!datos.dni.trim()) nuevos.dni = "Introduce tu DNI/NIF";
    else if (!DNI_REGEX.test(datos.dni.trim())) nuevos.dni = "El DNI/NIF no tiene un formato válido";
    if (!datos.password || datos.password.length < 8) nuevos.password = "La contraseña debe tener al menos 8 caracteres";
    else if (datos.password !== datos.confirmarPassword) nuevos.confirmarPassword = "Las contraseñas no coinciden";
    if (!consentimiento) nuevos.consentimiento = "Debes aceptar el tratamiento de tus datos para continuar";
    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validar()) return;

    setCargando(true);
    try {
      const { session, user } = await signUp(datos.email.trim(), datos.password, {
        nombre: datos.nombre.trim(),
        telefono: datos.telefono.trim(),
        dni: datos.dni.trim().toUpperCase(),
      });

      if (session) {
        await obtenerPacientePropio(user);
        navigate("/cuenta");
      } else {
        setConfirmacionPendiente(true);
      }
    } catch {
      // Mensaje genérico a propósito: Supabase devuelve "User already
      // registered" tal cual cuando el email ya existe, y mostrarlo permite
      // enumerar qué emails están registrados (aquí, además, confirmaría que
      // alguien es paciente de la clínica — un dato sensible en sí mismo).
      // El mismo texto vale para cualquier otro fallo del registro.
      setErrores({ general: "No se pudo completar el registro. Comprueba tus datos e inténtalo de nuevo, o inicia sesión si ya tienes cuenta." });
    } finally {
      setCargando(false);
    }
  }

  if (confirmacionPendiente) {
    return (
      <div className="site-app min-h-dvh page-in">
        <Navbar />
        <main id="contenido" className="mx-auto flex max-w-md flex-col px-3 py-10 lg:py-16">
          <Card className="rounded-4xl p-7 text-center lg:p-9">
            <CheckAnimado />
            <h1 className="mt-5 font-display text-[26px] font-semibold tracking-display text-ink">Revisa tu email</h1>
            <p className="mt-1.5 text-[14px] text-ink-muted">
              Te hemos enviado un enlace para confirmar tu cuenta. Después podrás iniciar sesión.
            </p>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="site-app min-h-dvh page-in">
      <Navbar />
      <main id="contenido" className="mx-auto flex max-w-md flex-col px-3 py-10 lg:py-16">
        <Card className="rounded-4xl p-7 lg:p-9">
          <h1 className="font-display text-[26px] font-semibold tracking-display text-ink">Crear cuenta</h1>
          <p className="mb-6 mt-1 text-[14px] text-ink-muted">
            Guarda tus datos para reservar más rápido la próxima vez.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="registro-nombre-completo" className="label mb-1.5 block">Nombre completo</label>
              <input id="registro-nombre-completo" autoComplete="name" aria-invalid={Boolean(errores.nombre)} aria-describedby={errores.nombre ? "error-nombre" : undefined}
                className={inputClass}
                type="text"
                value={datos.nombre}
                onChange={(e) => actualizar("nombre", e.target.value)}
                placeholder="Tu nombre y apellidos"
                autoFocus
              />
              {errores.nombre && <p id="error-nombre" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.nombre}</p>}
            </div>
            <div>
              <label htmlFor="registro-email" className="label mb-1.5 block">Email</label>
              <input id="registro-email" autoComplete="email" aria-invalid={Boolean(errores.email)} aria-describedby={errores.email ? "error-email" : undefined}
                className={inputClass}
                type="email"
                value={datos.email}
                onChange={(e) => actualizar("email", e.target.value)}
                placeholder="tucorreo@ejemplo.com"
              />
              {errores.email && <p id="error-email" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.email}</p>}
            </div>
            <div>
              <label htmlFor="registro-telefono-opcional" className="label mb-1.5 block">Teléfono (opcional)</label>
              <input id="registro-telefono-opcional" autoComplete="tel"
                className={inputClass}
                type="tel"
                value={datos.telefono}
                onChange={(e) => actualizar("telefono", e.target.value)}
                placeholder="600 000 000"
              />
            </div>
            <div>
              <label htmlFor="registro-dni-nif" className="label mb-1.5 block">DNI/NIF</label>
              <input id="registro-dni-nif" aria-invalid={Boolean(errores.dni)} aria-describedby={errores.dni ? "error-dni" : undefined}
                className={inputClass}
                type="text"
                value={datos.dni}
                onChange={(e) => actualizar("dni", e.target.value.toUpperCase())}
                placeholder="12345678A"
              />
              <p className="mt-1.5 text-[13px] text-ink-faint">Lo necesitamos para poder emitirte factura de tus sesiones.</p>
              {errores.dni && <p id="error-dni" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.dni}</p>}
            </div>
            <div>
              <label htmlFor="registro-contrasena" className="label mb-1.5 block">Contraseña</label>
              <input id="registro-contrasena" autoComplete="new-password" aria-invalid={Boolean(errores.password)} aria-describedby={errores.password ? "error-password" : undefined}
                className={inputClass}
                type="password"
                value={datos.password}
                onChange={(e) => actualizar("password", e.target.value)}
                placeholder="Mínimo 8 caracteres"
              />
              {errores.password && <p id="error-password" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.password}</p>}
            </div>
            <div>
              <label htmlFor="registro-confirmar-contrasena" className="label mb-1.5 block">Confirmar contraseña</label>
              <input id="registro-confirmar-contrasena" autoComplete="new-password" aria-invalid={Boolean(errores.confirmarPassword)} aria-describedby={errores.confirmarPassword ? "error-confirmarPassword" : undefined}
                className={inputClass}
                type="password"
                value={datos.confirmarPassword}
                onChange={(e) => actualizar("confirmarPassword", e.target.value)}
                placeholder="Repite la contraseña"
              />
              {errores.confirmarPassword && <p id="error-confirmarPassword" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.confirmarPassword}</p>}
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-line-strong accent-sage-600"
                  checked={consentimiento}
                  onChange={(e) => setConsentimiento(e.target.checked)}
                />
                <span className="text-[13px] leading-relaxed text-ink-muted">
                  Acepto el tratamiento de mis datos personales y de salud según la{" "}
                  <a href="/privacidad" target="_blank" rel="noreferrer" className="font-medium text-sage-700 underline underline-offset-2">
                    política de privacidad
                  </a>{" "}
                  y los{" "}
                  <a href="/terminos" target="_blank" rel="noreferrer" className="font-medium text-sage-700 underline underline-offset-2">
                    términos y condiciones
                  </a>
                  .
                </span>
              </label>
              {errores.consentimiento && <p id="error-consentimiento" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.consentimiento}</p>}
            </div>

            {errores.general && <p id="error-general" role="alert" className="text-[14px] text-rose-600">{errores.general}</p>}

            <Button type="submit" variant="accent" block disabled={cargando} className="mt-1">
              {cargando ? "Creando cuenta…" : "Crear cuenta"}
            </Button>
          </form>

          <p className="mt-5 text-center text-[13px] text-ink-muted">
            ¿Ya tienes cuenta?{" "}
            <Link to="/cuenta/login" className="font-medium text-sage-700 underline underline-offset-2">
              Inicia sesión
            </Link>
          </p>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
