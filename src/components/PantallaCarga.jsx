import logo from "../assets/logo.webp";

export default function PantallaCarga() {
  return (
    <div className="site-app flex min-h-dvh items-center justify-center" role="status" aria-label="Cargando">
      <span className="relative flex h-20 w-20 items-center justify-center">
        <span className="ping-soft absolute inset-2 rounded-full bg-sage-400/50" />
        <span className="glass relative flex h-20 w-20 items-center justify-center rounded-full">
          <img src={logo} alt="" className="h-12 w-12 object-contain" />
        </span>
      </span>
    </div>
  );
}
