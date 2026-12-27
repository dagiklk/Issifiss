import { Activity, Bandage, Dumbbell, Footprints, Hand, HeartPulse, ScanLine, Syringe, Wind } from "lucide-react";

// Icono según el nombre del servicio (se editan desde Ajustes, así que se
// busca por palabra clave). El orden importa: gana la primera coincidencia.
const REGLAS = [
  [/invasiv|punci|neuromod/i, Syringe],
  [/ecogr/i, ScanLine],
  [/vendaj/i, Bandage],
  [/presoterap/i, Wind],
  [/readapt/i, Footprints],
  [/deport/i, Dumbbell],
  [/manual/i, Hand],
  [/valorac|primera/i, HeartPulse],
];
export const iconoServicio = (nombre = "") => REGLAS.find(([r]) => r.test(nombre))?.[1] || Activity;
