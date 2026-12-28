import { useEffect, useRef, useState } from "react";
import Button from "./admin/ui/Button.jsx";

// Último paso con el correo en marcha: escribir el código recibido. "enviar"
// hace la petición a crear-cita y devuelve { ok, caducado, error, ... }.
export default function CodigoEmail({ email, minutos, enviar, onListo, onVolver }) {
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [caducado, setCaducado] = useState(false);
  const [espera, setEspera] = useState(30);
  const campo = useRef(null);

  useEffect(() => {
    campo.current?.focus();
  }, []);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  async function pedir(cuerpo) {
    setOcupado(true);
    setError(null);
    setAviso(null);
    const r = await enviar(cuerpo);
    setOcupado(false);
    if (!r.ok) {
      setError(r.error);
      setCaducado(Boolean(r.caducado));
      setCodigo("");
      campo.current?.focus();
    }
    return r;
  }

  async function comprobar(valor) {
    const r = await pedir({ codigo: valor });
    if (r.ok) onListo(r);
  }

  function escribir(e) {
    const valor = e.target.value.replace(/\D/g, "").slice(0, 6);
    setCodigo(valor);
    if (valor.length === 6 && !ocupado) comprobar(valor);
  }

  async function otro() {
    const r = await pedir({ reenviar: true });
    if (r.ok) {
      setEspera(60);
      setAviso("Te hemos enviado un código nuevo. El anterior ya no sirve.");
    }
  }

  if (caducado) {
    return (
      <div className="flex flex-col items-center py-4 text-center">
        <h1 className="font-display text-[28px] font-semibold tracking-display text-ink">El código ha caducado</h1>
        <p role="alert" className="mt-2 max-w-sm text-[15px] leading-relaxed text-ink-muted">
          Hemos soltado la hora que tenías guardada. Tus datos siguen aquí: solo tienes que volver a elegirla.
        </p>
        <Button variant="accent" className="mt-6" onClick={() => onVolver(true)}>
          Elegir hora
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (codigo.length === 6) comprobar(codigo);
        else setError("El código tiene 6 cifras");
      }}
      className="flex flex-col items-center py-2 text-center"
    >
      <h1 className="font-display text-[28px] font-semibold tracking-display text-ink">Mira tu correo</h1>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-ink-muted">
        Hemos enviado un código a <strong className="break-all font-semibold text-ink">{email}</strong>. Te guardamos la hora {minutos} minutos.
      </p>

      <label htmlFor="codigo-email" className="label mt-6 mb-1.5">
        Código de 6 cifras
      </label>
      <input
        ref={campo}
        id="codigo-email"
        className="field h-16 max-w-[260px] text-center font-semibold tabular-nums"
        style={{ fontSize: 30, letterSpacing: "0.28em", paddingLeft: "0.28em" }}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={codigo}
        onChange={escribir}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "error-codigo" : undefined}
      />
      {error && (
        <p id="error-codigo" role="alert" className="mt-2 text-[14px] text-rose-600">
          {error}
        </p>
      )}
      {aviso && (
        <p role="status" className="mt-2 text-[14px] text-sage-700">
          {aviso}
        </p>
      )}

      <Button type="submit" variant="accent" block disabled={ocupado || codigo.length < 6} className="mt-5 max-w-sm">
        {ocupado ? "Comprobando…" : "Confirmar reserva"}
      </Button>
      <p className="mt-4 text-[14px] text-ink-muted">¿No te llega? Mira en spam.</p>
      <div className="flex flex-wrap justify-center gap-x-5">
        <button type="button" disabled={espera > 0 || ocupado} onClick={otro} className="h-11 text-[14px] font-semibold text-sage-700 disabled:text-ink-faint">
          {espera > 0 ? `Enviar otro en ${espera} s` : "Enviar otro código"}
        </button>
        <button type="button" disabled={ocupado} onClick={() => onVolver(false)} className="h-11 text-[14px] font-semibold text-sage-700">
          Cambiar email
        </button>
      </div>
    </form>
  );
}
