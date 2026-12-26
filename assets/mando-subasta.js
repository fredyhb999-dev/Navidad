/* ============================================================
   Mando de la subasta · botones grandes para el organizador
   ============================================================ */

let store = null;
let S = null;
let E = null;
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
  lobby: "En espera", puja: "Pujando", empate: "Empate",
  revelada: "Ganador", abierta: "Regalo abierto", cartas: "Cartas", final: "Fin"
};

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  store.subasta((sub) => { S = sub; pintar(); });
  store.estado((est) => { E = est; datosListos.estado = true; mirarSubasta(); pintar(); });
  store.gente((todos) => { GENTE = todos || {}; datosListos.gente = true; mirarSubasta(); pintar(); });
  store.misiones((todas) => { MISIONES = todas || {}; });
  store.votos((todos) => { VOTOS = todos || {}; datosListos.votos = true; mirarSubasta(); pintar(); });
  store.eventos((todos) => { EVENTOS = todos || {}; });

  app().addEventListener("focusout", () => setTimeout(pintar, 0));
  setTimeout(pintar, 1500);
}

function pintar() {
  if (!store) return;
  if (document.activeElement &&
      /SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
      app().contains(document.activeElement)) return;

  const html = panel();
  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
  }
}

function panel() {
  if (!S || !S.fase || !sbVigente(S, E)) return pantallaPreparar();
  if (S.fase === "final") {
    return `
      <div class="mando-vacio"><h1>Subasta terminada</h1><p>El reparto final ya está en la tele.</p></div>
      <button class="mando-btn wide" id="nuevaPartida" type="button">Nueva partida (borra puntos)</button>`;
  }
  return mando();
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

function mando() {
  const f = S.fase;
  const lote = S.loteActual ? S.lotes[S.loteActual] : null;
  const n = sbNombres(S).length;
  const pujas = Object.keys(S.pujas || {}).length;
  const activas = Object.values(S.cartas || {}).filter(c => !c.usada);

  let estado = "";
  if (f === "lobby") estado = "Listos para la primera puja";
  else if (f === "puja") estado = `${lote ? lote.nombre : "Lote"} · ${pujas} de ${n} pujaron`;
  else if (f === "empate") estado = "Empate: " + (S.empate || []).join(" y ");
  else if (f === "revelada") estado = `Ganó ${S.ganador ? S.ganador.nombre : ""} · ${S.ganador ? S.ganador.monto : 0} SC`;
  else if (f === "abierta") estado = "Regalo abierto";
  else if (f === "cartas") estado = "Momento de las cartas";

  let botones = "";
  if (f === "lobby") botones = `<button class="mando-btn wide gold" id="btnIniciar" type="button">Comenzar la primera puja</button>`;
  if (f === "puja") botones = `<button class="mando-btn wide gold" id="btnCerrar" type="button">Cerrar pujas</button>`;
  if (f === "empate") botones = `
    <div class="mando-par">${(S.empate || []).map(nm => `<button class="mando-btn" data-gana="${esc(nm)}" type="button">${esc(nm)}</button>`).join("")}</div>
    <p class="micro">Toca al que ganó el reto.</p>`;
  if (f === "revelada") botones = `
    <button class="mando-btn wide" id="btnQueda" type="button">Que se quede con su regalo</button>
    <p class="micro">Solo si el ganador no elige en su celular.</p>`;
  if (f === "abierta") botones = `<button class="mando-btn wide gold" id="btnPasar" type="button">Siguiente ronda · momento de cartas</button>`;
  if (f === "cartas") botones = `
    ${(S.orden || []).length ? `<button class="mando-btn wide gold" id="btnIniciar" type="button">Comenzar puja</button>` : ""}
    <button class="mando-btn wide danger" id="btnTerminar" type="button">Terminar y repartir sobrantes</button>`;

  const wallets = sbNombres(S)
    .map(nm => `<span class="mando-saldo">${esc(nm)} <b>${S.cartera[nm] || 0}</b></span>`)
    .join("");

  return `
    <div class="mando-estado">
      <div class="mando-ronda">${ETIQUETA_FASE[f] || f} · ronda ${S.ronda || 0}</div>
      <div class="mando-estado-texto">${esc(estado)}</div>
    </div>
    ${botones}
    ${bloqueCartas(activas)}
    <section class="mando-seccion">
      <h2>Carteras <span>SC</span></h2>
      <div class="mando-saldos">${wallets}</div>
    </section>`;
}

function bloqueCartas(activas) {
  if (!activas.length) return "";
  const elegida = cartaSel ? S.cartas[cartaSel] : null;
  const objetivos = elegida ? sbObjetivos(S, elegida) : [];
  const enMomento = ["abierta", "cartas"].includes(S.fase);
  const disponible = elegida ? (S.ronda || 0) >= (elegida.ronda || 1) : false;
  const puede = enMomento && disponible;
  const dato = elegida ? (SUB.cartas[elegida.clave] || {}) : {};

  return `
    <section class="mando-seccion">
      <h2>Cartas activas <span>${activas.length}</span></h2>
      <div class="mando-par" style="grid-template-columns:1fr 1fr">
        ${activas.map(c => `
          <button class="mando-btn small ${cartaSel === c.id ? "gold" : ""}" data-carta="${c.id}" type="button">
            ${esc(c.dueno)} · ${esc((SUB.cartas[c.clave] || {}).nombre || c.clave)}
          </button>`).join("")}
      </div>

      ${elegida ? `
        <div class="mando-carta-detalle">
          <p class="micro">${esc(dato.texto || "")}</p>
          ${!disponible ? `<p class="micro">Disponible en la ronda ${elegida.ronda}.</p>` : ""}
          ${objetivos.length ? `<select id="objSel">${objetivos.map(o => `<option value="${esc(o.id)}">${esc(o.texto)}</option>`).join("")}</select>` : `<p class="micro">No necesita objetivo.</p>`}
          ${elegida.clave === "lujuria" ? `<select id="obj2Sel">${objetivos.map(o => `<option value="${esc(o.id)}">${esc(o.texto)}</option>`).join("")}</select>` : ""}
          <button class="mando-btn wide gold" id="btnEjecutar" type="button" ${puede ? "" : "disabled"}>
            ${!enMomento ? "Solo en el momento de cartas" : !disponible ? `Disponible en la ronda ${elegida.ronda}` : "Ejecutar carta"}
          </button>
        </div>` : ""}

      <div class="mando-carta-detalle">
        <p class="micro">Asignar una carta nueva</p>
        <select id="nuevoDueno" aria-label="A quién se le asigna la carta">${sbNombres(S).map(nm => `<option>${esc(nm)}</option>`).join("")}</select>
        <select id="nuevaClave" aria-label="Carta que se asigna">
          ${Object.entries(SUB.cartas).filter(([k]) => k !== "vale").map(([k, v]) => `<option value="${k}">${esc(v.nombre)} (${v.tipo})</option>`).join("")}
        </select>
        <button class="mando-btn wide" id="btnEnviar" type="button">Enviar carta</button>
      </div>

      <p class="micro">La tele no lo dirá hasta que se ejecute. Tú llevas el control.</p>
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

function enlazar() {
  const iniciarBtn = document.getElementById("btnIniciar");
  if (iniciarBtn) iniciarBtn.addEventListener("click", () => accion(() => sbIniciarRonda(store), "Ronda abierta."));

  const cerrar = document.getElementById("btnCerrar");
  if (cerrar) cerrar.addEventListener("click", () => accion(() => sbCerrar(store), "Pujas cerradas."));

  document.querySelectorAll("[data-gana]").forEach(b => b.addEventListener("click", () =>
    accion(() => sbResolver(store, b.dataset.gana), "Empate resuelto.")
  ));

  const queda = document.getElementById("btnQueda");
  if (queda) queda.addEventListener("click", () => {
    if (!S.ganador) return;
    accion(() => sbCatafixia(store, S.ganador.nombre, null), "Se queda con su regalo.");
  });

  const pasar = document.getElementById("btnPasar");
  if (pasar) pasar.addEventListener("click", () => accion(() => sbPasar(store), "Momento de las cartas."));

  const terminar = document.getElementById("btnTerminar");
  if (terminar) terminar.addEventListener("click", () => {
    if (!confirm("¿Terminar la subasta y repartir los sobrantes?")) return;
    accion(() => sbTerminar(store), "Sobrantes repartidos.");
  });

  document.querySelectorAll("[data-carta]").forEach(b => b.addEventListener("click", () => {
    cartaSel = b.dataset.carta;
    objSel = null;
    obj2Sel = null;
    ultimoHtml = "";
    pintar();
  }));

  const obj = document.getElementById("objSel");
  if (obj) obj.addEventListener("change", () => { objSel = obj.value || null; });

  const obj2 = document.getElementById("obj2Sel");
  if (obj2) obj2.addEventListener("change", () => { obj2Sel = obj2.value || null; });

  const ejecutar = document.getElementById("btnEjecutar");
  if (ejecutar) ejecutar.addEventListener("click", () => {
    if (!cartaSel) { aviso("Elige una carta."); return; }
    if (!confirm("¿Ejecutar esta carta ahora?")) return;
    const carta = S.cartas[cartaSel];
    const uno = document.getElementById("objSel");
    let objetivo = uno ? uno.value : null;
    const dos = document.getElementById("obj2Sel");
    if (dos) objetivo = [uno.value, dos.value];
    const id = cartaSel;
    accion(() => sbEjecutarCarta(store, id, objetivo), "Carta ejecutada.").then(() => {
      cartaSel = null; objSel = null; obj2Sel = null;
    });
  });

  const enviar = document.getElementById("btnEnviar");
  if (enviar) enviar.addEventListener("click", () => {
    const quien = (document.getElementById("nuevoDueno") || {}).value;
    const clave = (document.getElementById("nuevaClave") || {}).value;
    if (!quien || !clave) return;
    accion(() => sbEnviarCarta(store, quien, clave), "Carta enviada en secreto.");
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
