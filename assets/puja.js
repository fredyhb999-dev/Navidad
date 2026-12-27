/* ============================================================
   Puja · el celular de cada invitado
   ============================================================ */

let store = null;
let S = null;
let E = null;
let yo = null;
let ultimoHtml = "";
let cartasAbiertas = false;
let registradaEn = null;
let registroReintento = 0;
let armandoPara = null;
let armadoReintento = 0;

const app = () => document.getElementById("app");

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  store.subasta((sub) => { S = sub; talVezRegistrar(); talVezArmar(); pintar(); });
  store.estado((est) => { E = est; talVezRegistrar(); talVezArmar(); pintar(); });

  yo = localStorage.getItem("nv_yo") || null;
  app().addEventListener("focusout", () => setTimeout(pintar, 0));
  setTimeout(pintar, 1800);
  setInterval(() => {
    if (!store) return;
    if (S) sbAutoSiToca(store, S).catch(() => {});
    talVezRegistrar();
    talVezArmar();
    pintar();
  }, 500);
}

/* Cada invitado avisa una sola vez en la subasta que ya llegó a la puja. */
function talVezRegistrar() {
  if (!store || !yo || !S || !E || !sbVigente(S, E) || S.fase !== "lobby") return;
  if (!(yo in (S.cartera || {})) || !S.inicio) return;
  const inicio = S.inicio;
  if (registradaEn === inicio || Date.now() < registroReintento) return;
  registradaEn = inicio;
  store.marcarLlegada(yo, inicio).catch(() => {
    if (registradaEn !== inicio) return;
    registradaEn = null;
    registroReintento = Date.now() + 3000;
  });
}

/* Respaldo: si al terminar la partida nadie armó la subasta, esta pantalla la arma
   leyendo una sola vez las fichas y los votos. */
function talVezArmar() {
  if (!store || !E || E.fase !== "final") return;
  const nombres = E.gente || [];
  if (!nombres.length) return;
  if (S && sbVigente(S, E)) return;
  const marca = [E.partida || 0, nombres.length].join(":");
  if (armandoPara === marca || Date.now() < armadoReintento) return;
  armandoPara = marca;
  Promise.all([store.leerGente(), store.leerVotos()])
    .then(([gente, votos]) => sbAsegurar(store, E, gente || {}, votos || {}))
    .catch(() => {
      if (armandoPara !== marca) return;
      armandoPara = null;
      armadoReintento = Date.now() + 5000;
    });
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
  const verCartas = S.fase !== "final" && cartas.length;

  return `
    <article class="letter">
      <div class="exp"><span>Subasta</span><span class="stamp">Mi puja</span></div>
      <div class="to">
        <div class="kicker">Jugando como</div>
        <h1>${esc(yo)}</h1>
        <p>${S.cartera[yo] || 0} SC · ${regalos.length} ${regalos.length === 1 ? "regalo" : "regalos"} · ${cartas.length} ${cartas.length === 1 ? "carta" : "cartas"}</p>
      </div>
      ${S.terminarPendiente && S.fase !== "final"
        ? `<p class="castigo-aviso"><b>Última ronda.</b> La subasta termina al completar esta ronda.</p>`
        : ""}
      ${cuerpoFase()}
      ${regalos.length ? bloqueRegalos(regalos) : ""}
    </article>
    ${verCartas ? `<button class="btn-cartas" id="btnCartas" type="button" title="Mis cartas" aria-label="Mis cartas">🃏<span>${cartas.length}</span></button>` : ""}
    ${verCartas && cartasAbiertas ? `
      <div class="carta-modal" role="dialog" aria-label="Tus cartas">
        <div class="carta-caja">
          <div class="carta-cabeza"><b>Tus cartas</b><button id="cerrarCartas" type="button" aria-label="Cerrar">✕</button></div>
          ${cartas.map(tarjetaCarta).join("")}
          <p class="micro">Nadie más ve esto.</p>
        </div>
      </div>` : ""}
    ${botonesOrganizador()}`;
}

/* Accesos flotantes solo para el celular del organizador (nombre Fredy). */
const NOMBRE_ORGANIZADOR = "Fredy";

function esOrganizador() {
  return !!yo && norm(yo) === norm(NOMBRE_ORGANIZADOR);
}

function urlBasePuja() {
  const limpio = location.href.split(/[?#]/)[0];
  return limpio.replace(/[^/]*$/, "");
}

function enlacePuja(pagina) {
  return urlBasePuja() + pagina + (modoDemo() ? "?demo=1" : "");
}

function botonesOrganizador() {
  if (!esOrganizador() || !S || !E || !sbVigente(S, E)) return "";
  const e = sbPrimeraEmergencia(S);
  if (!e) return "";
  return `
    <div class="org-flotantes" aria-label="Accesos rápidos del organizador">
      <button class="org-btn gold" id="orgEmergencia" type="button" title="${esc(e.texto)}" aria-label="${esc(e.texto)}">
        <span class="ico" aria-hidden="true">⚡</span><span>${esc(e.corto || e.texto)}</span>
      </button>
      <a class="org-btn" id="orgMando" href="${esc(enlacePuja("mando-subasta.html"))}" title="Ir al mando de la subasta" aria-label="Ir al mando de la subasta">
        <span class="ico" aria-hidden="true">🕹</span><span>Mando</span>
      </a>
      <button class="org-btn" id="orgCartasAzar" type="button" title="Mandar cartas al azar" aria-label="Mandar cartas al azar">
        <span class="ico" aria-hidden="true">🃏</span><span>Cartas al azar</span>
      </button>
    </div>`;
}

function pedirCartasAzar() {
  return new Promise((resolve) => {
    const max = sbNombres(S).length;
    const caja = document.createElement("div");
    caja.className = "carta-modal";
    caja.setAttribute("role", "dialog");
    caja.setAttribute("aria-label", "Cartas al azar");
    caja.innerHTML = `
      <div class="carta-caja">
        <div class="carta-cabeza"><b>Cartas al azar</b><button type="button" data-cerrar aria-label="Cerrar">✕</button></div>
        <p class="micro">Se repartirán cartas al azar entre participantes distintos. Máximo ${max}.</p>
        <div class="campo" style="margin-top:10px">
          <label for="orgCantidad">¿Cuántas cartas quieres mandar?</label>
          <input id="orgCantidad" type="number" inputmode="numeric" min="1" max="${max}" step="1" value="1">
        </div>
        <div class="acciones">
          <button class="seal" id="orgMandar" type="button">Mandar cartas</button>
          <button class="seal ghost" id="orgCancelar" type="button">Cancelar</button>
        </div>
      </div>`;
    document.body.appendChild(caja);
    const cerrar = (valor) => { caja.remove(); resolve(valor); };
    caja.querySelector("[data-cerrar]").addEventListener("click", () => cerrar(null));
    caja.querySelector("#orgCancelar").addEventListener("click", () => cerrar(null));
    caja.addEventListener("click", (e) => { if (e.target === caja) cerrar(null); });
    const input = caja.querySelector("#orgCantidad");
    const mandar = () => {
      const n = Math.floor(Number(input.value));
      if (!isFinite(n) || n < 1) { aviso("Escribe cuántas cartas quieres mandar."); return; }
      cerrar(Math.min(max, n));
    };
    caja.querySelector("#orgMandar").addEventListener("click", mandar);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") mandar();
      if (e.key === "Escape") cerrar(null);
    });
    input.focus();
    input.select();
  });
}

function cuerpoFase() {
  const f = S.fase;

  if (f === "lobby") {
    const puntos = (S.puntos && S.puntos[yo]) || 0;
    return `<div class="espera"><div class="aro">★</div><h2>Ya estás dentro</h2>
      <p class="micro">Tus ${puntos} puntos son <b>${S.cartera[yo]} SC</b>.</p>
      <p class="micro">La primera puja está por comenzar.</p></div>`;
  }

  if (f === "puja") return bloquePuja();
  if (f === "revelada") return bloqueGanador();
  if (f === "abierta") return bloqueAbierta();
  if (f === "cartas") return bloqueCartasMomento();
  if (f === "acciones") {
    return `<div class="espera"><div class="aro">★</div><h2>Acciones en vivo</h2>
      <p class="micro">Mira la tele y haz las acciones que indican las cartas.</p></div>`;
  }
  if (f === "espera") {
    return `<div class="espera"><div class="aro">★</div><h2>La siguiente puja está por comenzar</h2>
      <p class="micro">Atento a tu celular.</p></div>`;
  }
  if (f === "final") {
    return `<div class="espera"><div class="aro">★</div><h2>Subasta terminada</h2><p class="micro">Gracias por jugar.</p></div>`;
  }
  return "";
}

function bloquePuja() {
  const lote = S.lotes[S.loteActual];
  if (!lote) return "";
  const habilitados = sbHabilitados(S);
  const total = habilitados.length;
  const enviadas = sbEnviados(S);
  const habilitado = habilitados.includes(yo);
  const decidido = sbYaDecidio(S, yo);
  const miPuja = (S.pujas || {})[yo];
  const sinPuja = (S.noPuja || {})[yo] === S.ronda;
  const borrador = (S.borradores || {})[yo];

  let aviso = "";
  if (!habilitado) {
    if (sbBloqueadoPereza(S, yo)) {
      aviso = `<p class="castigo-aviso">Te quedaste dormido: esta ronda no pujas.</p>`;
    } else {
      aviso = `<p class="castigo-aviso">Tienes ${S.cartera[yo] || 0} SC y la puja mínima es ${SUB.minimo} SC. Esta ronda no pujas.</p>`;
    }
  }

  let cuerpo = "";
  if (habilitado) {
    if (decidido) {
      cuerpo = miPuja
        ? `<div class="hecho">Enviaste tu puja: <b>${miPuja.monto} SC</b>. Ya no se puede cambiar.</div>`
        : sinPuja
          ? `<div class="hecho">Dijiste que no pujas esta ronda.</div>`
          : `<div class="hecho">Tu decisión de esta ronda ya está enviada.</div>`;
    } else {
      cuerpo = `
        <div class="campo" style="margin-top:14px">
          <label for="miPuja">Tu puja (mínimo ${SUB.minimo} SC · tienes ${S.cartera[yo]} SC)</label>
          <input id="miPuja" type="number" inputmode="numeric" min="${SUB.minimo}" max="${S.cartera[yo]}" step="50" value="${borrador || ""}" placeholder="0">
        </div>
        ${borrador ? `<p class="micro">Borrador guardado: <b>${borrador} SC</b>. Puedes cambiarlo o enviarlo.</p>` : ""}
        <div class="puja-acciones">
          <button class="seal" id="btnEnviarPuja" type="button">Enviar puja</button>
          <button class="seal ghost" id="btnGuardarPuja" type="button">Guardar puja</button>
          <button class="seal ghost" id="btnNoPuja" type="button">No puja</button>
        </div>
        <p class="micro">«Guardar puja» deja un borrador que puedes cambiar. «Enviar puja» cierra tu decisión y ya no se puede cambiar.</p>`;
    }
  }

  return `
    <div class="round-tag">Ronda ${S.ronda} · puja</div>
    <h2>${esc(lote.nombre)}</h2>
    <p class="micro" style="margin-bottom:8px">${esc(lote.pista)}</p>
    <div class="voto-paso"><span>${enviadas} de ${total} ya enviaron</span></div>
    ${aviso}
    ${cuerpo}`;
}

function bloqueGanador() {
  if (!S.ganador) return "";
  if (S.ganador.nombre !== yo) {
    return `<div class="espera"><div class="aro">★</div><h2>Ganó ${esc(S.ganador.nombre)}</h2>
      <p class="micro">Por ${S.ganador.monto} SC. Ahora decide su catafixia.</p></div>`;
  }

  return `
    <div class="round-tag">Ganaste</div>
    <h2>${S.ganador.monto} SC por tu regalo</h2>
    <p class="micro">Es tuyo… si no te tiembla el pulso.</p>
    <button class="seal" id="btnCambiar" type="button">Cambia tu regalo</button>
    <button class="seal ghost" id="btnQueda" type="button">Me quedo con mi regalo</button>
    <p class="micro">A ciegas: no sabes qué hay en la caja. Tu regalo se queda en la zona.</p>`;
}

function bloqueAbierta() {
  const lote = S.lotes[S.loteActual];
  if (!lote) return "";
  const esMio = S.ganador && S.ganador.nombre === yo;
  if (!esMio) {
    return `<div class="espera"><div class="aro">★</div><h2>Se abrió un regalo</h2>
      <p class="micro">${esc((lote && lote.dueno) || "")} ya vio el suyo. Espera a que continúe.</p></div>`;
  }

  const enPausa = sbPausaCatafixiaActiva(S);
  const cambio = S.catafixia && S.catafixia.eleccion === "cambio";
  return `
    <div class="round-tag">Regalo abierto</div>
    <h2>Te tocó</h2>
    <p class="note" style="margin-top:10px">${esc(lote.contenido)}</p>
    <p class="micro" style="margin-top:8px">${esc(lote.nombre)}${cambio ? " · Catafixia" : ""}</p>
    <button class="seal" id="btnListo" type="button" ${enPausa ? "disabled" : ""}>Listo para continuar</button>
    ${enPausa
      ? `<p class="micro">La tele está mostrando la cuenta atrás. En cuanto termine, podrás continuar.</p>`
      : `<p class="micro">Cuando pulses, empieza el momento de las cartas.</p>`}`;
}

function bloqueCartasMomento() {
  const esperando = (S.esperandoListo || []).includes(yo);
  const listo = (S.listos || []).includes(yo);

  if (esperando && !listo) {
    return `<div class="round-tag">Ronda ${S.ronda} · cartas</div>
      <h2>Momento de las cartas</h2>
      <p class="micro">Usa las cartas que quieras desde el botón 🃏. Cuando termines, pulsa «Ya estoy listo».</p>
      <button class="seal" id="btnYaListo" type="button">Ya estoy listo</button>
      <p class="micro">Si te queda alguna sin usar, se ejecutará sola en la siguiente ronda.</p>`;
  }
  if (esperando && listo) {
    return `<div class="espera"><div class="aro">★</div><h2>Ya estás listo</h2>
      <p class="micro">Esperando a los demás…</p></div>`;
  }
  return `<div class="espera"><div class="aro">★</div><h2>Momento de las cartas</h2>
    <p class="micro">Quienes tienen cartas están decidiendo qué usar. Espera un momento.</p></div>`;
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

  if (d.tipo === "castigo") {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">Te va a caer. No se puede usar: se cumple sola en el momento de las cartas.</p>
    </div>`;
  }

  if (!sbDisponible(S, c)) {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">Disponible en la ronda ${c.ronda}.</p>
    </div>`;
  }

  if ((c.limite || c.ronda || 1) < (S.ronda || 0)) {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">Vencida: se ejecutará sola al empezar el momento de las cartas.</p>
    </div>`;
  }

  if (S.fase !== "cartas") {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">Podrás usarla en el momento de las cartas.</p>
    </div>`;
  }

  if ((S.listos || []).includes(yo)) {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">Ya estás listo. Si no la usaste, se ejecutará sola en la siguiente ronda.</p>
    </div>`;
  }

  const lista = sbObjetivos(S, c, yo);
  if (!lista.length) {
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <p class="micro">No se puede aplicar ahora. Si no la usas, se ejecutará sola cuando venza.</p>
    </div>`;
  }

  const opciones = lista.map(o => `<option value="${esc(o.id)}">${esc(o.texto)}</option>`).join("");

  if (c.clave === "lujuria") {
    if (lista.length < 2) {
      return `<div class="puja-carta">
        <b>${esc(d.nombre)}</b>
        <p>${esc(d.texto)}</p>
        <p class="micro">Hacen falta dos jugadores con regalo para usarla.</p>
      </div>`;
    }
    const opciones2 = lista.map((o, i) => `<option value="${esc(o.id)}" ${i === 1 ? "selected" : ""}>${esc(o.texto)}</option>`).join("");
    return `<div class="puja-carta">
      <b>${esc(d.nombre)}</b>
      <p>${esc(d.texto)}</p>
      <div class="controls" style="margin:8px 0 0">
        <select id="obj-${c.id}">${opciones}</select>
        <select id="obj2-${c.id}">${opciones2}</select>
      </div>
      <button class="seal small" data-usar="${c.id}" type="button">Usar</button>
    </div>`;
  }

  return `<div class="puja-carta">
    <b>${esc(d.nombre)}</b>
    <p>${esc(d.texto)}</p>
    <select id="obj-${c.id}">${opciones}</select>
    <button class="seal small" data-usar="${c.id}" type="button">Usar</button>
  </div>`;
}

function enlazar() {
  document.querySelectorAll("[data-soy]").forEach(b => {
    b.addEventListener("click", () => {
      yo = b.dataset.soy;
      localStorage.setItem("nv_yo", yo);
      talVezRegistrar();
      ultimoHtml = "";
      pintar();
    });
  });

  const orgEmergencia = document.getElementById("orgEmergencia");
  if (orgEmergencia) orgEmergencia.addEventListener("click", async () => {
    const e = sbPrimeraEmergencia(S);
    if (!e) return;
    if (e.confirmar && !confirm(e.confirmar)) return;
    orgEmergencia.disabled = true;
    try {
      const res = await sbHacerEmergencia(store, S);
      aviso(res ? e.hecho : "No se pudo: revisa el estado.");
    } catch (err) {
      aviso("No se pudo: revisa la conexión.");
    }
    orgEmergencia.disabled = false;
    pintar();
  });

  const orgCartasAzar = document.getElementById("orgCartasAzar");
  if (orgCartasAzar) orgCartasAzar.addEventListener("click", async () => {
    const cantidad = await pedirCartasAzar();
    if (!cantidad) return;
    orgCartasAzar.disabled = true;
    try {
      const reparto = await sbCartasAlAzar(store, cantidad);
      if (!reparto || !reparto.length) {
        aviso("No se pudieron mandar las cartas.");
      } else {
        const texto = reparto.map(r =>
          `${(SUB.cartas[r.clave] || {}).nombre || r.clave} → ${r.dueno}`
        ).join(" · ");
        aviso("Cartas enviadas: " + texto, 5000);
      }
    } catch (err) {
      aviso("No se pudieron mandar las cartas.");
    }
    orgCartasAzar.disabled = false;
    pintar();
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

  const leerMonto = () => {
    const campo = document.getElementById("miPuja");
    return campo ? Number(campo.value) : NaN;
  };

  const guardarBtn = document.getElementById("btnGuardarPuja");
  if (guardarBtn) guardarBtn.addEventListener("click", async () => {
    const v = leerMonto();
    if (!v) { aviso("Escribe cuánto pujas."); return; }
    const res = await sbGuardarPuja(store, yo, v);
    aviso(res
      ? `Borrador guardado: ${Math.floor(v)} SC.`
      : `No se pudo guardar: mínimo ${SUB.minimo} SC y máximo ${S.cartera[yo]} SC.`);
  });

  const enviarBtn = document.getElementById("btnEnviarPuja");
  if (enviarBtn) enviarBtn.addEventListener("click", async () => {
    const v = leerMonto();
    if (!v) { aviso("Escribe cuánto pujas."); return; }
    const res = await sbEnviarPuja(store, yo, v);
    aviso(res
      ? `Puja enviada: ${Math.floor(v)} SC.`
      : `No se pudo enviar: mínimo ${SUB.minimo} SC y máximo ${S.cartera[yo]} SC.`);
  });

  const noPujaBtn = document.getElementById("btnNoPuja");
  if (noPujaBtn) noPujaBtn.addEventListener("click", async () => {
    if (!confirm("¿Seguro que no pujas esta ronda? Ya no se puede cambiar.")) return;
    const res = await sbNoPuja(store, yo);
    aviso(res ? "No pujas esta ronda." : "No se pudo: revisa el estado de la ronda.");
  });

  const cambiar = document.getElementById("btnCambiar");
  if (cambiar) cambiar.addEventListener("click", async () => {
    const res = await sbCatafixia(store, yo, true);
    aviso(res ? "Regalo cambiado." : "No se pudo cambiar.");
  });

  const queda = document.getElementById("btnQueda");
  if (queda) queda.addEventListener("click", async () => {
    const res = await sbCatafixia(store, yo, false);
    aviso(res ? "Te quedaste con tu regalo." : "No se pudo.");
  });

  const listoBtn = document.getElementById("btnListo");
  if (listoBtn) listoBtn.addEventListener("click", async () => {
    const res = await sbContinuar(store, yo);
    aviso(res ? "Momento de las cartas." : "No se pudo: espera a que termine la pausa.");
  });

  const yaListoBtn = document.getElementById("btnYaListo");
  if (yaListoBtn) yaListoBtn.addEventListener("click", async () => {
    const res = await sbYaListo(store, yo);
    aviso(res ? "Ya estás listo." : "No se pudo: revisa el estado de la ronda.");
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
