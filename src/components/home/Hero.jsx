import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, GraduationCap, ScanLine, Star } from "lucide-react";
import Button from "../admin/ui/Button.jsx";
import Aurora from "../fx/Aurora.jsx";
import { BlurText, Tilt } from "../fx/Motion.jsx";
import { EASE } from "../fx/hooks.js";
import { CLINICA } from "../../lib/clinica.js";
import isaacPerfil from "../../assets/educacion/isaac-fisioterapeuta-perfil.jpg";

const nota = CLINICA.google.nota.toLocaleString("es-ES", { minimumFractionDigits: 1 });

function Chip({ className, delay, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, filter: "blur(12px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      className={"absolute z-10 " + className}
    >
      <motion.div
        animate={{ y: [0, -9, 0] }}
        transition={{ duration: 6 + delay, repeat: Infinity, ease: "easeInOut" }}
        className="glass flex items-center gap-2.5 rounded-2xl py-2.5 pl-2.5 pr-4 [background:rgba(255,255,255,0.82)]"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
const Circulo = ({ children }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage-600 text-white">{children}</span>
);

export default function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yFoto = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const yTexto = useTransform(scrollYProgress, [0, 1], [0, 40]);
  const alfa = useTransform(scrollYProgress, [0, 0.85], [1, 0]);

  return (
    <section ref={ref} className="relative -mt-[62px] overflow-hidden pt-[62px] lg:-mt-[76px] lg:pt-[76px]">
      <Aurora className="[mask-image:linear-gradient(#000_65%,transparent)]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 lg:min-h-[calc(100svh-76px)] lg:grid-cols-[1.15fr_1fr] lg:gap-8 lg:px-8 lg:pb-20 lg:pt-10">
        <motion.div style={{ y: yTexto, opacity: alfa }}>
          <BlurText
            as="h1"
            alCargar
            partes={[["Recupera tu", false, true], ["movimiento", true]]}
            className="text-[clamp(3.1rem,14.5vw,4.6rem)] text-ink lg:text-[clamp(4.6rem,7.2vw,6.6rem)]"
          />
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.45 }}
            className="mt-5 max-w-[27rem] text-[18px] leading-relaxed text-ink-soft lg:mt-7 lg:text-[20px]"
          >
            Fisioterapia con ecografía en la misma consulta, en Fuenlabrada. Reserva online en menos de un minuto.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}
            className="mt-8 flex flex-wrap gap-2.5 sm:gap-3"
          >
            <Button as={Link} to="/reservar" variant="accent" size="lg" className="group">
              Reservar cita
              <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Button>
            <Button as={Link} to="/#servicios" variant="secondary" size="lg">
              Ver servicios
            </Button>
          </motion.div>
        </motion.div>

        <motion.div
          style={{ y: yFoto }}
          initial={{ opacity: 0, scale: 0.94, filter: "blur(24px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.2 }}
          className="relative mx-auto w-full max-w-[340px] sm:max-w-[400px] lg:max-w-[440px]"
        >
          <Tilt>
            <div className="glass overflow-hidden rounded-[44px] p-3">
              {/* La foto tiene fondo blanco: al multiplicarla sobre el cristal,
                  el blanco desaparece y el retrato queda integrado en la luz. */}
              <div className="overflow-hidden rounded-[34px] bg-gradient-to-b from-white/70 to-sage-300/70">
                <img
                  src={isaacPerfil}
                  width="605"
                  height="900"
                  fetchPriority="high"
                  alt="Isaac Rodríguez, fisioterapeuta"
                  className="aspect-[4/5] w-full scale-[1.04] object-cover object-[50%_25%] mix-blend-multiply"
                />
              </div>
            </div>
          </Tilt>
          <Chip delay={0.9} className="-left-2 bottom-10 sm:-left-10">
            <Circulo><GraduationCap size={18} /></Circulo>
            <span className="text-[13px] leading-tight">
              <b className="block text-[14px] font-semibold text-ink">Isaac Rodríguez</b>
              <span className="text-ink-muted">Fisioterapeuta</span>
            </span>
          </Chip>
          <Chip delay={1.1} className="-right-2 top-8 sm:-right-8">
            <Circulo><Star size={17} fill="currentColor" /></Circulo>
            <span className="text-[13px] leading-tight">
              <b className="block text-[14px] font-semibold text-ink">{nota} en Google</b>
              <span className="text-ink-muted">{CLINICA.google.resenas} reseñas</span>
            </span>
          </Chip>
          <Chip delay={1.3} className="-right-1 bottom-[34%] hidden sm:-right-12 sm:block">
            <Circulo><ScanLine size={18} /></Circulo>
            <span className="text-[14px] font-semibold text-ink">Ecógrafo en consulta</span>
          </Chip>
        </motion.div>
      </div>
    </section>
  );
}
