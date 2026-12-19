/* ============================================================
   Panel del organizador
   ============================================================ */

let store = null;
let E = null;
let C = CONTENIDO;
let GENTE = {};
let MISIONES = {};
let EVENTOS = {};
let VOTOS = {};
let pestana = "juego";
let ultimoHtml = "";
let ultimoAviso = null;
let ordenarTimer = null;
let contenidoListo = false;
let especialAgotadaAdmin = null;
const datosListos = { estado: false, gente: false, votos: false };

const app = () => document.getElementById("app");

/* ---------- direcciones ---------- */

function urlBase() {
  const limpio = location.href.split(/[?#]/)[0];
  return limpio.replace(/[^/]*$/, "");
}
function conDemo(url) {
  if (!modoDemo()) return url;
  return url + (url.includes("?") ? "&" : "?") + "demo=1";
}
function urlInvitado() { return conDemo(urlBase() + "index.html"); }
function urlTele() { return conDemo(urlBase() + "tele.html"); }
function urlMando() { return conDemo(urlBase() + "mando.html"); }
function urlSubasta() { return conDemo(urlBase() + "subasta.html"); }

/* ---------- arranque ---------- */

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  store.estado((est) => {
    if (!est) {
      store.setEstado({
        titulo: "Nochebuena 2026",
        fase: "lobby", ronda: 0, minutos: 10,
        gente: [], alexa: null, guion: null
      }).catch(() => {});
      return;
    }
    E = est;
    datosListos.estado = true;
    if (contenidoListo && necesitaRondaEspecial(E)) asegurarRondaEspecial(store, C).catch(() => {});
    reconciliarAvisoRonda(store, E);
    mirarCierreAdmin();
    mirarSubasta();
    pintar();
  });
  store.contenido((doc) => {
    C = contenidoDeDoc(doc);
    contenidoListo = true;
    if (necesitaRondaEspecial(E)) asegurarRondaEspecial(store, C).catch(() => {});
    pintar();
  });
  store.gente((todos) => { GENTE = todos || {}; datosListos.gente = true; mirarCierreAdmin(); mirarSubasta(); pintar(); });
  store.misiones((todas) => { MISIONES = todas || {}; pintar(); });
  store.votos((todos) => { VOTOS = todos || {}; datosListos.votos = true; mirarCierreAdmin(); mirarSubasta(); pintar(); });
  store.eventos((todos) => {
    EVENTOS = todos || {};
    if (pestana === "registro") pintar();
  });

  ordenarTimer = setInterval(() => {
    if (E && E.fase === "jugando" && relojAgotado(E) && !esRondaEspecial(rondaDe(E, E.ronda))) {
      avanzarSiToca(store, E, "admin");
    }
    if (E && E.avisoTarde) acomodarTarde();
  }, 3000);

  setInterval(actualizarReloj, 1000);
  setTimeout(() => { if (!E) pintar(); }, 2000);
}

/* ---------- pintura ---------- */

function pintar() {
  if (!store) return;
  if (!E) return;
  if (document.activeElement &&
      /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) &&
      app().contains(document.activeElement)) {
    return;
  }

  const html = panel();
  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
  }
  actualizarReloj();
}

function panel() {
  return `
    ${cabecera()}
    <div class="tabs" role="tablist">
      ${[["juego", "Juego"], ["gente", "Invitados"], ["contenido", "Contenido"], ["registro", "Registro"]]
        .map(([k, t]) => `<button data-tab="${k}" class="${pestana === k ? "on" : ""}" role="tab" aria-selected="${pestana === k}">${t}</button>`).join("")}
    </div>
    ${pestana === "juego" ? vistaJuego()
      : pestana === "gente" ? vistaGente()
      : pestana === "contenido" ? vistaContenido()
      : vistaRegistro()}`;
}

function cabecera() {
  const fase = !E.fase || E.fase === "lobby" ? "Sin empezar"
    : E.fase === "jugando" ? "En juego"
    : E.fase === "pausa" ? "En pausa" : "Terminado";
  const conectados = (E.gente || []).filter(n => {
    const d = GENTE[claveGente(n)] || {};
    return Date.now() - (d.visto || 0) < 120000;
  }).length;
  const n = (E.gente || []).length;
  return `
    <div class="admin-head">
      <div>
        <h1>${esc(E.titulo || "Nochebuena 2026")}</h1>
        <p>${fase} · ${E.fase === "jugando" || E.fase === "pausa" ? `ronda ${E.ronda} de ${totalRondas()} · ` : ""}${n} invitados · ${conectados} conectados</p>
      </div>
      <div class="admin-clock">
        ${esRondaDeVoto(rondaDe(E, E.ronda)) && !inicioRevelado(E, E.ronda)
          ? `<b class="voto">Votación</b>`
          : `<b id="relojAdmin">${fmtReloj(restanteRonda(E))}</b>
             <span>${E.fase === "jugando" ? "Corriendo" : E.fase === "pausa" ? "En pausa" : "Reloj"}</span>`}
      </div>
    </div>`;
}

function totalRondas() {
  return E && E.guion ? E.guion.rondas.length : (E && E.rondas) || 0;
}

/* ---------- pestaña Juego ---------- */

function vistaJuego() {
  if (!E.fase || E.fase === "lobby") return vistaLobby();
  if (E.fase === "final") return vistaFinal();
  return vistaMarcha();
}

function vistaLobby() {
  const n = (E.gente || []).length;
  const falta = faltantes(C, n);
  return `
    <div class="grid">
      <section class="panel wide">
        <h2>Preparar la partida <span>Paso 1</span></h2>
        <p class="lead">Anota a todos, revisa el contenido y arranca. Las rondas normales avanzan solas; las especiales esperan a su botón.</p>
        <div class="fila">
          <div class="campo" style="max-width:220px">
            <label for="minutos">Minutos por ronda</label>
            <select id="minutos">
              ${[5, 8, 10, 12, 15, 20].map(m => `<option value="${m}" ${(E.minutos || 10) === m ? "selected" : ""}>${m} minutos</option>`).join("")}
            </select>
          </div>
          <div class="campo" style="max-width:260px">
            <label for="titulo">Título de la noche</label>
            <input id="titulo" value="${esc(E.titulo || "Nochebuena 2026")}" maxlength="40">
          </div>
          <button class="btn gold" id="empezar" ${n < MIN_GENTE ? "disabled" : ""}>Empezar la partida</button>
        </div>
        <p class="micro">${n < MIN_GENTE
          ? `Faltan invitados: se juega con ${MIN_GENTE} como mínimo.`
          : `${n} invitados · ${2 * n + 5} rondas · ${n} búsquedas, ${n} retos, 3 votaciones y 2 rondas especiales (preguntas abiertas y castigos).`}</p>
        ${falta.length
          ? `<div class="warnbox" style="margin-top:10px">Antes de empezar, agrega contenido: ${falta.map(f => `${f.falta} ${f.nombre.toLowerCase()}`).join(", ")}.</div>`
          : `<p class="micro" style="color:#7ee0b4">Contenido suficiente${n ? " para " + n + " invitados" : ""}.</p>`}
      </section>

      ${panelInvitados()}
      ${panelRondasSubasta()}
      ${panelQR()}
      ${panelContenidoResumen()}
      ${panelTele()}
      ${panelMando()}
    </div>`;
}

function vistaMarcha() {
  const r = rondaDe(E, E.ronda);
  const especial = esRondaEspecial(r);
  return `
    <div class="controls">
      <button class="btn ${E.fase === "pausa" ? "gold" : ""}" id="pausar">
        ${E.fase === "pausa" ? "Reanudar" : "Pausar"}
      </button>
      <button class="btn" id="anterior" ${E.ronda <= 1 ? "disabled" : ""}>← Ronda anterior</button>
      <button class="btn" id="siguiente" ${especial ? "disabled" : ""}>Siguiente ronda →</button>
      <button class="btn" id="mas2">+2 min</button>
      <button class="btn" id="mas5">+5 min</button>
      <button class="btn" id="campana">🔔 Tocar campana</button>
      <button class="btn" id="reiniciar">Volver a jugar</button>
      <button class="btn danger" id="terminar">Terminar</button>
    </div>

    <div class="grid">
      ${esRondaDeVoto(r) ? panelVoto(r) : ""}
      ${esRondaAbierta(r) ? panelAbierta(r) : ""}
      ${esRondaCastigos(r) ? panelCastigosRonda(r) : ""}
      <section class="panel wide">
        <h2>Ronda ${E.ronda} de ${totalRondas()} <span>${etiquetaLarga(r)}</span></h2>
        <p class="lead">${descripcionRonda(r)}</p>
        <div class="fila" style="margin-top:6px">
          <div class="campo" style="max-width:220px">
            <label for="minutos">Minutos por ronda (siguientes)</label>
            <select id="minutos">
              ${[5, 8, 10, 12, 15, 20].map(m => `<option value="${m}" ${(E.minutos || 10) === m ? "selected" : ""}>${m} minutos</option>`).join("")}
            </select>
          </div>
          <button class="btn" id="guardarMinutos">Guardar</button>
          <a class="btn line" href="${urlTele()}" target="_blank" rel="noopener">Abrir pantalla de tele</a>
        </div>
      </section>

      ${panelRondasSubasta()}
      ${panelGentePuntos()}
      ${panelMisiones()}
      ${panelCastigos()}
      ${panelAlexa()}
      ${panelQR()}
      ${panelMando()}
      ${panelGuion()}
    </div>`;
}

function vistaFinal() {
  const filas = tablaPuntos(GENTE);
  return `
    <div class="grid">
      <section class="panel wide">
        <h2>Fin de la partida <span>Resultados</span></h2>
        <div class="tablewrap">
          <table class="tabla">
            <thead><tr><th>#</th><th>Invitado</th><th>Búsquedas</th><th>Misiones</th><th>Atrapó</th><th>Preguntas abiertas</th><th>Castigos en ronda</th><th>Títulos</th><th>Total</th></tr></thead>
            <tbody>${filas.map((f, i) => {
              const d = desglosePuntos(GENTE[claveGente(f.nombre)]);
              const titulos = titulosDe(f.nombre, E, VOTOS);
              return `<tr><td>${i + 1}</td><td>${esc(f.nombre)}</td><td>${d.busqueda}</td><td>${d.mision}</td><td>${d.atrapado}</td><td>${d.abierta}</td><td>${d.castigosRonda}</td><td>${titulos.length || "—"}</td><td><b>${f.puntos}</b></td></tr>`;
            }).join("")}</tbody>
          </table>
        </div>
        ${panelTitulosFinal()}
        <div class="controls" style="margin-top:14px">
          <a class="btn gold" href="${urlSubasta()}" target="_blank" rel="noopener" style="text-decoration:none">Ir a la subasta</a>
          <button class="btn" id="reiniciarFinal">Volver a jugar (conserva puntos)</button>
          <button class="btn gold" id="nuevaPartida">Nueva partida (borra puntos)</button>
          <button class="btn danger" id="volverLobby">Volver al inicio sin borrar</button>
        </div>
      </section>
      ${panelRondasSubasta()}
      ${panelQR()}
      ${panelTele()}
    </div>`;
}

/* ---------- paneles ---------- */

function panelTitulosFinal() {
  const rondas = ((E.guion && E.guion.rondas) || [])
    .filter(esRondaDeVoto)
    .filter(r => inicioRevelado(E, r.n));

  if (!rondas.length) return "";

  return `
    <div class="titulos-noche">
      <h3>Títulos de la noche <span>${rondas.length} votaciones</span></h3>
      <p class="micro">Quién se llevó cada categoría, ronda por ronda. Los empates comparten el título.</p>
      ${rondas.map(r => `
        <div class="titulos-ronda">
          <b>${esc(NOMBRES_VOTO[r.clase] || "Votación")} · ronda ${r.n}</b>
          <ul>
            ${contarCategorias(r, votosDeRonda(VOTOS, E, r.n)).map(x => `
              <li>
                <span>${esc(x.categoria)}</span>
                <b>${x.ganadores.length ? x.ganadores.map(esc).join(" · ") : "Sin votos"}</b>
              </li>`).join("")}
          </ul>
        </div>`).join("")}
    </div>`;
}

function panelInvitados() {
  const nombres = E.gente || [];
  const enJuego = E.fase === "jugando" || E.fase === "pausa";
  const cerrado = E.fase === "final";
  return `
    <section class="panel">
      <h2>Invitados <span>${nombres.length} de ${MAX_GENTE}</span></h2>
      <p class="lead">Agrega los nombres tal como los conocen. Cada quien elige el suyo en su teléfono.</p>
      ${cerrado
        ? `<p class="micro">La partida terminó: la lista queda cerrada para la subasta.</p>`
        : nombres.length < MAX_GENTE ? `
      <form class="fila" id="formGente">
        <div class="campo" style="flex:1">
          <label for="nuevoNombre">Agregar invitado</label>
          <input id="nuevoNombre" maxlength="18" placeholder="Nombre" autocomplete="off">
        </div>
        <button class="btn gold" type="submit">Agregar</button>
      </form>` : `<p class="micro">Llegaste al máximo de ${MAX_GENTE}.</p>`}
      <ul class="roster" style="margin-top:12px">
        ${nombres.map(n => {
          const d = GENTE[claveGente(n)] || {};
          const dentro = Date.now() - (d.visto || 0) < 120000;
          return `<li class="${dentro ? "in" : ""}">
            <span class="dot"></span>
            <span class="nm">${esc(n)}${d.tarde ? " · tarde" : ""}</span>
            <span class="tag">${dentro ? "Conectado" : d.entro ? "Sin abrir" : "Sin entrar"}</span>
            ${!enJuego && !cerrado ? `<button class="btn small line" data-quitar="${esc(n)}" title="Quitar">✕</button>` : ""}
          </li>`;
        }).join("") || `<li><span class="tag">Todavía no hay invitados.</span></li>`}
      </ul>
      ${enJuego ? `<p class="micro">Si agregas a alguien ahora, entra tarde: espera la ronda actual y recibe una búsqueda al final.</p>` : ""}
    </section>`;
}

function panelGentePuntos() {
  const filas = tablaPuntos(GENTE);
  return `
    <section class="panel">
      <h2>Puntos <span>${filas.length} jugando</span></h2>
      ${filas.length ? `<table class="tabla">
        <thead><tr><th>Invitado</th><th>Total</th></tr></thead>
        <tbody>${filas.map(f => {
          const d = GENTE[claveGente(f.nombre)] || {};
          const dentro = Date.now() - (d.visto || 0) < 120000;
          return `<tr><td>${dentro ? "● " : ""}${esc(f.nombre)}</td><td><b>${f.puntos}</b></td></tr>`;
        }).join("")}</tbody>
      </table>` : `<p class="micro">Todavía nadie se ha registrado.</p>`}
    </section>`;
}

function panelMisiones() {
  const partida = (E && E.partida) || 0;
  const activas = Object.values(MISIONES).filter(m => m.estado === "activa" && (m.partida || 0) === partida);
  return `
    <section class="panel">
      <h2>Misiones activas <span>${activas.length}</span></h2>
      ${activas.length ? activas.map(m => `
        <div class="mision-item">
          <div class="quien"><b>${esc(m.a)}</b> + <b>${esc(m.b)}</b> → víctima <b>${esc(m.victima || "sin asignar")}</b></div>
          <strong>${esc((C.misiones[m.mision] || ["Misión"])[0])}</strong>
          <div class="controls" style="margin:8px 0 0">
            <button class="btn small" data-mision-ok="${m.id}">Cumplida</button>
            <button class="btn small line" data-mision-mal="${m.id}">Atrapada</button>
          </div>
        </div>`).join("")
      : `<p class="micro">No hay misiones abiertas. Se crean solas cuando alguien encuentra a su amigo.</p>`}
    </section>`;
}

function panelVoto(r) {
  const esperados = votantesEsperados(E, GENTE);
  const listos = votosDeRonda(VOTOS, E, r.n).filter(v => v.listo).length;
  const revelando = !!inicioRevelado(E, r.n);
  const pct = esperados ? Math.round((listos / esperados) * 100) : 0;

  return `
    <section class="panel wide">
      <h2>Votación <span>${esc(NOMBRES_VOTO[r.clase] || "ronda de votos")}</span></h2>
      <p class="lead">Todos votan desde su celular, en secreto. La ronda cierra sola cuando vota el último; si alguien no vota, ciérrala tú.</p>
      <div class="cuenta-voto"><b>${listos}</b> de ${esperados} ya votaron</div>
      <div class="barra"><i style="width:${pct}%"></i></div>
      <div class="controls" style="margin:12px 0 0">
        <button class="btn gold" id="cerrarVoto" ${revelando ? "disabled" : ""}>
          ${revelando ? "Resultados en curso" : "Cerrar votación"}
        </button>
        <button class="btn" id="repetirVoto" ${revelando ? "disabled" : ""}>Repetir selección</button>
      </div>
      ${revelando
        ? `<p class="micro" style="color:#7ee0b4">Revelación en curso: sale en la tele y en cada celular.</p>`
        : `<p class="micro">Repetir la selección cambia las categorías de esta ronda y borra los votos que ya haya.</p>`}
      <div class="voto-cats">
        ${(r.categorias || []).map(c => `<span>${esc(c)}</span>`).join("")}
      </div>
    </section>`;
}

function panelAbierta(r) {
  const ab = E.abierta;
  const activa = ab && ab.ronda === E.ronda && (ab.partida || 0) === (E.partida || 0);
  if (!activa) {
    return `
      <section class="panel">
        <h2>Preguntas abiertas <span>Preparando</span></h2>
        <p class="micro">La ronda se prepara en un momento.</p>
      </section>`;
  }
  const orden = Array.isArray(ab.orden) ? ab.orden : [];
  const actual = orden[ab.turno] || null;
  const agotada = relojAgotado(E);
  return `
    <section class="panel">
      <h2>Preguntas abiertas <span>Turno ${Math.min((ab.turno || 0) + 1, orden.length)} de ${orden.length}</span></h2>
      <p class="lead">Se hace una pregunta a la vez y todos contestan en voz alta, en el orden que marca la app. La persona en turno pulsa «Ya contesté» en su celular y pasa la siguiente; cuando terminan todos, cambia la pregunta. Aquí no se salta la ronda.</p>
      <div class="castigo"><em>${esc(textoPreguntaAbierta(C, ab))}</em><b>${actual ? esc(actual) : "—"}</b></div>
      <p class="micro" style="margin-top:8px">${agotada
        ? (actual ? `Se acabó el tiempo: la ronda espera a que ${esc(actual)} pulse «Ya contesté».` : "Se acabó el tiempo: cerrando la ronda.")
        : actual ? `Contesta ${esc(actual)}; al pulsar «Ya contesté» sigue la siguiente persona.` : "Eligiendo turno."}</p>
      <ul class="abierta-orden">
        ${orden.map((n, i) => `<li class="${i < ab.turno ? "hecho" : i === ab.turno ? "ahora" : ""}">
          <span>${i + 1}</span><b>${esc(n)}</b>
          <em>${i < ab.turno ? "Ya contestó" : i === ab.turno ? (agotada ? "En turno · esperando" : "En turno") : "En espera"}</em>
        </li>`).join("")}
      </ul>
      <p class="micro">Al cerrar, todos reciben +3 puntos por honestidad y falta de decoro.</p>
    </section>`;
}

function textoBloqueoCastigo(cr) {
  if (!cr || !cr.quien) return "";
  const falta = faltaBloqueoCastigo(cr);
  const agotada = E ? relojAgotado(E) : false;
  if (agotada) {
    return falta > 0
      ? `Se acabó el tiempo. El botón de ${cr.quien} se desbloquea en ${fmtReloj(falta)} y la ronda espera a que pulse «Ya lo hice».`
      : `Se acabó el tiempo. La ronda espera a que ${cr.quien} pulse «Ya lo hice».`;
  }
  if (falta > 0) return `El botón de ${cr.quien} está bloqueado: faltan ${fmtReloj(falta)}.`;
  return `${cr.quien} ya puede pulsar «Ya lo hice» en su celular.`;
}

function panelCastigosRonda(r) {
  const cr = E.castigoRonda;
  const activo = cr && cr.ronda === E.ronda && (cr.partida || 0) === (E.partida || 0);
  if (!activo) {
    return `
      <section class="panel">
        <h2>Ronda de castigos <span>Preparando</span></h2>
        <p class="micro">La ronda se prepara en un momento.</p>
      </section>`;
  }
  return `
    <section class="panel">
      <h2>Ronda de castigos <span>${cr.serial ? "Asignación " + cr.serial : "Al azar"}</span></h2>
      <p class="lead">Un castigo rápido al azar por persona, sin repetir hasta que pasen todas. La persona asignada lo hace y pulsa «Ya lo hice» en su celular; su botón queda bloqueado 1 minuto. Aquí no se salta la ronda.</p>
      <div class="castigo"><em>${esc(textoCastigoRonda(C, cr))}</em><b>${esc(cr.quien || "—")}</b></div>
      <p class="micro" id="castigoLock" style="margin-top:8px">${esc(textoBloqueoCastigo(cr))}</p>
      ${Array.isArray(cr.ya) && cr.ya.length ? `<p class="micro">Ya pasaron por castigo en este ciclo: ${cr.ya.map(esc).join(", ")}.</p>` : ""}
      <p class="micro">Al cerrar la ronda, todos reciben +3 puntos por su buen y ridículo desempeño.</p>
    </section>`;
}

function panelCastigos() {
  return `
    <section class="panel">
      <h2>Castigos <span>Al azar o a dedo</span></h2>
      <p class="lead">Se avisan en la carta del invitado, sin restar puntos. El sorteo respeta el historial: primero lo de la familia sin usar, luego lo actual y al final lo ya usado. Los rápidos también salen en la ronda de castigos; los largos solo se mandan desde aquí.</p>
      ${E.ultimoCastigo ? `<div class="castigo"><em>${esc(E.ultimoCastigo.texto)}</em><b>${esc(E.ultimoCastigo.quien)}</b></div>` : ""}
      <button class="btn" id="castigoAzar" style="margin-top:8px">🎲 Sortear castigo</button>
      <div class="fila" style="margin-top:8px">
        <div class="campo" style="flex:1">
          <label for="castigoQuien">Aplicar a</label>
          <select id="castigoQuien">${(E.gente || []).map(n => `<option>${esc(n)}</option>`).join("")}</select>
        </div>
        <button class="btn gold" id="castigoEspecial">Castigo especial</button>
      </div>
    </section>`;
}

function panelAlexa() {
  return `
    <section class="panel">
      <h2>Campana <span>Alexa</span></h2>
      <div class="alexa">
        <span class="led${E.alexa ? "" : " off"}"></span>
        <div>
          <b>${E.alexa ? "Rutina enlazada" : "Sin enlazar"}</b>
          <small>${E.alexa ? "Suena una sola vez por ronda, la toque quien la toque." : "Pega el link de la rutina de Virtual Smart Home."}</small>
        </div>
      </div>
      <div class="campo">
        <label for="alexaUrl">Link de la rutina</label>
        <input id="alexaUrl" value="${esc(E.alexa || "")}" placeholder="https://…" inputmode="url">
      </div>
      <div class="controls" style="margin-top:10px">
        <button class="btn" id="guardarAlexa">Guardar link</button>
        <button class="btn line" id="probarAlexa" ${E.alexa ? "" : "disabled"}>Probar ahora</button>
      </div>
      <p class="micro">La tele y este panel se turnan para tocarla: nunca suena dos veces.</p>
    </section>`;
}

function panelQR() {
  const url = urlInvitado();
  const svg = qrSvg(url);
  return `
    <section class="panel">
      <h2>Código QR <span>Uno para todos</span></h2>
      <div class="qrwrap">
        ${svg ? `<div class="qr" style="width:130px;height:130px">${svg}</div>` : ""}
        <div class="qrtext">
          <b>Escanéalo una vez</b>
          Cada invitado elige su nombre y el teléfono lo recuerda.
          <div class="qrurl">${esc(url)}</div>
        </div>
      </div>
      <button class="btn ${E.teleQr ? "gold" : "line"}" id="teleQr" style="margin-top:10px">
        ${E.teleQr ? "Ocultar QR de la tele" : "Mostrar QR en la tele"}
      </button>
      <p class="micro">${E.teleQr
        ? "El QR y las indicaciones están a la vista en la tele."
        : "En la tele, el QR y las indicaciones salen solo cuando los pides aquí."}</p>
    </section>`;
}

function panelTele() {
  return `
    <section class="panel">
      <h2>Pantalla de tele <span>HDMI</span></h2>
      <p class="lead">Ábrela en la computadora conectada a la tele. Muestra el título, la ronda, el reloj y el marcador; nunca los secretos.</p>
      <a class="btn gold" href="${urlTele()}" target="_blank" rel="noopener">Abrir pantalla de tele</a>
      <div class="qrurl" style="margin-top:10px">${esc(urlTele())}</div>
    </section>`;
}

function panelMando() {
  const url = urlMando();
  const svg = qrSvg(url);
  return `
    <section class="panel">
      <h2>Mando del celular <span>Botones grandes</span></h2>
      <p class="lead">Para manejar la partida desde tu teléfono: pausar, avanzar, sumar minutos, cerrar la votación y mandar castigos.</p>
      <a class="btn gold" href="${url}" target="_blank" rel="noopener">Abrir el mando</a>
      <div class="qrwrap" style="margin-top:10px">
        ${svg ? `<div class="qr" style="width:104px;height:104px">${svg}</div>` : ""}
        <div class="qrtext">
          <b>Escanéalo y abre el mando</b>
          <div class="qrurl">${esc(url)}</div>
        </div>
      </div>
    </section>`;
}

function panelContenidoResumen() {
  const n = (E.gente || []).length || MIN_GENTE;
  const falta = faltantes(C, n);
  return `
    <section class="panel">
      <h2>Contenido <span>${n} invitados</span></h2>
      ${falta.length
        ? `<div class="warnbox">Faltan: ${falta.map(f => `<b>${f.falta} ${f.nombre.toLowerCase()}</b>`).join(", ")}.</div>`
        : `<p class="micro" style="color:#7ee0b4">Todo alcanza para ${n} invitados.</p>`}
      <div class="counts" style="margin-top:10px">
        ${Object.keys(NECESITA).map(k => {
          const pide = NECESITA[k](n);
          const hay = (C[k] || []).length;
          return `<div><span class="k">${NOMBRES_CONTENIDO[k]}</span><b class="${hay < pide ? "low" : ""}">${hay} <em>de ${pide}</em></b></div>`;
        }).join("")}
      </div>
      <button class="btn line" data-tab="contenido" style="margin-top:10px">Editar contenido</button>
    </section>`;
}

function textoPreviewSubasta(n, r) {
  if (!n) return "Falta anotar invitados para calcular los regalos.";
  const lotes = n * r;
  const cajas = n;
  const total = n * (r + 1);
  return `${n} invitados · ${r} ${r === 1 ? "ronda" : "rondas"} de subasta → ${lotes} ${lotes === 1 ? "lote" : "lotes"} + ${cajas} ${cajas === 1 ? "caja" : "cajas"} = ${total} regalos.`;
}

function panelRondasSubasta() {
  const n = (E.gente || []).length;
  const r = Math.min(3, Math.max(1, Number(E.rondasSubasta) || 1));
  return `
    <section class="panel">
      <h2>Subasta <span>Rondas</span></h2>
      <p class="lead">Cuántas rondas de puja habrá al terminar la partida. Cada invitado recibe un lote por ronda, más una caja de catafixia. Si la subasta ya empezó, el cambio se aplica al reiniciarla.</p>
      <div class="campo" style="max-width:220px">
        <label for="rondasSubasta">Rondas de la subasta</label>
        <select id="rondasSubasta">
          ${[1, 2, 3].map(x => `<option value="${x}" ${r === x ? "selected" : ""}>${x} ${x === 1 ? "ronda" : "rondas"}</option>`).join("")}
        </select>
      </div>
      <p class="micro" id="previewSubasta">${textoPreviewSubasta(n, r)}</p>
    </section>`;
}

function panelGuion() {
  const rondas = (E.guion && E.guion.rondas) || [];
  return `
    <section class="panel wide">
      <h2>Guion completo <span>${rondas.length} rondas</span></h2>
      <p class="lead">Solo lo ve el organizador. La fila dorada es la ronda que corre.</p>
      <div class="tablewrap">
        <table class="script">
          <thead><tr><th>#</th><th>Tipo</th><th>Quién</th><th>Asignación</th></tr></thead>
          <tbody>${rondas.map(r => {
            const clasePill = r.tipo === "busqueda" ? "search"
              : r.tipo === "personal" ? "person"
              : r.tipo === "voto" ? "vote"
              : r.tipo === "abierta" ? "open"
              : r.tipo === "castigos" ? "punish" : "group";
            const nombrePill = r.tipo === "busqueda" ? "Búsqueda"
              : r.tipo === "personal" ? "Personal"
              : r.tipo === "voto" ? "Votación"
              : r.tipo === "abierta" ? "Preguntas abiertas"
              : r.tipo === "castigos" ? "Castigos" : "Grupo";
            const quien = r.tipo === "busqueda" ? r.busca : "Todos";
            return `<tr class="${r.n === E.ronda ? "now" : ""}">
            <td><b>${r.n}</b></td>
            <td><span class="pill ${clasePill}">${nombrePill}</span></td>
            <td class="name">${esc(quien)}</td>
            <td>${textoAsignacion(r)}</td>
          </tr>`;
          }).join("")}</tbody>
        </table>
      </div>
    </section>`;
}

function etiquetaLarga(r) {
  if (!r) return "";
  if (r.tipo === "busqueda") return "búsqueda · " + (r.modo === "locura" ? "locura" : "pregunta");
  if (r.tipo === "personal") return "retos personales";
  if (r.tipo === "voto") return "votación · " + String(NOMBRES_VOTO[r.clase] || "").toLowerCase();
  if (r.tipo === "abierta") return "preguntas abiertas";
  if (r.tipo === "castigos") return "ronda de castigos";
  return "reto de grupo";
}

function descripcionRonda(r) {
  if (!r) return "Preparando la siguiente ronda.";
  if (r.tipo === "busqueda") {
    return `${r.busca} busca a ${r.amigo}. El resto solo responde con su seña.`;
  }
  if (r.tipo === "personal") {
    return "Cada invitado tiene un reto distinto. Nadie más ve el de los demás.";
  }
  if (r.tipo === "voto") {
    return "Todos votan en secreto desde el celular, una persona por categoría. Al último voto se revelan los resultados en la tele y en cada teléfono.";
  }
  if (r.tipo === "abierta") {
    return "Ronda fija: se hace una pregunta abierta a la vez y todos contestan en voz alta, en el orden que marca la app. Cada quien pulsa «Ya contesté» al terminar. Si se acaba el tiempo, la ronda espera a la persona en turno; no se salta desde el panel. Al cerrar, todos reciben +3 puntos por honestidad y falta de decoro.";
  }
  if (r.tipo === "castigos") {
    return "Ronda fija: un castigo rápido al azar por persona, sin repetir hasta que pasen todas. La persona asignada lo hace y pulsa «Ya lo hice»; su botón se desbloquea al minuto. Si se acaba el tiempo, la ronda espera a la persona en turno; no se salta desde el panel. Al cerrar, todos reciben +3 puntos por su buen y ridículo desempeño.";
  }
  return (C.grupales[r.grupal] || "");
}

function textoAsignacion(r) {
  if (r.tipo === "busqueda") return `Busca a <b>${esc(r.amigo)}</b> · ${r.modo === "locura" ? "locura" : "pregunta"}${r.tardia ? " · tarde" : ""}`;
  if (r.tipo === "personal") return "Reto personal distinto";
  if (r.tipo === "voto") return `${(r.categorias || []).length} categorías · ${(r.categorias || []).slice(0, 3).map(esc).join(", ")}…`;
  if (r.tipo === "abierta") return "Pregunta sorpresa · contestan por turnos";
  if (r.tipo === "castigos") return "Castigo rápido al azar · sin repetir hasta que pasen todas";
  return esc((C.grupales[r.grupal] || "").slice(0, 46)) + "…";
}

/* ---------- pestaña Invitados ---------- */

function vistaGente() {
  return `<div class="grid">${panelInvitados()}${panelGentePuntos()}</div>`;
}

/* ---------- pestaña Contenido ---------- */

function vistaContenido() {
  const n = (E.gente || []).length || MIN_GENTE;
  const claves = Object.keys(NECESITA).concat(["castigosLargos"]);
  return `
    <section class="panel wide">
      <h2>Contenido de la fiesta <span>${n} invitados</span></h2>
      <p class="lead">Una actividad por línea. Se guarda en la base y todos los teléfonos la leen al instante. Las propuestas de la familia van primero en cada lista y se usan antes que las actuales.</p>
      ${faltantes(C, n).length
        ? `<div class="warnbox">Faltan: ${faltantes(C, n).map(f => `<b>${f.falta} ${f.nombre.toLowerCase()}</b>`).join(", ")}.</div>`
        : `<p class="micro" style="color:#7ee0b4">Contenido suficiente${n ? " para " + n + " invitados" : ""}.</p>`}
    </section>
    ${panelHistorial()}
    ${claves.map(k => editorContenido(k, n)).join("")}`;
}

function itemsDeHistorial(clave) {
  if (clave === "castigos") return (C.castigos || []).concat(C.castigosLargos || []);
  return C[clave] || [];
}

function panelHistorial() {
  const usados = normalizarUsados(E && E.usados);
  const filas = Object.keys(NECESITA).map(k => {
    const items = itemsDeHistorial(k);
    const clavesItems = new Set(items.map(claveItem));
    const usadas = (usados[k] || []).filter(cl => clavesItems.has(cl)).length;
    return {
      nombre: k === "castigos" ? "Castigos (rápidos y largos)" : NOMBRES_CONTENIDO[k],
      usadas,
      total: items.length
    };
  });
  const totalUsadas = filas.reduce((t, f) => t + f.usadas, 0);
  return `
    <section class="panel wide">
      <h2>Actividades ya usadas <span>No se repiten hasta agotarlas</span></h2>
      <p class="lead">El juego recuerda lo que ya salió. Primero usa lo de la familia que no ha salido, luego lo actual y solo al final repite lo más antiguo. El historial se conserva entre partidas hasta que lo borres aquí.</p>
      <div class="counts">
        ${filas.map(f => `<div><span class="k">${esc(f.nombre)}</span><b>${f.usadas} <em>de ${f.total}</em></b></div>`).join("")}
      </div>
      <button class="btn line" data-limpiar-usados style="margin-top:10px" ${totalUsadas ? "" : "disabled"}>Borrar historial de usadas</button>
      <p class="micro">${totalUsadas ? `Hay ${totalUsadas} actividades marcadas como usadas.` : "Todavía no hay actividades usadas."} Borrarlo no cambia las rondas ya armadas de la partida en curso.</p>
    </section>`;
}

function editorContenido(clave, n) {
  const lista = C[clave] || [];
  const pide = NECESITA[clave] ? NECESITA[clave](n) : null;
  const texto = clave === "preguntas"
    ? lista.map(p => p[0] + " || " + p[1]).join("\n")
    : clave === "misiones"
      ? lista.map(m => Array.isArray(m) ? m[0] + " || " + m[1] : String(m)).join("\n")
      : lista.join("\n");
  const pista = clave === "preguntas"
    ? "Formato: pregunta || frase que mete el amigo secreto."
    : clave === "misiones"
      ? "Formato: nombre || descripción de la misión."
      : clave === "abiertas"
      ? "Una pregunta por línea. Se usan en la ronda fija de preguntas abiertas."
      : clave === "castigos"
        ? "Una por línea. Deben poder cumplirse rápido: son las que salen en la ronda de castigos y también las manuales."
        : clave === "castigosLargos"
          ? "Una por línea. Solo se mandan desde el panel; no salen en la ronda de castigos."
          : "Una por línea. Los vacíos se ignoran.";
  return `
    <section class="panel editor">
      <header>
        <b>${NOMBRES_CONTENIDO[clave]}</b>
        <span class="cuenta ${pide === null || lista.length >= pide ? "ok" : "falta"}">${pide === null ? lista.length + " actividades" : lista.length + " de " + pide}</span>
      </header>
      <div class="campo">
        <textarea id="ed-${clave}" spellcheck="true" data-clave="${clave}">${esc(texto)}</textarea>
        <p class="pista">${pista}</p>
      </div>
      <button class="btn gold" data-guardar="${clave}" style="margin-top:8px">Guardar</button>
    </section>`;
}

/* ---------- pestaña Registro ---------- */

function vistaRegistro() {
  const eventos = Object.values(EVENTOS)
    .filter(e => (e.partida || 0) === (E.partida || 0))
    .sort((a, b) => (b.at || 0) - (a.at || 0))
    .slice(0, 60);
  return `
    <div class="grid">
      <section class="panel wide">
        <h2>Registro de la partida <span>${eventos.length}</span></h2>
        <p class="lead">Cada punto reclamado queda aquí, con la hora y la ronda.</p>
        ${eventos.length ? eventos.map(e => `
          <div class="evento">
            <time>${new Date(e.at || Date.now()).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}</time>
            <div><b>${esc(e.quien || "—")}</b> · ${textoEvento(e)} <span style="color:rgba(246,236,217,.4)">ronda ${e.ronda || "—"}</span></div>
          </div>`).join("") : `<p class="micro">Sin movimientos todavía.</p>`}
      </section>
      ${panelCastigos()}
      ${panelAlexa()}
      <section class="panel">
        <h2>Auditoría <span>Por persona</span></h2>
        <table class="tabla">
          <thead><tr><th>Invitado</th><th>Puntos</th><th>Última señal</th></tr></thead>
          <tbody>${tablaPuntos(GENTE).map(f => {
            const d = GENTE[claveGente(f.nombre)] || {};
            return `<tr><td>${esc(f.nombre)}</td><td>${f.puntos}</td><td>${d.visto ? new Date(d.visto).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "—"}</td></tr>`;
          }).join("")}</tbody>
        </table>
      </section>
    </div>`;
}

function textoEvento(e) {
  const t = {
    busqueda: "encontró a su amigo secreto",
    reto: "cumplió su reto personal",
    grupal: "cumplió el reto de grupo",
    mision: "cerró una misión en pareja",
    atrapado: "atrapó a una pareja",
    castigo: "recibió un castigo",
    abierta: "contestó las preguntas abiertas",
    castigoRonda: "cumplió su castigo de ronda"
  }[e.tipo] || e.tipo;
  return esc(t) + (e.detalle ? ` · ${esc(e.detalle)}` : "") + (e.puntos ? ` · +${e.puntos}` : "");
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

/* ---------- reloj ---------- */

function actualizarReloj() {
  if (!E) return;
  const el = document.getElementById("relojAdmin");
  if (el) el.textContent = fmtReloj(restanteRonda(E));
  const lock = document.getElementById("castigoLock");
  if (lock) lock.textContent = textoBloqueoCastigo(E.castigoRonda);
  const r = rondaDe(E, E.ronda);
  const especial = esRondaEspecial(r);
  const clave = especial ? `${E.ronda}|${relojAgotado(E) ? 1 : 0}` : "";
  if (clave !== especialAgotadaAdmin) {
    const antes = especialAgotadaAdmin;
    especialAgotadaAdmin = clave;
    if (especial && antes !== null && antes !== clave) pintar();
  }
}

/* ---------- enlaces ---------- */

function enlazar() {
  $$("#app [data-tab]").forEach(b => b.addEventListener("click", () => {
    pestana = b.dataset.tab;
    ultimoHtml = "";
    pintar();
  }));

  const form = document.getElementById("formGente");
  if (form) form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    agregarNombre(document.getElementById("nuevoNombre").value);
  });

  $$("[data-quitar]").forEach(b => b.addEventListener("click", () => quitarNombre(b.dataset.quitar)));

  const empezar = document.getElementById("empezar");
  if (empezar) empezar.addEventListener("click", comenzar);

  const rondasSubasta = document.getElementById("rondasSubasta");
  if (rondasSubasta) rondasSubasta.addEventListener("change", async () => {
    const r = Math.min(3, Math.max(1, Number(rondasSubasta.value) || 1));
    await store.setEstado({ rondasSubasta: r });
    const prev = document.getElementById("previewSubasta");
    if (prev) prev.textContent = textoPreviewSubasta((E.gente || []).length, r);
  });

  const pausar = document.getElementById("pausar");
  if (pausar) pausar.addEventListener("click", alternarPausa);

  const ant = document.getElementById("anterior");
  if (ant) ant.addEventListener("click", retroceder);

  const sig = document.getElementById("siguiente");
  if (sig) sig.addEventListener("click", adelantar);

  const m2 = document.getElementById("mas2");
  if (m2) m2.addEventListener("click", () => sumarMinutos(2));

  const m5 = document.getElementById("mas5");
  if (m5) m5.addEventListener("click", () => sumarMinutos(5));

  const campana = document.getElementById("campana");
  if (campana) campana.addEventListener("click", () => {
    sonarAlexa(E.alexa);
    aviso(E.alexa ? "Campana enviada." : "Falta el link de Alexa.");
  });

  const terminar = document.getElementById("terminar");
  if (terminar) terminar.addEventListener("click", terminarJuego);

  const reiniciar = document.getElementById("reiniciar");
  if (reiniciar) reiniciar.addEventListener("click", reiniciarPartida);

  const reiniciarFinal = document.getElementById("reiniciarFinal");
  if (reiniciarFinal) reiniciarFinal.addEventListener("click", reiniciarPartida);

  const guardarMin = document.getElementById("guardarMinutos");
  if (guardarMin) guardarMin.addEventListener("click", async () => {
    const min = Number(document.getElementById("minutos").value) || 10;
    await store.setEstado({ minutos: min });
    aviso("Las próximas rondas durarán " + min + " minutos.");
  });

  const nueva = document.getElementById("nuevaPartida");
  if (nueva) nueva.addEventListener("click", nuevaPartida);

  const volver = document.getElementById("volverLobby");
  if (volver) volver.addEventListener("click", async () => {
    if (!confirm("¿Volver al inicio? Se conservan los puntos.")) return;
    await limpiarVestigios(store, E, GENTE, MISIONES, VOTOS, EVENTOS);
    await store.setEstado({
      fase: "lobby", ronda: 0, guion: null, finRonda: 0, campana: null,
      avisoTarde: null, ultimoCastigo: null, cierres: {}, restantePausa: null,
      abierta: null, castigoRonda: null, avisoRonda: null
    });
    aviso("De vuelta al inicio. Los puntos siguen ahí.");
  });

  const azar = document.getElementById("castigoAzar");
  if (azar) azar.addEventListener("click", () => {
    const gente = Object.values(GENTE);
    if (!gente.length) { aviso("Todavía no hay invitados registrados."); return; }
    const sel = elegirCastigoManual(C, usadosConGuion(E.usados, E.guion));
    if (!sel) { aviso("No hay castigos en el contenido."); return; }
    const quien = elegir(gente).nombre;
    aplicarCastigo(quien, sel.texto);
  });

  const especial = document.getElementById("castigoEspecial");
  if (especial) especial.addEventListener("click", () => {
    const quien = document.getElementById("castigoQuien").value;
    if (!quien) { aviso("Elige a quién."); return; }
    const sel = elegirCastigoManual(C, usadosConGuion(E.usados, E.guion));
    if (!sel) { aviso("No hay castigos en el contenido."); return; }
    aplicarCastigo(quien, sel.texto);
  });

  $$("[data-limpiar-usados]").forEach(b => b.addEventListener("click", async () => {
    if (!confirm("¿Borrar el historial de actividades usadas? Volverán a poder salir desde el principio.")) return;
    await store.setEstado({ usados: {} });
    aviso("Historial de usadas borrado.");
  }));

  const guardarAlexa = document.getElementById("guardarAlexa");
  if (guardarAlexa) guardarAlexa.addEventListener("click", async () => {
    const url = (document.getElementById("alexaUrl").value || "").trim();
    if (url && !/^https?:\/\//i.test(url)) { aviso("El link debe empezar con https://"); return; }
    await store.setEstado({ alexa: url || null });
    aviso(url ? "Link guardado." : "Link borrado.");
  });

  const probar = document.getElementById("probarAlexa");
  if (probar) probar.addEventListener("click", () => {
    sonarAlexa(E.alexa);
    aviso("Prueba enviada.");
  });

  const teleQr = document.getElementById("teleQr");
  if (teleQr) teleQr.addEventListener("click", async () => {
    const mostrar = !E.teleQr;
    await store.setEstado({ teleQr: mostrar });
    aviso(mostrar ? "QR a la vista en la tele." : "QR oculto en la tele.");
  });

  $$("[data-guardar]").forEach(b => b.addEventListener("click", () => guardarContenido(b.dataset.guardar)));

  $$("[data-mision-ok]").forEach(b => b.addEventListener("click", () => cerrarMisionAdmin(b.dataset.misionOk, "lograda")));
  $$("[data-mision-mal]").forEach(b => b.addEventListener("click", () => cerrarMisionAdmin(b.dataset.misionMal, "atrapada")));

  const cerrarVoto = document.getElementById("cerrarVoto");
  if (cerrarVoto) cerrarVoto.addEventListener("click", async () => {
    const res = await cerrarVotacion(store, E);
    aviso(res ? "Votación cerrada: vienen los resultados." : "Esa votación ya estaba cerrada.");
  });

  const repetirVoto = document.getElementById("repetirVoto");
  if (repetirVoto) repetirVoto.addEventListener("click", repetirSeleccion);
}

/* ---------- invitados ---------- */

async function agregarNombre(crudo) {
  if (E.fase === "final") { aviso("La partida terminó: la lista está cerrada."); return; }
  const nombre = String(crudo || "").trim().replace(/\s+/g, " ");
  if (!nombre) return;
  if (nombre.length > 18) { aviso("Máximo 18 letras por nombre."); return; }
  const nombres = E.gente || [];
  if (nombres.some(n => norm(n) === norm(nombre))) { aviso("Ese nombre ya está anotado."); return; }
  if (nombres.length >= MAX_GENTE) { aviso(`Máximo ${MAX_GENTE} invitados.`); return; }
  await store.setEstado({ gente: [...nombres, nombre] });
  aviso(nombre + " agregado.");
}

async function quitarNombre(nombre) {
  if (E.fase === "final") { aviso("La partida terminó: la lista está cerrada."); return; }
  if (!confirm(`¿Quitar a ${nombre} de la lista?`)) return;
  const nombres = (E.gente || []).filter(n => n !== nombre);
  await store.setEstado({ gente: nombres });
  await store.borrarDoc(COL.gente, claveGente(nombre));
  aviso(nombre + " quedó fuera.");
}

async function acomodarTarde() {
  if (!E || !E.avisoTarde) return;
  const avisoTarde = E.avisoTarde;
  const nombre = avisoTarde.nombre;
  if (ultimoAviso === nombre + avisoTarde.at) return;

  const res = await store.txEstado((est) => {
    if (!est.avisoTarde || est.avisoTarde.nombre !== nombre) return null;
    const guion = est.guion;
    if (!guion) return { avisoTarde: null };
    if (guion.rondas.some(r => r.busca === nombre)) return { avisoTarde: null };

    let usados = usadosConGuion(est.usados, guion);
    const rondas = guion.rondas.map(r => ({
      ...r,
      retos: r.retos ? { ...r.retos } : r.retos,
      marca: r.marca ? { ...r.marca } : r.marca
    }));

    const desde = est.ronda + 1;
    rondas.forEach((r) => {
      if (r.tipo !== "personal" || r.n < desde || !r.retos || r.retos[nombre] !== undefined) return;
      const sel = elegirItemDe("retos", C, usados, { rng: Math.random });
      if (!sel) return;
      r.retos[nombre] = sel.indice;
      usados = marcarEnUsados(usados, "retos", [sel.clave]);
      r.marca = anotarEnMarca(r.marca, "retos", [sel.clave]);
    });

    const nueva = rondaTardia(rondas.length + 1, nombre, est.gente, C, usados);
    if (nueva) rondas.push(nueva);

    const patch = { guion: { rondas, total: rondas.length }, avisoTarde: null };

    /* Si la ronda de preguntas abiertas está corriendo y aún hay tiempo, entra a la fila. */
    const ab = est.abierta;
    if (ab && ab.ronda === est.ronda && (ab.partida || 0) === (est.partida || 0) &&
        !relojAgotado(est) && Array.isArray(ab.orden) &&
        !ab.orden.includes(nombre) && ab.turno < ab.orden.length) {
      const orden = ab.orden.slice();
      const desdeTurno = Math.min(orden.length, (ab.turno || 0) + 1);
      const pos = desdeTurno + Math.floor(Math.random() * (orden.length - desdeTurno + 1));
      orden.splice(pos, 0, nombre);
      patch.abierta = { ...ab, orden };
    }
    return patch;
  });

  if (res) {
    ultimoAviso = nombre + avisoTarde.at;
    aviso(nombre + " entra tarde: búsqueda al final.");
  }
}

/* ---------- partida ---------- */

async function comenzar() {
  const nombres = E.gente || [];
  if (nombres.length < MIN_GENTE) { aviso(`Hacen falta al menos ${MIN_GENTE} invitados.`); return; }
  const vacio = contenidoCompleto(C);
  if (!vacio.ok) { aviso("Falta contenido: " + vacio.vacios.join(", ") + "."); return; }
  const falta = faltantes(C, nombres.length);
  if (falta.length && !confirm(`El contenido no alcanza para ${nombres.length} invitados. ¿Empezar igual?`)) return;

  const minutos = Number((document.getElementById("minutos") || {}).value) || E.minutos || 10;
  const titulo = ((document.getElementById("titulo") || {}).value || E.titulo || "Nochebuena 2026").trim();
  const rondasSubasta = Math.min(3, Math.max(1, Number((document.getElementById("rondasSubasta") || {}).value) || E.rondasSubasta || 1));
  const semilla = semillaNueva();
  const usadosBase = E.usados || {};
  const guion = construirGuion(nombres, semilla, C, usadosBase);
  const ahora = Date.now();

  await limpiarVestigios(store, E, GENTE, MISIONES, VOTOS, EVENTOS);

  await Promise.all(nombres.map(nombre =>
    store.setDoc(COL.gente, claveGente(nombre), {
      puntos: {}, hechos: {}, intentos: {}, castigos: [], mision: null, visto: 0,
      tarde: false, rondaEntrada: 0
    }).catch(() => {})
  ));

  await store.setEstado({
    titulo, fase: "jugando", ronda: 1, rondas: guion.total, minutos, rondasSubasta,
    inicio: ahora, finRonda: ahora + minutos * 60000,
    guion, gente: nombres, semilla, partida: ahora,
    campana: null, avisoTarde: null, ultimoCastigo: null, alexa: E.alexa || null,
    cierres: {}, restantePausa: null, teleQr: false,
    abierta: null, castigoRonda: null, avisoRonda: null,
    usados: aplicarMarca(usadosBase, guion.rondas[0] && guion.rondas[0].marca)
  });

  if (await reclamarCampana(store, 1, "admin")) sonarAlexa(E.alexa);
  aviso("¡Empieza la partida!");
}

async function alternarPausa() {
  await alternarFase(store);
}

async function retroceder() {
  if (E.ronda <= 1) return;
  const res = await store.txEstado((est) => {
    if (est.ronda <= 1) return null;
    const nueva = est.ronda - 1;
    const nr = rondaDe(est, nueva);
    return {
      ronda: nueva,
      fase: "jugando",
      restantePausa: null,
      finRonda: Date.now() + (est.minutos || 10) * 60000,
      abierta: null, castigoRonda: null, avisoRonda: null,
      usados: aplicarMarca(est.usados, nr && nr.marca)
    };
  });
  if (res) aviso("Ronda " + res.ronda + ".");
}

async function adelantar() {
  const r = rondaDe(E, E.ronda);
  if (esRondaEspecial(r)) {
    aviso("Esta ronda espera a que la persona en turno pulse su botón.");
    return;
  }
  const res = await avanzarRonda(store, "admin");
  if (res.nueva) aviso("Ronda " + res.nueva + ".");
}

async function sumarMinutos(m) {
  await sumarMinutosRonda(store, m);
  aviso(m + " minutos más.");
}

async function terminarJuego() {
  if (!confirm("¿Terminar la partida y mostrar la tabla final?")) return;
  await terminarPartida(store);
}

async function reiniciarPartida() {
  if (!confirm("¿Empezar otra partida con las mismas personas? Los puntos se conservan.")) return;

  await limpiarVestigios(store, E, GENTE, MISIONES, VOTOS, EVENTOS);

  const res = await reiniciarJuego(store, E, C, "admin");
  if (!res) { aviso("Hacen falta al menos " + MIN_GENTE + " invitados."); return; }
  aviso("Partida nueva. Los puntos quedaron como estaban.");
}

async function nuevaPartida() {
  if (!confirm("Esto borra los puntos y vuelve al inicio. ¿Seguir?")) return;
  await nuevaPartidaDeCero(store, E, GENTE, MISIONES, VOTOS, EVENTOS);
  pestana = "juego";
  ultimoHtml = "";
  aviso("Listo para una nueva partida.");
}

/* ---------- misiones ---------- */

async function cerrarMisionAdmin(id, estado) {
  const m = MISIONES[id];
  if (!m || m.estado !== "activa") { aviso("Esa misión ya está cerrada."); return; }

  const ok = await cerrarMisionDe(store, m, estado);
  aviso(ok ? "Misión cerrada." : "No se pudo cerrar.");
}

/* ---------- castigos ---------- */

async function aplicarCastigo(quien, texto) {
  if (!quien || !texto) return;

  const ok = await castigar(store, E, quien, texto);
  if (!ok) { aviso("Primero debe abrir su carta esa persona."); return; }
  aviso("Castigo para " + quien + ".");
}

/* ---------- votación ---------- */

function mirarCierreAdmin() {
  autoCerrarVotacion(store, E, VOTOS, GENTE);
}

function mirarSubasta() {
  if (!datosListos.estado || !datosListos.gente || !datosListos.votos) return;
  sbAsegurar(store, E, GENTE, VOTOS).catch(() => {});
}

async function repetirSeleccion() {
  const r = rondaDe(E, E.ronda);
  if (!esRondaDeVoto(r)) return;

  const papeletas = votosDeRonda(VOTOS, E, r.n);
  if (papeletas.length && !confirm(`Ya hay ${papeletas.length} papeletas. Al repetir la selección se borran. ¿Seguir?`)) return;

  for (const p of papeletas) {
    await store.borrarDoc(COL.votos, claveVoto(E.partida, r.n, p.nombre)).catch(() => {});
  }

  const nuevas = revolverCategorias(r, (E.gente || []).length);
  await store.txEstado((est) => {
    if (!est.guion || est.ronda !== r.n) return null;
    const rondas = est.guion.rondas.map(x => x.n === r.n ? { ...x, categorias: nuevas } : x);
    return { guion: { ...est.guion, rondas } };
  });

  aviso("Categorías nuevas para esta ronda.");
}

/* ---------- contenido ---------- */

async function guardarContenido(clave) {
  const campo = document.getElementById("ed-" + clave);
  if (!campo) return;
  const lineas = campo.value.split("\n").map(t => t.trim()).filter(Boolean);
  let lista = lineas;

  if (clave === "preguntas" || clave === "misiones") {
    lista = lineas
      .map(l => l.split("||").map(x => x.trim()))
      .filter(p => p.length === 2 && p[0] && p[1]);
    const rotas = lineas.length - lista.length;
    const ejemplo = clave === "preguntas" ? "«pregunta || frase»" : "«nombre || descripción»";
    const nombre = clave === "preguntas" ? "preguntas" : "misiones";
    if (rotas > 0 && !confirm(`${rotas} ${nombre} no tienen el formato ${ejemplo}. Se van a descartar. ¿Guardar igual?`)) return;
  }

  C = { ...C, [clave]: lista };
  await store.setDoc(COL.contenido, "principal", { listas: C, version: CONTENIDO_VERSION });
  aviso(NOMBRES_CONTENIDO[clave] + ": " + lista.length + " guardadas.");
}

iniciar();

