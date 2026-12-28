import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import Navbar from "../../components/Navbar.jsx";
import Footer from "../../components/Footer.jsx";
import Card from "../../components/admin/ui/Card.jsx";
import Button from "../../components/admin/ui/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const inputClass =
  "field";

export default function RecuperarPassword() {
  const { resetPasswordForEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Introduce tu email");
      return;
    }

    setCargando(true);
    try {
      await resetPasswordForEmail(email.trim());
      setEnviado(true);
    } catch {
      // Mensaje fijo: el de Supabase puede revelar si ese email tiene cuenta.
      setError("No se pudo enviar el email. Espera un minuto e inténtalo de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="site-app min-h-dvh page-in">
      <Navbar />
      <main id="contenido" className="mx-auto flex max-w-md flex-col px-3 py-10 lg:py-16">
        <Card className="rounded-4xl p-7 lg:p-9">
          {enviado ? (
            <div className="text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage-50 text-sage-700">
                <MailCheck size={28} strokeWidth={2} />
              </span>
              <h1 className="mt-5 font-display text-[26px] font-semibold tracking-display text-ink">Revisa tu email</h1>
              <p className="mt-1.5 text-[14px] text-ink-muted">
                Te hemos enviado un enlace para restablecer tu contraseña.
              </p>
            </div>
          ) : (
            <>
              <h1 className="font-display text-[26px] font-semibold tracking-display text-ink">Recuperar contraseña</h1>
              <p className="mb-6 mt-1 text-[14px] text-ink-muted">
                Te enviaremos un enlace a tu email para elegir una contraseña nueva.
              </p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div>
                  <label htmlFor="recuperarpassword-email" className="label mb-1.5 block">Email</label>
                  <input id="recuperarpassword-email" autoComplete="email"
                    className={inputClass}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    autoFocus
                  />
                </div>
                {error && <p role="alert" className="text-[14px] text-rose-600">{error}</p>}
                <Button type="submit" variant="accent" block disabled={cargando} className="mt-1">
                  {cargando ? "Enviando…" : "Enviar enlace"}
                </Button>
              </form>
            </>
          )}

          <p className="mt-5 text-center text-[13px] text-ink-muted">
            <Link to="/cuenta/login" className="font-medium text-sage-700 underline underline-offset-2">
              Volver a iniciar sesión
            </Link>
          </p>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
