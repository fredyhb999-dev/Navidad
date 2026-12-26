/* ============================================================
   Mando · los botones de la partida, en grande, para el celular
   ============================================================ */

let store = null;
let E = null;
let C = CONTENIDO;
let GENTE = {};
let MISIONES = {};
let VOTOS = {};
let EVENTOS = {};
let ultimoHtml = "";
const datosListos = { estado: false, gente: false, votos: false };
let contenidoListo = false;
let especialAgotadaMando = null;

const app = () => document.getElementById("app");

/* ---------- arranque ---------- */

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  store.estado((est) => {
    E = est;
    datosListos.estado = true;
    if (contenidoListo && necesitaRondaEspecial(E)) asegurarRondaEspecial(store, C).catch(() => {});
    reconciliarAvisoRonda(store, E);
    autoCerrarVotacion(store, E, VOTOS, GENTE);
    mirarSubasta();
    expirarMisiones(store, E, MISIONES).catch(() => {});
    pintar();
  });
  store.contenido((doc) => {
    C = contenidoDeDoc(doc);
    contenidoListo = true;
    if (necesitaRondaEspecial(E)) asegurarRondaEspecial(store, C).catch(() => {});
    pintar();
  });
  store.gente((todos) => {
    GENTE = todos || {};
    datosListos.gente = true;
    autoCerrarVotacion(store, E, VOTOS, GENTE);
    mirarSubasta();
    pintar();
  });
  store.misiones((todas) => { MISIONES = todas || {}; expirarMisiones(store, E, MISIONES).catch(() => {}); pintar(); });
  store.votos((todos) => {
    VOTOS = todos || {};
    datosListos.votos = true;
    autoCerrarVotacion(store, E, VOTOS, GENTE);
    mirarSubasta();
    pintar();
  });
  store.eventos((todos) => { EVENTOS = todos || {}; });

  app().addEventListener("focusout", () => setTimeout(pintar, 0));
  setInterval(actualizarReloj, 1000);
  setTimeout(pintar, 1500);
}

/* ---------- pintura ---------- */

function pintar() {
  if (!store) return;
  if (document.activeElement &&
      /SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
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
  if (!E) return `<p class="mando-nota">Conectando con la partida…</p>`;
  if (!E.fase || E.fase === "lobby") {
    return `
      <div class="mando-vacio">
        <h1>Sin partida</h1>
        <p>Abre el panel completo en la computadora para anotar invitados y empezar.</p>
      </div>`;
  }
  if (E.fase === "final") {
    return `
      <div class="mando-vacio">
        <h1>Partida terminada</h1>
        <p>La tabla final ya está en la tele y en el panel.</p>
      </div>
      <button class="mando-btn wide gold" id="reiniciar" type="button">Volver a jugar</button>
      <button class="mando-btn wide" id="nuevaPartida" type="button">Nueva partida (borra puntos)</button>`;
  }
  return mando();
}

function bloqueEspecialMando(r) {
  if (esRondaAbierta(r)) {
    const ab = E.abierta;
    if (!ab || ab.ronda !== E.ronda || (ab.partida || 0) !== (E.partida || 0)) {
      return `<div class="mando-especial"><span>Preguntas abiertas</span><p>Preparando la primera pregunta…</p></div>`;
    }
    const actual = (ab.orden || [])[ab.turno] || null;
    return `
      <div class="mando-especial ${relojAgotado(E) ? "agotada" : ""}">
        <span>Preguntas abiertas · ${relojAgotado(E) ? "esperando a" : "turno de"} <b>${actual ? esc(actual) : "—"}</b></span>
        <p>${esc(textoPreguntaAbierta(C, ab))}</p>
        <small>Turno ${(ab.orden || []).length ? Math.min((ab.turno || 0) + 1, (ab.orden || []).length) : 0} de ${(ab.orden || []).length}. La ronda no se salta desde aquí.</small>
      </div>`;
  }
  if (esRondaCastigos(r)) {
    const cr = E.castigoRonda;
    if (!cr || cr.ronda !== E.ronda || (cr.partida || 0) !== (E.partida || 0) || !cr.quien) {
      return `<div class="mando-especial"><span>Ronda de castigos</span><p>Preparando el primer castigo…</p></div>`;
    }
    return `
      <div class="mando-especial ${relojAgotado(E) ? "agotada" : ""}">
        <span>Castigo para <b>${esc(cr.quien)}</b></span>
        <p>${esc(textoCastigoRonda(C, cr))}</p>
        <small>La persona asignada pulsa «Ya lo hice» en su celular. La ronda no se salta desde aquí.</small>
      </div>`;
  }
  return "";
}

function mando() {
  const r = rondaDe(E, E.ronda);
  const pausa = E.fase === "pausa";
  const especial = esRondaEspecial(r);
  const votacion = esRondaDeVoto(r);
  const esperados = votacion ? votantesEsperados(E, GENTE) : 0;
  const listos = votacion ? votosDeRonda(VOTOS, E, r.n).filter(v => v.listo).length : 0;
  const cerrada = votacion ? !!inicioRevelado(E, r.n) : false;
  const activas = Object.values(MISIONES).filter(m =>
    m.estado === "activa" && (m.partida || 0) === ((E && E.partida) || 0)
  );
  const nombres = E.gente || [];

  return `
    <div class="mando-estado">
      <div class="mando-ronda">Ronda ${E.ronda} de ${totalRondas()} · ${etiqueta(r)}</div>
      ${votacion && !cerrada
        ? `<div class="mando-reloj voto">Votación</div>`
        : `<div class="mando-reloj" id="mandoReloj">${fmtReloj(restanteRonda(E))}</div>`}
      <span class="live${pausa ? " paused" : ""}">${pausa ? "En pausa" : "En juego"}</span>
    </div>

    <div class="mando-grid">
      <button class="mando-btn" id="pausar" type="button">${pausa ? "Reanudar" : "Pausar"}</button>
      <button class="mando-btn gold" id="siguiente" type="button" ${especial ? "disabled" : ""}>Siguiente ronda</button>
      <button class="mando-btn" id="mas1" type="button">+1 minuto</button>
      <button class="mando-btn" id="mas2" type="button">+2 minutos</button>
    </div>

    ${especial ? bloqueEspecialMando(r) : ""}

    ${votacion ? `<button class="mando-btn wide ${cerrada ? "" : "gold"}" id="cerrarVoto" type="button" ${cerrada ? "disabled" : ""}>
      ${cerrada ? "Resultados en curso" : `Cerrar votación · ${listos} de ${esperados}`}
    </button>` : ""}

    <section class="mando-seccion">
      <h2>Misiones activas <span>${activas.length}</span></h2>
      ${activas.length ? activas.map(m => {
        const secreta = misionEsSecreta(C, m);
        return `
        <div class="mando-mision">
          <div class="mando-quien"><b>${esc(m.a)}</b> + <b>${esc(m.b)}</b></div>
          <div class="micro">${secreta ? `Víctima: ${esc(m.victima || "sin asignar")}` : "Reto en pareja · sin víctima"}</div>
          <div class="mando-par">
            <button class="mando-btn small" type="button" data-ok="${esc(m.id)}">${secreta ? "Cumplida" : "Cumplido"}</button>
            ${secreta ? `<button class="mando-btn small ghost" type="button" data-mal="${esc(m.id)}">Atrapada</button>` : ""}
          </div>
        </div>`;
      }).join("") : `<p class="micro">Ninguna abierta.</p>`}
    </section>

    <section class="mando-seccion">
      <h2>Castigo especial</h2>
      <select id="castigoQuien">
        ${nombres.map(n => `<option>${esc(n)}</option>`).join("")}
      </select>
      <button class="mando-btn wide" id="castigoAplicar" type="button">Mandar castigo</button>
    </section>

    <button class="mando-btn wide" id="reiniciar" type="button">Volver a jugar · conserva puntos</button>
    <button class="mando-btn wide danger" id="terminar" type="button">Terminar la partida</button>`;
}

function totalRondas() {
  return E && E.guion ? E.guion.rondas.length : (E && E.rondas) || 0;
}

function etiqueta(r) {
  if (!r) return "preparando";
  if (r.tipo === "busqueda") return "búsqueda";
  if (r.tipo === "personal") return "retos personales";
  if (r.tipo === "voto") return "votación";
  if (r.tipo === "abierta") return "preguntas abiertas";
  if (r.tipo === "castigos") return "ronda de castigos";
  return "reto de grupo";
}

/* ---------- enlaces ---------- */

function enlazar() {
  const pausar = document.getElementById("pausar");
  if (pausar) pausar.addEventListener("click", async () => {
    const res = await alternarFase(store);
    aviso(res && res.fase === "pausa" ? "En pausa." : "Corriendo.");
  });

  const siguiente = document.getElementById("siguiente");
  if (siguiente) siguiente.addEventListener("click", async () => {
    if (esRondaEspecial(rondaDe(E, E.ronda))) {
      aviso("Esta ronda espera a que la persona en turno pulse su botón.");
      return;
    }
    const res = await avanzarRonda(store, "mando");
    aviso(res.nueva ? "Ronda " + res.nueva + "." : "Se acabaron las rondas.");
  });

  const mas1 = document.getElementById("mas1");
  if (mas1) mas1.addEventListener("click", () => sumar(1));

  const mas2 = document.getElementById("mas2");
  if (mas2) mas2.addEventListener("click", () => sumar(2));

  const cerrar = document.getElementById("cerrarVoto");
  if (cerrar) cerrar.addEventListener("click", async () => {
    const res = await cerrarVotacion(store, E);
    aviso(res ? "Votación cerrada: vienen los resultados." : "Esa votación ya estaba cerrada.");
  });

  $$("[data-ok]").forEach(b => b.addEventListener("click", () => cerrarMision(b.dataset.ok, "lograda")));
  $$("[data-mal]").forEach(b => b.addEventListener("click", () => cerrarMision(b.dataset.mal, "atrapada")));

  const aplicar = document.getElementById("castigoAplicar");
  if (aplicar) aplicar.addEventListener("click", async () => {
    const quien = document.getElementById("castigoQuien").value;
    if (!quien) { aviso("Elige a quién."); return; }
    const sel = elegirCastigoManual(C, usadosConGuion(E.usados, E.guion));
    if (!sel) { aviso("No hay castigos en el contenido."); return; }
    const ok = await castigar(store, E, quien, sel.texto);
    aviso(ok ? "Castigo para " + quien + ": " + sel.texto : "Primero debe abrir su carta esa persona.");
  });

  const terminar = document.getElementById("terminar");
  if (terminar) terminar.addEventListener("click", async () => {
    if (!confirm("¿Terminar la partida y mostrar la tabla final?")) return;
    await terminarPartida(store);
    aviso("Partida terminada.");
  });

  const reiniciar = document.getElementById("reiniciar");
  if (reiniciar) reiniciar.addEventListener("click", reiniciarPartida);

  const nuevaPartida = document.getElementById("nuevaPartida");
  if (nuevaPartida) nuevaPartida.addEventListener("click", nuevaPartidaDeCeroMando);
}

/* ---------- acciones ---------- */

const CONFIRMAR_NUEVA = "¿Empezar una nueva partida desde cero? Se borran los puntos, las misiones, los votos y la subasta. Los invitados se conservan.";

async function nuevaPartidaDeCeroMando() {
  if (!confirm(CONFIRMAR_NUEVA)) return;
  await nuevaPartidaDeCero(store, E, GENTE, MISIONES, VOTOS, EVENTOS);
  aviso("Listo. Abre el panel y pulsa «Empezar la partida».");
}

async function reiniciarPartida() {
  if (!confirm("¿Empezar otra partida con las mismas personas? Los puntos se conservan.")) return;

  await limpiarVestigios(store, E, GENTE, MISIONES, VOTOS, EVENTOS);

  const res = await reiniciarJuego(store, E, C, "mando");
  if (!res) { aviso("Hacen falta al menos " + MIN_GENTE + " invitados."); return; }
  aviso("Partida nueva. Los puntos quedaron como estaban.");
}

function mirarSubasta() {
  if (!datosListos.estado || !datosListos.gente || !datosListos.votos) return;
  sbAsegurar(store, E, GENTE, VOTOS).catch(() => {});
}

async function sumar(m) {
  await sumarMinutosRonda(store, m);
  aviso(m + (m === 1 ? " minuto más." : " minutos más."));
}

async function cerrarMision(id, estado) {
  const m = MISIONES[id];
  if (!m || m.estado !== "activa") { aviso("Esa misión ya está cerrada."); return; }
  const ok = await cerrarMisionDe(store, m, estado);
  aviso(ok ? "Misión cerrada." : "No se pudo cerrar.");
}

/* ---------- reloj ---------- */

function actualizarReloj() {
  if (!E) return;
  const el = document.getElementById("mandoReloj");
  if (el) {
    const ms = restanteRonda(E);
    el.textContent = fmtReloj(ms);
    el.classList.toggle("corto", ms <= 60000 && E.fase === "jugando");
  }
  const r = rondaDe(E, E.ronda);
  const especial = esRondaEspecial(r);
  const clave = especial ? `${E.ronda}|${relojAgotado(E) ? 1 : 0}` : "";
  if (clave !== especialAgotadaMando) {
    const antes = especialAgotadaMando;
    especialAgotadaMando = clave;
    if (especial && antes === `${E.ronda}|0` && clave === `${E.ronda}|1`) pintar();
  }
}

iniciar();
