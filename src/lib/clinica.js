// Datos públicos de la clínica en un único sitio (tomados de su ficha de
// Google Maps el 27/12/2026). Si cambian, se actualizan aquí.
export const CLINICA = {
  nombre: "issifiss",
  direccion: "Calle Brasil, 8",
  lugar: "Dentro del gimnasio Segundosfuera",
  localidad: "28946 Fuenlabrada, Madrid",
  telefono: "655 65 87 57",
  telefonoHref: "tel:+34655658757",
  instagram: "https://instagram.com/issifiss",
  mapsFicha: "https://www.google.com/maps/search/?api=1&query=Issifiss%20Fisioterapia%20Avanzada&query_place_id=ChIJB_joGr1OyaUR-ThCTPy_VUA",
  mapsRuta: "https://www.google.com/maps/dir/?api=1&destination=Issifiss%20Fisioterapia%20Avanzada&destination_place_id=ChIJB_joGr1OyaUR-ThCTPy_VUA",
  mapsEmbed: "https://www.google.com/maps?q=Issifiss%20Fisioterapia%20Avanzada%20Fuenlabrada&ll=40.2817132,-3.7848838&z=16&output=embed",
  // Horario de la ficha de Google (0 = domingo). Los huecos para reservar no
  // salen de aquí: se configuran en Ajustes del panel.
  // OJO: Google pone "9:00 a 1:00" el sábado; se interpreta como las 13:00.
  horario: {
    1: ["09:00", "21:30"],
    2: ["09:00", "21:30"],
    3: ["09:00", "21:30"],
    4: ["09:00", "21:30"],
    5: ["09:00", "21:30"],
    6: ["09:00", "13:00"],
    0: null,
  },
  google: {
    nota: 5.0,
    resenas: 33,
    enlace: "https://search.google.com/local/reviews?placeid=ChIJB_joGr1OyaUR-ThCTPy_VUA",
    // Extractos literales y breves de reseñas públicas de la ficha.
    extractos: [
      { texto: "Isaac te explica todo, sabes lo que te hace y por qué lo hace.", autor: "Blanca B." },
      { texto: "Un trato excelente desde el primer momento, muy profesional y cercano.", autor: "Alba G." },
      { texto: "Isaac es un auténtico profesional, el trato que recibo siempre es exquisito…", autor: "D. C." },
    ],
  },
};
