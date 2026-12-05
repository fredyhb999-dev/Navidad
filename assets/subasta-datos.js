/* ============================================================
   Subasta de la noche · datos y reglas
   Cambia aquí los nombres, pistas y contenidos de los regalos.
   ============================================================ */

const SUB = {
  tasa: 258,      // SnowCoins por punto
  minimo: 100,    // puja mínima
  robo: 516,      // lo que quita Avaricia
  cartas: {
    gula: {
      nombre: "Gula",
      tipo: "poder",
      texto: "Se come un regalo que ya tenga dueño."
    },
    envidia: {
      nombre: "Envidia",
      tipo: "poder",
      texto: "Cambia su regalo por el de otro; si no tiene, le quita uno."
    },
    avaricia: {
      nombre: "Avaricia",
      tipo: "poder",
      texto: "Le quita 516 SC a quien elija. La víctima recibe un Vale de regalo."
    },
    ira: {
      nombre: "Ira",
      tipo: "poder",
      texto: "Quema un regalo: vuelve a la subasta."
    },
    lujuria: {
      nombre: "Lujuria",
      tipo: "poder",
      texto: "Obliga a dos jugadores a intercambiar regalos."
    },
    soberbia: {
      nombre: "Soberbia",
      tipo: "castigo",
      texto: "Pierde el último regalo que ganó. Vuelve a la subasta."
    },
    pereza: {
      nombre: "Pereza",
      tipo: "castigo",
      texto: "No puja la siguiente ronda y devuelve su último regalo."
    },
    vale: {
      nombre: "Vale de regalo",
      tipo: "poder",
      texto: "Toma un regalo de la cola de la subasta."
    }
  },

  lotes: [
    { id: "L1", nombre: "Para el que madruga", pista: "Algo para empezar el día.", contenido: "Regalo sorpresa 1" },
    { id: "L2", nombre: "Talla misterio", pista: "Adivina si te queda.", contenido: "Regalo sorpresa 2" },
    { id: "L3", nombre: "No apto para tímidos", pista: "Úsalo con confianza.", contenido: "Regalo sorpresa 3" },
    { id: "L4", nombre: "El consentido", pista: "Para el favorito de la casa.", contenido: "Regalo sorpresa 4" },
    { id: "L5", nombre: "Para el que siempre tiene frío", pista: "Abrígalo.", contenido: "Regalo sorpresa 5" },
    { id: "L6", nombre: "Sorpresa de medianoche", pista: "No lo abras antes.", contenido: "Regalo sorpresa 6" },
    { id: "L7", nombre: "El que nadie quiere", pista: "Alguien se lo llevará.", contenido: "Regalo sorpresa 7" },
    { id: "L8", nombre: "Para el alma de la fiesta", pista: "Brilla.", contenido: "Regalo sorpresa 8" },
    { id: "L9", nombre: "El clásico", pista: "Nunca falla.", contenido: "Regalo sorpresa 9" },
    { id: "L10", nombre: "Para el que se porta bien", pista: "Te lo ganaste.", contenido: "Regalo sorpresa 10" }
  ],

  cajas: [
    { id: "C1", nombre: "Caja 1", pista: "¿Te atreves?", contenido: "Sorpresa 1" },
    { id: "C2", nombre: "Caja 2", pista: "¿Te atreves?", contenido: "Sorpresa 2" },
    { id: "C3", nombre: "Caja 3", pista: "¿Te atreves?", contenido: "Sorpresa 3" },
    { id: "C4", nombre: "Caja 4", pista: "¿Te atreves?", contenido: "Sorpresa 4" },
    { id: "C5", nombre: "Caja 5", pista: "¿Te atreves?", contenido: "Sorpresa 5" }
  ]
};

const PECADOS_CLAVE = {
  soberbia: "soberbia",
  avaricia: "avaricia",
  lujuria: "lujuria",
  ira: "ira",
  gula: "gula",
  envidia: "envidia",
  pereza: "pereza"
};

const PODERES = ["gula", "envidia", "avaricia", "ira", "lujuria"];
const CASTIGOS = ["soberbia", "pereza"];
