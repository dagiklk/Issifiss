import { CLINICA } from "./clinica.js";

const DIAS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Ficha de la clínica para buscadores (Schema.org). Sale de los mismos datos
// que se ven en la web, para que nunca digan cosas distintas. Las reseñas de
// Google no se incluyen: Google no admite que uno marque las suyas propias.
export function datosEstructurados(sitio, imagen) {
  return {
    "@context": "https://schema.org",
    "@type": "Physiotherapy",
    "@id": `${sitio}/#clinica`,
    name: "Issifiss Fisioterapia Avanzada",
    url: `${sitio}/`,
    image: imagen,
    telephone: CLINICA.telefonoHref.replace("tel:", ""),
    address: {
      "@type": "PostalAddress",
      streetAddress: CLINICA.direccion,
      postalCode: "28946",
      addressLocality: "Fuenlabrada",
      addressRegion: "Madrid",
      addressCountry: "ES",
    },
    geo: { "@type": "GeoCoordinates", latitude: 40.2817132, longitude: -3.7848838 },
    openingHoursSpecification: Object.entries(CLINICA.horario)
      .filter(([, horas]) => horas)
      .map(([dia, [opens, closes]]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DIAS[dia], opens, closes })),
    hasMap: CLINICA.mapsFicha,
    sameAs: [CLINICA.instagram],
    potentialAction: { "@type": "ReserveAction", target: `${sitio}/reservar` },
  };
}
