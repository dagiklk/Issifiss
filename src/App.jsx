import { lazy, Suspense, useEffect, useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import ScrollManager from "./components/fx/ScrollManager.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import PantallaCarga from "./components/PantallaCarga.jsx";
import { diferida } from "./lib/diferida.jsx";
import { aplicarSeo } from "./lib/seo.js";
import Home from "./pages/Home.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import ClientProtectedRoute from "./routes/ClientProtectedRoute.jsx";
import RedirectIfAdmin from "./routes/RedirectIfAdmin.jsx";

// La portada va en el paquete inicial; el resto se descarga aparte. Reservar se
// adelanta en cuanto el navegador queda libre, para que abra al instante.
const Toaster = lazy(() => import("./components/admin/ui/Toaster.jsx"));
const cargarReservar = () => import("./pages/Reservar.jsx");
const Reservar = lazy(cargarReservar);
const Cancelar = lazy(() => import("./pages/Cancelar.jsx"));
const Confirmar = lazy(() => import("./pages/Confirmar.jsx"));
const AvisoLegal = diferida(() => import("./pages/legal/AvisoLegal.jsx"));
const Privacidad = diferida(() => import("./pages/legal/Privacidad.jsx"));
const Terminos = diferida(() => import("./pages/legal/Terminos.jsx"));
const ClienteLogin = lazy(() => import("./pages/cliente/Login.jsx"));
const ClienteRegistro = lazy(() => import("./pages/cliente/Registro.jsx"));
const MiCuenta = lazy(() => import("./pages/cliente/MiCuenta.jsx"));
const RecuperarPassword = lazy(() => import("./pages/cliente/RecuperarPassword.jsx"));
const RestablecerPassword = lazy(() => import("./pages/cliente/RestablecerPassword.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));
const AdminShell = lazy(() => import("./components/admin/layout/AdminShell.jsx"));
const Login = lazy(() => import("./pages/admin/Login.jsx"));
const Panel = lazy(() => import("./pages/admin/Panel.jsx"));
const Agenda = lazy(() => import("./pages/admin/Agenda.jsx"));
const Citas = lazy(() => import("./pages/admin/Citas.jsx"));
const NuevaCita = lazy(() => import("./pages/admin/NuevaCita.jsx"));
const Pacientes = lazy(() => import("./pages/admin/Pacientes.jsx"));
const PacienteDetalle = lazy(() => import("./pages/admin/PacienteDetalle.jsx"));
const Ajustes = lazy(() => import("./pages/admin/Ajustes.jsx"));
const Ingresos = lazy(() => import("./pages/admin/Ingresos.jsx"));

// Páginas de texto que se publican ya pintadas (scripts/prerender.mjs).
const YA_PINTADAS = { "/aviso-legal": AvisoLegal, "/privacidad": Privacidad, "/terminos": Terminos };
export const precargarRuta = (ruta) => YA_PINTADAS[ruta]?.precargar();

function irAlContenido(e) {
  const main = document.querySelector("main");
  if (!main) return;
  e.preventDefault();
  main.tabIndex = -1;
  main.focus();
}

export default function App() {
  const { pathname } = useLocation();
  const portada = pathname === "/";
  const [montada, setMontada] = useState(false);

  useEffect(() => setMontada(true), []);
  useEffect(() => aplicarSeo(pathname), [pathname]);

  useEffect(() => {
    const t = setTimeout(cargarReservar, 2500);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <a href="#contenido" onClick={irAlContenido} className="saltar">Saltar al contenido</a>
      <div className="ambient" aria-hidden><i /><i /><i /></div>
      <ScrollManager />
      {!portada && montada && (
        <Suspense fallback={null}>
          <Toaster />
        </Suspense>
      )}
      <ErrorBoundary ruta={pathname}>
      <Suspense fallback={<PantallaCarga />}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route
        path="/reservar"
        element={
          <RedirectIfAdmin>
            <Reservar />
          </RedirectIfAdmin>
        }
      />
      <Route path="/cancelar" element={<Cancelar />} />
      <Route path="/confirmar" element={<Confirmar />} />
      <Route path="/aviso-legal" element={<AvisoLegal />} />
      <Route path="/privacidad" element={<Privacidad />} />
      <Route path="/terminos" element={<Terminos />} />

      <Route path="/cuenta/login" element={<ClienteLogin />} />
      <Route path="/cuenta/registro" element={<ClienteRegistro />} />
      <Route path="/cuenta/recuperar" element={<RecuperarPassword />} />
      <Route path="/cuenta/restablecer" element={<RestablecerPassword />} />
      <Route
        path="/cuenta"
        element={
          <ClientProtectedRoute>
            <MiCuenta />
          </ClientProtectedRoute>
        }
      />

      <Route path="/admin/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <AdminShell />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<Panel />} />
        <Route path="/admin/agenda" element={<Agenda />} />
        <Route path="/admin/citas" element={<Citas />} />
        <Route path="/admin/citas/nueva" element={<NuevaCita />} />
        <Route path="/admin/pacientes" element={<Pacientes />} />
        <Route path="/admin/pacientes/:id" element={<PacienteDetalle />} />
        <Route path="/admin/ajustes" element={<Ajustes />} />
        <Route path="/admin/ingresos" element={<Ingresos />} />
        {/* Compatibilidad con el enlace anterior del panel */}
        <Route path="/admin/panel" element={<Panel />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
      </Suspense>
      </ErrorBoundary>
    </>
  );
}
