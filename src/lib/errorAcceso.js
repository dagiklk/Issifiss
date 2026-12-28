// Mensaje para un inicio de sesión fallido. No distingue si el email existe:
// "sin confirmar" solo lo devuelve Supabase cuando la contraseña es correcta.
export function errorAcceso(err) {
  if (err?.code === "email_not_confirmed") return "Confirma tu cuenta con el enlace que te enviamos por email.";
  if (err?.status === 429) return "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.";
  if (err?.status >= 400 && err.status < 500) return "Email o contraseña incorrectos";
  return "No hemos podido conectar. Comprueba tu conexión y vuelve a intentarlo.";
}
