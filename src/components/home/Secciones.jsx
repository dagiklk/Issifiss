import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import clsx from "clsx";
import { ArrowRight, Clock3, Eye, GraduationCap, Handshake, MapPin, Navigation, Phone, Plus, Star, Target, Zap } from "lucide-react";
import Button from "../admin/ui/Button.jsx";
import Ultrasound from "../fx/Ultrasound.jsx";
import { BlurText, CountUp, Reveal } from "../fx/Motion.jsx";
import { EASE } from "../fx/hooks.js";
import { DIAS_SEMANA } from "../../lib/clinicData.js";
import { horaEnMadrid } from "../../utils/dateHelpers.js";
import { CLINICA } from "../../lib/clinica.js";
import ecoConsulta from "../../assets/ecografia/eco-consulta.jpg";
import ecoVascular from "../../assets/ecografia/eco-vascular.jpg";
import diplomaUfv from "../../assets/educacion/diploma-grado-fisioterapia-ufv.jpg";
import graduacionUe from "../../assets/educacion/graduacion-master-universidad-europea.jpg";

const H2 = "text-[40px] text-ink lg:text-[60px]";

/* ---------------- Convenios ---------------- */
export function Convenios() {
  return (
    <section className="px-4 lg:px-8">
      <Reveal className="glass-soft mx-auto flex max-w-6xl flex-col gap-6 rounded-4xl p-7 lg:flex-row lg:items-center lg:gap-12 lg:p-10">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sage-100 text-sage-700"><Handshake size={26} strokeWidth={1.7} /></span>
        <div className="flex-1">
          <h2 className="text-[24px] font-semibold tracking-display text-ink lg:text-[28px]">Convenios y colaboraciones</h2>
          <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-ink-muted">
            Empresas, asociaciones, clubes y otros colectivos tienen condiciones especiales para sus miembros. Pregúntanos por las de tu convenio.
          </p>
        </div>
        <Button as="a" href={CLINICA.instagram} target="_blank" rel="noreferrer" variant="secondary">Escríbenos por Instagram</Button>
      </Reveal>
    </section>
  );
}

/* ---------------- Ecografía ---------------- */
const VENTAJAS = [
  { icon: Target, titulo: "Localización precisa", texto: "Tendones, músculo y tejidos blandos, en directo." },
  { icon: Eye, titulo: "Lo ves tú también", texto: "Miramos la imagen juntos y te explicamos qué significa." },
  { icon: Zap, titulo: "En la misma sesión", texto: "Sin desplazarte a otro centro para la exploración." },
];
export function Ecografia() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [70, -70]);
  const y2 = useTransform(scrollYProgress, [0, 1], [-20, 50]);
  return (
    <section id="ecografia" ref={ref} className="px-5 py-24 lg:px-8 lg:py-36">
      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div>
          <BlurText partes={[["Vemos la lesión"], ["mientras te exploramos", true]]} className={H2} />
          <Reveal>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-muted">
              La ecografía musculoesquelética nos deja ver la zona en tiempo real y ajustar el tratamiento en el momento.
            </p>
          </Reveal>
          <ul className="mt-9 flex flex-col gap-6">
            {VENTAJAS.map(({ icon: Icon, titulo, texto }, i) => (
              <Reveal as="li" key={titulo} delay={i * 0.1} className="flex gap-4">
                <span className="glass-soft flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sage-700"><Icon size={21} strokeWidth={1.8} /></span>
                <span>
                  <b className="block text-[17px] font-semibold text-ink">{titulo}</b>
                  <span className="text-[15.5px] text-ink-muted">{texto}</span>
                </span>
              </Reveal>
            ))}
          </ul>
          <Reveal delay={0.2} className="mt-10">
            <Button as={Link} to="/reservar" variant="accent" size="lg">Reservar valoración <ArrowRight size={18} /></Button>
          </Reveal>
        </div>
        <div className="relative pb-16 pl-6 pt-4 sm:pl-14">
          <motion.img
            style={{ y: y2 }}
            src={ecoConsulta}
            loading="lazy"
            width="1200"
            height="1600"
            alt="Isaac señala en el ecógrafo la zona explorada a un paciente"
            className="aspect-[4/5] w-full rounded-[40px] object-cover shadow-raised"
          />
          <motion.div style={{ y: y1 }} className="glass absolute bottom-0 left-0 w-[58%] rounded-[30px] p-2.5">
            <div className="overflow-hidden rounded-[22px] bg-[#071a1c] p-3"><Ultrasound className="aspect-[5/4]" /></div>
            <p className="flex items-center justify-between px-2 pb-1 pt-2.5 text-[13px] text-ink-muted">
              <span className="font-semibold text-ink">Tendón y hueso</span> Recreación
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Isaac ---------------- */
const FORMACION = [
  { img: diplomaUfv, pos: "50% 25%", titulo: "Grado en Fisioterapia", centro: "Universidad Francisco de Vitoria", alt: "Isaac con su diploma de Fisioterapia de la UFV" },
  { img: graduacionUe, pos: "50% 12%", titulo: "Máster", centro: "Universidad Europea", alt: "Isaac en su graduación en la Universidad Europea" },
];
export function Isaac() {
  return (
    <section id="isaac" className="px-4 pb-24 lg:px-8 lg:pb-36">
      <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[1.25fr_1fr_1fr]">
        <div className="glass-tint flex min-h-[380px] flex-col justify-between rounded-4xl p-8 lg:p-10">
          <GraduationCap size={34} strokeWidth={1.4} />
          <div>
            <BlurText partes={[["Hola, soy"], ["Isaac", true]]} className="text-[52px] lg:text-[68px]" />
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-white/90">
              Fisioterapeuta en issifiss. Te explico qué te pasa, qué hacemos en cada sesión y por qué, con la imagen del ecógrafo delante.
            </p>
          </div>
        </div>
        {FORMACION.map((f, i) => (
          <Reveal key={f.centro} delay={i * 0.12} className="group relative min-h-[380px] overflow-hidden rounded-4xl shadow-raised">
            <img src={f.img} loading="lazy" alt={f.alt} style={{ objectPosition: f.pos }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105" />
            <div className="glass absolute inset-x-3 bottom-3 rounded-3xl px-5 py-4">
              <p className="text-[17px] font-semibold text-ink">{f.titulo}</p>
              <p className="text-[14.5px] text-ink-soft">{f.centro}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Google ---------------- */
export function Opiniones() {
  const { nota, resenas, enlace, extractos } = CLINICA.google;
  return (
    <section className="overflow-hidden px-5 pb-24 text-center lg:pb-36">
      <div className="relative mx-auto max-w-5xl">
        <Reveal className="flex justify-center gap-1.5 text-amber-500" y={0}>
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.span key={i} initial={{ scale: 0, rotate: -50 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }} transition={{ type: "spring", bounce: 0.5, delay: 0.1 + i * 0.09 }}>
              <Star size={34} fill="currentColor" strokeWidth={0} />
            </motion.span>
          ))}
        </Reveal>
        <CountUp value={nota} decimals={1} className="mt-2 block bg-gradient-to-b from-ink to-sage-600 bg-clip-text text-[clamp(8rem,34vw,17rem)] font-extralight leading-[0.95] tracking-[-0.07em] text-transparent" />
        <h2 className="mt-4 text-[22px] font-medium tracking-display text-ink lg:text-[28px]">
          de 5 en Google, con <CountUp value={resenas} /> reseñas
        </h2>
        <div className="mt-10 grid gap-3.5 text-left md:grid-cols-3">
          {extractos.map((r, i) => (
            <Reveal key={r.autor} delay={i * 0.1}>
              <a href={enlace} target="_blank" rel="noreferrer" className="glass-soft glass-press flex h-full flex-col justify-between gap-6 rounded-3xl p-6">
                <blockquote className="text-[17px] leading-relaxed text-ink">«{r.texto}»</blockquote>
                <span className="flex items-center justify-between text-[14px] text-ink-muted">
                  <b className="font-semibold text-ink">{r.autor}</b> Reseña en Google
                </span>
              </a>
            </Reveal>
          ))}
        </div>
        <Button as="a" href={enlace} target="_blank" rel="noreferrer" variant="secondary" className="mt-7">
          Leer las {resenas} reseñas en Google
        </Button>
      </div>
    </section>
  );
}

/* ---------------- Contacto, horario y mapa ---------------- */
const hhmm = (h) => h.slice(0, 5).replace(/^0/, "");
const ORDEN = [1, 2, 3, 4, 5, 6, 0];

export function Contacto() {
  const [mapa, setMapa] = useState(false);

  const ahora = new Date();
  const hoy = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Madrid" }).format(ahora)
  );
  const hora = horaEnMadrid(ahora);
  const tramoHoy = CLINICA.horario[hoy];
  const abierto = Boolean(tramoHoy) && tramoHoy[0] <= hora && hora < tramoHoy[1];

  return (
    <section id="contacto" className="px-4 pb-24 lg:px-8 lg:pb-36">
      <div className="mx-auto max-w-6xl">
        <BlurText partes={[["Estamos en"], ["Fuenlabrada", true]]} className={H2 + " mb-10 px-1 lg:mb-14"} />
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <Reveal className="glass-soft relative min-h-[360px] overflow-hidden rounded-4xl">
            {mapa ? (
              <iframe title="Mapa de issifiss en Google Maps" src={CLINICA.mapsEmbed} className="absolute inset-0 h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            ) : (
              <>
                <div aria-hidden className="absolute inset-0 [mask-image:radial-gradient(closest-side,#000,transparent)]">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="ping-soft absolute left-1/2 top-[38%] -ml-28 -mt-28 h-56 w-56 rounded-full border border-sage-500" style={{ animationDelay: `${i * 0.8}s` }} />
                  ))}
                </div>
                <div className="relative flex h-full flex-col items-center justify-between p-7 pt-[24%] text-center sm:pt-[14%]">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sage-600 text-white shadow-raised"><MapPin size={28} /></span>
                  <div className="mt-6">
                    <p className="text-[22px] font-semibold tracking-display text-ink">{CLINICA.direccion}</p>
                    <p className="text-[16px] text-ink-soft">{CLINICA.lugar}</p>
                    <p className="text-[16px] text-ink-muted">{CLINICA.localidad}</p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                      <Button as="a" href={CLINICA.mapsRuta} target="_blank" rel="noreferrer" variant="accent"><Navigation size={16} /> Cómo llegar</Button>
                      <Button variant="secondary" onClick={() => setMapa(true)}>Ver mapa</Button>
                    </div>
                    <p className="mt-4 text-[13px] text-ink-muted">Al ver el mapa se cargan contenidos de Google.</p>
                  </div>
                </div>
              </>
            )}
          </Reveal>
          <div className="flex flex-col gap-4">
            <Reveal delay={0.1}>
              <a href={CLINICA.telefonoHref} className="glass-soft glass-press flex items-center gap-4 rounded-4xl p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-100 text-sage-700"><Phone size={21} /></span>
                <span>
                  <span className="block text-[14px] text-ink-muted">Llámanos</span>
                  <b className="text-[24px] font-semibold tabular-nums tracking-display text-ink">{CLINICA.telefono}</b>
                </span>
              </a>
            </Reveal>
            <Reveal delay={0.18} className="glass-soft flex-1 rounded-4xl p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2.5 text-[18px] font-semibold text-ink"><Clock3 size={19} className="text-sage-700" /> Horario</h3>
                  <span className={clsx("rounded-full px-3 py-1 text-[13px] font-semibold", abierto ? "bg-sage-100 text-sage-700" : "bg-ink/[0.07] text-ink-muted")}>
                    {abierto ? "Abierto ahora" : "Cerrado ahora"}
                  </span>
              </div>
              <dl className="text-[15px]">
                {ORDEN.map((d) => {
                  const f = CLINICA.horario[d];
                  return (
                    <div key={d} className={clsx("flex justify-between gap-3 rounded-xl px-3 py-[7px]", d === hoy ? "bg-white/80 font-semibold text-ink" : "text-ink-muted")}>
                      <dt>{DIAS_SEMANA[d]}</dt>
                      <dd className="tabular-nums">
                        {f ? `${hhmm(f[0])}–${hhmm(f[1])}` : "Cerrado"}
                      </dd>
                    </div>
                  );
                })}
              </dl>
              <p className="mt-3 px-3 text-[13.5px] text-ink-muted">Las horas libres para reservar las ves al pedir tu cita.</p>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Preguntas frecuentes ---------------- */
const PREGUNTAS = [
  ["¿Necesito crear una cuenta para reservar?", "No. Puedes reservar solo con tu nombre y un email o teléfono. Si creas una cuenta, la próxima vez tendrás tus datos rellenados y verás todas tus citas."],
  ["¿Cuándo queda confirmada mi cita?", "Al reservar envías una solicitud. Isaac la revisa y, si nos has dejado un email, te avisamos en cuanto esté confirmada."],
  ["¿Puedo cambiar o cancelar la cita?", "Sí, desde el enlace que recibes al reservar o desde Mi cuenta. No hace falta llamar."],
  ["No sé qué servicio elegir. ¿Cuál reservo?", "Para una primera visita, la valoración fisioterapéutica con ecografía es la opción más completa: exploramos la zona y salimos con un plan."],
  ["¿Me podéis hacer factura?", "Sí. Solo necesitamos tu DNI o NIF, que puedes añadir en Mi cuenta."],
];
export function Preguntas() {
  const [abierta, setAbierta] = useState(0);
  return (
    <section id="preguntas" className="px-4 pb-24 lg:px-8 lg:pb-36">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <BlurText partes={[["Antes de"], ["venir", true]]} className={H2 + " px-1"} />
        <div className="flex flex-col gap-2.5">
          {PREGUNTAS.map(([p, r], i) => {
            const on = abierta === i;
            return (
              <Reveal key={p} delay={i * 0.05} y={14} className="glass-soft overflow-hidden rounded-3xl">
                <h3>
                  <button type="button" aria-expanded={on} aria-controls={`resp-${i}`} onClick={() => setAbierta(on ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left text-[17px] font-semibold text-ink">
                    {p}
                    <span className={clsx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-500 ease-out", on ? "rotate-45 bg-sage-600 text-white" : "bg-sage-100 text-sage-700")}><Plus size={17} /></span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div id={`resp-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}>
                      <p className="max-w-xl px-6 pb-6 text-[16px] leading-relaxed text-ink-muted">{r}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Cierre ---------------- */
export function Cierre() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const escala = useTransform(scrollYProgress, [0, 0.8], [0.9, 1]);
  return (
    <section ref={ref} className="px-3 lg:px-6">
      <motion.div style={{ scale: escala }} className="relative mx-auto max-w-6xl overflow-hidden rounded-[44px] shadow-raised">
        <img src={ecoVascular} loading="lazy" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/55 to-ink/25" />
        <div className="relative flex min-h-[480px] flex-col items-start justify-end p-7 lg:min-h-[560px] lg:p-14">
          <BlurText partes={[["¿Empezamos"], ["a moverte mejor?", true]]} className="max-w-2xl text-[46px] text-white lg:text-[76px]" />
          <Button as={Link} to="/reservar" variant="invert" size="lg" className="mt-8">Reservar cita <ArrowRight size={18} /></Button>
        </div>
      </motion.div>
    </section>
  );
}
