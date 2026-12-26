/* ============================================================
   Subasta · consola del organizador y pantalla de la sala
   ============================================================ */

let store = null;
let E = null;
let GENTE = {};
let VOTOS = {};
let S = null;
let ultimoHtml = "";
let cartaSel = null;
let objSel = null;
let obj2Sel = null;
const datosListos = { estado: false, gente: false, votos: false };

const esTV = new URLSearchParams(location.search).get("tv") === "1";
if (esTV) document.body.classList.add("modo-tv");
const app = () => document.getElementById("app");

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
  store.subasta((sub) => { S = sub; pintar(); });

  app().addEventListener("focusout", () => setTimeout(pintar, 0));
  setTimeout(pintar, 1800);
}

function pintar() {
  if (!store) return;
  if (!esTV && document.activeElement &&
      /SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
      app().contains(document.activeElement)) return;

  if (esTV) document.body.classList.toggle("sub-espera", !S || !S.fase || !sbVigente(S, E));

  const html = esTV ? vistaTV() : consola();

  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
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
  const rondas = (E && E.rondasSubasta) || 1;
  return `
    <section class="panel wide">
      <h2>La subasta se arma sola <span>Paso 1</span></h2>
      <p class="lead">${final
        ? "Estamos convirtiendo los puntos en SnowCoins y repartiendo los lotes y las cajas."
        : "Cuando termines la partida, aquí aparecen las carteras, los lotes y las cajas."}</p>
      ${listo
        ? `<p class="micro">${E.gente.length} invitados · ${rondas} ${rondas === 1 ? "ronda" : "rondas"} de subasta.</p>`
        : `<div class="warnbox">Todavía no hay invitados en la partida.</div>`}
      ${panelAccesosMini()}
    </section>`;
}

function cabeceraS() {
  const fase = {
    lobby: "En espera", puja: "Pujando", empate: "Empate",
    revelada: "Ganador", abierta: "Regalo abierto", cartas: "Cartas", final: "Fin"
  }[S.fase] || S.fase;
  return `
    <div class="admin-head">
      <div>
        <h1>Subasta de la noche</h1>
        <p>${fase} · ronda ${S.ronda || 0} · ${sbNombres(S).length} jugadores · SnowCoin a ${SUB.tasa}</p>
      </div>
      <div class="admin-clock">
        <b class="voto">${S.fase === "puja" ? "Pujas abiertas" : fase}</b>
      </div>
    </div>`;
}

function panelEstado() {
  const lote = S.loteActual ? S.lotes[S.loteActual] : null;
  const ganador = S.ganador;
  let extra = "";

  if (S.fase === "puja") {
    const n = Object.keys(S.pujas || {}).length;
    extra = `<p class="lead">Pujas recibidas: <b>${n}</b> de ${sbNombres(S).length}. Puja mínima ${SUB.minimo} SC.</p>`;
  } else if (S.fase === "empate") {
    extra = `<div class="warnbox">Empate: ${(S.empate || []).map(esc).join(" y ")}. Que lo resuelva un reto.</div>`;
  } else if (S.fase === "revelada" && ganador) {
    extra = `<p class="lead"><b>${esc(ganador.nombre)}</b> se llevó el lote por <b>${ganador.monto} SC</b>. Catafixia en su celular.</p>`;
  } else if (S.fase === "abierta" && lote) {
    extra = `<p class="lead">Se abrió: <b>${esc(lote.contenido)}</b>.</p>`;
  } else if (S.fase === "cartas") {
    extra = `<p class="lead">Momento de las cartas. Un golpe por ronda.</p>`;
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
  let botones = "";

  if (f === "lobby") botones = `<button class="btn gold" id="btnIniciar" type="button">Comenzar la primera puja</button>`;
  if (f === "puja") botones = `<button class="btn gold" id="btnCerrar" type="button">Cerrar pujas</button>`;
  if (f === "empate") {
    botones = `
      <div class="campo" style="max-width:240px">
        <label for="empateQuien">Ganador del reto</label>
        <select id="empateQuien">${(S.empate || []).map(n => `<option>${esc(n)}</option>`).join("")}</select>
      </div>
      <button class="btn gold" id="btnResolver" type="button">Resolver empate</button>`;
  }
  if (f === "revelada") botones = `<button class="btn" id="btnQueda" type="button">Que se quede con su regalo</button>`;
  if (f === "abierta") botones = `<button class="btn gold" id="btnPasar" type="button">Siguiente ronda · momento de cartas</button>`;
  if (f === "cartas") {
    const quedan = (S.orden || []).length;
    botones = `${quedan ? `<button class="btn gold" id="btnIniciar" type="button">Comenzar puja</button>` : ""}
      <button class="btn danger" id="btnTerminar" type="button">Terminar y repartir sobrantes</button>`;
  }
  if (f === "final") botones = `<p class="micro">Subasta terminada. Reparte los regalos.</p>`;

  return `<section class="panel wide">
    <h2>Control <span>${esc(f)}</span></h2>
    <div class="controls" style="margin:0">${botones}</div>
    <div class="controls" style="margin:10px 0 0">
      <button class="btn line" id="preparar" type="button">Reiniciar subasta</button>
    </div>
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
  const cartas = Object.values(S.cartas || {}).sort((a, b) => (a.ronda - b.ronda));
  const lista = cartas.map(c => {
    const d = SUB.cartas[c.clave] || { nombre: c.clave };
    return `<tr>
      <td>${esc(c.dueno)}</td>
      <td><b>${esc(d.nombre)}</b> <span class="pill ${d.tipo === "castigo" ? "person" : "vote"}">${d.tipo}</span></td>
      <td>${c.usada ? "usada" : `ronda ${c.ronda}`}</td>
      <td>${c.usada ? "—" : `<button class="btn small" data-carta="${c.id}">Ejecutar</button>`}</td>
    </tr>`;
  }).join("");

  return `
    <section class="panel wide">
      <h2>Cartas secretas <span>${cartas.filter(c => !c.usada).length} activas</span></h2>
      <p class="lead">Solo tú las ves. La tele no dice nada hasta que se ejecutan.</p>
      <div class="tablewrap">
        <table class="tabla">
          <thead><tr><th>Dueño</th><th>Carta</th><th>Vence</th><th></th></tr></thead>
          <tbody>${lista || `<tr><td colspan="4">Sin cartas.</td></tr>`}</tbody>
        </table>
      </div>
      <div class="controls" style="margin-top:10px">
        <div class="campo" style="max-width:240px">
          <label for="cartaSel">Ejecutar una carta</label>
          <select id="cartaSel">
            <option value="">Elige…</option>
            ${cartas.filter(c => !c.usada).map(c => `<option value="${c.id}" ${cartaSel === c.id ? "selected" : ""}>${esc(c.dueno)} · ${esc((SUB.cartas[c.clave] || {}).nombre || c.clave)}</option>`).join("")}
          </select>
        </div>
        <div class="campo" style="max-width:260px">
          <label for="objSel">Objetivo</label>
          <select id="objSel">
            <option value="">Automático</option>
            ${(cartaSel ? sbObjetivos(S, S.cartas[cartaSel]) : []).map(o => `<option value="${esc(o.id)}" ${objSel === o.id ? "selected" : ""}>${esc(o.texto)}</option>`).join("")}
          </select>
        </div>
        ${cartaSel && S.cartas[cartaSel] && S.cartas[cartaSel].clave === "lujuria" ? `
          <div class="campo" style="max-width:220px">
            <label for="obj2Sel">Segundo</label>
            <select id="obj2Sel">
              ${(cartaSel ? sbObjetivos(S, S.cartas[cartaSel]) : []).map(o => `<option value="${esc(o.id)}" ${obj2Sel === o.id ? "selected" : ""}>${esc(o.texto)}</option>`).join("")}
            </select>
          </div>` : ""}
        <button class="btn" id="btnEjecutar" type="button">Ejecutar</button>
      </div>
      <div class="controls" style="margin-top:6px">
        <div class="campo" style="max-width:200px">
          <label for="nuevoDueno">Asignar a</label>
          <select id="nuevoDueno">${sbNombres(S).map(n => `<option>${esc(n)}</option>`).join("")}</select>
        </div>
        <div class="campo" style="max-width:220px">
          <label for="nuevaClave">Carta</label>
          <select id="nuevaClave">
            ${Object.entries(SUB.cartas).filter(([k]) => k !== "vale").map(([k, v]) => `<option value="${k}">${esc(v.nombre)} (${v.tipo})</option>`).join("")}
          </select>
        </div>
        <button class="btn" id="btnEnviar" type="button">Enviar carta</button>
      </div>
    </section>`;
}

function panelLotes() {
  const lotes = Object.values(S.lotes);
  const deSubasta = lotes.filter(l => l.tipo === "subasta").length;
  const deCatafixia = lotes.filter(l => l.tipo === "catafixia").length;
  const filas = lotes.map(l => `
    <tr>
      <td>${esc(l.nombre)}</td>
      <td>${l.tipo === "catafixia" ? "catafixia" : "subasta"}</td>
      <td>${l.dueno ? esc(l.dueno) : "—"}</td>
      <td>${l.abierto ? esc(l.contenido) : "cerrado"}</td>
    </tr>`).join("");

  return `
    <section class="panel wide">
      <h2>Los ${lotes.length} regalos <span>${deSubasta} de subasta · ${deCatafixia} de catafixia</span></h2>
      <p class="lead">La app solo lleva el número de lote. El contenido real lo tienes tú, en tu lista; aquí solo se ve la frase de «podría ser».</p>
      <div class="tablewrap">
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
      <p class="lead">Controla las pujas, la catafixia y las cartas desde tu teléfono.</p>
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

function vistaTV() {
  if (!S || !S.fase || !sbVigente(S, E)) {
    return `<div class="tv-marco">${cabeceraTV()}<div class="sub-tv"><div class="sub-izq"><div class="sub-kicker">Subasta</div><h1>La subasta está<br>por comenzar</h1><p class="sub-pie">Esperen la señal del organizador.</p></div></div></div>`;
  }

  const lote = S.loteActual ? S.lotes[S.loteActual] : null;
  let centro = "";

  if (S.fase === "lobby") {
    const svg = qrSvg(urlCambio());
    centro = `
      <div class="sub-kicker">Subasta de la noche</div>
      <h1>Escanéenlo y empiecen</h1>
      ${svg ? `<div class="qr-grande" style="margin:16px 0">${svg}</div>` : ""}
      <p class="sub-pie">El organizador dará la señal.</p>`;
  } else if (S.fase === "puja" && lote) {
    centro = `
      <div class="sub-kicker">Ronda ${S.ronda} · puja</div>
      <h1>${esc(lote.nombre)}</h1>
      <p class="sub-pie">${esc(lote.pista)}</p>
      <div class="sub-cuenta"><b>${Object.keys(S.pujas || {}).length}</b><span>de ${sbNombres(S).length} ya pujaron</span></div>`;
  } else if (S.fase === "empate") {
    centro = `<div class="sub-kicker">Empate</div><h1>${(S.empate || []).map(esc).join(" · ")}</h1><p class="sub-pie">Se resuelve con un reto.</p>`;
  } else if (S.fase === "revelada" && S.ganador) {
    centro = `
      <div class="sub-kicker">Ganador</div>
      <h1>${esc(S.ganador.nombre)}</h1>
      <p class="sub-pie">Se lo llevó por <b>${S.ganador.monto} SC</b>.</p>
      <p class="sub-nota">Catafixia en su celular…</p>`;
  } else if (S.fase === "abierta" && lote) {
    centro = `
      <div class="sub-kicker">Regalo abierto</div>
      <h1>${esc(lote.dueno || "")}</h1>
      <p class="sub-pie">Le tocó:</p>
      <div class="sub-regalo">${esc(lote.contenido)}</div>`;
  } else if (S.fase === "cartas") {
    const eventos = S.ultimo || [];
    centro = `
      <div class="sub-kicker">Momento de las cartas</div>
      ${eventos.length
        ? eventos.map(ev => `
          <div class="sub-carta">
            <b>${esc((SUB.cartas[ev.clave] || {}).nombre || ev.clave)}</b>
            <span>${esc(ev.dueno)}${ev.objetivo ? ` → ${esc(ev.objetivo)}` : ""}</span>
            ${ev.detalle ? `<em>${esc(ev.detalle)}</em>` : ""}
          </div>`).join("")
        : `<h1>Sin cartas esta ronda</h1>`}
      <p class="sub-nota">El organizador decidirá el siguiente movimiento.</p>`;
  } else if (S.fase === "final") {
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
  return `
    <div class="tv-top">
      <div class="marca">
        <span class="brand-mark" aria-hidden="true">★</span>
        <div>
          <b>Misión Secreta</b>
          <small>Nochebuena · subasta</small>
        </div>
      </div>
      <div class="pill search">Subasta</div>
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

async function preparar() {
  if (!E || !E.gente || !E.gente.length) { aviso("Faltan invitados."); return; }
  if (S && S.fase) {
    const texto = S.fase === "lobby"
      ? "¿Reiniciar la subasta? Se vuelven a repartir los lotes y las cajas."
      : "Ya empezó la subasta. Se borrarán las pujas, las cartas y el reparto. ¿Reiniciarla desde cero?";
    if (!confirm(texto)) return;
  }
  await sbTx(store, () => sbEstadoInicial(E, GENTE, VOTOS));
  aviso("Subasta reiniciada.");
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

function enlazar() {
  const prepararBtn = document.getElementById("preparar");
  if (prepararBtn) prepararBtn.addEventListener("click", preparar);

  const iniciarBtn = document.getElementById("btnIniciar");
  if (iniciarBtn) iniciarBtn.addEventListener("click", () => conAccion(() => sbIniciarRonda(store), "Ronda abierta."));

  const cerrar = document.getElementById("btnCerrar");
  if (cerrar) cerrar.addEventListener("click", () => conAccion(() => sbCerrar(store), "Pujas cerradas."));

  const resolver = document.getElementById("btnResolver");
  if (resolver) resolver.addEventListener("click", () => {
    const quien = (document.getElementById("empateQuien") || {}).value;
    conAccion(() => sbResolver(store, quien), "Empate resuelto.");
  });

  const queda = document.getElementById("btnQueda");
  if (queda) queda.addEventListener("click", () => {
    if (!S.ganador) return;
    conAccion(() => sbCatafixia(store, S.ganador.nombre, null), "Se queda con su regalo.");
  });

  const pasar = document.getElementById("btnPasar");
  if (pasar) pasar.addEventListener("click", () => conAccion(() => sbPasar(store), "Momento de las cartas."));

  const terminar = document.getElementById("btnTerminar");
  if (terminar) terminar.addEventListener("click", () => {
    if (!confirm("¿Terminar la subasta y repartir los sobrantes?")) return;
    conAccion(() => sbTerminar(store), "Sobrantes repartidos.");
  });

  const cartaSelEl = document.getElementById("cartaSel");
  if (cartaSelEl) cartaSelEl.addEventListener("change", () => {
    cartaSel = cartaSelEl.value || null;
    objSel = null;
    obj2Sel = null;
    ultimoHtml = "";
    pintar();
  });

  $$("[data-carta]").forEach(b => b.addEventListener("click", () => {
    cartaSel = b.dataset.carta;
    objSel = null;
    obj2Sel = null;
    ultimoHtml = "";
    pintar();
  }));

  const objSelEl = document.getElementById("objSel");
  if (objSelEl) objSelEl.addEventListener("change", () => { objSel = objSelEl.value || null; });

  const obj2SelEl = document.getElementById("obj2Sel");
  if (obj2SelEl) obj2SelEl.addEventListener("change", () => { obj2Sel = obj2SelEl.value || null; });

  const ejecutar = document.getElementById("btnEjecutar");
  if (ejecutar) ejecutar.addEventListener("click", () => {
    if (!cartaSel) { aviso("Elige una carta."); return; }
    if (!confirm("¿Ejecutar esta carta ahora?")) return;
    const carta = S.cartas[cartaSel];
    let objetivo = objSel || null;
    if (carta && carta.clave === "lujuria" && obj2Sel) objetivo = [objSel, obj2Sel];
    const id = cartaSel;
    conAccion(() => sbEjecutarCarta(store, id, objetivo), "Carta ejecutada.").then(() => {
      cartaSel = null; objSel = null; obj2Sel = null;
    });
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
