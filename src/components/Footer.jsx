import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import IconoInstagram from "./IconoInstagram.jsx";
import { CLINICA } from "../lib/clinica.js";
import logo from "../assets/logo.webp";

const enlace = "transition-colors hover:text-ink";

export default function Footer() {
  // Al cargar, no al publicar: la portada se guarda ya pintada y, si no, el
  // año se quedaría en el del último despliegue.
  const [anio, setAnio] = useState("");
  useEffect(() => setAnio(new Date().getFullYear()), []);

  return (
    <footer className="mt-10 px-3 pb-3 lg:px-6 lg:pb-6">
      <div className="glass-soft mx-auto max-w-6xl rounded-4xl px-6 py-9 lg:px-10">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div>
            <div className="flex items-center gap-2.5">
              <img src={logo} alt="" className="h-12 w-12 object-contain" />
              <p className="text-[19px] font-semibold tracking-display text-ink">
                issi<span className="text-sage-600">fiss</span>
              </p>
            </div>
            <p className="mt-3 max-w-xs text-[14px] text-ink-muted">Fisioterapia avanzada con ecografía, en Fuenlabrada.</p>
          </div>
          <address className="flex flex-col gap-1.5 text-[14px] not-italic text-ink-muted">
            <a href={CLINICA.mapsFicha} target="_blank" rel="noreferrer" className={enlace}>
              {CLINICA.direccion}
              <br />
              {CLINICA.lugar}
              <br />
              {CLINICA.localidad}
            </a>
            <a href={CLINICA.telefonoHref} className={enlace}>{CLINICA.telefono}</a>
            <a href={CLINICA.instagram} target="_blank" rel="noreferrer" className={"inline-flex items-center gap-1.5 " + enlace}>
              <IconoInstagram size={15} /> @issifiss
            </a>
          </address>
          <nav aria-label="Legal" className="flex flex-col gap-1.5 text-[14px] text-ink-muted">
            <Link to="/aviso-legal" className={enlace}>Aviso legal</Link>
            <Link to="/privacidad" className={enlace}>Privacidad</Link>
            <Link to="/terminos" className={enlace}>Términos y condiciones</Link>
          </nav>
        </div>
        <p className="mt-8 border-t border-line pt-5 text-[13px] text-ink-faint">© {anio} issifiss Fisioterapia</p>
      </div>
    </footer>
  );
}
