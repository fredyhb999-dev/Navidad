/* ============================================================
   Menú de la noche · punto de partida del organizador
   ============================================================ */

let store = null;
let E = null;
let GENTE = {};
let VOTOS = {};
let S = null;
let MISIONES = {};
let EVENTOS = {};
let ultimoHtml = "";
const datosListos = { estado: false, gente: false, votos: false };

const app = () => document.getElementById("app");
const esDemo = new URLSearchParams(location.search).get("demo") === "1";

function urlBase() {
  const limpio = location.href.split(/[?#]/)[0];
  return limpio.replace(/[^/]*$/, "");
}

function enlace(pagina, extra) {
  const u = new URL(urlBase() + pagina);
  if (esDemo) u.searchParams.set("demo", "1");
  if (extra) Object.entries(extra).forEach(([k, v]) => u.searchParams.set(k, v));
  return u.href;
}

function qrSvg(texto) {
  try {
    if (typeof qrcode !== "function") return "";
    const q = qrcode(0, "M");
    q.addData(texto);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch (e) {
    return "";
  }
}

/* ---------- estado ---------- */

function listaGente() {
  return (E && Array.isArray(E.gente) && E.gente) || [];
}

function totalRondas() {
  if (!E) return 0;
  if (E.guion && Array.isArray(E.guion.rondas)) return E.guion.rondas.length;
  return Number(E.rondas) || 0;
}

function conectados() {
  return listaGente().filter(n => {
    const d = GENTE[claveGente(n)] || {};
    return Date.now() - (d.visto || 0) < 120000;
  }).length;
}

function estadoJuego() {
  const lista = listaGente();
  if (!E || !E.fase || E.fase === "lobby") {
    return { tono: "espera", texto: "Sin empezar", detalle: lista.length ? `${lista.length} invitados anotados` : "Falta anotar invitados" };
  }
  const total = totalRondas();
  const con = conectados();
  if (E.fase === "jugando") {
    return { tono: "vivo", texto: `Ronda ${E.ronda} de ${total || "—"}`, detalle: `${lista.length} invitados · ${con} conectados` };
  }
  if (E.fase === "pausa") {
    return { tono: "pausa", texto: `En pausa · ronda ${E.ronda} de ${total || "—"}`, detalle: `${lista.length} invitados · ${con} conectados` };
  }
  return { tono: "listo", texto: "Terminado", detalle: `${lista.length} invitados · tabla final` };
}

function estadoSubasta() {
  if (!S || !S.fase || !sbVigente(S, E)) {
    if (E && E.fase === "final") {
      return { tono: "espera", texto: "Preparando", detalle: "Se arma sola con los puntos de la partida" };
    }
    return { tono: "espera", texto: "Sin preparar", detalle: "Se arma al terminar el juego" };
  }
  const lotes = Object.values(S.lotes || {});
  const total = lotes.length;
  const dados = lotes.filter(l => l.dueno).length;
  const f = S.fase;

  if (f === "final") return { tono: "listo", texto: "Terminada", detalle: `${dados} de ${total} regalos repartidos` };
  if (f === "lobby") return { tono: "espera", texto: "Preparada", detalle: "Lista para la primera puja" };
  if (f === "puja") {
    const totalHab = sbHabilitados(S).length;
    return { tono: "vivo", texto: `Pujando · ronda ${S.ronda || 0}`, detalle: `${sbEnviados(S)} de ${totalHab} ya enviaron` };
  }
  if (f === "revelada") {
    return { tono: "pausa", texto: "Ganador", detalle: S.ganador ? `${S.ganador.nombre} · ${S.ganador.monto} SC` : "" };
  }
  if (f === "abierta") return { tono: "pausa", texto: "Regalo abierto", detalle: `${dados} de ${total} regalos repartidos` };
  if (f === "cartas") {
    const totalListos = (S.esperandoListo || []).length;
    const listos = (S.listos || []).length;
    return { tono: "vivo", texto: `Cartas · ronda ${S.ronda || 0}`, detalle: totalListos ? `${listos} de ${totalListos} ya están listos` : `${dados} de ${total} regalos repartidos` };
  }
  if (f === "acciones") {
    return { tono: "vivo", texto: `Acciones en vivo · ronda ${S.ronda || 0}`, detalle: S.terminarPendiente ? "Última ronda" : `${dados} de ${total} regalos repartidos` };
  }
  if (f === "espera") return { tono: "espera", texto: "Entre rondas", detalle: S.terminarPendiente ? "Última ronda: se reparte al momento" : "La siguiente puja está por comenzar" };
  return { tono: "espera", texto: f, detalle: "" };
}

function siguiente() {
  const fase = E && E.fase ? E.fase : "lobby";

  if (fase === "lobby") {
    return { pagina: "admin.html", boton: "Abrir el panel", por: "Falta anotar invitados y empezar la partida." };
  }
  if (fase === "jugando" || fase === "pausa") {
    return { pagina: "mando.html", boton: "Abrir el mando del juego", por: "La partida está corriendo; desde aquí la llevas." };
  }
  if (!S || !S.fase || !sbVigente(S, E)) {
    return { pagina: "subasta.html", boton: "Abrir la subasta", por: "El juego terminó; la subasta se arma sola al abrirla." };
  }
  if (S.fase === "final") {
    return { pagina: "subasta.html", boton: "Ver el reparto final", por: "La subasta ya terminó; revisa quién se llevó qué." };
  }
  if (S.fase === "lobby") {
    return { pagina: "mando-subasta.html", boton: "Comenzar la subasta", por: "La subasta está lista para la primera puja." };
  }
  return { pagina: "mando-subasta.html", boton: "Abrir el mando de la subasta", por: "La subasta está en curso." };
}

/* ---------- tarjetas ---------- */

function grupos() {
  return [
    {
      nombre: "Invitados",
      items: [
        { titulo: "Carta del invitado", etiqueta: "Celular", simbolo: "✉", pagina: "index.html", qr: true,
          texto: "Cada quien elige su nombre una vez y juega la misión desde su teléfono." },
        { titulo: "Puja", etiqueta: "Celular", simbolo: "🔨", pagina: "puja.html", qr: true, qrPagina: "invertir.html",
          texto: "Cada invitado cambia sus puntos a SnowCoins y después puja por los lotes, decide su catafixia y usa sus cartas." }
      ]
    },
    {
      nombre: "Organizador",
      items: [
        { titulo: "Panel", etiqueta: "Computadora", simbolo: "🗂", pagina: "admin.html",
          texto: "Anota invitados, revisa el contenido y lleva los puntos y el guion." },
        { titulo: "Mando del juego", etiqueta: "Celular", simbolo: "▶", pagina: "mando.html",
          texto: "Pausar, avanzar, sumar minutos y mandar castigos desde el teléfono." },
        { titulo: "Consola de la subasta", etiqueta: "Computadora", simbolo: "⚖", pagina: "subasta.html",
          texto: "Revisa las carteras, los lotes, las cartas y los controles de emergencia." },
        { titulo: "Mando de la subasta", etiqueta: "Celular", simbolo: "🕹", pagina: "mando-subasta.html",
          texto: "Empezar la primera puja, enviar cartas y terminar desde el teléfono, con botones grandes." }
      ]
    },
    {
      nombre: "Pantallas",
      items: [
        { titulo: "Tele del juego", etiqueta: "Sala", simbolo: "📺", pagina: "tele.html",
          texto: "La sala durante la misión: rondas, votaciones y tabla de puntos." },
        { titulo: "Tele de la subasta", etiqueta: "Sala", simbolo: "📺", pagina: "subasta.html", extra: { tv: "1" },
          texto: "La sala durante la subasta: lote, ganador, regalo abierto, cartas, cuentas atrás y reparto final." }
      ]
    }
  ];
}

function tarjeta(item) {
  const url = enlace(item.pagina, item.extra);
  const urlQR = item.qrPagina ? enlace(item.qrPagina) : url;
  const svg = item.qr ? qrSvg(urlQR) : "";
  return `
    <article class="menu-card">
      <div class="menu-card-head">
        <span class="menu-symbol" aria-hidden="true">${item.simbolo}</span>
        <div>
          <h3>${esc(item.titulo)}</h3>
          <span class="menu-tag">${esc(item.etiqueta)}</span>
        </div>
      </div>
      <p>${esc(item.texto)}</p>
      <div class="menu-card-foot">
        <a class="btn gold" href="${url}" target="_blank" rel="noopener">Abrir</a>
        ${svg ? `
          <details class="menu-qr">
            <summary>Ver QR</summary>
            <div class="qr">${svg}</div>
            <div class="qrurl">${esc(urlQR)}</div>
          </details>` : ""}
      </div>
    </article>`;
}

/* ---------- pintura ---------- */

function pildora(nombre, dato) {
  return `
    <span class="menu-pill ${dato.tono}">
      <i aria-hidden="true"></i>
      <span><b>${esc(nombre)}:</b> ${esc(dato.texto)}</span>
      ${dato.detalle ? `<small>${esc(dato.detalle)}</small>` : ""}
    </span>`;
}

function vista() {
  const juego = estadoJuego();
  const subasta = estadoSubasta();
  const sig = siguiente();
  const lista = listaGente();
  const con = conectados();
  const invitados = {
    tono: con ? "vivo" : "espera",
    texto: `${lista.length} anotados`,
    detalle: `${con} conectados`
  };

  return `
    <section class="menu-ahora">
      <span class="menu-kicker">Ahora mismo</span>
      <h1>La noche, en orden</h1>
      <div class="menu-pills">
        ${pildora("Juego", juego)}
        ${pildora("Subasta", subasta)}
        ${pildora("Invitados", invitados)}
      </div>
      <a class="menu-next" href="${enlace(sig.pagina)}" target="_blank" rel="noopener">
        <span class="menu-next-kicker">Ir a lo que sigue</span>
        <b>${esc(sig.boton)}</b>
        <small>${esc(sig.por)}</small>
        <i aria-hidden="true">→</i>
      </a>
    </section>

    ${grupos().map((g, i) => `
      <section class="menu-grupo">
        <h2>${esc(g.nombre)}</h2>
        <div class="menu-grid">
          ${g.items.map(tarjeta).join("")}
        </div>
      </section>${i === 1 ? bloqueNuevaPartida() : ""}`).join("")}`;
}

/* ---------- empezar de nuevo ---------- */

function bloqueNuevaPartida() {
  const terminada = E && E.fase === "final" && S && S.fase === "final" && sbVigente(S, E);
  if (!terminada) return "";
  return `
    <section class="menu-grupo">
      <h2>Empezar de nuevo</h2>
      <div class="menu-reinicio">
        <div>
          <h3>La noche ya terminó</h3>
          <p>Deja todo listo para jugar otra vez desde la misión secreta: se borran los puntos, las misiones, los votos y la subasta; tus invitados siguen anotados. Después abre el panel y pulsa «Empezar la partida».</p>
        </div>
        <button class="btn gold" id="nuevaPartida" type="button">Nueva partida (borra puntos)</button>
      </div>
    </section>`;
}

async function nuevaPartida() {
  if (!confirm("¿Empezar una nueva partida desde cero? Se borran los puntos, las misiones, los votos y la subasta. Los invitados se conservan.")) return;
  await nuevaPartidaDeCero(store, E, GENTE, MISIONES, VOTOS, EVENTOS);
  aviso("Listo. Abre el panel y pulsa «Empezar la partida».");
}

function enlazar() {
  const btn = document.getElementById("nuevaPartida");
  if (btn) btn.addEventListener("click", nuevaPartida);
}

function pintar() {
  if (!store) return;
  const html = vista();
  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
  }
}

/* ---------- arranque ---------- */

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({}, store && store.detalle);
    return;
  }

  store.estado((est) => { E = est; datosListos.estado = true; mirarSubasta(); expirarMisiones(store, E, MISIONES).catch(() => {}); pintar(); });
  store.gente((todos) => { GENTE = todos || {}; datosListos.gente = true; mirarSubasta(); pintar(); });
  store.votos((todos) => { VOTOS = todos || {}; datosListos.votos = true; mirarSubasta(); pintar(); });
  store.misiones((todas) => { MISIONES = todas || {}; expirarMisiones(store, E, MISIONES).catch(() => {}); });
  store.eventos((todos) => { EVENTOS = todos || {}; });
  store.subasta((sub) => { S = sub; pintar(); });

  setTimeout(pintar, 1500);
  setInterval(() => {
    if (!store) return;
    if (S) sbAutoSiToca(store, S).catch(() => {});
  }, 500);
}

function mirarSubasta() {
  if (!datosListos.estado || !datosListos.gente || !datosListos.votos) return;
  sbAsegurar(store, E, GENTE, VOTOS).catch(() => {});
}

iniciar();
