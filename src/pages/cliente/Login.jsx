import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar.jsx";
import Footer from "../../components/Footer.jsx";
import Card from "../../components/admin/ui/Card.jsx";
import Button from "../../components/admin/ui/Button.jsx";
import { errorAcceso } from "../../lib/errorAcceso.js";
import { useAuth } from "../../context/AuthContext.jsx";

const inputClass =
  "field";

export default function ClienteLogin() {
  const { login, session, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);

  // Igual que en el login de admin: navegar solo cuando el contexto confirma
  // la sesión, no justo al resolver login(), para no adelantarse al listener
  // de Supabase y acabar de vuelta en esta pantalla tras iniciar sesión bien.
  useEffect(() => {
    if (!loading && session) {
      navigate("/cuenta", { replace: true });
    }
  }, [loading, session, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError("Introduce tu email y contraseña");
      return;
    }

    setCargando(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(errorAcceso(err));
      setCargando(false);
    }
  }

  return (
    <div className="site-app min-h-dvh page-in">
      <Navbar />
      <main id="contenido" className="mx-auto flex max-w-md flex-col px-3 py-10 lg:py-16">
        <Card className="rounded-4xl p-7 lg:p-9">
          <h1 className="font-display text-[26px] font-semibold tracking-display text-ink">Iniciar sesión</h1>
          <p className="mb-6 mt-1 text-[14px] text-ink-muted">
            Accede a tu cuenta para reservar sin rellenar tus datos cada vez.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="login-email" className="label mb-1.5 block">Email</label>
              <input id="login-email" autoComplete="email"
                className={inputClass}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tucorreo@ejemplo.com"
                autoFocus
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-contrasena" className="label block">Contraseña</label>
                <Link to="/cuenta/recuperar" className="text-[13px] font-medium text-sage-700 underline underline-offset-2">
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <input id="login-contrasena" autoComplete="current-password"
                className={inputClass}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            {error && <p role="alert" className="text-[14px] text-rose-600">{error}</p>}
            <Button type="submit" variant="accent" block disabled={cargando} className="mt-1">
              {cargando ? "Entrando…" : "Entrar"}
            </Button>
          </form>

          <p className="mt-5 text-center text-[13px] text-ink-muted">
            ¿Todavía no tienes cuenta?{" "}
            <Link to="/cuenta/registro" className="font-medium text-sage-700 underline underline-offset-2">
              Regístrate
            </Link>
          </p>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
