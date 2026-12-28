import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { errorAcceso } from "../../lib/errorAcceso.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Card from "../../components/admin/ui/Card.jsx";
import Button from "../../components/admin/ui/Button.jsx";
import logo from "../../assets/logo.webp";

const inputClass =
  "field";

export default function Login() {
  const { login, logout, session, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [intentado, setIntentado] = useState(false);

  // Navegar solo cuando el contexto confirma sesión + admin, en vez de
  // justo después de que login() resuelva: signInWithPassword() puede
  // devolver antes de que el listener de Supabase actualice la sesión (y
  // antes de que se compruebe el rol de admin), así que navegar de forma
  // inmediata a veces caía en /admin/panel con la sesión todavía sin
  // propagar y ProtectedRoute te devolvía al login — de ahí que hubiera que
  // meter usuario y contraseña dos veces.
  useEffect(() => {
    if (loading) return;
    if (session && isAdmin) {
      navigate("/admin/panel", { replace: true });
    } else if (intentado && session && !isAdmin) {
      // Sin esto, signInWithPassword() ya había dejado una sesión real
      // abierta antes de comprobar el rol: el mensaje de error se veía,
      // pero la sesión de ese usuario (paciente) seguía activa de fondo. En
      // un ordenador compartido (p.ej. recepción), la siguiente persona que
      // visitara /cuenta vería sus datos sin volver a pedir contraseña.
      setIntentado(false);
      logout().finally(() => {
        setError("Esta cuenta no tiene acceso al panel de administración.");
        setCargando(false);
      });
    }
  }, [loading, session, isAdmin, intentado, navigate, logout]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError("Introduce tu email y contraseña");
      return;
    }

    setCargando(true);
    setIntentado(true);
    try {
      await login(email, password);
      // La redirección la dispara el efecto de arriba en cuanto el
      // contexto confirma sesión + admin.
    } catch (err) {
      setError(errorAcceso(err));
      setCargando(false);
    }
  }

  return (
    <main id="contenido" className="site-app flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        {/* Esta pantalla no lleva Navbar (es aparte, para el equipo): sin
            esto no había ningún enlace de vuelta a la web — quien aterrizara
            aquí no podía ir a ningún sitio sin escribir otra URL a mano. */}
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft size={15} strokeWidth={2} />
          Volver a la web
        </Link>
        <Card className="rounded-4xl p-7 lg:p-9">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="issifiss" className="h-14 w-14 object-contain" />
            <h1 className="font-display text-[26px] font-semibold tracking-display text-ink">
              issi<span className="text-sage-700">fiss</span>
            </h1>
          </div>
          <p className="mb-6 mt-3 text-[14px] text-ink-muted">Panel de gestión de la clínica</p>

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
              <label htmlFor="login-contrasena" className="label mb-1.5 block">Contraseña</label>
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
            ¿Eres paciente?{" "}
            <Link to="/cuenta/login" className="font-medium text-sage-700 underline underline-offset-2">
              Inicia sesión en tu cuenta
            </Link>
          </p>
        </Card>
      </div>
    </main>
  );
}
