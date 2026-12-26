/* ============================================================
   Pantalla de la sala · reloj maestro y marcador
   Nunca muestra secretos: ni amigos, ni misiones.
   ============================================================ */

let store = null;
let E = null;
let C = CONTENIDO;
let GENTE = {};
let VOTOS = {};
let ultimoHtml = "";
let ultimaRonda = null;
let ultimoQr = null;
let contenidoListo = false;
let teleAgotada = "";

const tvApp = () => document.getElementById("tvApp");

function urlBase() {
  const limpio = location.href.split(/[?#]/)[0];
  return limpio.replace(/[^/]*$/, "");
}

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    tvApp().innerHTML = `<div class="tv-final"><h1>Sin conexión</h1><p>${esc((store && store.detalle) || "La base no acepta la conexión.")}</p></div>`;
    document.getElementById("tvEstado").textContent = "Sin base";
    return;
  }

  store.estado((est) => {
    E = est;
    if (contenidoListo && necesitaRondaEspecial(E)) asegurarRondaEspecial(store, C).catch(() => {});
    reconciliarAvisoRonda(store, E);
    autoCerrarVotacion(store, E, VOTOS, GENTE);
    alCambiar();
    pintar();
  });
  store.contenido((doc) => {
    C = contenidoDeDoc(doc);
    contenidoListo = true;
    if (necesitaRondaEspecial(E)) asegurarRondaEspecial(store, C).catch(() => {});
    if (E) pintar();
  });
  store.gente((todos) => { GENTE = todos || {}; autoCerrarVotacion(store, E, VOTOS, GENTE); pintar(); });
  store.votos((todos) => { VOTOS = todos || {}; autoCerrarVotacion(store, E, VOTOS, GENTE); pintar(); });

  setInterval(actualizarReloj, 1000);
  setInterval(() => {
    if (E && E.fase === "jugando" && Date.now() >= (E.finRonda || 0)) {
      avanzarSiToca(store, E, "tele");
    }
  }, 2000);
  setInterval(() => {
    if (E && esRondaDeVoto(rondaDe(E, E.ronda))) pintar();
  }, 500);
}

function alCambiar() {
  if (!E) return;
  if (ultimaRonda !== null && E.ronda > ultimaRonda && E.fase === "jugando") {
    document.body.classList.add("destello");
    setTimeout(() => document.body.classList.remove("destello"), 900);
  }
  ultimaRonda = E.ronda;
}

function pintar() {
  if (!store) return;
  let html;

  const titulo = document.getElementById("tvTitulo");
  if (titulo) titulo.textContent = (E && E.titulo) || "Nochebuena 2026";

  document.body.classList.toggle("tv-espera", !E || !E.fase || E.fase === "lobby");

  if (!E || !E.fase || E.fase === "lobby") html = vistaLobby();
  else if (E.fase === "final") html = vistaFinal();
  else html = vistaRonda();

  if (html !== ultimoHtml) {
    tvApp().innerHTML = html;
    ultimoHtml = html;
  }
  pintarQr();
  actualizarReloj();
}

/* El QR solo sale cuando el organizador lo pide desde el panel. */
function pintarQr() {
  const caja = document.getElementById("tvQr");
  if (!caja) return;
  const on = !!(E && E.teleQr);
  document.body.classList.toggle("tv-qr-on", on);
  if (on === ultimoQr) return;
  ultimoQr = on;

  if (!on) { caja.innerHTML = ""; return; }

  const url = urlBase() + "index.html" + (modoDemo() ? "?demo=1" : "");
  const svg = qrSvg(url);
  caja.innerHTML = `
    <div class="tv-qr">
      <div class="tv-qr-caja">
        ${svg ? `<div class="qr-grande">${svg}</div>` : `<div class="tv-qr-url">${esc(url)}</div>`}
        <div class="tv-qr-texto">
          <span class="tv-kicker">Misión Secreta</span>
          <b>La noche está por comenzar</b>
          <p>Cada invitado tiene una carta secreta esperando en su teléfono.</p>
          <p class="tv-nota">El organizador dará la señal para la primera ronda.</p>
          <span>${esc(url)}</span>
        </div>
      </div>
    </div>`;
}

/* ---------- lobby ---------- */

function vistaLobby() {
  const anotados = (E && E.gente) || [];
  const dentro = anotados.filter(n => {
    const d = GENTE[claveGente(n)] || {};
    return d.entro || d.visto;
  }).length;
  document.getElementById("tvEstado").textContent = "En espera";
  document.getElementById("tvEstado").className = "pill search";

  return `<div class="tv-entrada" role="status"><i></i>${dentro} de ${anotados.length || "—"} ya entraron</div>`;
}

/* ---------- ronda ---------- */

function vistaRonda() {
  const r = rondaDe(E, E.ronda);
  if (esRondaDeVoto(r)) return vistaVoto(r);
  if (esRondaAbierta(r)) return vistaAbiertaTV(r);
  if (esRondaCastigos(r)) return vistaCastigosTV(r);

  const filas = tablaPuntos(GENTE).slice(0, 7);
  const pausa = E.fase === "pausa";
  document.getElementById("tvEstado").textContent = pausa ? "En pausa" : `Ronda ${E.ronda}`;
  document.getElementById("tvEstado").className = "pill " + (pausa ? "person" : "search");

  return `
    <div class="tv-cuerpo">
      <div class="tv-izq">
        <div class="tv-ronda">${pausa ? "En pausa" : `Ronda ${E.ronda} de ${totalRondas()}`}</div>
        <h1 class="tv-titulo">${pausa ? "En pausa" : "La ronda está en marcha"}</h1>
        <div class="tv-timer${pausa ? " corto" : ""}" id="tvReloj">${fmtReloj(restanteRonda(E))}</div>
        <p class="tv-pie">${pausa ? "El reloj se detuvo." : "Sigue tu carta. Todo lo que te toca está en tu teléfono."}</p>
      </div>
      <aside class="tv-der">
        <div class="tv-score">
          <h2>Marcador <span>PUNTOS</span></h2>
          <ol>
            ${filas.length ? filas.map((f, i) => `
              <li class="${i === 0 ? "uno" : ""}">
                <span class="p">${i + 1}</span>
                <span class="n">${esc(f.nombre)}</span>
                <span class="v">${f.puntos}</span>
              </li>`).join("") : `<li><span class="n" style="color:rgba(246,236,217,.5)">Todavía sin puntos</span></li>`}
          </ol>
        </div>
      </aside>
    </div>`;
}

function totalRondas() {
  return E && E.guion ? E.guion.rondas.length : E.rondas || 0;
}

/* ---------- votación ---------- */

function vistaVoto(r) {
  const revelando = !!inicioRevelado(E, r.n);
  const estado = document.getElementById("tvEstado");
  estado.textContent = revelando ? "Resultados" : "Votación";
  estado.className = "pill " + (revelando ? "group" : "search");

  return revelando ? revelacionTV(r) : votacionTV(r);
}

function votacionTV(r) {
  const esperados = votantesEsperados(E, GENTE);
  const listos = votosDeRonda(VOTOS, E, r.n).filter(v => v.listo).length;
  const pct = esperados ? Math.round((listos / esperados) * 100) : 0;
  const faltan = Math.max(0, esperados - listos);

  return `
    <div class="tv-cuerpo tv-voto">
      <div class="tv-izq">
        <div class="tv-ronda">Ronda ${E.ronda} de ${totalRondas()} · votación</div>
        <h1 class="tv-titulo">${esc(tituloVotoTV(r))}</h1>
        <p class="tv-pie">Cada invitado vota en secreto desde su celular. Un voto por categoría.</p>
        <div class="tv-cuenta"><b>${listos}</b><span>de ${esperados} ya votaron</span></div>
        <div class="tv-barra"><i style="width:${pct}%"></i></div>
        <p class="tv-nota">${faltan ? `Faltan ${faltan}. Nada se revela hasta que vote el último.` : "Ya votaron todos: prepárense."}</p>
      </div>
      <aside class="tv-der">
        <div class="tv-cats">
          <h2>Títulos en juego <span>${(r.categorias || []).length}</span></h2>
          <ul>${(r.categorias || []).map(c => `<li>${esc(c)}</li>`).join("")}</ul>
        </div>
      </aside>
    </div>`;
}

function revelacionTV(r) {
  const total = (r.categorias || []).length;
  const paso = pasoRevelado(E, r.n);
  const resultados = contarCategorias(r, votosDeRonda(VOTOS, E, r.n));
  const ganados = resultados.slice(0, Math.max(0, Math.min(paso, total)));

  if (paso < 0) {
    return `
      <div class="tv-final">
        <h1>Resultados</h1>
        <p>Guarden silencio…</p>
        <div class="tv-puntos">…</div>
      </div>`;
  }

  if (paso >= total) {
    return `
      <div class="tv-cuerpo tv-revela">
        <div class="tv-izq">
          <div class="tv-ronda">Ronda ${E.ronda} · resultados</div>
          <h1 class="tv-titulo">${esc(tituloVotoTV(r))}</h1>
          <ul class="tv-titulos-final">
            ${resultados.map(x => `
              <li>
                <span class="cat">${esc(x.categoria)}</span>
                <b>${x.ganadores.length ? x.ganadores.map(esc).join(" · ") : "Sin votos"}</b>
              </li>`).join("")}
          </ul>
        </div>
        <aside class="tv-der">
          <div class="tv-cats">
            <h2>Títulos repartidos <span>${resultados.reduce((t, x) => t + x.ganadores.length, 0)}</span></h2>
            <p class="micro" style="margin-top:10px">La siguiente ronda empieza cuando el organizador dé la señal.</p>
          </div>
        </aside>
      </div>`;
  }

  const x = resultados[paso];
  const sub = (Date.now() - inicioRevelado(E, r.n)) % DURACION_CATEGORIA;
  const mostrar = sub >= 1800;

  return `
    <div class="tv-cuerpo tv-revela">
      <div class="tv-izq">
        <div class="tv-ronda">Ronda ${E.ronda} · categoría ${paso + 1} de ${total}</div>
        <h1 class="tv-titulo">${esc(x.categoria)}</h1>
        ${mostrar
          ? `<div class="tv-nombre">${x.ganadores.length ? x.ganadores.map(esc).join(" · ") : "Sin votos"}</div>
             <p class="tv-pie">${x.votos ? x.votos + (x.votos === 1 ? " voto" : " votos") : "Nadie votó"}${x.ganadores.length > 1 ? " · empate" : ""}</p>`
          : `<div class="tv-nombre espera">…</div>`}
      </div>
      <aside class="tv-der">
        <div class="tv-cats">
          <h2>Ya ganaron <span>${ganados.reduce((t, g) => t + g.ganadores.length, 0)}</span></h2>
          <ul>${ganados.length
            ? ganados.map(g => `<li><b>${g.ganadores.length ? g.ganadores.map(esc).join(" · ") : "Sin votos"}</b> <span class="cat">${esc(g.categoria)}</span></li>`).join("")
            : `<li class="vacio">Todavía nadie.</li>`}</ul>
        </div>
      </aside>
    </div>`;
}

function tituloVotoTV(r) {
  return (typeof NOMBRES_VOTO !== "undefined" && NOMBRES_VOTO[r.clase]) || "Votación";
}

/* ---------- preguntas abiertas y castigos (público) ---------- */

function vistaAbiertaTV(r) {
  const estado = document.getElementById("tvEstado");
  estado.textContent = "Preguntas abiertas";
  estado.className = "pill open";
  const ab = E.abierta;
  const activa = ab && ab.ronda === E.ronda && (ab.partida || 0) === (E.partida || 0);
  const pausa = E.fase === "pausa";

  if (!activa) {
    return `
      <div class="tv-cuerpo tv-especial">
        <div class="tv-izq">
          <div class="tv-ronda">Ronda ${E.ronda} de ${totalRondas()} · preguntas abiertas</div>
          <h1 class="tv-titulo">Preguntas abiertas</h1>
          <p class="tv-pie">Preparando la primera pregunta…</p>
          <div class="tv-timer${pausa ? " corto" : ""}" id="tvReloj">${fmtReloj(restanteRonda(E))}</div>
        </div>
      </div>`;
  }

  const orden = Array.isArray(ab.orden) ? ab.orden : [];
  const actual = orden[ab.turno] || null;
  const agotada = relojAgotado(E);

  return `
    <div class="tv-cuerpo tv-especial">
      <div class="tv-izq">
        <div class="tv-ronda">Ronda ${E.ronda} de ${totalRondas()} · preguntas abiertas</div>
        <h1 class="tv-titulo tv-pregunta">${esc(textoPreguntaAbierta(C, ab))}</h1>
        <div class="tv-turno${agotada ? " agotada" : ""}">
          <span>${agotada ? "Se acabó el tiempo · esperando a" : "Contesta ahora"}</span>
          <b>${actual ? esc(actual) : "—"}</b>
          <small>Turno ${orden.length ? Math.min((ab.turno || 0) + 1, orden.length) : 0} de ${orden.length}</small>
        </div>
        <p class="tv-pie">${agotada
          ? "La ronda cierra cuando esa persona pulse «Ya contesté» en su celular."
          : "En voz alta, una persona a la vez. Cada quien pulsa «Ya contesté» en su celular."}</p>
        <div class="tv-timer${pausa || agotada ? " corto" : ""}" id="tvReloj">${fmtReloj(restanteRonda(E))}</div>
      </div>
      <aside class="tv-der">
        <div class="tv-cats">
          <h2>Orden de turnos <span>${orden.length}</span></h2>
          <ul class="tv-orden">
            ${orden.map((n, i) => `<li class="${i < ab.turno ? "hecho" : i === ab.turno ? "ahora" : ""}">
              <span>${i + 1}</span><b>${esc(n)}</b>
              <em>${i < ab.turno ? "Ya contestó" : i === ab.turno ? (agotada ? "Esperando" : "En turno") : "En espera"}</em>
            </li>`).join("")}
          </ul>
        </div>
      </aside>
    </div>`;
}

function vistaCastigosTV(r) {
  const estado = document.getElementById("tvEstado");
  estado.textContent = "Ronda de castigos";
  estado.className = "pill punish";
  const cr = E.castigoRonda;
  const activa = cr && cr.ronda === E.ronda && (cr.partida || 0) === (E.partida || 0) && cr.quien;
  const pausa = E.fase === "pausa";

  if (!activa) {
    return `
      <div class="tv-cuerpo tv-especial">
        <div class="tv-izq">
          <div class="tv-ronda">Ronda ${E.ronda} de ${totalRondas()} · ronda de castigos</div>
          <h1 class="tv-titulo">Ronda de castigos</h1>
          <p class="tv-pie">Preparando el primer castigo…</p>
          <div class="tv-timer${pausa ? " corto" : ""}" id="tvReloj">${fmtReloj(restanteRonda(E))}</div>
        </div>
      </div>`;
  }

  const agotada = relojAgotado(E);
  const ya = Array.isArray(cr.ya) ? cr.ya : [];

  return `
    <div class="tv-cuerpo tv-especial">
      <div class="tv-izq">
        <div class="tv-ronda">Ronda ${E.ronda} de ${totalRondas()} · ronda de castigos</div>
        <h1 class="tv-titulo">Le tocó a ${esc(cr.quien)}</h1>
        <p class="tv-castigo-texto">${esc(textoCastigoRonda(C, cr))}</p>
        <p class="tv-pie">${agotada
          ? `Se acabó el tiempo: la ronda espera a que ${esc(cr.quien)} pulse «Ya lo hice» en su celular.`
          : "Solo esa persona puede pulsar «Ya lo hice» en su celular. Su botón se desbloquea al minuto."}</p>
        <div class="tv-timer${pausa || agotada ? " corto" : ""}" id="tvReloj">${fmtReloj(restanteRonda(E))}</div>
      </div>
      <aside class="tv-der">
        <div class="tv-cats">
          <h2>En este ciclo <span>${ya.length} de ${Math.max(ya.length, (E.gente || []).length)}</span></h2>
          <ul class="tv-ya">
            ${ya.length
              ? ya.map(n => `<li${n === cr.quien ? ` class="ahora"` : ""}><b>${esc(n)}</b></li>`).join("")
              : `<li class="vacio">Todavía nadie.</li>`}
          </ul>
          <p class="tv-nota">Nadie repite castigo hasta que pasen todas las personas.</p>
        </div>
      </aside>
    </div>`;
}

/* ---------- final ---------- */

function vistaFinal() {
  const filas = tablaPuntos(GENTE);
  document.getElementById("tvEstado").textContent = "Fin";
  document.getElementById("tvEstado").className = "pill group";
  return `
    <div class="tv-final${filas.length > 8 ? " completo" : ""}">
      <h1>¡Feliz Navidad!</h1>
      <p>Así quedó la noche</p>
      <ol class="${filas.length > 8 ? "doble" : ""}">
        ${filas.map((f, i) => `
          <li class="${i === 0 ? "uno" : ""}">
            <span class="p">${i + 1}</span>
            <span class="n">${esc(f.nombre)}</span>
            <span class="v">${f.puntos}</span>
          </li>`).join("")}
      </ol>
    </div>`;
}

/* ---------- reloj y QR ---------- */

function actualizarReloj() {
  if (!E) return;
  const el = document.getElementById("tvReloj");
  if (el) {
    const ms = restanteRonda(E);
    el.textContent = fmtReloj(ms);
    el.classList.toggle("corto", ms <= 60000 || E.fase === "pausa");
  }
  const r = rondaDe(E, E.ronda);
  const especial = esRondaEspecial(r);
  const clave = especial ? `${E.ronda}|${relojAgotado(E) ? 1 : 0}` : "";
  if (clave !== teleAgotada) {
    const antes = teleAgotada;
    teleAgotada = clave;
    if (especial && antes === `${E.ronda}|0` && clave === `${E.ronda}|1`) pintar();
  }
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

iniciar();
