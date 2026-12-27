/* ============================================================
   Mando de la subasta · botones grandes para el organizador
   ============================================================ */

let store = null;
let S = null;
let E = null;
let LLEG = null;
let GENTE = {};
let MISIONES = {};
let VOTOS = {};
let EVENTOS = {};
let ultimoHtml = "";
let cartaSel = null;
let objSel = null;
let obj2Sel = null;
const datosListos = { estado: false, gente: false, votos: false };

const app = () => document.getElementById("app");

const ETIQUETA_FASE = {
  lobby: "En espera", puja: "Pujando", revelada: "Ganador",
  abierta: "Regalo abierto", cartas: "Cartas", acciones: "Acciones en vivo",
  espera: "Entre rondas", final: "Fin"
};

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  store.subasta((sub) => { S = sub; pintar(); });
  store.llegadas((l) => { LLEG = l || null; pintar(); });
  store.estado((est) => { E = est; datosListos.estado = true; mirarSubasta(); expirarMisiones(store, E, MISIONES).catch(() => {}); pintar(); });
  store.gente((todos) => { GENTE = todos || {}; datosListos.gente = true; mirarSubasta(); pintar(); });
  store.misiones((todas) => { MISIONES = todas || {}; expirarMisiones(store, E, MISIONES).catch(() => {}); });
  store.votos((todos) => { VOTOS = todos || {}; datosListos.votos = true; mirarSubasta(); pintar(); });
  store.eventos((todos) => { EVENTOS = todos || {}; });

  app().addEventListener("focusout", () => setTimeout(pintar, 0));
  setTimeout(pintar, 1500);
  setInterval(() => {
    if (!store) return;
    if (S) sbAutoSiToca(store, S).catch(() => {});
    sbRevisarInicio(store, E, S, LLEG).catch(() => {});
    pintar();
  }, 500);
}

function pintar() {
  if (!store) return;
  if (document.activeElement &&
      /SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
      app().contains(document.activeElement)) return;

  if (cartaSel && (!S || !S.cartas || !S.cartas[cartaSel] ||
      S.cartas[cartaSel].usada || (S.cartas[cartaSel].ronda || 1) > (S.ronda || 0))) {
    cartaSel = null;
    objSel = null;
    obj2Sel = null;
  }

  const html = panel();
  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
  }
}

function urlJuego() {
  const limpio = location.href.split(/[?#]/)[0];
  return limpio.replace(/[^/]*$/, "") + "puja.html" + (modoDemo() ? "?demo=1" : "");
}

function volverAlJuego() {
  return `<a class="mando-btn wide ghost" href="${urlJuego()}" style="text-decoration:none;margin-top:0;margin-bottom:12px">← Volver al juego</a>`;
}

function panel() {
  if (!S || !S.fase || !sbVigente(S, E)) return `${volverAlJuego()}${pantallaPreparar()}`;
  if (S.fase === "final") {
    return `
      ${volverAlJuego()}
      <div class="mando-vacio"><h1>Subasta terminada</h1><p>El reparto final ya está en la tele.</p></div>
      <button class="mando-btn wide" id="nuevaPartida" type="button">Nueva partida (borra puntos)</button>`;
  }
  return `${volverAlJuego()}${mando()}`;
}

function pantallaPreparar() {
  const listo = E && Array.isArray(E.gente) && E.gente.length;
  const final = E && E.fase === "final";
  return `
    <div class="mando-vacio">
      <h1>Subasta</h1>
      <p>${final && listo ? "Preparando la subasta con los puntos de la partida…" : "La subasta se arma sola cuando termina el juego."}</p>
    </div>
    ${listo ? `<p class="mando-nota">${final ? "En cuanto esté lista, aquí aparecen las pujas." : "Faltan las últimas rondas de la partida."}</p>` : `<p class="mando-nota">Faltan los invitados de la partida.</p>`}`;
}

function textoEstado() {
  const f = S.fase;
  const lote = S.loteActual ? S.lotes[S.loteActual] : null;
  if (f === "lobby") {
    const total = sbNombres(S).length;
    const faltan = sbFaltanLlegar(LLEG, S);
    if (faltan.length) return `En la puja: ${total - faltan.length} de ${total} ya están`;
    return "Ya están todos · la primera puja está por comenzar";
  }
  if (f === "puja") {
    const total = sbHabilitados(S).length;
    return `${lote ? lote.nombre : "Lote"} · ${sbEnviados(S)} de ${total} ya enviaron`;
  }
  if (f === "revelada") return `Ganó ${S.ganador ? S.ganador.nombre : ""} · ${S.ganador ? S.ganador.monto : 0} SC`;
  if (f === "abierta") {
    if (sbPausaCatafixiaActiva(S)) return "Regalo abierto · pausa de catafixia en curso (mira la tele)";
    return "Regalo abierto · esperando «Listo para continuar»";
  }
  if (f === "cartas") {
    const total = (S.esperandoListo || []).length;
    const listos = (S.listos || []).length;
    return total ? `Momento de las cartas · ${listos} de ${total} ya están listos` : "Momento de las cartas";
  }
  if (f === "acciones") return "Acciones en vivo";
  if (f === "espera") return S.terminarPendiente ? "Última ronda: reparto en camino" : "La siguiente puja está por comenzar";
  return "";
}

function mando() {
  const f = S.fase;
  const pendiente = S.terminarPendiente && f !== "final";
  const activas = Object.values(S.cartas || {}).filter(c => !c.usada);

  let botones = "";
  if (f === "lobby") {
    const faltan = sbFaltanLlegar(LLEG, S);
    const todos = !faltan.length;
    const nota = todos
      ? "Ya están todos. Puedes adelantar el inicio con «Comenzar la primera puja»; si no, la primera puja empieza sola."
      : `Faltan por llegar: ${esc(faltan.join(", "))}. El botón se activa cuando lleguen todos.`;
    botones = `<button class="mando-btn wide gold" id="btnIniciar" type="button" ${todos ? "" : "disabled"}>Comenzar la primera puja</button>
      <p class="micro">${nota}</p>`;
  } else {
    botones = `<button class="mando-btn wide danger" id="btnTerminar" type="button" ${pendiente ? "disabled" : ""}>${pendiente ? "Terminación pendiente · última ronda" : "Terminar subasta"}</button>`;
    const nota = f === "espera"
      ? (pendiente ? "La subasta termina al repartir." : "«Terminar subasta» reparte al momento, sin esperar a la siguiente puja.")
      : (pendiente ? "Última ronda: la ronda actual se juega completa y después se reparte." : "«Terminar subasta» deja que la ronda actual se juegue completa y después reparte.");
    botones += `<p class="micro">${nota}</p>`;
  }

  const wallets = sbNombres(S)
    .map(nm => `<span class="mando-saldo">${esc(nm)} <b>${S.cartera[nm] || 0}</b></span>`)
    .join("");

  return `
    ${pendiente ? `<p class="castigo-aviso"><b>Última ronda.</b> La subasta termina al completar esta ronda.</p>` : ""}
    <div class="mando-estado">
      <div class="mando-ronda">${ETIQUETA_FASE[f] || f} · ronda ${S.ronda || 0}</div>
      <div class="mando-estado-texto">${esc(textoEstado())}</div>
    </div>
    ${botones}
    ${bloqueEnviarCarta()}
    ${bloqueEmergencia()}
    ${bloqueEjecutarCarta(activas)}
    <section class="mando-seccion">
      <h2>Carteras <span>SC</span></h2>
      <div class="mando-saldos">${wallets}</div>
    </section>`;
}

function bloqueEnviarCarta() {
  return `
    <section class="mando-seccion">
      <h2>Enviar carta <span>Secreta</span></h2>
      <p class="micro">Se puede enviar en cualquier momento menos al final. Las de poder se usan en el siguiente momento de cartas; los castigos se cumplen solos en ese momento. Si el momento de cartas está abierto, los castigos enviados se ejecutan al enviarlos y las de poder quedan para la ronda siguiente.</p>
      <div class="mando-carta-detalle">
        <select id="nuevoDueno" aria-label="A quién se le asigna la carta">${sbNombres(S).map(nm => `<option>${esc(nm)}</option>`).join("")}</select>
        <select id="nuevaClave" aria-label="Carta que se asigna">
          ${Object.entries(SUB.cartas).filter(([k]) => k !== "vale").map(([k, v]) => `<option value="${k}">${esc(v.nombre)} (${esc(v.tipo)})</option>`).join("")}
        </select>
        <button class="mando-btn wide" id="btnEnviar" type="button">Enviar carta</button>
      </div>
    </section>`;
}

function bloqueEmergencia() {
  const f = S.fase;
  const botones = [];

  if (f === "lobby") botones.push(`<button class="mando-btn" id="btnEmpezarSin" type="button">Empezar sin los que faltan</button>`);
  if (f === "puja") botones.push(`<button class="mando-btn" id="btnCerrar" type="button">Cerrar puja</button>`);
  if (f === "revelada") botones.push(`<button class="mando-btn" id="btnQueda" type="button">Que se quede con su regalo</button>`);
  if (f === "abierta") {
    botones.push(`<button class="mando-btn" id="btnDarPorListo" type="button">Dar por listo</button>`);
    if (sbPausaCatafixiaActiva(S)) botones.push(`<button class="mando-btn" id="btnSaltar" type="button">Saltar espera</button>`);
  }
  if (f === "cartas") botones.push(`<button class="mando-btn" id="btnCerrarCartas" type="button">Cerrar el momento de las cartas</button>`);
  if (f === "acciones" || f === "espera") botones.push(`<button class="mando-btn" id="btnSaltar" type="button">Saltar espera</button>`);
  botones.push(`<button class="mando-btn ghost" id="btnReiniciar" type="button">Reiniciar subasta</button>`);

  return `
    <section class="mando-seccion mando-emergencia">
      <h2>Controles de emergencia <span>Solo si algo se atasca</span></h2>
      <p class="micro">En el proceso normal no hacen falta. Úsalos solo si alguien se cuelga o algo no avanza.</p>
      ${botones.join("")}
    </section>`;
}

function bloqueEjecutarCarta(activas) {
  const enMomento = ["abierta", "cartas"].includes(S.fase);
  const ronda = S.ronda || 0;
  const ejecutables = activas
    .filter(c => (c.ronda || 1) <= ronda)
    .sort((a, b) => ((a.ronda || 1) - (b.ronda || 1)) || (sbSeqCarta(a.id) - sbSeqCarta(b.id)));
  const elegida = cartaSel ? ejecutables.find(c => c.id === cartaSel) : null;
  const objetivos = elegida ? sbObjetivos(S, elegida) : [];
  const dato = elegida ? (SUB.cartas[elegida.clave] || {}) : {};

  let cuerpo = "";
  if (!ejecutables.length) {
    cuerpo = `<p class="micro">No hay cartas disponibles para ejecutar en esta ronda.</p>`;
  } else {
    cuerpo = `
      <div class="mando-par" style="grid-template-columns:1fr 1fr">
        ${ejecutables.map(c => `
          <button class="mando-btn small ${cartaSel === c.id ? "gold" : ""}" data-carta="${c.id}" type="button">
            ${esc(c.dueno)} · ${esc((SUB.cartas[c.clave] || {}).nombre || c.clave)}
          </button>`).join("")}
      </div>
      ${elegida ? `
        <div class="mando-carta-detalle">
          <p class="micro">${esc(dato.texto || "")}</p>
          ${objetivos.length
            ? `<select id="objSel">${objetivos.map(o => `<option value="${esc(o.id)}" ${objSel === o.id ? "selected" : ""}>${esc(o.texto)}</option>`).join("")}</select>`
            : `<p class="micro">No necesita objetivo.</p>`}
          ${elegida.clave === "lujuria" ? `<select id="obj2Sel">${objetivos.map(o => `<option value="${esc(o.id)}" ${obj2Sel === o.id ? "selected" : ""}>${esc(o.texto)}</option>`).join("")}</select>` : ""}
          <button class="mando-btn wide gold" id="btnEjecutar" type="button" ${enMomento ? "" : "disabled"}>
            ${enMomento ? "Ejecutar carta" : "Solo en regalo abierto o en el momento de cartas"}
          </button>
        </div>` : ""}`;
  }

  return `
    <section class="mando-seccion mando-emergencia">
      <h2>Ejecutar carta <span>Emergencia</span></h2>
      <p class="micro">Solo en el regalo abierto o en el momento de las cartas. Si la carta no se puede aplicar con ese objetivo (o con el automático), queda marcada «Sin efecto». Las cartas de rondas futuras no se muestran ni se consumen.</p>
      ${cuerpo}
    </section>`;
}

/* ---------- acciones ---------- */

async function accion(fn, ok) {
  const res = await fn();
  aviso(res ? ok : "No se pudo: revisa el estado.");
}

function mirarSubasta() {
  if (!datosListos.estado || !datosListos.gente || !datosListos.votos) return;
  sbAsegurar(store, E, GENTE, VOTOS).catch(() => {});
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
  accion(() => sbTerminar(store), ok);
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
  cartaSel = null; objSel = null; obj2Sel = null;
  await accion(() => sbTx(store, () => sbEstadoInicial(E, GENTE, VOTOS)), "Subasta reiniciada.");
}

function enlazar() {
  const iniciarBtn = document.getElementById("btnIniciar");
  if (iniciarBtn) iniciarBtn.addEventListener("click", () => accion(() => sbIniciarRonda(store), "Primera puja abierta."));

  const empezarSin = document.getElementById("btnEmpezarSin");
  if (empezarSin) empezarSin.addEventListener("click", () => {
    if (!confirm("¿Empezar la primera puja sin los que faltan?")) return;
    accion(() => sbIniciarRonda(store), "Primera puja abierta.");
  });

  const terminar = document.getElementById("btnTerminar");
  if (terminar) terminar.addEventListener("click", confirmarTerminar);

  const cerrar = document.getElementById("btnCerrar");
  if (cerrar) cerrar.addEventListener("click", () => accion(() => sbCerrar(store), "Puja cerrada con lo enviado."));

  const queda = document.getElementById("btnQueda");
  if (queda) queda.addEventListener("click", () => {
    if (!S.ganador) return;
    accion(() => sbCatafixia(store, S.ganador.nombre, null), "Se queda con su regalo.");
  });

  const darPorListo = document.getElementById("btnDarPorListo");
  if (darPorListo) darPorListo.addEventListener("click", () => accion(() => sbDarPorListo(store), "Listo: empieza el momento de las cartas."));

  const cerrarCartas = document.getElementById("btnCerrarCartas");
  if (cerrarCartas) cerrarCartas.addEventListener("click", () => accion(() => sbCerrarCartas(store), "Momento de las cartas cerrado."));

  const saltar = document.getElementById("btnSaltar");
  if (saltar) saltar.addEventListener("click", () => accion(() => sbSaltarEspera(store), "Espera saltada."));

  const reiniciar = document.getElementById("btnReiniciar");
  if (reiniciar) reiniciar.addEventListener("click", preparar);

  const enviar = document.getElementById("btnEnviar");
  if (enviar) enviar.addEventListener("click", () => {
    const quien = (document.getElementById("nuevoDueno") || {}).value;
    const clave = (document.getElementById("nuevaClave") || {}).value;
    if (!quien || !clave) return;
    accion(() => sbEnviarCarta(store, quien, clave), "Carta enviada en secreto.");
  });

  document.querySelectorAll("[data-carta]").forEach(b => b.addEventListener("click", () => {
    cartaSel = b.dataset.carta;
    objSel = null;
    obj2Sel = null;
    pintar();
  }));

  const obj = document.getElementById("objSel");
  if (obj) obj.addEventListener("change", () => { objSel = obj.value || null; });

  const obj2 = document.getElementById("obj2Sel");
  if (obj2) obj2.addEventListener("change", () => { obj2Sel = obj2.value || null; });

  const ejecutar = document.getElementById("btnEjecutar");
  if (ejecutar) ejecutar.addEventListener("click", () => {
    if (!cartaSel) { aviso("Elige una carta."); return; }
    const carta = S.cartas[cartaSel];
    if (!carta || carta.usada || (carta.ronda || 1) > (S.ronda || 0)) {
      aviso("Elige una carta disponible.");
      return;
    }
    if (!["abierta", "cartas"].includes(S.fase)) {
      aviso("Solo en el regalo abierto o en el momento de las cartas.");
      return;
    }
    const texto = "¿Ejecutar esta carta ahora? Si no se puede aplicar, quedará marcada «Sin efecto».";
    if (!confirm(texto)) return;
    const uno = document.getElementById("objSel");
    const dos = document.getElementById("obj2Sel");
    let objetivo = uno ? uno.value : null;
    if (dos) objetivo = (uno && uno.value && dos.value) ? [uno.value, dos.value] : null;
    const id = cartaSel;
    cartaSel = null; objSel = null; obj2Sel = null;
    accion(() => sbEjecutarCarta(store, id, objetivo), "Carta ejecutada.");
  });

  const nuevaPartida = document.getElementById("nuevaPartida");
  if (nuevaPartida) nuevaPartida.addEventListener("click", nuevaPartidaDeCeroMando);
}

async function nuevaPartidaDeCeroMando() {
  if (!confirm("¿Empezar una nueva partida desde cero? Se borran los puntos, las misiones, los votos y la subasta. Los invitados se conservan.")) return;
  await nuevaPartidaDeCero(store, E, GENTE, MISIONES, VOTOS, EVENTOS);
  aviso("Listo. Abre el panel y pulsa «Empezar la partida».");
}

iniciar();
