/* ============================================================
   Subasta de la noche · datos y reglas
   Cambia aquí la tasa, la puja mínima y las cartas.
   Los lotes y las cajas se arman solos según los invitados.
   ============================================================ */

const SUB = {
  version: 2,             // versión del estado de la subasta; los documentos viejos se descartan
  tasa: 258,              // SnowCoins por punto
  minimo: 100,            // puja mínima
  robo: 516,              // lo que quita Avaricia
  pausaCatafixiaMs: 60000, // pausa tras cambiar por una caja
  accionesMs: 300000,      // 5 minutos para las acciones en vivo
  esperaMs: 120000,        // 2 minutos antes de la siguiente puja
  inicioMs: 120000,        // 2 minutos desde que llegan todos para abrir la primera puja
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
      texto: "Le quita 516 SC a quien elija."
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
