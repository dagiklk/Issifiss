import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import Card from "../components/admin/ui/Card.jsx";
import Button from "../components/admin/ui/Button.jsx";

export default function NotFound() {
  return (
    <div className="site-app min-h-dvh page-in">
      <Navbar />
      <main id="contenido" className="mx-auto max-w-md px-4 py-8 lg:px-8 lg:py-12">
        <Card className="rounded-4xl p-7 text-center lg:p-9">
          <p className="bg-gradient-to-b from-ink to-sage-600 bg-clip-text text-[120px] font-extralight leading-none tracking-[-0.06em] text-transparent">404</p>
          <h1 className="mt-1.5 font-display text-[26px] font-semibold tracking-display text-ink">
            Esta página no existe
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Comprueba el enlace o vuelve al inicio para seguir navegando.
          </p>
          <Button as={Link} to="/" variant="accent" block className="mt-5">
            Ir al inicio
          </Button>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
