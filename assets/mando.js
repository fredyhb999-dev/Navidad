/* ============================================================
   Mando · los botones de la partida, en grande, para el celular
   ============================================================ */

let store = null;
let E = null;
let C = CONTENIDO;
let GENTE = {};
let MISIONES = {};
let VOTOS = {};
let autorizado = false;
let ultimoHtml = "";

const app = () => document.getElementById("app");

/* ---------- arranque ---------- */

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  autorizado = localStorage.getItem("nv_org") === "1";

  store.estado((est) => {
    E = est;
    autoCerrarVotacion(store, E, VOTOS, GENTE);
    pintar();
  });
  store.contenido((doc) => { if (doc && doc.listas) C = doc.listas; pintar(); });
  store.gente((todos) => {
    GENTE = todos || {};
    autoCerrarVotacion(store, E, VOTOS, GENTE);
    pintar();
  });
  store.misiones((todas) => { MISIONES = todas || {}; pintar(); });
  store.votos((todos) => {
    VOTOS = todos || {};
    autoCerrarVotacion(store, E, VOTOS, GENTE);
    pintar();
  });

  setInterval(actualizarReloj, 1000);
  setTimeout(pintar, 1500);
}

/* ---------- pintura ---------- */

function pintar() {
  if (!store) return;
  if (autorizado && document.activeElement &&
      /SELECT|INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
      app().contains(document.activeElement)) {
    return;
  }

  const html = autorizado ? panel() : pantallaClave();
  if (html !== ultimoHtml) {
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
  }
  actualizarReloj();
}

function pantallaClave() {
  return `
    <article class="letter mando-clave">
      <div class="exp"><span>Acceso restringido</span><span class="stamp">Mando</span></div>
      <div class="to">
        <div class="kicker">Mando del organizador</div>
        <h1>Solo el jefe</h1>
        <p>Los mismos botones del panel, en grande, para el teléfono.</p>
      </div>
      <div class="campo" style="margin-top:14px">
        <label for="claveOrg">Clave</label>
        <input id="claveOrg" type="password" autocomplete="current-password" placeholder="Clave del organizador">
      </div>
      <button class="seal" id="entrarOrg" type="button">Entrar al mando</button>
    </article>`;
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
      <button class="mando-btn wide gold" id="reiniciar" type="button">Volver a jugar</button>`;
  }
  return mando();
}

function mando() {
  const r = rondaDe(E, E.ronda);
  const pausa = E.fase === "pausa";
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
      <button class="mando-btn gold" id="siguiente" type="button">Siguiente ronda</button>
      <button class="mando-btn" id="mas1" type="button">+1 minuto</button>
      <button class="mando-btn" id="mas2" type="button">+2 minutos</button>
    </div>

    ${votacion ? `<button class="mando-btn wide ${cerrada ? "" : "gold"}" id="cerrarVoto" type="button" ${cerrada ? "disabled" : ""}>
      ${cerrada ? "Resultados en curso" : `Cerrar votación · ${listos} de ${esperados}`}
    </button>` : ""}

    <section class="mando-seccion">
      <h2>Misiones activas <span>${activas.length}</span></h2>
      ${activas.length ? activas.map(m => `
        <div class="mando-mision">
          <div class="mando-quien"><b>${esc(m.a)}</b> + <b>${esc(m.b)}</b></div>
          <div class="micro">Víctima: ${esc(m.victima || "sin asignar")}</div>
          <div class="mando-par">
            <button class="mando-btn small" type="button" data-ok="${esc(m.id)}">Cumplida</button>
            <button class="mando-btn small ghost" type="button" data-mal="${esc(m.id)}">Atrapada</button>
          </div>
        </div>`).join("") : `<p class="micro">Ninguna abierta.</p>`}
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
  return "reto de grupo";
}

/* ---------- enlaces ---------- */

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

  const pausar = document.getElementById("pausar");
  if (pausar) pausar.addEventListener("click", async () => {
    await alternarFase(store);
    aviso(E && E.fase === "pausa" ? "En pausa." : "Corriendo.");
  });

  const siguiente = document.getElementById("siguiente");
  if (siguiente) siguiente.addEventListener("click", async () => {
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
    const texto = elegir(C.castigos);
    const ok = await castigar(store, E, quien, texto);
    aviso(ok ? "Castigo para " + quien + ": " + texto : "Primero debe abrir su carta esa persona.");
  });

  const terminar = document.getElementById("terminar");
  if (terminar) terminar.addEventListener("click", async () => {
    if (!confirm("¿Terminar la partida y mostrar la tabla final?")) return;
    await terminarPartida(store);
    aviso("Partida terminada.");
  });

  const reiniciar = document.getElementById("reiniciar");
  if (reiniciar) reiniciar.addEventListener("click", reiniciarPartida);
}

/* ---------- acciones ---------- */

async function reiniciarPartida() {
  if (!confirm("¿Empezar otra partida con las mismas personas? Los puntos se conservan.")) return;

  await Promise.all(Object.keys(VOTOS).map(id =>
    store.borrarDoc(COL.votos, id).catch(() => {})
  ));
  await Promise.all(Object.keys(MISIONES).map(id =>
    store.borrarDoc(COL.misiones, id).catch(() => {})
  ));

  const enLista = new Set(((E && E.gente) || []).map(claveGente));
  await Promise.all(Object.keys(GENTE).filter(id => !enLista.has(id)).map(id =>
    store.borrarDoc(COL.gente, id).catch(() => {})
  ));

  const res = await reiniciarJuego(store, E, C, "mando");
  if (!res) { aviso("Hacen falta al menos " + MIN_GENTE + " invitados."); return; }
  aviso("Partida nueva. Los puntos quedaron como estaban.");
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
  const el = document.getElementById("mandoReloj");
  if (!el || !E) return;
  el.textContent = fmtReloj(restanteRonda(E));
  el.classList.toggle("corto", restanteRonda(E) <= 60000 && E.fase === "jugando");
}

iniciar();
