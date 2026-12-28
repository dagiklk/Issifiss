// Acciones sobre una factura ya emitida (una fila de la tabla "facturas").
// El generador de PDF pesa mucho: solo se descarga al usarlo.
async function crearPdf(factura, emisor) {
  const { crearFacturaPdf } = await import("./facturaPdf.js");
  return crearFacturaPdf(factura, emisor);
}

const nombreArchivo = (factura) => `Factura_${factura.numero}.pdf`;

export async function descargarFactura(factura, emisor) {
  (await crearPdf(factura, emisor)).save(nombreArchivo(factura));
}

export async function abrirFactura(factura, emisor) {
  // La pestaña se abre en el propio toque: si se espera a tener el PDF, el
  // navegador la bloquea como ventana emergente.
  const pestana = window.open("", "_blank");
  try {
    const doc = await crearPdf(factura, emisor);
    if (!pestana) {
      doc.save(nombreArchivo(factura));
      return;
    }
    const url = URL.createObjectURL(doc.output("blob"));
    pestana.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
  } catch (err) {
    pestana?.close();
    throw err;
  }
}

export function puedeCompartirArchivos() {
  try {
    return Boolean(navigator.canShare?.({ files: [new File([""], "a.pdf", { type: "application/pdf" })] }));
  } catch {
    return false;
  }
}

export async function compartirFactura(factura, emisor) {
  const doc = await crearPdf(factura, emisor);
  const archivo = new File([doc.output("blob")], nombreArchivo(factura), { type: "application/pdf" });
  try {
    await navigator.share({ files: [archivo], title: `Factura ${factura.numero}` });
  } catch (err) {
    // Cerrar el menú de compartir no es un error; si no se puede compartir, se descarga.
    if (err?.name !== "AbortError") doc.save(nombreArchivo(factura));
  }
}
