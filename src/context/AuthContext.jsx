import { createContext, useContext, useEffect, useRef, useState } from "react";

const cargarSupabase = () => import("../lib/supabaseClient.js").then((m) => m.supabase);

// En la portada, si no hay sesión guardada, no hace falta descargar la
// librería de Supabase para pintar la página: se pide al iniciar sesión.
function haceFaltaSesion() {
  if (window.location.pathname !== "/") return true;
  if (/access_token|refresh_token|type=|code=/.test(window.location.hash + window.location.search)) return true;
  try {
    return Object.keys(localStorage).some((k) => /^sb-.*-auth-token/.test(k));
  } catch {
    return true;
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);

  const conexion = useRef(null);

  // Conecta una sola vez con Supabase Auth y se queda escuchando la sesión.
  function conectar() {
    conexion.current ??= cargarSupabase().then(async (supabase) => {
      supabase.auth.onAuthStateChange((_event, newSession) => {
        // Flip checkingAdmin in the very same tick as the session change so
        // `loading` (session loading || checkingAdmin) never has a moment
        // where a fresh session is visible but its admin check hasn't even
        // started — that gap was letting ProtectedRoute read a stale
        // "logged in, not admin" state right after signing in and bounce
        // back to /admin/login, forcing a second login attempt to succeed.
        setCheckingAdmin(!!newSession);
        setSession(newSession);
      });
      const { data } = await supabase.auth.getSession();
      if (data.session) setCheckingAdmin(true);
      setSession(data.session);
      setLoading(false);
      return supabase;
    });
    return conexion.current;
  }

  useEffect(() => {
    if (haceFaltaSesion()) conectar().catch(() => setLoading(false));
    else setLoading(false);
  }, []);

  // Client accounts and the physio's admin account share the same Supabase
  // Auth users table, so "logged in" alone doesn't mean "is the physio" —
  // check membership in the "admins" allowlist (see schema_cuentas_clientes.sql).
  useEffect(() => {
    let active = true;
    if (!session) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }
    setCheckingAdmin(true);
    // Fuera del callback de onAuthStateChange, como pide supabase-js.
    conectar()
      .then((supabase) => supabase.rpc("is_admin"))
      .then(({ data, error }) => {
        if (!active) return;
        setIsAdmin(!error && data === true);
      })
      .catch(() => active && setIsAdmin(false))
      .finally(() => active && setCheckingAdmin(false));
    return () => {
      active = false;
    };
  }, [session]);

  async function login(email, password) {
    const supabase = await conectar();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signUp(email, password, metadata) {
    const supabase = await conectar();
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: metadata } });
    if (error) throw error;
    return data;
  }

  async function logout() {
    const supabase = await conectar();
    await supabase.auth.signOut();
  }

  async function resetPasswordForEmail(email) {
    const supabase = await conectar();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/cuenta/restablecer`,
    });
    if (error) throw error;
  }

  async function updatePassword(newPassword) {
    const supabase = await conectar();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }

  const value = {
    session,
    user: session?.user ?? null,
    loading: loading || checkingAdmin,
    isAdmin,
    login,
    signUp,
    logout,
    resetPasswordForEmail,
    updatePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}
