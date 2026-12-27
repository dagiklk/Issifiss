import { Navigate } from "react-router-dom";
import PantallaCarga from "../components/PantallaCarga.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function ClientProtectedRoute({ children }) {
  const { session, loading, isAdmin } = useAuth();

  if (loading) {
    return <PantallaCarga />;
  }

  if (!session) {
    return <Navigate to="/cuenta/login" replace />;
  }

  // Un admin no tiene ficha de paciente propia: dejarle entrar aquí (p.ej.
  // volviendo atrás con el navegador desde /admin) rompía la página al
  // intentar crearle una. Esta cuenta no es de cliente, así que al panel.
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
