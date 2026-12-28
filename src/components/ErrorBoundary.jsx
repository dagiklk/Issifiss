import { Component } from "react";
import { CLINICA } from "../lib/clinica.js";

// Sin esto, un error al pintar deja la pantalla en blanco.
export default class ErrorBoundary extends Component {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  // Al cambiar de página se vuelve a intentar.
  componentDidUpdate(previas) {
    if (this.state.fallo && previas.ruta !== this.props.ruta) this.setState({ fallo: false });
  }

  componentDidCatch(error) {
    console.error("Error al mostrar la página:", error);
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <main id="contenido" className="site-app flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-[26px] font-semibold tracking-display text-ink">Algo ha fallado</h1>
        <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-ink-muted">
          Recarga la página para seguir. Si continúa igual, llámanos al{" "}
          <a href={CLINICA.telefonoHref} className="font-medium text-sage-700 underline underline-offset-2">
            {CLINICA.telefono}
          </a>
          .
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 h-12 rounded-full bg-sage-700 px-7 text-[15px] font-semibold text-white"
        >
          Recargar
        </button>
      </main>
    );
  }
}
