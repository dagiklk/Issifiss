import { NavLink } from "react-router-dom";
import { motion } from "motion/react";
import clsx from "clsx";
import { CalendarDays, Euro, Home, ListChecks, LogOut, Settings, Users } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { displayNameFromSession } from "../../../utils/dateHelpers.js";
import logo from "../../../assets/logo.webp";
import Avatar from "../ui/Avatar.jsx";

const LINKS = [
  { to: "/admin", label: "Inicio", icon: Home, end: true },
  { to: "/admin/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/admin/citas", label: "Citas", icon: ListChecks },
  { to: "/admin/pacientes", label: "Pacientes", icon: Users },
  { to: "/admin/ingresos", label: "Ingresos", icon: Euro },
  { to: "/admin/ajustes", label: "Ajustes", icon: Settings },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const name = displayNameFromSession(user);

  return (
    <aside className="glass fixed inset-y-4 left-4 z-30 hidden w-64 flex-col rounded-4xl lg:flex">
      <div className="flex items-center gap-2 px-5 pt-6">
        <img src={logo} alt="" className="h-12 w-12 object-contain" />
        <div>
          <p className="font-display text-[18px] font-semibold leading-none tracking-display text-ink">issi<span className="text-sage-700">fiss</span></p>
          <p className="mt-1 text-[13px] text-ink-faint">Panel de gestión</p>
        </div>
      </div>

      <nav className="mt-7 flex flex-1 flex-col gap-1 px-3">
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="relative">
            {({ isActive }) => (
              <span
                className={clsx(
                  "relative z-0 flex items-center gap-3 rounded-full px-4 py-3 text-[14.5px] font-medium transition-colors duration-150",
                  isActive ? "text-white" : "text-ink-muted hover:text-ink hover:bg-white/60"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-gradient-to-b from-sage-600 to-sage-700 shadow-soft"
                    transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
                  />
                )}
                <Icon size={18} strokeWidth={isActive ? 2.1 : 1.8} className={undefined} />
                {label}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-line px-4 py-4">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
          <Avatar name={name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">{name}</p>
            <p className="truncate text-[13px] text-ink-faint">{user?.email}</p>
          </div>
          <button
            aria-label="Cerrar sesión"
            onClick={logout}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-rose-100 hover:text-rose-600"
          >
            <LogOut size={16} strokeWidth={1.9} />
          </button>
        </div>
      </div>
    </aside>
  );
}
