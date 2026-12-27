import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import ScrollManager from "./components/fx/ScrollManager.jsx";
import Toaster from "./components/admin/ui/Toaster.jsx";
import PantallaCarga from "./components/PantallaCarga.jsx";
import Home from "./pages/Home.jsx";
import Reservar from "./pages/Reservar.jsx";
import Cancelar from "./pages/Cancelar.jsx";
import Confirmar from "./pages/Confirmar.jsx";
import AvisoLegal from "./pages/legal/AvisoLegal.jsx";
import Privacidad from "./pages/legal/Privacidad.jsx";
import Terminos from "./pages/legal/Terminos.jsx";
import ClienteLogin from "./pages/cliente/Login.jsx";
import ClienteRegistro from "./pages/cliente/Registro.jsx";
import MiCuenta from "./pages/cliente/MiCuenta.jsx";
import RecuperarPassword from "./pages/cliente/RecuperarPassword.jsx";
import RestablecerPassword from "./pages/cliente/RestablecerPassword.jsx";
import NotFound from "./pages/NotFound.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import ClientProtectedRoute from "./routes/ClientProtectedRoute.jsx";
import RedirectIfAdmin from "./routes/RedirectIfAdmin.jsx";

// El panel solo lo usa el equipo: se descarga aparte para que la web pública
// cargue más rápido.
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

export default function App() {
  return (
    <>
      <div className="ambient" aria-hidden><i /><i /><i /></div>
      <ScrollManager />
      <Toaster />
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
    </>
  );
}
