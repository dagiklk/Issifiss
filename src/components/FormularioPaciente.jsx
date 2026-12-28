import { useState } from "react";
import Button from "./admin/ui/Button.jsx";

const inputClass =
  "field";

export default function FormularioPaciente({ datos, onChange, onSubmit, enviando, pedirPassword, emailObligatorio }) {
  const [errores, setErrores] = useState({});

  function validar() {
    const nuevosErrores = {};
    if (!datos.nombre?.trim()) nuevosErrores.nombre = "Introduce tu nombre";
    if (emailObligatorio && !datos.email?.trim()) {
      nuevosErrores.email = "Escribe tu email: te enviaremos un código para confirmar la cita";
    } else if (!datos.email?.trim() && !datos.telefono?.trim()) {
      nuevosErrores.contacto = "Indica un email o un teléfono de contacto";
    }
    // "pedirPassword" ofrece el campo, no lo obliga: Reservar.jsx ya trata la
    // contraseña como opcional (solo intenta crear cuenta si se rellenó, ver
    // confirmarReserva). Antes esto exigía contraseña SIEMPRE que se
    // mostraba el campo (cualquier invitado no logueado), así que en la
    // práctica era imposible reservar sin crear una cuenta — bug real
    // encontrado probando el flujo como cliente.
    if (pedirPassword && datos.password) {
      if (!datos.email?.trim()) nuevosErrores.email = "El email es obligatorio para crear tu cuenta";
      if (datos.password.length < 8) {
        nuevosErrores.password = "La contraseña debe tener al menos 8 caracteres";
      }
    }
    if (!datos.consentimientoRGPD) {
      nuevosErrores.consentimiento = "Debes aceptar el tratamiento de tus datos para continuar";
    }
    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (validar()) onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Trampa para robots: una persona no lo ve ni llega con el teclado. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="formulariopaciente-web">Deja este campo vacío</label>
        <input id="formulariopaciente-web" type="text" name="web" tabIndex={-1} autoComplete="off" value={datos.web || ""} onChange={(e) => onChange({ ...datos, web: e.target.value })} />
      </div>
      <div>
        <label htmlFor="formulariopaciente-nombre-completo" className="label mb-1.5 block">Nombre completo</label>
        <input id="formulariopaciente-nombre-completo" autoComplete="name" aria-invalid={Boolean(errores.nombre)} aria-describedby={errores.nombre ? "error-nombre" : undefined}
          className={inputClass}
          type="text"
          placeholder="Tu nombre y apellidos"
          value={datos.nombre || ""}
          onChange={(e) => onChange({ ...datos, nombre: e.target.value })}
        />
        {errores.nombre && <p id="error-nombre" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.nombre}</p>}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="formulariopaciente-email" className="label mb-1.5 block">Email</label>
          <input id="formulariopaciente-email" autoComplete="email" aria-invalid={Boolean(errores.email)} aria-describedby={errores.email ? "error-email" : undefined}
            className={inputClass}
            type="email"
            placeholder="tucorreo@ejemplo.com"
            value={datos.email || ""}
            onChange={(e) => onChange({ ...datos, email: e.target.value })}
          />
          {errores.email && <p id="error-email" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.email}</p>}
        </div>
        <div>
          <label htmlFor="formulariopaciente-telefono" className="label mb-1.5 block">Teléfono</label>
          <input id="formulariopaciente-telefono" autoComplete="tel" aria-invalid={Boolean(errores.contacto)} aria-describedby={errores.contacto ? "error-contacto" : undefined}
            className={inputClass}
            type="tel"
            placeholder="600 000 000"
            value={datos.telefono || ""}
            onChange={(e) => onChange({ ...datos, telefono: e.target.value })}
          />
        </div>
      </div>
      {errores.contacto && <p id="error-contacto" role="alert" className="text-[14px] text-rose-600">{errores.contacto}</p>}

      {pedirPassword && (
        <div>
          <label htmlFor="formulariopaciente-crea-una-contrasena" className="label mb-1.5 block">Crea una contraseña</label>
          <input id="formulariopaciente-crea-una-contrasena" autoComplete="new-password" aria-invalid={Boolean(errores.password)} aria-describedby={errores.password ? "error-password" : undefined}
            className={inputClass}
            type="password"
            placeholder="Mínimo 8 caracteres"
            value={datos.password || ""}
            onChange={(e) => onChange({ ...datos, password: e.target.value })}
          />
          <p className="mt-1.5 text-[14px] text-ink-faint">
            Así te creamos una cuenta y no tendrás que rellenar tus datos la próxima vez.
          </p>
          {errores.password && <p id="error-password" role="alert" className="mt-1.5 text-[14px] text-rose-600">{errores.password}</p>}
        </div>
      )}

      <div>
        <label htmlFor="formulariopaciente-motivo-de-consulta-opcional" className="label mb-1.5 block">Motivo de consulta (opcional)</label>
        <textarea id="formulariopaciente-motivo-de-consulta-opcional"
          className={`${inputClass} h-auto resize-none py-2.5`}
          rows={3}
          placeholder="Cuéntanos brevemente qué te ocurre"
          value={datos.notas || ""}
          onChange={(e) => onChange({ ...datos, notas: e.target.value })}
        />
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-line-strong accent-sage-600"
            checked={datos.consentimientoRGPD || false}
            onChange={(e) => onChange({ ...datos, consentimientoRGPD: e.target.checked })}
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

      <Button type="submit" variant="accent" block disabled={enviando}>
        {enviando ? "Reservando…" : "Confirmar reserva"}
      </Button>
    </form>
  );
}
