/* ============================================================
   Misión Secreta Navideña · contenido y utilidades
   Este archivo guarda el contenido de arranque. El organizador
   puede editarlo desde el panel; la copia viva está en la base.
   ============================================================ */

const CONTENIDO = {
  locuras: [
    "Ponte de pie, levanta los brazos y grita: «¡Feliz Navidad, familia!»",
    "Finge que se te cayó un anillo invisible y búscalo bajo la mesa.",
    "Imita una campanita con la boca tres veces.",
    "Di «¡atención, atención!» y haz una reverencia a nadie.",
    "Estornuda dramáticamente tres veces seguidas.",
    "Tócate la nariz y di «Rodolfo, ¿eres tú?».",
    "Da una vuelta completa diciendo «ho ho ho».",
    "Silba una canción navideña y quédate congelado.",
    "Aplaude muy lento y di «bravo, bravo».",
    "Suspira con la mano en el pecho: «qué hermosa es la Nochebuena»."
  ],

  respuestas: [
    "Da tres saltitos en tu lugar.",
    "Levanta un vaso imaginario y di «¡salud!».",
    "Tócate la cabeza y di «mi gorrito».",
    "Aplaude una sola vez, muy fuerte.",
    "Tápate la boca con cara de sorpresa.",
    "Hazle a alguien la seña de tomar una foto con las manos.",
    "Haz sonar un chiflido largo.",
    "Haz una reverencia elegante.",
    "Mira al techo y pregunta «¿escucharon eso?».",
    "Dile a quien tengas más cerca «te estaba buscando» y sigue como si nada.",
    "Brinda con quien tengas al lado: «por los que no vinieron».",
    "Guiña el ojo a tres personas distintas."
  ],

  // [pregunta, frase que mete el amigo secreto]
  preguntas: [
    ["¿Cuál fue el mayor oso que pasaron en una fiesta?", "y una vez me quedé dormido en una boda y me tuvieron que sacar"],
    ["¿Qué harían si ganaran la lotería mañana?", "y le pediría perdón a mi mamá por lo de la sala"],
    ["¿Cuál es su comida navideña favorita?", "y confieso que me como el recalentado a escondidas a medianoche"],
    ["¿Qué canción no aguantan en diciembre?", "aunque en secreto me sé toda la letra de Jingle Bells"],
    ["¿Cuál ha sido su peor cita?", "y una vez le escribí a mi ex a las 3 de la mañana y borré el mensaje"],
    ["¿Qué cosa rara guardan en su celular?", "y tengo más de 500 selfies que nunca he enviado"],
    ["¿Cuál es la mentira más grande que dijeron este año?", "y ya me comí la cena de otro y le eché la culpa al perro"],
    ["¿Qué es lo más barato que han regalado en Navidad?", "y fingí reírme de los chistes del tío todos estos años"]
  ],

  retos: [
    "Logra que alguien te cuente su peor cita o su ex más raro, sin decirle por qué preguntas.",
    "Consigue que tres personas distintas te digan «tienes razón» durante esta ronda.",
    "Pídele a un pariente un consejo amoroso absurdo y anótalo en tu celular como si fuera ley.",
    "Haz que alguien te confiese en qué mintió este año (aunque sea chiquito).",
    "Haz un brindis improvisado de 20 segundos por algo ridículo (el control remoto, el ponche).",
    "Logra que alguien se ría tanto que tenga que sentarse, sin contar chistes.",
    "Pregunta con cara de detective «¿quién se comió el último pedazo?» a tres personas distintas.",
    "Haz que un tío o tía te cuente la travesura más grande de su juventud.",
    "Dile a alguien «ya sé tu secreto» y sostén la mirada 5 segundos sin decir más.",
    "Habla con acento de otro país durante toda la ronda y no admitas que lo haces."
  ],

  grupales: [
    "Formen una ola (de pie, brazos arriba) sin que nadie diga una sola palabra.",
    "Cuenten del 1 al 20 uno por uno, en desorden y sin acordar turnos. Si dos hablan a la vez, empiezan de nuevo.",
    "Cada quien dice en una palabra qué quiere para el próximo año, y entre todos arman una frase con sentido.",
    "Hagan un brindis colectivo donde cada persona suma una línea sin repetir lo anterior.",
    "Cada persona dice en voz alta, con cariño, un defecto simpático de quien tiene a su derecha."
  ],

  // nombre + descripción
  misiones: [
    ["Operación Escondite", "Uno distrae a la víctima con plática y el otro le quita un objeto (no valioso) y lo esconde. Si la víctima se da cuenta en 5 minutos, ella gana 1 punto; si no, ganan ustedes."],
    ["Operación Fan Club", "Aplaudan y griten «¡el mejor del año!» a la víctima sin explicar por qué. Ganan si ella pregunta qué pasa y ustedes solo dicen «ya sabes»."],
    ["Operación Coro", "Logren que la víctima termine tarareando una canción navideña sin darse cuenta de que ustedes la empezaron."],
    ["Operación Chisme", "Inventen entre los dos un chisme absurdo e inofensivo y háganlo llegar a una tercera persona. Ganan si lo escuchan repetido antes de que acabe la dinámica."],
    ["Operación Estatua", "Congélense los dos en una pose rara cada vez que la víctima los mire, durante 2 minutos."],
    ["Operación Cosquillas", "Uno distrae a la víctima y el otro le hace cosquillas por sorpresa. Ganan si no adivina quién fue."],
    ["Operación Confesión", "Logren que la víctima admita en voz alta que se equivocó en algo."]
  ],

  castigos: [
    "Hablar como pirata durante 10 minutos.",
    "Cantar un villancico con voz de ópera frente a todos.",
    "Servir bebidas a toda la mesa durante una ronda.",
    "Bailar sin música durante 30 segundos.",
    "Dejar que el grupo le ponga un apodo hasta el final de la fiesta.",
    "Hacer 10 sentadillas diciendo «ho ho ho» en cada una.",
    "Pedirle perdón a un adorno navideño con mucho sentimiento."
  ]
};

/* ============================================================
   Rondas de votación
   Los pecados son fijos. Cualidades y apodos se sortean del
   banco: se usan tantos como invitados haya esa noche.
   ============================================================ */

const BANCO_VOTOS = {
  pecados: [
    "Soberbia",
    "Avaricia",
    "Lujuria",
    "Ira",
    "Gula",
    "Envidia",
    "Pereza"
  ],

  cualidades: [
    "El/La Hipócrita",
    "El/La Falso(a)",
    "El/La Que Se Hace el Santo",
    "El/La Cínico(a)",
    "El/La Metido(a)",
    "El/La Chismoso(a)",
    "El/La Lambiscón(a)",
    "El/La Mano Larga",
    "El/La Que Pide Prestado y No Devuelve",
    "El/La Calenturiento(a)",
    "El/La Celoso(a)",
    "El/La Dramático(a)",
    "El/La Exagerado(a)",
    "El/La Que Se Ofende por Todo",
    "El/La Llorón(a)",
    "El/La Que Nunca Acepta que se Equivocó",
    "El/La Que Solo Habla de Sí Mismo(a)",
    "El/La Insoportable",
    "El/La Que No Aguanta Dos Copas",
    "El/La Sabelotodo"
  ],

  apodos: [
    "Rey/Reina del Sofá",
    "El/La Muerto(a) de Hambre",
    "El/La Que Solo Aparece para Comer",
    "El/La Que Llega Tarde y con Sed",
    "El/La Que Se Va sin Despedirse",
    "El/La Que Critica la Comida y Repite",
    "El/La Que No Suelta el Celular",
    "El/La Que Arma el Drama",
    "El/La Que Pone la Música y Nadie la Aguanta",
    "El/La Que Se Cree el Alma de la Fiesta",
    "El/La Fantasma",
    "El/La Abogado(a) del Diablo",
    "El/La Chismógrafo(a) de la Familia",
    "El/La Detective",
    "El/La Bombero(a)",
    "El/La Gerente del Ponche",
    "El/La Primo(a) de Nadie",
    "El/La Camarógrafo(a)",
    "El/La Crítico(a) Gastronómico(a)",
    "El/La Que Nunca Trae Nada"
  ]
};

const NOMBRES_VOTO = {
  pecados: "Los siete pecados",
  cualidades: "Cualidades y defectos",
  apodos: "Apodos"
};

/* Cuánto contenido pide cada cantidad de invitados. */
const NECESITA = {
  locuras: n => n,
  respuestas: n => n,
  preguntas: n => Math.max(5, Math.ceil(n * 0.6)),
  retos: n => n,
  grupales: n => Math.ceil(n / 2),
  misiones: n => Math.ceil(n / 2),
  castigos: n => Math.ceil(n / 2)
};

const NOMBRES_CONTENIDO = {
  locuras: "Locuras",
  respuestas: "Respuestas",
  preguntas: "Preguntas",
  retos: "Retos personales",
  grupales: "Retos de grupo",
  misiones: "Misiones",
  castigos: "Castigos"
};

/* ---------- utilidades ---------- */

const MIN_GENTE = 4;
const MAX_GENTE = 20;
const CLAVE_ORG = "ponche2026";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(t) {
  return String(t).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function norm(t) {
  return String(t).trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function fmtReloj(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
}

function fmtMinutos(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function elegir(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function revolver(lista) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function claveGente(nombre) {
  return "g_" + norm(nombre);
}

function clavePareja(a, b) {
  return [norm(a), norm(b)].sort().join("+");
}

function hoyISO() {
  return new Date().toISOString();
}

function leerQuery(clave) {
  return new URLSearchParams(location.search).get(clave);
}

function modoDemo() {
  return leerQuery("demo") === "1";
}

function aviso(texto, ms = 2800) {
  let t = document.getElementById("aviso");
  if (!t) {
    t = document.createElement("div");
    t.id = "aviso";
    t.className = "aviso";
    t.setAttribute("role", "status");
    t.setAttribute("aria-live", "polite");
    document.body.appendChild(t);
  }
  t.textContent = texto;
  t.classList.add("on");
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove("on"), ms);
}
