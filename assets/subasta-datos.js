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
    { id: "L1", nombre: "Lote 1" },
    { id: "L2", nombre: "Lote 2" },
    { id: "L3", nombre: "Lote 3" },
    { id: "L4", nombre: "Lote 4" },
    { id: "L5", nombre: "Lote 5" },
    { id: "L6", nombre: "Lote 6" },
    { id: "L7", nombre: "Lote 7" },
    { id: "L8", nombre: "Lote 8" },
    { id: "L9", nombre: "Lote 9" },
    { id: "L10", nombre: "Lote 10" }
  ],

  cajas: [
    { id: "C1", nombre: "Caja 1" },
    { id: "C2", nombre: "Caja 2" },
    { id: "C3", nombre: "Caja 3" },
    { id: "C4", nombre: "Caja 4" },
    { id: "C5", nombre: "Caja 5" }
  ],

  /* Frases para la tele: nadie sabe qué hay dentro. */
  frases: [
    "Podría ser un calcetín con la cara del abuelo.",
    "Podría ser una taza que dice «jefe».",
    "Podría ser ropa interior de Santa.",
    "Podría ser un jabón con forma de jitomate.",
    "Podría ser una bufanda tejida por alguien que no sabe tejer.",
    "Podría ser un libro que nadie va a leer.",
    "Podría ser una vela con olor a ponche.",
    "Podría ser un imán de nevera con tu cara.",
    "Podría ser un pantalón dos tallas más chico.",
    "Podría ser un gorro que hace ruido.",
    "Podría ser una cartera vacía.",
    "Podría ser un karaoke de villancicos.",
    "Podría ser un delantal con frase.",
    "Podría ser una planta de plástico.",
    "Podría ser un paraguas que no abre.",
    "Podría ser un reno que canta.",
    "Podría ser una cobija que suelta pelusa.",
    "Podría ser un set de copas que no combinan.",
    "Podría ser un perfume que huele a abuela.",
    "Podría ser una máscara de Santa.",
    "Podría ser unos aretes que pesan.",
    "Podría ser un cinturón que no cierra.",
    "Podría ser una almohada con forma de gato.",
    "Podría ser un rompecabezas sin una pieza.",
    "Podría ser un termo que no conserva el calor.",
    "Podría ser un trapo de cocina bordado.",
    "Podría ser unas pantuflas de tigre.",
    "Podría ser un cuadro de un payaso triste.",
    "Podría ser una agenda del año pasado.",
    "Podría ser un juego de mesa sin instrucciones.",
    "Podría ser una peluca.",
    "Podría ser un adorno que nadie quiere."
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
