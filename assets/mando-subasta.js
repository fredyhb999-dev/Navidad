/* ============================================================
   Mando de la subasta · botones grandes para el organizador
   ============================================================ */

let store = null;
let S = null;
let E = null;
let GENTE = {};
let VOTOS = {};
let autorizado = false;
let ultimoHtml = "";
let cartaSel = null;
let objSel = null;
let obj2Sel = null;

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

  autorizado = localStorage.getItem("nv_org") === "1";

  store.subasta((sub) => { S = sub; pintar(); });
  store.estado((est) => { E = est; pintar(); });
  store.gente((todos) => { GENTE = todos || {}; pintar(); });
  store.votos((todos) => { VOTOS = todos || {}; pintar(); });

  setTimeout(pintar, 1500);
}

function pintar() {
  if (!store) return;
  if (autorizado && document.activeElement &&
      /SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
      app().contains(document.activeElement)) return;

  const html = !autorizado ? pantallaClave() : panel();
  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
  }
}

function pantallaClave() {
  return `
    <article class="letter mando-clave">
      <div class="exp"><span>Acceso restringido</span><span class="stamp">Subasta</span></div>
      <div class="to">
        <div class="kicker">Mando del organizador</div>
        <h1>Solo el jefe</h1>
        <p>Pujas, catafixia y cartas, desde el teléfono.</p>
      </div>
      <div class="campo" style="margin-top:14px">
        <label for="claveOrg">Clave</label>
        <input id="claveOrg" type="password" autocomplete="current-password" placeholder="Clave del organizador">
      </div>
      <button class="seal" id="entrarOrg" type="button">Entrar al mando</button>
    </article>`;
}

function panel() {
  if (!S || !S.fase) return pantallaPreparar();
  if (S.fase === "final") {
    return `<div class="mando-vacio"><h1>Subasta terminada</h1><p>El reparto final ya está en la tele.</p></div>`;
  }
  return mando();
}

function pantallaPreparar() {
  const listo = E && Array.isArray(E.gente) && E.gente.length;
  return `
    <div class="mando-vacio">
      <h1>Subasta</h1>
      <p>${listo ? "Prepara la subasta con los puntos de la partida." : "Faltan los invitados de la partida."}</p>
    </div>
    ${listo ? `<button class="mando-btn wide gold" id="preparar" type="button">Preparar subasta</button>` : ""}
    ${listo ? `<p class="mando-nota">Si la partida no ha terminado, se toman los puntos de este momento.</p>` : ""}`;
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
        <select id="nuevoDueno">${sbNombres(S).map(nm => `<option>${esc(nm)}</option>`).join("")}</select>
        <select id="nuevaClave">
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

async function preparar() {
  if (!E || !E.gente || !E.gente.length) { aviso("Faltan invitados."); return; }
  if (S && S.fase && !confirm("Ya hay una subasta. ¿Reiniciarla?")) return;
  await store.setDoc(COL.subasta, "principal", sbEstadoInicial(E, GENTE, VOTOS));
  aviso("Subasta preparada.");
}

function enlazar() {
  const entrar = document.getElementById("entrarOrg");
  if (entrar) entrar.addEventListener("click", () => {
    const v = (document.getElementById("claveOrg").value || "").trim();
    if (v !== CLAVE_ORG) { aviso("Esa no es la clave."); return; }
    localStorage.setItem("nv_org", "1");
    autorizado = true;
    ultimoHtml = "";
    pintar();
  });

  const prepararBtn = document.getElementById("preparar");
  if (prepararBtn) prepararBtn.addEventListener("click", preparar);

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
}

iniciar();
