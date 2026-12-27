import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import clsx from "clsx";
import { Menu, Phone, User, X } from "lucide-react";
import Button from "./admin/ui/Button.jsx";
import IconoInstagram from "./IconoInstagram.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { CLINICA } from "../lib/clinica.js";
import logo from "../assets/logo.webp";

const ENLACES = [
  { to: "/#como-funciona", label: "Cómo funciona" },
  { to: "/#servicios", label: "Servicios" },
  { to: "/#ecografia", label: "Ecografía" },
  { to: "/#isaac", label: "Isaac" },
  { to: "/#contacto", label: "Contacto" },
];

export default function Navbar() {
  const { session, isAdmin } = useAuth();
  const { pathname, hash } = useLocation();
  const cliente = session && !isAdmin;
  const [abierto, setAbierto] = useState(false);
  useEffect(() => setAbierto(false), [pathname, hash]);
  useEffect(() => {
    if (!abierto) return;
    const esc = (e) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierto]);

  const cuenta = { to: cliente ? "/cuenta" : "/cuenta/login", label: cliente ? "Mi cuenta" : "Iniciar sesión" };

  return (
    <header className="sticky top-3 z-40 px-3 lg:top-4 lg:px-6">
      <div
        className="glass mx-auto max-w-6xl overflow-hidden rounded-[30px]"
      >
        <div className="flex h-[60px] items-center justify-between gap-3 pl-4 pr-2">
          <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="issifiss, inicio">
            <img src={logo} alt="" className="h-10 w-10 object-contain" />
            <span className="text-[19px] font-semibold tracking-display text-ink">
              issi<span className="text-sage-600">fiss</span>
            </span>
          </Link>

          <nav aria-label="Principal" className="hidden items-center lg:flex">
            {ENLACES.map((e) => (
              <Link
                key={e.to}
                to={e.to}
                className="rounded-full px-3.5 py-2 text-[14.5px] font-medium text-ink-soft transition-colors duration-200 hover:bg-white/80 hover:text-ink"
              >
                {e.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              to={cuenta.to}
              aria-label={cuenta.label}
              title={cuenta.label}
              className="hidden h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-white/80 hover:text-ink sm:flex"
            >
              <User size={18} strokeWidth={1.9} />
            </Link>
            <Button as={Link} to="/reservar" variant="accent" size="sm" className="whitespace-nowrap">
              Reservar cita
            </Button>
            <button
              type="button"
              aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={abierto}
              onClick={() => setAbierto((v) => !v)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-white/80 lg:hidden"
            >
              {abierto ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <div className={clsx("pliegue lg:hidden", abierto && "on")}>
          <nav aria-label="Menú" className="flex flex-col px-3">
            {[...ENLACES, cuenta].map((e) => (
              <Link
                key={e.to}
                to={e.to}
                onClick={() => setAbierto(false)}
                className="block rounded-2xl px-3 py-2.5 text-[21px] tracking-display text-ink active:bg-white/80"
              >
                {e.label}
              </Link>
            ))}
            <div className="mb-4 mt-3 flex gap-2 px-1">
              <Button as="a" href={CLINICA.telefonoHref} variant="secondary" size="sm" block>
                <Phone size={15} /> Llamar
              </Button>
              <Button as="a" href={CLINICA.instagram} target="_blank" rel="noreferrer" variant="secondary" size="sm" block>
                <IconoInstagram size={16} /> Instagram
              </Button>
            </div>
          </nav>
        </div>
        {pathname === "/" && (
          <span aria-hidden className="progreso block h-[2px] bg-sage-500" />
        )}
      </div>
    </header>
  );
}
