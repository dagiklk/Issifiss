import { useEffect, useState } from "react";
import { toast } from "sonner";
import Card from "../ui/Card.jsx";
import Button from "../ui/Button.jsx";
import { useAppointments } from "../../../context/AppointmentsContext.jsx";

const CAMPOS = [
  { id: "nombre", etiqueta: "Nombre completo", max: 120 },
  { id: "profesion", etiqueta: "Profesión", max: 80 },
  { id: "nif", etiqueta: "NIF", max: 20 },
  { id: "colegiado", etiqueta: "Nº de colegiado", max: 30 },
  { id: "direccion", etiqueta: "Dirección", max: 200 },
];
const VACIO = Object.fromEntries(CAMPOS.map((c) => [c.id, ""]));

// Lo que sale como "EMISOR" en las facturas. Solo lo ve y lo cambia el panel.
export default function DatosFacturacion() {
  const { emisor, guardarEmisor } = useAppointments();
  const [datos, setDatos] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (emisor) setDatos(emisor);
  }, [emisor]);

  async function guardar(e) {
    e.preventDefault();
    const limpios = Object.fromEntries(CAMPOS.map(({ id }) => [id, (datos[id] || "").trim()]));
    const falta = CAMPOS.find(({ id }) => !limpios[id]);
    if (falta) {
      toast.error(`Rellena el campo «${falta.etiqueta}».`);
      return;
    }
    setGuardando(true);
    try {
      await guardarEmisor(limpios);
      toast.success("Datos de facturación guardados");
    } catch {
      toast.error("No se pudieron guardar. Comprueba tu conexión y vuelve a intentarlo.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card className="p-4">
      <form onSubmit={guardar} className="grid gap-3 sm:grid-cols-2">
        {CAMPOS.map(({ id, etiqueta, max }) => (
          <div key={id} className={id === "direccion" ? "sm:col-span-2" : undefined}>
            <label htmlFor={`emisor-${id}`} className="label mb-1 block">{etiqueta}</label>
            <input
              id={`emisor-${id}`}
              className="field field-sm"
              value={datos[id] || ""}
              maxLength={max}
              onChange={(e) => setDatos((d) => ({ ...d, [id]: e.target.value }))}
            />
          </div>
        ))}
        <p className="text-[13px] leading-relaxed text-ink-muted sm:col-span-2">Aparecen como emisor en todas tus facturas.</p>
        <Button type="submit" variant="secondary" size="sm" disabled={guardando} className="justify-self-start">
          {guardando ? "Guardando…" : "Guardar"}
        </Button>
      </form>
    </Card>
  );
}
