import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import clsx from "clsx";
import { Menu, Phone, User, X } from "lucide-react";
import Button from "./admin/ui/Button.jsx";
import IconoInstagram from "./IconoInstagram.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { CLINICA } from "../lib/clinica.js";
import { EASE } from "./fx/hooks.js";
import logo from "../assets/logo.png";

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
  const [compacto, setCompacto] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const progreso = useSpring(scrollYProgress, { stiffness: 140, damping: 28 });

  useMotionValueEvent(scrollY, "change", (y) => setCompacto(y > 40));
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
        className={clsx(
          "glass mx-auto overflow-hidden rounded-[30px] transition-[max-width] duration-700 ease-out",
          compacto ? "max-w-4xl" : "max-w-6xl"
        )}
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

        <AnimatePresence>
          {abierto && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="lg:hidden"
            >
              <nav aria-label="Menú" className="flex flex-col px-3 pb-4 pt-1">
                {[...ENLACES, cuenta].map((e, i) => (
                  <motion.div
                    key={e.to}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 + i * 0.04, duration: 0.4, ease: EASE }}
                  >
                    <Link
                      to={e.to}
                      onClick={() => setAbierto(false)}
                      className="block rounded-2xl px-3 py-2.5 text-[21px] tracking-display text-ink active:bg-white/80"
                    >
                      {e.label}
                    </Link>
                  </motion.div>
                ))}
                <div className="mt-3 flex gap-2 px-1">
                  <Button as="a" href={CLINICA.telefonoHref} variant="secondary" size="sm" block>
                    <Phone size={15} /> Llamar
                  </Button>
                  <Button as="a" href={CLINICA.instagram} target="_blank" rel="noreferrer" variant="secondary" size="sm" block>
                    <IconoInstagram size={16} /> Instagram
                  </Button>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
        {pathname === "/" && (
          <motion.span aria-hidden style={{ scaleX: progreso }} className="block h-[2px] origin-left bg-sage-500" />
        )}
      </div>
    </header>
  );
}
