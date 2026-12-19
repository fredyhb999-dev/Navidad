/* ============================================================
   Misión Secreta Navideña · contenido y utilidades
   Este archivo guarda el contenido de arranque. El organizador
   puede editarlo desde el panel; la copia viva está en la base.
   Las propuestas de la familia van primero en cada lista.
   ============================================================ */

const CONTENIDO_VERSION = 2;

const CONTENIDO = {
  locuras: [
    // Propuestas de la familia (3)
    "Imita a Honey hasta que los demás adivinen quién es: habla como ella y exagera sus gestos, sus frases típicas y su forma de caminar.",
    "Da las noticias más relevantes del día de la familia como en un noticiero amarillista de última hora: incluye acontecimientos cotidianos, chismes y situaciones ridículas, y exagéralas al máximo para que suenen chistosas y reales.",
    "Véndete frente a la familia durante 30 a 45 segundos como si fueras el mejor regalo que podrían comprar esta Navidad.",

    // Contenido actual (10)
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
    // Contenido actual (12); la familia no mandó respuestas de locura.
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
    // Propuestas de la familia adaptadas con frase (6)
    ["¿Cuál ha sido tu peor oso en público?", "y una vez me quedé atorado en el baño de una fiesta y tuve que salir por la ventana"],
    ["¿Cuál es la cosa más vergonzosa que has buscado en Google?", "y una vez busqué cómo quitarle el mal de ojo a un ex"],
    ["¿Alguna vez te has hecho el dormido para no ayudar en algo?", "y una vez me hice el dormido para no lavar los platos, pero me quedé dormido de verdad"],
    ["¿Qué mentira le has dicho a alguien de aquí que todavía no sabe que es mentira?", "y todavía nadie de esta familia sospecha que el pastel siempre lo compré en la tienda"],
    ["¿Qué verdad sobre ti te costó más trabajo aceptar?", "y me costó aceptar que en esta familia el chisme corre más rápido que el internet"],
    ["¿Cuál ha sido tu peor intento de coquetería?", "y una vez le guiñé el ojo a la persona equivocada y terminé escondido en la cocina"],

    // Contenido actual (8)
    ["¿Cuál fue el mayor oso que pasaron en una fiesta?", "y una vez me quedé dormido en una boda y me tuvieron que sacar"],
    ["¿Qué harían si ganaran la lotería mañana?", "y le pediría perdón a mi mamá por lo de la sala"],
    ["¿Cuál es su comida navideña favorita?", "y confieso que me como el recalentado a escondidas a medianoche"],
    ["¿Qué canción no aguantan en diciembre?", "aunque en secreto me sé toda la letra de Jingle Bells"],
    ["¿Cuál ha sido su peor cita?", "y una vez le escribí a mi ex a las 3 de la mañana y borré el mensaje"],
    ["¿Qué cosa rara guardan en su celular?", "y tengo más de 500 selfies que nunca he enviado"],
    ["¿Cuál es la mentira más grande que dijeron este año?", "y ya me comí la cena de otro y le eché la culpa al perro"],
    ["¿Qué es lo más barato que han regalado en Navidad?", "y fingí reírme de los chistes del tío todos estos años"]
  ],

  // Propuestas de la familia para la ronda de preguntas abiertas (19)
  abiertas: [
    "¿Quién es el más hipócrita de la familia?",
    "¿Quién sería el primero en ir a la cárcel y por qué?",
    "¿Qué video vergonzoso de cada persona creen que se haría viral si alguien lo subiera a internet?",
    "¿Qué cosa ridícula haces cuando nadie te ve?",
    "¿Qué es algo que criticas de los demás, pero tú también haces?",
    "¿Por qué siempre parece que estás calenturiento?",
    "¿Por qué no usas ropa interior?",
    "¿Por qué te da pena hablar de sexo?",
    "¿Quién sería el peor candidato para participar en un reality show?",
    "Si tu historial de WhatsApp se proyectara en la tele, ¿qué te daría más pena que se viera?",
    "¿Qué comportamiento tuyo sería difícil de soportar si convivieras contigo mismo?",
    "¿Qué has hecho que nadie de esta familia sepa?",
    "¿Alguna vez has fingido que te gustaba un regalo?",
    "¿Cuál es el secreto más absurdo que has guardado?",
    "¿Te gusta oler tu ropa interior?",
    "¿Te dan asco tus pedos?",
    "¿Cuál es la mentira más absurda que has dicho para no salir?",
    "¿Qué cosa que antes te importaba muchísimo ya no te importa?",
    "¿Qué opinión has cambiado radicalmente con los años?"
  ],

  // Retos personales: familia (12) y contenido actual (10)
  retos: [
    "Baila «La chona» sin música y logra que los demás adivinen qué canción es.",
    "Haz una audición para interpretar a una gallina despechada en una película de rápidos y furiosos.",
    "Aventa un globo al techo y ponte un suéter sin dejar que el globo caiga.",
    "Ponte un plato desechable entre los dientes y mueve la cabeza para apagar una vela (de preferencia LED) o una bolita de papel.",
    "Coloca un papel extendido frente a ti con los brazos estirados, da 15 vueltas e intenta pararte sobre él.",
    "Imita a un integrante de la familia hasta que los demás adivinen quién es.",
    "¡Declárale tu amor a una silla!",
    "Quédate congelado en una pose chistosa, como rana, araña o pollo, y pide que te tomen una foto.",
    "Da tres consejos motivacionales completamente absurdos para triunfar en la vida.",
    "Imita a alguien durante cierto tiempo.",
    "Haz una torre de vasos con globos.",
    "Ponte la pijama sin dejar que tu globo caiga al piso.",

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

  // Retos de grupo: familia (10) y contenido actual (5)
  grupales: [
    "Hagan un juicio familiar: elijan a una persona y acúsenla de algo. Tendrá 30 segundos para defenderse y después todos votarán si es culpable o inocente. Sugerencias de acusación: el que más apesta, el que se chupa los pies o el que se come sus cerillas.",
    "Hagan un ranking familiar: ordenen a todos según una categoría, del primero al último, y quien haga el ranking justificará sus elecciones. Categorías: la persona más sucia, el que tiene más lombrices, el más dramático y el más pervertido.",
    "Hagan la cacería de los pollos: una persona se venda los ojos y sostiene una almohada, mientras los demás se esconden con un pollito chillón sujeto a cada pie. La persona vendada se guía por los chillidos para encontrarlos y atraparlos con un almohadazo. El último en ser encontrado gana.",
    "Pongan a una persona en el centro con los ojos cubiertos para que tome fotografías; quien salga en alguna, pierde.",
    "Adivinen la palabra aleatoria que otra persona tiene escrita en la frente usando solo caras y gestos.",
    "Canten una canción existente que contenga una palabra aleatoria que el grupo elija.",
    "Jueguen a los toques: quien se suelte primero, pierde.",
    "Jueguen a atrapa el vaso: hagan una fila de vasos en el piso y dos filas de personas, una a cada lado de los vasos, con dos personas por vaso. El guía del juego grita partes del cuerpo y todos deben tocarlas con una mano; cuando diga «¡vaso!», cada quien intenta ganar el vaso que tiene enfrente. Repitan hasta que quede una sola persona ganadora.",
    "Jueguen a captura la galleta: todos se ponen una galleta en la frente y deben hacerla llegar a su boca sin usar las manos y sin que caiga de la cara. Gana quien se coma la galleta primero.",
    "Jueguen al rey de la colina: cada participante tiene dos espaguetis de alberca, uno en cada mano; en uno lleva un vaso desechable y el otro sirve de arma. Gana la última persona que conserve su vaso en el espagueti.",

    "Formen una ola (de pie, brazos arriba) sin que nadie diga una sola palabra.",
    "Cuenten del 1 al 20 uno por uno, en desorden y sin acordar turnos. Si dos hablan a la vez, empiezan de nuevo.",
    "Cada quien dice en una palabra qué quiere para el próximo año, y entre todos arman una frase con sentido.",
    "Hagan un brindis colectivo donde cada persona suma una línea sin repetir lo anterior.",
    "Cada persona dice en voz alta, con cariño, un defecto simpático de quien tiene a su derecha."
  ],

  // nombre + descripción; familia (11) y contenido actual (7)
  misiones: [
    ["Doblaje improvisado", "Pasen dos personas al frente: una actúa una escena sin hablar y la otra inventa en tiempo real el diálogo y le pone voz."],
    ["La batalla del sartén", "Uno se venda los ojos y toma una botella de plástico vacía para intentar golpear al otro, que se defiende con un sartén, mientras suena «If You're Happy and You Know It, Clap Your Hands!»."],
    ["La guerra de los globos", "Cada pareja sostiene un globo entre sus frentes e intenta quitárselo a las demás parejas mientras suena una canción. La última pareja que mantenga su globo sin que caiga gana."],
    ["La dona y el palo de escoba", "Uno se sienta y el otro sostiene un palo de escoba con un listón pasado por encima: un extremo va amarrado al tobillo del que está sentado y el otro a una dona. La persona mueve la pierna hasta comerse la dona sin usar las manos."],
    ["Latas a ciegas", "Ordenen latas o botellas según una secuencia establecida sin ver y en un máximo de 5 minutos."],
    ["Papilla con toques EMS", "Con toques EMS, traten de darle de comer papilla a su pareja."],
    ["Doblaje de gestos y sonidos", "Uno hace los gestos y el otro pone los sonidos."],
    ["Adivina la actitud", "Saquen papeles con actitudes de género contrario escritas de antemano (por ejemplo, coqueta, haciendo un estriptis o bañándose). Una persona se sienta y trata de adivinar qué actitud está actuando la otra; tienen un minuto para actuar y adivinar."],
    ["Torre de vasos sobre la pareja", "Coloquen la mayor cantidad de vasos desechables posibles sobre su pareja."],
    ["Carrera sin brazos ni piernas", "Hagan una carrera sin usar brazos ni piernas para comerse un postre que está en el piso."],
    ["Pelea de vasos en la mesa", "Llenen un globo de aire y usen el aire para tirar el vaso del lado de su oponente. Los globos empiezan vacíos."],

    ["Operación Escondite", "Uno distrae a la víctima con plática y el otro le quita un objeto (no valioso) y lo esconde. Si la víctima se da cuenta en 5 minutos, ella gana 1 punto; si no, ganan ustedes."],
    ["Operación Fan Club", "Aplaudan y griten «¡el mejor del año!» a la víctima sin explicar por qué. Ganan si ella pregunta qué pasa y ustedes solo dicen «ya sabes»."],
    ["Operación Coro", "Logren que la víctima termine tarareando una canción navideña sin darse cuenta de que ustedes la empezaron."],
    ["Operación Chisme", "Inventen entre los dos un chisme absurdo e inofensivo y háganlo llegar a una tercera persona. Ganan si lo escuchan repetido antes de que acabe la dinámica."],
    ["Operación Estatua", "Congélense los dos en una pose rara cada vez que la víctima los mire, durante 2 minutos."],
    ["Operación Cosquillas", "Uno distrae a la víctima y el otro le hace cosquillas por sorpresa. Ganan si no adivina quién fue."],
    ["Operación Confesión", "Logren que la víctima admita en voz alta que se equivocó en algo."]
  ],

  // Castigos de cumplimiento rápido: familia (13) y actuales (4).
  // Son los que salen en la ronda de castigos y también se pueden mandar a mano.
  castigos: [
    "Da una serenata de 20 segundos a alguien de la familia, pero cantando como gallo.",
    "Come una cucharada de polvo de limoncho y di el trabalenguas «tres tristes tigres» sin hacer caras; si fallas, tienes que volver a hacerlo.",
    "Colócate una pinza en la boca y cuenta un chiste intentando hacer reír a todos. No podrás quitártela hasta conseguir que alguien se ría.",
    "Canta y baila la canción «Reggaetón Champagne».",
    "Ponte una galleta en la frente y, sin usar las manos, llévala hasta tu boca.",
    "Ponte una playera sin usar las manos.",
    "Deja que una licuadora te posea: haz movimientos y ruidos cada vez que algo se esté moliendo.",
    "Baila reguetón como una persona de 90 años.",
    "Imita cómo baila alguien de la familia.",
    "Baila sin música como si estuvieras en una discoteca.",
    "Imita a tres familiares diferentes sin decir quiénes son.",
    "Muestra tus músculos imaginarios y pide aplausos del público.",
    "Haz un brindis y di unas palabras por un objeto inanimado.",

    "Canta un villancico con voz de ópera frente a todos.",
    "Baila sin música durante 30 segundos.",
    "Haz 10 sentadillas diciendo «ho ho ho» en cada una.",
    "Pídele perdón a un adorno navideño con mucho sentimiento."
  ],

  // Castigos largos: familia (2) y actuales (3). Solo se mandan desde el panel.
  castigosLargos: [
    "Llena tu boca de bombones o mazapanes y continúa el juego durante la próxima media hora.",
    "Deja que el grupo elija una frase o palabra que tengas que repetir con cada cosa que digas durante la próxima hora.",

    "Habla como pirata durante 10 minutos.",
    "Sirve bebidas a toda la mesa durante una ronda.",
    "Deja que el grupo te ponga un apodo hasta el final de la fiesta."
  ]
};

/* La base puede guardar una copia editable. Solo se usa si es de esta versión;
   así una copia vieja no oculta las secciones nuevas. */
function contenidoDeDoc(doc) {
  if (doc && doc.listas && (doc.version || 0) >= CONTENIDO_VERSION) {
    return { ...CONTENIDO, ...doc.listas };
  }
  return CONTENIDO;
}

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
  abiertas: n => Math.ceil(n / 2),
  retos: n => n,
  grupales: n => Math.ceil(n / 2),
  misiones: n => Math.ceil(n / 2),
  castigos: n => Math.ceil(n / 2)
};

const NOMBRES_CONTENIDO = {
  locuras: "Locuras",
  respuestas: "Respuestas",
  preguntas: "Preguntas con frase",
  abiertas: "Preguntas abiertas",
  retos: "Retos personales",
  grupales: "Retos de grupo",
  misiones: "Misiones",
  castigos: "Castigos rápidos",
  castigosLargos: "Castigos largos (solo manuales)"
};

/* ---------- utilidades ---------- */

const MIN_GENTE = 4;
const MAX_GENTE = 20;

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
