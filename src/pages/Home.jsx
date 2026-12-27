import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Hero from "../components/home/Hero.jsx";
import ComoFunciona from "../components/home/ComoFunciona.jsx";
import Servicios from "../components/home/Servicios.jsx";
import { Cierre, Contacto, Convenios, Ecografia, Isaac, Opiniones, Preguntas } from "../components/home/Secciones.jsx";

// El servicio de entrada natural para un paciente nuevo se destaca primero,
// aunque no sea el más barato (el orden por defecto es por precio).
const SERVICIO_DESTACADO = "valoración fisioterapéutica";
const esDestacado = (s) => Boolean(s.nombre?.trim().toLowerCase().startsWith(SERVICIO_DESTACADO));

export default function Home() {
  const [servicios, setServicios] = useState(null);

  useEffect(() => {
    let activo = true;
    supabase
      .from("servicios")
      .select("*")
      .eq("activo", true)
      .order("precio", { ascending: true })
      .then(({ data }) => activo && setServicios([...(data ?? [])].sort((a, b) => esDestacado(b) - esDestacado(a))));
    return () => {
      activo = false;
    };
  }, []);

  return (
    <div className="site-app page-in min-h-dvh">
      <Navbar />
      <main>
        <Hero />
        <ComoFunciona />
        <Servicios servicios={servicios} esDestacado={esDestacado} />
        <Convenios />
        <Ecografia />
        <Isaac />
        <Opiniones />
        <Contacto />
        <Preguntas />
        <Cierre />
      </main>
      <Footer />
    </div>
  );
}
