/* ============================================================
   Puja · el celular de cada invitado
   ============================================================ */

let store = null;
let S = null;
let E = null;
let yo = null;
let ultimoHtml = "";
let cartasAbiertas = false;

const app = () => document.getElementById("app");

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  store.subasta((sub) => { S = sub; pintar(); });
  store.estado((est) => { E = est; pintar(); });

  yo = localStorage.getItem("nv_yo") || null;
  app().addEventListener("focusout", () => setTimeout(pintar, 0));
  setTimeout(pintar, 1800);
}

function pintar() {
  if (!store) return;
  if (document.activeElement &&
      /SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
      app().contains(document.activeElement)) return;

  let html;
  if (!S || !S.fase || !sbVigente(S, E)) html = pantallaEsperaSubasta();
  else if (!yo || !(yo in S.cartera)) html = pantallaNombre();
  else html = pantalla();

  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
  }
}

function pantallaEsperaSubasta() {
  return `
    <article class="letter">
      <div class="exp"><span>Subasta</span><span class="stamp">Nochebuena</span></div>
      <div class="to">
        <div class="kicker">SnowCoins</div>
        <h1>Un momento</h1>
        <p>La subasta se prepara sola al terminar el juego.</p>
      </div>
      <div class="espera"><div class="aro">★</div><p class="micro">En cuanto abra, verás tu cartera aquí.</p></div>
    </article>`;
}

function pantallaNombre() {
  const nombres = Object.keys((S && S.cartera) || {});
  return `
    <article class="letter">
      <div class="exp"><span>Subasta</span><span class="stamp">Confidencial</span></div>
      <div class="to">
        <div class="kicker">Antes de pujar</div>
        <h1>¿Quién eres?</h1>
        <p>Elige tu nombre para ver tu cartera.</p>
      </div>
      <div class="nombres">
        ${nombres.map(n => `<button data-soy="${esc(n)}">${esc(n)}</button>`).join("")}
      </div>
    </article>`;
}

function pantalla() {
  const regalos = sbRegalos(S, yo);
  const cartas = Object.values(S.cartas || {}).filter(c => c.dueno === yo && !c.usada);

  return `
    <article class="letter">
      <div class="exp"><span>Subasta</span><span class="stamp">Mi puja</span></div>
      <div class="to">
        <div class="kicker">Jugando como</div>
        <h1>${esc(yo)}</h1>
        <p>${S.cartera[yo] || 0} SC · ${regalos.length} ${regalos.length === 1 ? "regalo" : "regalos"} · ${cartas.length} ${cartas.length === 1 ? "carta" : "cartas"}</p>
      </div>
      ${cuerpoFase()}
      ${regalos.length ? bloqueRegalos(regalos) : ""}
    </article>
    ${cartas.length ? `<button class="btn-cartas" id="btnCartas" type="button" title="Mis cartas" aria-label="Mis cartas">🃏<span>${cartas.length}</span></button>` : ""}
    ${cartas.length && cartasAbiertas ? `
      <div class="carta-modal" role="dialog" aria-label="Tus cartas">
        <div class="carta-caja">
          <div class="carta-cabeza"><b>Tus cartas</b><button id="cerrarCartas" type="button" aria-label="Cerrar">✕</button></div>
          ${cartas.map(tarjetaCarta).join("")}
          <p class="micro">Nadie más ve esto.</p>
        </div>
      </div>` : ""}`;
}

function cuerpoFase() {
  const f = S.fase;

  if (f === "lobby") {
    const puntos = (S.puntos && S.puntos[yo]) || 0;
    return `<div class="espera"><div class="aro">★</div><h2>Ya estás dentro</h2>
      <p class="micro">Tus ${puntos} puntos son <b>${S.cartera[yo]} SC</b>.</p></div>`;
  }

  if (f === "puja") return bloquePuja();
  if (f === "empate") {
    const en = (S.empate || []).includes(yo);
    return `<div class="espera"><div class="aro">★</div><h2>${en ? "Estás en el empate" : "Hay un empate"}</h2>
      <p class="micro">${en ? "El grupo decide con un reto." : (S.empate || []).map(esc).join(" y ") + " se lo juegan con un reto."}</p></div>`;
  }
  if (f === "revelada") return bloqueGanador();
  if (f === "abierta") {
    const lote = S.lotes[S.loteActual];
    if (lote && lote.dueno === yo) {
      return `<div class="espera"><div class="aro">★</div><h2>Te tocó</h2><p class="note" style="margin-top:10px">${esc(lote.contenido)}</p></div>`;
    }
    return `<div class="espera"><div class="aro">★</div><h2>Se abrió un regalo</h2>
      <p class="micro">${esc((lote && lote.dueno) || "")} ya vio el suyo.</p></div>`;
  }
  if (f === "cartas") {
    return `<div class="espera"><div class="aro">★</div><h2>Momento de las cartas</h2>
      <p class="micro">El organizador está manejando la ronda. Si tienes una carta, puedes usarla.</p></div>`;
  }
  if (f === "final") {
    return `<div class="espera"><div class="aro">★</div><h2>Subasta terminada</h2><p class="micro">Gracias por jugar.</p></div>`;
  }
  return "";
}

function bloquePuja() {
  const lote = S.lotes[S.loteActual];
  if (!lote) return "";
  const puede = sbPuedePujar(S, yo);
  const miPuja = (S.pujas || {})[yo];
  const pujaron = Object.keys(S.pujas || {}).length;

  const tope = Number(S.tope) || 1;
  let aviso = "";
  if (!puede) {
    if ((S.sinPuja || {})[yo] === S.ronda) {
      aviso = `<p class="castigo-aviso">Te quedaste dormido: esta ronda no pujas.</p>`;
    } else if (sbRegalos(S, yo).length >= tope) {
      aviso = `<p class="castigo-aviso">Ya tienes ${tope === 1 ? "un regalo" : tope + " regalos"}. Espera a que todos tengan uno para pujar por otro.</p>`;
    }
  }

  return `
    <div class="round-tag">Ronda ${S.ronda} · puja</div>
    <h2>${esc(lote.nombre)}</h2>
    <p class="micro" style="margin-bottom:8px">${esc(lote.pista)}</p>
    <div class="voto-paso"><span>${pujaron} de ${sbNombres(S).length} ya pujaron</span></div>
    ${aviso}
    ${puede ? `
      <div class="campo" style="margin-top:14px">
        <label for="miPuja">Tu puja (mínimo ${SUB.minimo} SC · tienes ${S.cartera[yo]} SC)</label>
        <input id="miPuja" type="number" inputmode="numeric" min="${SUB.minimo}" max="${S.cartera[yo]}" step="50" value="${miPuja || ""}" placeholder="0">
      </div>
      <button class="seal" id="btnPujar" type="button">${miPuja ? "Cambiar mi puja" : "Pujar"}</button>
      ${miPuja ? `<p class="micro">Tu puja actual: <b>${miPuja} SC</b>.</p>` : ""}
    ` : ""}`;
}

function bloqueGanador() {
  if (!S.ganador) return "";
  if (S.ganador.nombre !== yo) {
    return `<div class="espera"><div class="aro">★</div><h2>Ganó ${esc(S.ganador.nombre)}</h2>
      <p class="micro">Por ${S.ganador.monto} SC. Ahora decide su catafixia.</p></div>`;
  }

  const cajas = Object.values(S.lotes).filter(l => l.tipo === "catafixia" && !l.dueno);
  return `
    <div class="round-tag">Ganaste</div>
    <h2>${S.ganador.monto} SC por tu regalo</h2>
    <p class="micro">Es tuyo… si no te tiembla el pulso.</p>
    <div class="controls" style="margin-top:12px">
      <div class="campo" style="flex:1;min-width:140px">
        <label for="cajaSel">Cambiar por una caja</label>
        <select id="cajaSel">${cajas.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("")}</select>
      </div>
      <button class="seal" id="btnCambiar" type="button" style="margin-top:0">Catafixia</button>
    </div>
    <button class="seal ghost" id="btnQueda" type="button">Me quedo con mi regalo</button>
    <p class="micro">A ciegas: no sabes qué hay en la caja. Tu regalo se queda en la zona.</p>`;
}

function bloqueRegalos(regalos) {
  return `
    <div class="stats" style="margin-top:16px">
      ${regalos.map(l => `
        <div class="stat"><b>${esc(l.nombre)}</b><span>${l.abierto ? esc(l.contenido) : "cerrado"}</span></div>
      `).join("")}
    </div>`;
}

function tarjetaCarta(c) {
  const d = SUB.cartas[c.clave] || { nombre: c.clave, texto: "", tipo: "poder" };
  const lista = d.tipo === "castigo" ? [] : sbObjetivos(S, c, yo);

  if (d.tipo === "castigo") {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">Te va a caer. No se puede usar: se cumple sola.</p>
    </div>`;
  }

  if (!sbDisponible(S, c)) {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">Disponible en la ronda ${c.ronda}.</p>
    </div>`;
  }

  if (!["abierta", "cartas"].includes(S.fase)) {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">Podrás usarla en el momento de las cartas.</p>
    </div>`;
  }

  const opciones = lista.map(o => `<option value="${esc(o.id)}">${esc(o.texto)}</option>`).join("");

  if (c.clave === "lujuria") {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <div class="controls" style="margin:8px 0 0">
        <select id="obj-${c.id}">${opciones}</select>
        <select id="obj2-${c.id}">${opciones}</select>
      </div>
      <button class="seal small" data-usar="${c.id}" type="button">Usar</button>
    </div>`;
  }

  return `<div class="puja-carta">
    <b>${esc(d.nombre)}</b>
    <p>${esc(d.texto)}</p>
    ${lista.length ? `<select id="obj-${c.id}">${opciones}</select>` : ""}
    <button class="seal small" data-usar="${c.id}" type="button">Usar</button>
  </div>`;
}

function enlazar() {
  document.querySelectorAll("[data-soy]").forEach(b => {
    b.addEventListener("click", () => {
      yo = b.dataset.soy;
      localStorage.setItem("nv_yo", yo);
      ultimoHtml = "";
      pintar();
    });
  });

  const btnCartas = document.getElementById("btnCartas");
  if (btnCartas) btnCartas.addEventListener("click", () => {
    cartasAbiertas = true;
    ultimoHtml = "";
    pintar();
  });

  const cerrarCartas = document.getElementById("cerrarCartas");
  if (cerrarCartas) cerrarCartas.addEventListener("click", () => {
    cartasAbiertas = false;
    ultimoHtml = "";
    pintar();
  });

  const pujarBtn = document.getElementById("btnPujar");  if (pujarBtn) pujarBtn.addEventListener("click", async () => {
    const v = Number(document.getElementById("miPuja").value);
    if (!v) { aviso("Escribe cuánto pujas."); return; }
    const res = await sbPujar(store, yo, v);
    aviso(res ? "Puja guardada: " + v + " SC." : "No se pudo: revisa tu cartera o la ronda.");
  });

  const cambiar = document.getElementById("btnCambiar");
  if (cambiar) cambiar.addEventListener("click", async () => {
    const caja = document.getElementById("cajaSel").value;
    const res = await sbCatafixia(store, yo, caja);
    aviso(res ? "Catafixia hecha." : "No se pudo cambiar.");
  });

  const queda = document.getElementById("btnQueda");
  if (queda) queda.addEventListener("click", async () => {
    const res = await sbCatafixia(store, yo, null);
    aviso(res ? "Te quedaste con tu regalo." : "No se pudo.");
  });

  document.querySelectorAll("[data-usar]").forEach(b => {
    b.addEventListener("click", async () => {
      const id = b.dataset.usar;
      const c = S.cartas[id];
      if (!c) return;
      const uno = document.getElementById("obj-" + id);
      let objetivo = uno ? uno.value : null;
      const dos = document.getElementById("obj2-" + id);
      if (dos) objetivo = [uno.value, dos.value];
      if (!confirm(`¿Usar ${(SUB.cartas[c.clave] || {}).nombre}?`)) return;
      const res = await sbUsarCarta(store, id, objetivo, yo);
      aviso(res ? "Carta ejecutada." : "No se pudo: revisa la carta o el objetivo.");
    });
  });
}

iniciar();
