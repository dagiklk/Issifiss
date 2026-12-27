import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, ScanLine, Star } from "lucide-react";
import Button from "../admin/ui/Button.jsx";
import Aurora from "../fx/Aurora.jsx";
import { BlurText, Tilt } from "../fx/Motion.jsx";
import { CLINICA } from "../../lib/clinica.js";
import isaac from "../../assets/educacion/isaac-recorte.webp";

const nota = CLINICA.google.nota.toLocaleString("es-ES", { minimumFractionDigits: 1 });

function Chip({ className, delay, children }) {
  return (
    <div className={"sube absolute z-10 " + className} style={{ animationDelay: `${delay}s` }}>
      <div className="flota glass-soft flex items-center gap-2.5 rounded-2xl py-2.5 pl-2.5 pr-4 [background:rgba(255,255,255,0.9)]" style={{ animationDelay: `${-delay * 3}s` }}>
        {children}
      </div>
    </div>
  );
}
const Circulo = ({ children }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage-600 text-white">{children}</span>
);

export default function Hero() {
  return (
    <section className="relative -mt-[62px] overflow-hidden pt-[62px] lg:-mt-[76px] lg:pt-[76px]">
      <Aurora />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 lg:min-h-[calc(100svh-76px)] lg:grid-cols-[1.15fr_1fr] lg:gap-8 lg:px-8 lg:pb-20 lg:pt-10">
        <div>
          <BlurText
            as="h1"
            alCargar
            partes={[["Recupera tu", false, true], ["movimiento", true]]}
            className="text-[clamp(3.1rem,14.5vw,4.6rem)] text-ink lg:text-[clamp(4.6rem,7.2vw,6.6rem)]"
          />
          <p className="sube mt-5 max-w-[27rem] text-[18px] leading-relaxed text-ink-soft lg:mt-7 lg:text-[20px]" style={{ animationDelay: "0.15s" }}>
            Fisioterapia con ecografía en la misma consulta, en Fuenlabrada. Reserva online en menos de un minuto.
          </p>
          <div className="sube mt-8 flex flex-wrap gap-2.5 sm:gap-3" style={{ animationDelay: "0.25s" }}>
            <Button as={Link} to="/reservar" variant="accent" size="lg" className="group">
              Reservar cita
              <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
            <Button as={Link} to="/#servicios" variant="secondary" size="lg">
              Ver servicios
            </Button>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px]">
          <Tilt>
            <div className="glass-soft rounded-[44px] p-3">
              <div className="overflow-hidden rounded-[34px] bg-gradient-to-b from-white/60 to-sage-300/80">
                <img src={isaac} width="600" height="750" fetchPriority="high" alt="Isaac Rodríguez, fisioterapeuta" className="aspect-[4/5] w-full object-cover" />
              </div>
            </div>
          </Tilt>
          <Chip delay={0.45} className="-left-2 bottom-10 sm:-left-10">
            <Circulo><GraduationCap size={18} /></Circulo>
            <span className="text-[13px] leading-tight">
              <b className="block text-[14px] font-semibold text-ink">Isaac Rodríguez</b>
              <span className="text-ink-muted">Fisioterapeuta</span>
            </span>
          </Chip>
          <Chip delay={0.6} className="-right-2 top-8 sm:-right-8">
            <Circulo><Star size={17} fill="currentColor" /></Circulo>
            <span className="text-[13px] leading-tight">
              <b className="block text-[14px] font-semibold text-ink">{nota} en Google</b>
              <span className="text-ink-muted">{CLINICA.google.resenas} reseñas</span>
            </span>
          </Chip>
          <Chip delay={0.75} className="-right-1 bottom-[34%] hidden sm:-right-12 sm:block">
            <Circulo><ScanLine size={18} /></Circulo>
            <span className="text-[14px] font-semibold text-ink">Ecógrafo en consulta</span>
          </Chip>
        </div>
      </div>
    </section>
  );
}
