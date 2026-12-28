import { useState } from "react";
import { toast } from "sonner";
import { Download, ExternalLink, Share2 } from "lucide-react";
import Button from "../ui/Button.jsx";
import { useAppointments } from "../../../context/AppointmentsContext.jsx";
import { abrirFactura, compartirFactura, descargarFactura, puedeCompartirArchivos } from "../../../lib/factura.js";

// Ver, descargar o compartir una factura ya emitida, tantas veces como haga
// falta: el PDF se rehace con los datos guardados al emitirla.
export default function FacturaAcciones({ factura, compacto }) {
  const { emisor } = useAppointments();
  const [ocupado, setOcupado] = useState(false);

  async function hacer(accion) {
    if (!emisor) {
      toast.error("Faltan tus datos de facturación. Rellénalos en Ajustes.");
      return;
    }
    setOcupado(true);
    try {
      await accion(factura, emisor);
    } catch {
      toast.error("No se pudo preparar el PDF. Comprueba tu conexión y vuelve a intentarlo.");
    } finally {
      setOcupado(false);
    }
  }

  if (compacto) {
    const clase =
      "flex h-11 w-11 items-center justify-center rounded-full text-sage-700 transition-colors hover:bg-sage-50 active:scale-90 disabled:opacity-40";
    return (
      <div className="flex shrink-0">
        <button type="button" className={clase} disabled={ocupado} onClick={() => hacer(abrirFactura)} aria-label={`Abrir factura ${factura.numero}`} title="Abrir">
          <ExternalLink size={17} strokeWidth={1.9} />
        </button>
        <button type="button" className={clase} disabled={ocupado} onClick={() => hacer(descargarFactura)} aria-label={`Descargar factura ${factura.numero}`} title="Descargar">
          <Download size={17} strokeWidth={1.9} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" block disabled={ocupado} onClick={() => hacer(abrirFactura)}>
          <ExternalLink size={16} strokeWidth={2} /> Abrir
        </Button>
        <Button variant="accent" block disabled={ocupado} onClick={() => hacer(descargarFactura)}>
          <Download size={16} strokeWidth={2} /> Descargar
        </Button>
      </div>
      {puedeCompartirArchivos() && (
        <Button variant="secondary" block disabled={ocupado} onClick={() => hacer(compartirFactura)}>
          <Share2 size={16} strokeWidth={2} /> Compartir
        </Button>
      )}
    </div>
  );
}
