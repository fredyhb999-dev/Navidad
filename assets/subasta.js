/* ============================================================
   Subasta · consola del organizador y pantalla de la sala
   ============================================================ */

let store = null;
let E = null;
let GENTE = {};
let VOTOS = {};
let S = null;
let LLEG = null;
let ultimoHtml = "";
let cartaSel = null;
let objSel = null;
let obj2Sel = null;
const datosListos = { estado: false, gente: false, votos: false };

let tvAudio = null;
let tvAudioActivo = false;
let tvAvisoCarta = null;
let tvColaAvisos = [];
let tvAnunciando = false;
let tvEventosInicio = null;
let tvEventosRonda = null;
let tvEventosVistos = -1;

const esTV = new URLSearchParams(location.search).get("tv") === "1";
if (esTV) document.body.classList.add("modo-tv");
const app = () => document.getElementById("app");

/* ---------- aviso de cartas en la tele ---------- */

function audioTele() {
  if (tvAudio) return tvAudio;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { tvAudio = new AC(); } catch (e) { tvAudio = null; }
  return tvAudio;
}

function activarAudioTele() {
  const ctx = audioTele();
  if (!ctx) { tvAudioActivo = false; return Promise.resolve(false); }
  if (ctx.state === "running") { tvAudioActivo = true; return Promise.resolve(true); }
  return ctx.resume().then(() => {
    tvAudioActivo = ctx.state === "running";
    return tvAudioActivo;
  }).catch(() => { tvAudioActivo = false; return false; });
}

function tocarTimbreCartaTele() {
  const ctx = audioTele();
  if (!ctx || ctx.state !== "running") return;
  const t0 = ctx.currentTime;
  [784, 988, 1319].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const t = t0 + i * 0.13;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.42);
  });
}

function hablarTele(texto, alTerminar) {
  let terminado = false;
  let respaldo = null;
  const terminar = () => {
    if (terminado) return;
    terminado = true;
    clearTimeout(respaldo);
    if (typeof alTerminar === "function") alTerminar();
  };
  try {
    const Voz = window.SpeechSynthesisUtterance;
    if (!("speechSynthesis" in window) || typeof Voz === "undefined") {
      respaldo = setTimeout(terminar, 800);
      return;
    }
    const u = new Voz(texto);
    u.lang = "es-MX";
    u.rate = 1;
    u.volume = 1;
    u.onend = terminar;
    u.onerror = terminar;
    respaldo = setTimeout(terminar, Math.max(6000, texto.length * 140 + 1500));
    window.speechSynthesis.speak(u);
  } catch (e) {
    respaldo = setTimeout(terminar, 800);
  }
}

function siguienteAvisoCartaTele() {
  if (!tvColaAvisos.length) {
    tvAnunciando = false;
    tvAvisoCarta = null;
    return;
  }
  tvAnunciando = true;
  const aviso = tvColaAvisos.shift();
  tvAvisoCarta = { texto: aviso, hasta: Date.now() + 30000 };
  const ctx = audioTele();
  const largarVoz = () => {
    hablarTele(aviso, () => {
      setTimeout(() => {
        if (!tvAnunciando) return;
        siguienteAvisoCartaTele();
        pintar();
      }, 300);
    });
  };
  if (ctx && ctx.state === "running") {
    tocarTimbreCartaTele();
    setTimeout(largarVoz, 380);
  } else {
    if (ctx) {
      ctx.resume().then(() => {
        tvAudioActivo = ctx.state === "running";
        if (tvAudioActivo) {
          tocarTimbreCartaTele();
          pintar();
        }
      }).catch(() => {});
    }
    setTimeout(largarVoz, 0);
  }
  pintar();
}

function anunciarCartaTele(nuevos) {
  if (!nuevos || !nuevos.length) return;
  nuevos.forEach(ev => {
    tvColaAvisos.push(`${nombreCarta(ev.clave)}: ${fraseEvento(ev)}`);
  });
  if (!tvAnunciando) siguienteAvisoCartaTele();
}

function revisarEventosCartasTele(sub) {
  if (!esTV) return;
  if (!sub || !sub.fase) {
    tvEventosInicio = null;
    tvEventosRonda = null;
    tvEventosVistos = -1;
    return;
  }
  const eventos = Array.isArray(sub.eventos) ? sub.eventos : [];
  const inicio = sub.inicio || 0;
  const ronda = sub.ronda || 0;
  if (tvEventosInicio !== inicio || tvEventosRonda !== ronda) {
    tvEventosInicio = inicio;
    tvEventosRonda = ronda;
    tvEventosVistos = eventos.length;
    return;
  }
  if (tvEventosVistos < 0) {
    tvEventosVistos = eventos.length;
    return;
  }
  if (eventos.length > tvEventosVistos) {
    const nuevos = eventos.slice(tvEventosVistos);
    tvEventosVistos = eventos.length;
    anunciarCartaTele(nuevos);
  } else if (eventos.length < tvEventosVistos) {
    tvEventosVistos = eventos.length;
  }
}

const FASES = {
  lobby: "En espera", puja: "Pujando", revelada: "Ganador",
  abierta: "Regalo abierto", cartas: "Cartas", acciones: "Acciones en vivo",
  espera: "Entre rondas", final: "Fin"
};

function urlBase() {
  const limpio = location.href.split(/[?#]/)[0];
  return limpio.replace(/[^/]*$/, "");
}
function urlCambio() { return urlBase() + "invertir.html" + (modoDemo() ? "?demo=1" : ""); }
function urlTV() { return urlBase() + "subasta.html?tv=1" + (modoDemo() ? "&demo=1" : ""); }
function urlMandoSub() { return urlBase() + "mando-subasta.html" + (modoDemo() ? "?demo=1" : ""); }

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  store.estado((est) => {
    E = est;
    datosListos.estado = true;
    if (!esTV) mirarSubasta();
    pintar();
  });
  if (!esTV) {
    store.gente((todos) => { GENTE = todos || {}; datosListos.gente = true; mirarSubasta(); pintar(); });
    store.votos((todos) => { VOTOS = todos || {}; datosListos.votos = true; mirarSubasta(); pintar(); });
  }
  store.subasta((sub) => { S = sub; if (esTV) revisarEventosCartasTele(sub); pintar(); });
  store.llegadas((l) => { LLEG = l || null; pintar(); });

  app().addEventListener("focusout", () => setTimeout(pintar, 0));
  setTimeout(pintar, 1800);
  setInterval(() => {
    if (!store) return;
    if (S) sbAutoSiToca(store, S).catch(() => {});
    sbRevisarInicio(store, E, S, LLEG).catch(() => {});
    pintar();
  }, 500);
}

function pintar(forzar) {
  if (!store) return;
  if (!forzar && !esTV && document.activeElement &&
      /SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
      app().contains(document.activeElement)) return;

  if (cartaSel && (!S || !S.cartas || !S.cartas[cartaSel] || S.cartas[cartaSel].usada)) {
    cartaSel = null;
    objSel = null;
    obj2Sel = null;
  }

  if (esTV) document.body.classList.toggle("sub-espera", !S || !S.fase || !sbVigente(S, E));

  let html = esTV ? vistaTV() : consola();
  if (esTV) {
    const aviso = (tvAvisoCarta && Date.now() < tvAvisoCarta.hasta)
      ? `<div class="tv-aviso-carta" role="status">⚡ ${esc(tvAvisoCarta.texto)}</div>` : "";
    const boton = tvAudioActivo ? "" : `<button class="tv-activar-sonido" id="tvActivarSonido" type="button">🔊 Activar sonido</button>`;
    html = aviso + boton + html;
  }

  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
    if (esTV) {
      const lista = app().querySelector(".sub-lista");
      if (lista) lista.scrollTop = lista.scrollHeight;
    }
  }
}

/* ============================ CONSOLA ============================ */

function consola() {
  if (!S || !S.fase || !sbVigente(S, E)) return panelEsperaSubasta();

  return `
    ${cabeceraS()}
    <div class="grid">
      ${panelEstado()}
      ${panelControl()}
      ${panelEmergencia()}
      ${panelCartera()}
      ${panelCartas()}
      ${panelLotes()}
      ${panelAccesos()}
      ${panelMandoSub()}
    </div>`;
}

function panelEsperaSubasta() {
  const listo = E && Array.isArray(E.gente) && E.gente.length;
  const final = E && E.fase === "final";
  return `
    <section class="panel wide">
      <h2>La subasta se arma sola <span>Paso 1</span></h2>
      <p class="lead">${final
        ? "Estamos convirtiendo los puntos en SnowCoins y repartiendo las carteras, las cajas y las cartas."
        : "Cuando termines la partida, aquí aparecen las carteras, los lotes y las cajas."}</p>
      ${listo
        ? `<p class="micro">${E.gente.length} invitados · una caja de catafixia por invitado · los lotes de subasta se fabrican solos.</p>`
        : `<div class="warnbox">Todavía no hay invitados en la partida.</div>`}
      ${panelAccesosMini()}
    </section>`;
}

function cabeceraS() {
  const fase = FASES[S.fase] || S.fase;
  const ultima = S.terminarPendiente && S.fase !== "final";
  return `
    <div class="admin-head">
      <div>
        <h1>Subasta de la noche</h1>
        <p>${fase} · ronda ${S.ronda || 0} · ${sbNombres(S).length} jugadores · SnowCoin a ${SUB.tasa}</p>
      </div>
      <div class="admin-clock">
        <b class="voto">${S.fase === "puja" ? "Pujas abiertas" : fase}</b>
        ${ultima ? `<span>Última ronda</span>` : ""}
      </div>
    </div>`;
}

function nombreCarta(clave) {
  return (SUB.cartas[clave] || {}).nombre || clave;
}

function fraseEvento(ev) {
  if (!ev) return "";
  if (ev.frase) return ev.frase;
  if (ev.sinEfecto) return "No se pudo aplicar.";
  return `${ev.dueno || ""}${ev.objetivo ? ` → ${ev.objetivo}` : ""}${ev.detalle ? ` · ${ev.detalle}` : ""}`;
}

function eventosConsola() {
  const eventos = S.eventos || [];
  if (!eventos.length) return `<p class="micro">Todavía no se ejecutó ninguna carta en esta ronda.</p>`;
  return `<ul class="eventos-consola">
    ${eventos.map(ev => `<li class="${ev.sinEfecto ? "sin-efecto" : ""}"><b>${esc(nombreCarta(ev.clave))}</b> ${esc(fraseEvento(ev))}</li>`).join("")}
  </ul>`;
}

function panelEstado() {
  const lote = S.loteActual ? S.lotes[S.loteActual] : null;
  const f = S.fase;
  let extra = "";

  if (f === "lobby") {
    const total = sbNombres(S).length;
    const faltan = sbFaltanLlegar(LLEG, S);
    const llegaron = total - faltan.length;
    extra = `<p class="lead">En la puja: <b>${llegaron}</b> de ${total} ya están.</p>`;
    if (faltan.length) {
      extra += `<p class="micro">Faltan por llegar: ${faltan.map(esc).join(", ")}. «Comenzar la primera puja» se activa cuando lleguen todos; en los controles de emergencia está «Empezar sin los que faltan».</p>`;
    } else {
      const hasta = sbInicioHasta(LLEG, S);
      extra += `<p class="micro">${hasta
        ? "Ya están todos: la primera puja empieza sola al terminar la espera. La cuenta atrás se ve en la tele."
        : "Ya están todos: la primera puja está por comenzar."}</p>`;
    }
  } else if (f === "puja") {
    const total = sbHabilitados(S).length;
    extra = `<p class="lead">Pujas enviadas: <b>${sbEnviados(S)}</b> de ${total} habilitados. Puja mínima ${SUB.minimo} SC.</p>
      <p class="micro">La puja se cierra sola cuando envían todos los habilitados: quienes tienen al menos ${SUB.minimo} SC y no traen Pereza en la ronda.</p>`;
  } else if (f === "revelada" && S.ganador) {
    extra = `<p class="lead"><b>${esc(S.ganador.nombre)}</b> ganó el lote por <b>${S.ganador.monto} SC</b>. Ahora decide su catafixia en su celular: cambiarlo por una caja o quedarse con él.</p>`;
  } else if (f === "abierta" && lote) {
    extra = `<p class="lead">Se abrió: <b>${esc(lote.contenido)}</b>.</p>`;
    if (sbPausaCatafixiaActiva(S)) {
      extra += `<p class="micro">Pausa de catafixia en curso: la cuenta atrás se ve en la tele. Cuando termine, el ganador podrá pulsar «Listo para continuar».</p>`;
    } else {
      extra += `<p class="micro">El ganador puede pulsar «Listo para continuar» cuando quiera; al hacerlo empieza el momento de las cartas.</p>`;
    }
  } else if (f === "cartas") {
    const faltan = sbListosFaltan(S);
    const total = (S.esperandoListo || []).length;
    extra = `<p class="lead">Momento de las cartas: <b>${total - faltan.length}</b> de ${total} ya están listos.</p>`;
    if (faltan.length) extra += `<p class="micro">Faltan por pulsar «Ya estoy listo»: ${faltan.map(esc).join(", ")}.</p>`;
    extra += eventosConsola();
  } else if (f === "acciones") {
    extra = `<p class="lead">Acciones en vivo: la tele marca lo que toca hacer. Cuando se acaba el tiempo, la subasta sigue sola${S.terminarPendiente ? " y se reparte (última ronda)" : ""}.</p>`;
    extra += eventosConsola();
  } else if (f === "espera") {
    extra = `<p class="lead">La siguiente puja está por comenzar. La tele muestra la cuenta atrás y la puja empieza sola.</p>`;
  } else if (f === "final") {
    extra = `<p class="lead">Subasta terminada. Las cajas sin dueño se repartieron al azar y el reparto final está en la tele.</p>`;
  }

  if (S.desierta && S.lotes[S.desierta] && ["cartas", "acciones", "espera"].includes(f)) {
    extra = `<div class="warnbox">La puja quedó desierta: <b>${esc(S.lotes[S.desierta].nombre)}</b> volvió al final de la cola y nadie pagó.</div>${extra}`;
  }

  return `
    <section class="panel wide">
      <h2>${lote ? esc(lote.nombre) : "Subasta"} <span>${lote ? esc(lote.pista) : ""}</span></h2>
      ${extra}
      ${lote && lote.dueno ? `<p class="micro">Dueño: <b>${esc(lote.dueno)}</b>${lote.abierto ? ` · ${esc(lote.contenido)}` : " · cerrado"}</p>` : ""}
    </section>`;
}

function panelControl() {
  const f = S.fase;
  const pendiente = S.terminarPendiente && f !== "final";
  const faltanLlegar = f === "lobby" ? sbFaltanLlegar(LLEG, S) : [];
  const todosEnPuja = f !== "lobby" || !faltanLlegar.length;
  let botones = "";

  if (f === "lobby") {
    botones = `<button class="btn gold" id="btnIniciar" type="button" ${todosEnPuja ? "" : "disabled"}>Comenzar la primera puja</button>`;
  } else if (f !== "final") {
    botones = `<button class="btn danger" id="btnTerminar" type="button" ${pendiente ? "disabled" : ""}>${pendiente ? "Terminación pendiente · última ronda" : "Terminar subasta"}</button>`;
  }

  let nota = "";
  if (f === "lobby") {
    nota = todosEnPuja
      ? "Ya están todos. Puedes adelantar el inicio con «Comenzar la primera puja»; si no, la primera puja empieza sola. Las siguientes se abren solas."
      : "Se activa cuando lleguen todos. Si alguien no va a llegar, usa «Empezar sin los que faltan» en los controles de emergencia.";
  } else if (f === "final") {
    nota = "Subasta terminada: el reparto final está en la tele.";
  } else if (f === "espera") {
    nota = pendiente
      ? "Última ronda: la subasta termina al completar esta ronda."
      : "«Terminar subasta» reparte al momento, sin esperar a la siguiente puja.";
  } else {
    nota = pendiente
      ? "Última ronda: la ronda actual se juega completa (cartas y acciones en vivo) y después se reparte."
      : "«Terminar subasta» deja que la ronda actual se juegue completa (cartas y acciones en vivo) y después reparte, sin la espera de 2 minutos.";
  }

  return `<section class="panel wide">
    <h2>Control <span>${esc(FASES[f] || f)}</span></h2>
    <div class="controls" style="margin:0">${botones}</div>
    <p class="micro">${nota}</p>
  </section>`;
}

function panelEmergencia() {
  const f = S.fase;
  const botones = [];

  if (f === "lobby") botones.push(`<button class="btn" id="btnEmpezarSin" type="button">Empezar sin los que faltan</button>`);
  if (f === "puja") botones.push(`<button class="btn" id="btnCerrar" type="button">Cerrar puja</button>`);
  if (f === "revelada") botones.push(`<button class="btn" id="btnQueda" type="button">Que se quede con su regalo</button>`);
  if (f === "abierta") {
    botones.push(`<button class="btn" id="btnDarPorListo" type="button">Dar por listo</button>`);
    if (sbPausaCatafixiaActiva(S)) botones.push(`<button class="btn" id="btnSaltar" type="button">Saltar espera</button>`);
  }
  if (f === "cartas") botones.push(`<button class="btn" id="btnCerrarCartas" type="button">Cerrar el momento de las cartas</button>`);
  if (f === "acciones" || f === "espera") botones.push(`<button class="btn" id="btnSaltar" type="button">Saltar espera</button>`);
  botones.push(`<button class="btn line" id="preparar" type="button">Reiniciar subasta</button>`);

  return `<section class="panel wide emergencia">
    <h2>Controles de emergencia <span>Solo si algo se atasca</span></h2>
    <p class="lead">En el proceso normal no hacen falta: las pujas, las esperas y el momento de las cartas avanzan solos. Úsalos solo si alguien se cuelga o algo no avanza.</p>
    <div class="controls" style="margin:0">${botones.join("")}</div>
  </section>`;
}

function panelCartera() {
  const filas = sbNombres(S).map(n => {
    const regalos = sbRegalos(S, n);
    const cartas = Object.values(S.cartas || {}).filter(c => c.dueno === n && !c.usada).length;
    return `<tr><td>${esc(n)}</td><td><b>${S.cartera[n] || 0}</b> SC</td><td>${regalos.length}</td><td>${cartas}</td></tr>`;
  }).join("");

  return `
    <section class="panel">
      <h2>Carteras <span>SnowCoins</span></h2>
      <table class="tabla">
        <thead><tr><th>Invitado</th><th>Cartera</th><th>Regalos</th><th>Cartas</th></tr></thead>
        <tbody>${filas}</tbody>
      </table>
    </section>`;
}

function panelCartas() {
  const ronda = S.ronda || 0;
  const f = S.fase;
  const enFinal = f === "final";
  const puedeEjecutar = ["abierta", "cartas"].includes(f);
  const cartas = Object.values(S.cartas || {}).sort((a, b) =>
    ((a.ronda || 1) - (b.ronda || 1)) || (sbSeqCarta(a.id) - sbSeqCarta(b.id))
  );
  const ejecutables = cartas.filter(c => !c.usada && (c.ronda || 1) <= ronda);
  const sel = ejecutables.find(c => c.id === cartaSel) || null;

  const filas = cartas.map(c => {
    const d = SUB.cartas[c.clave] || { nombre: c.clave, tipo: "poder" };
    let estado;
    if (c.usada) estado = c.sinEfecto ? "usada · sin efecto" : "usada";
    else if ((c.ronda || 1) > ronda) estado = `para la ronda ${c.ronda}`;
    else estado = "disponible";
    const accion = puedeEjecutar && ejecutables.includes(c)
      ? `<button class="btn small" type="button" data-carta="${c.id}">Elegir</button>`
      : "—";
    return `<tr>
      <td>${esc(c.dueno)}</td>
      <td><b>${esc(d.nombre)}</b> <span class="pill ${d.tipo === "castigo" ? "person" : "vote"}">${esc(d.tipo)}</span></td>
      <td>${estado}</td>
      <td>${accion}</td>
    </tr>`;
  }).join("");

  const objetivos = sel ? sbObjetivos(S, sel) : [];
  const ejecutar = !puedeEjecutar
    ? `<p class="micro">«Ejecutar carta» solo está disponible en el regalo abierto y en el momento de las cartas.</p>`
    : ejecutables.length
      ? `<div class="controls" style="margin:0">
          <div class="campo" style="max-width:260px">
            <label for="cartaSel">Ejecutar una carta</label>
            <select id="cartaSel">
              <option value="">Elige…</option>
              ${ejecutables.map(c => `<option value="${c.id}" ${sel && sel.id === c.id ? "selected" : ""}>${esc(c.dueno)} · ${esc(nombreCarta(c.clave))}</option>`).join("")}
            </select>
          </div>
          <div class="campo" style="max-width:260px">
            <label for="objSel">Objetivo</label>
            <select id="objSel">
              <option value="">Automático</option>
              ${objetivos.map(o => `<option value="${esc(o.id)}" ${objSel === o.id ? "selected" : ""}>${esc(o.texto)}</option>`).join("")}
            </select>
          </div>
          ${sel && sel.clave === "lujuria" ? `
            <div class="campo" style="max-width:220px">
              <label for="obj2Sel">Segundo</label>
              <select id="obj2Sel">
                <option value="">Automático</option>
                ${objetivos.map(o => `<option value="${esc(o.id)}" ${obj2Sel === o.id ? "selected" : ""}>${esc(o.texto)}</option>`).join("")}
              </select>
            </div>` : ""}
          <button class="btn" id="btnEjecutar" type="button">Ejecutar</button>
        </div>
        <p class="micro">Si no se puede aplicar con ese objetivo (o con el automático), la carta queda marcada «Sin efecto». Solo se pueden ejecutar cartas disponibles: la ronda en curso debe ser igual o mayor que la de la carta.</p>`
      : `<p class="micro">No hay cartas disponibles para ejecutar en esta ronda.</p>`;

  const enviar = enFinal
    ? `<p class="micro">La subasta terminó: ya no se pueden enviar ni ejecutar cartas.</p>`
    : `<div class="controls" style="margin:0">
        <div class="campo" style="max-width:200px">
          <label for="nuevoDueno">Enviar carta a</label>
          <select id="nuevoDueno">${sbNombres(S).map(n => `<option>${esc(n)}</option>`).join("")}</select>
        </div>
        <div class="campo" style="max-width:220px">
          <label for="nuevaClave">Carta</label>
          <select id="nuevaClave">
            ${Object.entries(SUB.cartas).map(([k, v]) => `<option value="${k}">${esc(v.nombre)} (${esc(v.tipo)})</option>`).join("")}
          </select>
        </div>
        <button class="btn" id="btnEnviar" type="button">Enviar carta</button>
      </div>
      <p class="micro">La carta queda secreta. Las de poder se usan en el siguiente momento de cartas; los castigos se cumplen solos en ese momento. Si el momento de cartas ya está abierto, los castigos enviados se ejecutan al enviarlos y las de poder quedan para la ronda siguiente.</p>`;

  return `
    <section class="panel wide">
      <h2>Cartas secretas <span>${cartas.filter(c => !c.usada).length} activas</span></h2>
      <p class="lead">Solo tú las ves. La tele no dice nada hasta que se ejecutan.</p>
      <div class="tablewrap">
        <table class="tabla">
          <thead><tr><th>Dueño</th><th>Carta</th><th>Estado</th><th></th></tr></thead>
          <tbody>${filas || `<tr><td colspan="4">Sin cartas.</td></tr>`}</tbody>
        </table>
      </div>
      <div class="emergencia-bloque">
        <h3>Ejecutar carta <span>Emergencia</span></h3>
        ${ejecutar}
      </div>
      <div class="bloque-cartas">
        <h3>Enviar carta <span>Secreta</span></h3>
        ${enviar}
      </div>
    </section>`;
}

function panelLotes() {
  const lotes = Object.values(S.lotes);
  const deSubasta = lotes.filter(l => l.tipo === "subasta");
  const deCatafixia = lotes.filter(l => l.tipo === "catafixia");
  const enCola = (S.orden || []).map(id => S.lotes[id]).filter(Boolean).map(l => l.nombre);
  const filas = lotes.map(l => {
    const enEspera = (S.orden || []).includes(l.id);
    let contenido = l.abierto ? l.contenido : "cerrado";
    if (!l.abierto && !l.dueno && enEspera) contenido = "en cola";
    return `
      <tr>
        <td>${esc(l.nombre)}</td>
        <td>${l.tipo === "catafixia" ? "catafixia" : "subasta"}</td>
        <td>${l.dueno ? esc(l.dueno) : "—"}</td>
        <td>${esc(contenido)}</td>
      </tr>`;
  }).join("");

  return `
    <section class="panel wide">
      <h2>Los ${lotes.length} regalos <span>${deSubasta.length} de subasta · ${deCatafixia.length} de catafixia</span></h2>
      <p class="lead">La app solo lleva el número de lote. El contenido real lo tienes tú, en tu lista; aquí solo se ve la frase de «podría ser».</p>
      <p class="micro">En cola para la próxima puja: <b>${esc(enCola.join(", ") || "—")}</b>.</p>
      <div class="tablewrap" style="margin-top:8px">
        <table class="tabla">
          <thead><tr><th>Lote</th><th>Tipo</th><th>Dueño</th><th>Contenido</th></tr></thead>
          <tbody>${filas}</tbody>
        </table>
      </div>
    </section>`;
}

function panelAccesos() {
  const url = urlCambio();
  const svg = qrSvg(url);
  return `
    <section class="panel">
      <h2>Celulares <span>Entrada</span></h2>
      <div class="qrwrap">
        ${svg ? `<div class="qr" style="width:110px;height:110px">${svg}</div>` : ""}
        <div class="qrtext">
          <b>Escanea y empieza</b>
          Primero verás el cambio de tus puntos a SnowCoins.
          <div class="qrurl">${esc(url)}</div>
        </div>
      </div>
    </section>
    <section class="panel">
      <h2>Pantalla de la sala <span>Subasta</span></h2>
      <p class="lead">Ábrela en la computadora conectada a la tele.</p>
      <a class="btn gold" href="${urlTV()}" target="_blank" rel="noopener">Abrir pantalla</a>
      <div class="qrurl" style="margin-top:10px">${esc(urlTV())}</div>
    </section>`;
}

function panelMandoSub() {
  const url = urlMandoSub();
  const svg = qrSvg(url);
  return `
    <section class="panel">
      <h2>Mando de la subasta <span>Celular</span></h2>
      <p class="lead">Lleva la subasta desde tu teléfono: empezar la primera puja, enviar cartas y terminar; los controles de emergencia quedan aparte.</p>
      <a class="btn gold" href="${url}" target="_blank" rel="noopener">Abrir mando</a>
      <div class="qrwrap" style="margin-top:10px">
        ${svg ? `<div class="qr" style="width:104px;height:104px">${svg}</div>` : ""}
        <div class="qrtext">
          <b>Escanéalo y abre el mando</b>
          <div class="qrurl">${esc(url)}</div>
        </div>
      </div>
    </section>`;
}

function panelAccesosMini() {
  return `<p class="micro" style="margin-top:12px">Celulares: ${esc(urlCambio())} · Tele: ${esc(urlTV())}</p>`;
}

/* ============================ TELE ============================ */

function listaEventosTV() {
  const eventos = S.eventos || [];
  if (!eventos.length) {
    return `<p class="sub-vacio">Todavía no se ha ejecutado ninguna carta en esta ronda.</p>`;
  }
  return `<div class="sub-lista">
    ${eventos.map(ev => `
      <div class="sub-evento ${ev.sinEfecto ? "sin-efecto" : ""}">
        <b>${esc(nombreCarta(ev.clave))}</b>
        <span>${esc(fraseEvento(ev))}</span>
      </div>`).join("")}
  </div>`;
}

function vistaTV() {
  if (!S || !S.fase || !sbVigente(S, E)) {
    return `<div class="tv-marco">${cabeceraTV()}<div class="sub-tv"><div class="sub-izq"><div class="sub-kicker">Subasta</div><h1>La subasta está<br>por comenzar</h1><p class="sub-pie">Esperen la señal del organizador.</p></div></div></div>`;
  }

  const f = S.fase;
  const lote = S.loteActual ? S.lotes[S.loteActual] : null;
  let centro = "";

  if (f === "lobby") {
    const svg = qrSvg(urlCambio());
    const total = sbNombres(S).length;
    const faltan = sbFaltanLlegar(LLEG, S);
    const llegaron = total - faltan.length;
    const hasta = sbInicioHasta(LLEG, S);
    const restante = sbEsperaInicioRestante(LLEG, S);
    centro = `
      <div class="sub-kicker">Subasta de la noche</div>
      <h1>Escanéenlo y empiecen</h1>
      ${svg ? `<div class="qr-grande" style="margin:16px 0">${svg}</div>` : ""}
      <div class="sub-cuenta"><b>${llegaron}</b><span>de ${total} ya están en la puja</span></div>
      ${faltan.length
        ? `<p class="sub-nota">Faltan por llegar: ${faltan.map(esc).join(", ")}.</p>`
        : restante > 0
          ? `<div class="sub-reloj">${fmtReloj(restante)}</div>
             <p class="sub-nota">La primera puja empieza sola cuando termine la cuenta atrás.</p>`
          : `<p class="sub-nota">${hasta
              ? "La primera puja está por comenzar."
              : "Ya están todos: la primera puja está por comenzar."}</p>`}`;
  } else if (f === "puja" && lote) {
    const total = sbHabilitados(S).length;
    centro = `
      <div class="sub-kicker">Ronda ${S.ronda} · puja</div>
      <h1>${esc(lote.nombre)}</h1>
      <p class="sub-pie">${esc(lote.pista)}</p>
      <div class="sub-cuenta"><b>${sbEnviados(S)}</b><span>de ${total} ya enviaron</span></div>`;
  } else if (f === "revelada" && S.ganador) {
    centro = `
      <div class="sub-kicker">Ganador</div>
      <h1>${esc(S.ganador.nombre)}</h1>
      <p class="sub-pie">Se lo llevó por <b>${S.ganador.monto} SC</b>.</p>
      <p class="sub-nota">Catafixia en su celular…</p>`;
  } else if (f === "abierta" && lote) {
    const pausa = sbPausaCatafixiaRestante(S);
    const cambio = S.catafixia && S.catafixia.eleccion === "cambio";
    centro = `
      <div class="sub-kicker">${cambio ? "Regalo abierto · catafixia" : "Regalo abierto"}</div>
      <h1>${esc(lote.dueno || "")}</h1>
      <p class="sub-pie">Le tocó:</p>
      <div class="sub-regalo">${esc(lote.contenido)}</div>
      ${pausa > 0
        ? `<div class="sub-reloj">${fmtReloj(pausa)}</div>
           <p class="sub-nota">Pausa de catafixia. Cuando llegue a cero, ${esc(lote.dueno || "el ganador")} podrá pulsar «Listo para continuar».</p>`
        : `<p class="sub-nota">Esperando a que ${esc(lote.dueno || "el ganador")} pulse «Listo para continuar»…</p>`}`;
  } else if (f === "cartas") {
    const total = (S.esperandoListo || []).length;
    const listos = (S.listos || []).length;
    centro = `
      <div class="sub-kicker">Ronda ${S.ronda} · momento de las cartas</div>
      <h1>Momento de las cartas</h1>
      ${listaEventosTV()}
      ${total ? `<div class="sub-cuenta"><b>${listos}</b><span>de ${total} ya están listos</span></div>` : ""}
      <p class="sub-nota">El momento termina cuando todos los que tienen cartas pulsan «Ya estoy listo».</p>`;
  } else if (f === "acciones") {
    const restante = Math.max(0, (S.accionesHasta || 0) - Date.now());
    centro = `
      <div class="sub-kicker">Ronda ${S.ronda} · acciones en vivo</div>
      <h1>Acciones en vivo</h1>
      <div class="sub-reloj">${fmtReloj(restante)}</div>
      ${(S.eventos || []).length ? listaEventosTV() : ""}
      <p class="sub-nota">${S.terminarPendiente ? "Última ronda: al terminar el tiempo se reparte la subasta." : "Cuando se acabe el tiempo, empieza la espera de la siguiente puja."}</p>`;
  } else if (f === "espera") {
    const restante = Math.max(0, (S.esperaHasta || 0) - Date.now());
    centro = `
      <div class="sub-kicker">Entre rondas</div>
      <h1>La siguiente puja está por comenzar</h1>
      <div class="sub-reloj">${fmtReloj(restante)}</div>
      <p class="sub-nota">Preparen sus pujas.</p>`;
  } else if (f === "final") {
    centro = `
      <div class="sub-kicker">Fin de la subasta</div>
      <h1>Así quedó el reparto</h1>`;
  }

  const carteras = sbNombres(S).map(n => {
    const regalos = sbRegalos(S, n);
    return `<li>
      <span class="n">${esc(n)}</span>
      <span class="sc">${S.cartera[n] || 0} SC</span>
      <span class="rg">${regalos.length}</span>
    </li>`;
  }).join("");

  return `
    <div class="tv-marco">
      ${cabeceraTV()}
      <div class="sub-tv">
        <div class="sub-izq">${centro}</div>
        <aside class="sub-der">
          <div class="sub-panel">
            <h2>Carteras <span>REGALOS</span></h2>
            <ul>${carteras}</ul>
          </div>
          ${S.fase === "final" ? `<div class="sub-panel sub-final">
            ${sbNombres(S).map(n => `<div><b>${esc(n)}</b>${sbRegalos(S, n).map(l => `<span>${esc(l.nombre)}: ${esc(l.contenido)}</span>`).join("")}</div>`).join("")}
          </div>` : ""}
        </aside>
      </div>
    </div>`;
}

function cabeceraTV() {
  const ultima = S && S.fase && S.fase !== "final" && S.terminarPendiente;
  return `
    <div class="tv-top">
      <div class="marca">
        <span class="brand-mark" aria-hidden="true">★</span>
        <div>
          <b>Misión Secreta</b>
          <small>Nochebuena · subasta</small>
        </div>
      </div>
      <div class="tv-pills">
        ${ultima ? `<span class="sub-ultima">Última ronda</span>` : ""}
        <div class="pill search">Subasta</div>
      </div>
    </div>`;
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

/* ============================ ACCIONES ============================ */

function reiniciarSeleccion() {
  cartaSel = null;
  objSel = null;
  obj2Sel = null;
}

async function preparar() {
  if (!E || !E.gente || !E.gente.length) { aviso("Faltan invitados."); return; }
  if (!datosListos.estado || !datosListos.gente || !datosListos.votos) {
    aviso("Espera un momento: faltan datos por cargar.");
    return;
  }
  if (S && S.fase) {
    const texto = S.fase === "lobby"
      ? "¿Reiniciar la subasta? Se vuelven a repartir las carteras, las cajas y las cartas."
      : "Ya empezó la subasta. Se borrarán las pujas, las cartas y el reparto. ¿Reiniciarla desde cero?";
    if (!confirm(texto)) return;
  }
  reiniciarSeleccion();
  await conAccion(() => sbTx(store, () => sbEstadoInicial(E, GENTE, VOTOS)), "Subasta reiniciada.");
}

function mirarSubasta() {
  if (!datosListos.estado || !datosListos.gente || !datosListos.votos) return;
  sbAsegurar(store, E, GENTE, VOTOS).catch(() => {});
}

async function conAccion(fn, ok) {
  const res = await fn();
  if (!res) { aviso("No se pudo: revisa el estado."); return; }
  if (ok) aviso(ok);
}

function confirmarTerminar() {
  if (!S || S.terminarPendiente || S.fase === "lobby" || S.fase === "final") return;
  const texto = S.fase === "espera"
    ? "¿Terminar la subasta ahora? Se repartirán al momento las cajas que quedan."
    : "¿Terminar la subasta al completar esta ronda? La ronda actual se juega completa (con cartas y los 5 minutos de acciones en vivo) y después se reparte.";
  if (!confirm(texto)) return;
  const ok = S.fase === "espera"
    ? "Subasta terminada: reparto hecho."
    : "Última ronda marcada: la subasta termina al completar esta ronda.";
  conAccion(() => sbTerminar(store), ok);
}

function enlazar() {
  const btnSonido = document.getElementById("tvActivarSonido");
  if (btnSonido) btnSonido.addEventListener("click", () => {
    activarAudioTele().then((ok) => {
      if (ok) tocarTimbreCartaTele();
      pintar();
    });
  });

  const prepararBtn = document.getElementById("preparar");
  if (prepararBtn) prepararBtn.addEventListener("click", preparar);

  const iniciarBtn = document.getElementById("btnIniciar");
  if (iniciarBtn) iniciarBtn.addEventListener("click", () => conAccion(() => sbIniciarRonda(store), "Primera puja abierta."));

  const empezarSin = document.getElementById("btnEmpezarSin");
  if (empezarSin) empezarSin.addEventListener("click", () => {
    if (!confirm("¿Empezar la primera puja sin los que faltan?")) return;
    conAccion(() => sbIniciarRonda(store), "Primera puja abierta.");
  });

  const cerrar = document.getElementById("btnCerrar");
  if (cerrar) cerrar.addEventListener("click", () => conAccion(() => sbCerrar(store), "Puja cerrada con lo enviado."));

  const queda = document.getElementById("btnQueda");
  if (queda) queda.addEventListener("click", () => {
    if (!S.ganador) return;
    conAccion(() => sbCatafixia(store, S.ganador.nombre, null), "Se queda con su regalo.");
  });

  const darPorListo = document.getElementById("btnDarPorListo");
  if (darPorListo) darPorListo.addEventListener("click", () => conAccion(() => sbDarPorListo(store), "Listo: empieza el momento de las cartas."));

  const cerrarCartas = document.getElementById("btnCerrarCartas");
  if (cerrarCartas) cerrarCartas.addEventListener("click", () => conAccion(() => sbCerrarCartas(store), "Momento de las cartas cerrado."));

  const saltar = document.getElementById("btnSaltar");
  if (saltar) saltar.addEventListener("click", () => conAccion(() => sbSaltarEspera(store), "Espera saltada."));

  const terminar = document.getElementById("btnTerminar");
  if (terminar) terminar.addEventListener("click", confirmarTerminar);

  const cartaSelEl = document.getElementById("cartaSel");
  if (cartaSelEl) cartaSelEl.addEventListener("change", () => {
    cartaSel = cartaSelEl.value || null;
    objSel = null;
    obj2Sel = null;
    pintar(true);
  });

  $$("[data-carta]").forEach(b => b.addEventListener("click", () => {
    cartaSel = b.dataset.carta;
    objSel = null;
    obj2Sel = null;
    pintar(true);
  }));

  const objSelEl = document.getElementById("objSel");
  if (objSelEl) objSelEl.addEventListener("change", () => { objSel = objSelEl.value || null; });

  const obj2SelEl = document.getElementById("obj2Sel");
  if (obj2SelEl) obj2SelEl.addEventListener("change", () => { obj2Sel = obj2SelEl.value || null; });

  const ejecutar = document.getElementById("btnEjecutar");
  if (ejecutar) ejecutar.addEventListener("click", () => {
    const sel = cartaSel ? S.cartas[cartaSel] : null;
    if (!sel || sel.usada || (sel.ronda || 1) > (S.ronda || 0)) {
      aviso("Elige una carta disponible.");
      return;
    }
    const texto = "¿Ejecutar esta carta ahora? Si no se puede aplicar, quedará marcada «Sin efecto».";
    if (!confirm(texto)) return;
    let objetivo = objSel || null;
    if (sel.clave === "lujuria") objetivo = (objSel && obj2Sel) ? [objSel, obj2Sel] : null;
    const id = sel.id;
    reiniciarSeleccion();
    pintar(true);
    conAccion(() => sbEjecutarCarta(store, id, objetivo), "Carta ejecutada.");
  });

  const btnEnviar = document.getElementById("btnEnviar");
  if (btnEnviar) btnEnviar.addEventListener("click", () => {
    const quien = (document.getElementById("nuevoDueno") || {}).value;
    const clave = (document.getElementById("nuevaClave") || {}).value;
    if (!quien || !clave) return;
    conAccion(() => sbEnviarCarta(store, quien, clave), "Carta enviada en secreto.");
  });
}

iniciar();
