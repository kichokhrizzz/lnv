// ─────────────────────────────────────────────────────────────
//  Configuración del generador. Edita aquí sin tocar app.js.
// ─────────────────────────────────────────────────────────────
window.LNV_CONFIG = {
  // Paleta: https://coolors.co/palette/e6f4e8-1c182d-8f855f-ead654-e765a1
  palette: {
    paper: "#e6f4e8",     // fondo de la ficha
    ink: "#1c182d",       // tinta, fondos oscuros
    muted: "#8f855f",     // etiquetas, detalles secundarios
    highlight: "#ead654", // número de interno, pie
    accent: "#e765a1",    // sellos, cinta
  },

  // A dónde lleva el QR de la ficha. Vacío = la URL de esta misma página.
  qrUrl: "",

  // Texto al pie de la historia (tu @ de Instagram, por ejemplo).
  footer: "crea la tuya → ",

  // Tracklist de La Nueva Violencia (opciones del campo "cargo: canción en loop").
  songs: [
    "La Nueva Violencia",
    "Vedette",
    "Papá Se Volvió Loco",
    "Gente Común",
    "Souvenir",
    "Superdiversión",
    "Cocodrilo",
    "Minas",
    "Fashion",
    "Nadie Coge Gratis",
    "Palermo Hollywood",
    "Elvis Interludio",
    "Maniquí",
    "Amigos",
  ],

  // Máximo de conciertos que se puede marcar en "reincidencias".
  maxConcerts: 99,

  // Niveles de acceso (satíricos, inventados).
  levels: [
    "GENTE COMÚN",
    "VEDETTE",
    "SUPERDIVERSIÓN",
    "TODA LA NOCHE",
  ],

  // Frases del sello (se elige una al azar).
  stamps: [
    "REINCIDENTE",
    "SIN FIANZA",
    "LA NOCHE NO TERMINA",
    "NO HAY AMANECER",
  ],
};
