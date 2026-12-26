/* ============================================================
   Invitado · la carta personal
   ============================================================ */

let store = null;
let E = null;
let C = CONTENIDO;
let GENTE = {};
let MISIONES = {};
let VOTOS = {};
let yo = null;
let ultimoHtml = "";
let ultimaRonda = null;
let relojTimer = null;
let vistoTimer = null;
let autoTimer = null;
let voto = { partida: null, ronda: null, indice: 0, picks: {}, enviado: false };
let portada = true;
let contenidoListo = false;
let especialAgotadaVista = "";

const app = () => document.getElementById("app");

/* ---------- lectura del estado ---------- */

function miClave() { return claveGente(yo); }
function miDoc() { return GENTE[miClave()] || {}; }
function nombres() { return (E && E.gente) || []; }
function totalRondas() {
  return E && E.guion ? E.guion.rondas.length : (E && E.rondas) || 0;
}
function ronda() { return E ? rondaDe(E, E.ronda) : null; }
function enJuego() { return E && (E.fase === "jugando" || E.fase === "pausa"); }

function misionMia() {
  const partida = (E && E.partida) || 0;
  return Object.values(MISIONES)
    .filter(m =>
      m && m.estado === "activa" && (m.partida || 0) === partida &&
      (m.a === yo || m.b === yo) && E && m.ronda === E.ronda
    )
    .sort((a, b) => (b.at || 0) - (a.at || 0))[0];
}

function miPuntos() { return totalPuntos(miDoc()); }

/* ---------- arranque ---------- */

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({ ocultarCarga() {} }, store && store.detalle);
    return;
  }

  store.contenido((doc) => {
    C = contenidoDeDoc(doc);
    contenidoListo = true;
    if (necesitaRondaEspecial(E)) asegurarRondaEspecial(store, C).catch(() => {});
    pintar();
  });

  store.gente((todos) => {
    GENTE = todos || {};
    mirarCierre();
    pintar();
  });

  store.misiones((todas) => {
    MISIONES = todas || {};
    expirarMisiones(store, E, MISIONES).catch(() => {});
    pintar();
  });

  store.votos((todos) => {
    VOTOS = todos || {};
    mirarCierre();
    pintar();
  });

  store.estado((est) => {
    E = est;
    if (contenidoListo && necesitaRondaEspecial(E)) asegurarRondaEspecial(store, C).catch(() => {});
    reconciliarAvisoRonda(store, E);
    alCambiarRonda();
    mirarCierre();
    expirarMisiones(store, E, MISIONES).catch(() => {});
    pintar();
  });

  yo = localStorage.getItem("nv_yo") || null;

  relojTimer = setInterval(actualizarReloj, 1000);
  autoTimer = setInterval(() => {
    if (E && E.fase === "jugando" && Date.now() >= (E.finRonda || 0)) {
      avanzarSiToca(store, E, yo || "invitado");
    }
  }, 4000);
  vistoTimer = setInterval(marcarVisto, 45000);

  // La revelación y la espera de votos avanzan solas.
  setInterval(() => {
    if (esRondaDeVoto(ronda())) pintar();
  }, 600);

  setTimeout(() => {
    if (E) return;
    app().innerHTML = pantallaPreparando();
  }, 2500);
}

function alCambiarRonda() {
  if (!E) return;
  if (ultimaRonda !== null && E.ronda > ultimaRonda && E.fase === "jugando") {
    try { navigator.vibrate && navigator.vibrate([130, 70, 130]); } catch (e) {}
    aviso("Ronda " + E.ronda + ". Tu carta ya cambió.");
  }
  if (ultimaRonda !== null && E.fase === "final" && E.ronda !== ultimaRonda) {
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
  }
  ultimaRonda = E.ronda;
}

function marcarVisto() {
  if (!store || !yo || !E || E.fase === "final") return;
  store.setDoc(COL.gente, miClave(), { visto: Date.now() });
}

/* Avisa una sola vez en este teléfono cuando cierra una ronda especial. */
function marcarAvisoRonda() {
  if (portada || !E || !yo) return;
  const av = E.avisoRonda;
  if (!av || !av.id) return;
  if ((av.partida || 0) !== (E.partida || 0)) return;
  if (!nombres().includes(yo)) return;
  if (!(E.ronda === av.ronda || E.ronda === av.ronda + 1)) return;
  const clave = "nv_aviso_ronda";
  try {
    if (localStorage.getItem(clave) === av.id) return;
    localStorage.setItem(clave, av.id);
  } catch (e) {}
  aviso(av.texto, 5500);
}

/* ---------- pintura ---------- */

function actualizarBadge() {
  const b = document.querySelector(".topbar .badge");
  if (!b) return;
  b.textContent = E && E.fase === "final" ? "Misión terminada" : "Mi carta";
}

function pintar() {
  if (!store) return;
  actualizarBadge();
  marcarAvisoRonda();

  let html;
  if (portada) {
    html = pantallaBienvenida();
  } else {
    if (!E) return;
    if (yo && !nombres().includes(yo)) yo = null;

    if (!nombres().length) html = pantallaPreparando();
    else if (!yo) html = pantallaEntrada();
    else if (E.fase === "final") html = pantallaFinal();
    else if (!enJuego()) html = pantallaEspera();
    else html = pantallaCarta();
  }

  if (html !== ultimoHtml) {
    const y = E && esRondaDeVoto(rondaDe(E, E.ronda)) ? window.scrollY : 0;
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
    if (y) window.scrollTo(0, y);
  }
  actualizarReloj();
}

function pantallaPreparando() {
  return `
    <article class="letter">
      <div class="exp"><span>Expediente <b>N.º 01</b></span><span class="stamp">Confidencial</span></div>
      <div class="to">
        <div class="kicker">Misión Secreta Navideña</div>
        <h1>Un momento</h1>
        <p>El organizador está preparando la lista de invitados.</p>
      </div>
      <div class="espera">
        <div class="aro">★</div>
        <p class="micro">En cuanto anote tu nombre, aparecerá aquí. No cierres esta página.</p>
      </div>
    </article>`;
}

function pantallaBienvenida() {
  return `
    <article class="letter portada">
      <div class="exp"><span>Expediente <b>N.º 01</b></span><span class="stamp">Nochebuena</span></div>
      <div class="portada-img">
        <img src="assets/bienvenida.jpg" alt="Santa con lentes sosteniendo un sobre con un sello navideño">
      </div>
      <div class="to">
        <div class="kicker">Nochebuena 2026</div>
        <h1>Misión Secreta</h1>
        <p>Un sobre, una misión y un secreto.</p>
      </div>
      <button class="portada-btn" id="entrarBienvenida" type="button">Entrar a la Nochebuena</button>
    </article>`;
}

function pantallaEntrada() {
  const lista = nombres();
  return `
    <article class="letter">
      <div class="exp"><span>Expediente <b>N.º 01</b></span><span class="stamp">Confidencial</span></div>
      <div class="to">
        <div class="kicker">Bienvenido a la Nochebuena</div>
        <h1>¿Quién eres?</h1>
        <p>Elige tu nombre una sola vez. Este teléfono lo recordará.</p>
      </div>
      <div class="nombres">
        ${lista.map(n => `<button data-nombre="${esc(n)}">${esc(n)}</button>`).join("")}
      </div>
      <ul class="reglas">
        <li>Tu carta es <b>personal</b>: nadie más ve lo que dice la tuya.</li>
        <li>La tele avisa cuando cambia la ronda.</li>
        <li>Si alguien te pregunta, tú respondes con tu seña y nada más.</li>
      </ul>
      <p class="micro">Si te equivocas de nombre, podrás cambiarlo desde tu carta.</p>
    </article>`;
}

function pantallaEspera() {
  const horas = E && E.inicio
    ? new Date(E.inicio).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })
    : null;
  return `
    <article class="letter">
      ${cabeza("Todo listo. Espera la primera ronda.")}
      <div class="espera">
        <div class="aro">★</div>
        <h2>Ya estás dentro</h2>
        <p class="micro">${nombres().length} invitados anotados.
        ${horas ? `Empieza a las <b>${horas}</b>.` : "Empieza en cuanto el organizador dé la señal."}</p>
      </div>
      <ul class="reglas">
        <li>Cada ronda dura <b>${E && E.minutos ? E.minutos : 10} minutos</b>.</li>
        <li>Cuando sea tu turno de buscar, tu carta te dirá a quién.</li>
        <li>Deja esta página abierta: vibra cuando cambia la ronda.</li>
      </ul>
      <button class="seal ghost" id="cambiarYo" type="button">No soy ${esc(yo)}</button>
    </article>`;
}

function pantallaCarta() {
  const r = ronda();
  const n = totalRondas();
  if (!r) {
    return `<article class="letter">${cabeza("Preparando la ronda…")}
      <div class="espera"><div class="aro">★</div><p class="micro">En un momento aparece tu indicación.</p></div>
    </article>`;
  }

  if (r.tipo === "voto") return pantallaVoto(r);
  if (r.tipo === "abierta") return pantallaAbierta(r);
  if (r.tipo === "castigos") return pantallaCastigosRonda(r);

  let cuerpo, titulo;
  if (r.tipo === "busqueda") {
    cuerpo = cuerpoBusqueda(r);
    titulo = tituloBusqueda(r);
  } else if (r.tipo === "personal") {
    cuerpo = cuerpoPersonal(r);
    titulo = "Lo que te toca";
  } else {
    cuerpo = cuerpoGrupal(r);
    titulo = "Lo que te toca";
  }

  const pausa = E.fase === "pausa"
    ? `<p class="castigo-aviso">La ronda está en pausa. El reloj se detuvo.</p>` : "";

  return `
    <article class="letter">
      ${cabeza("Tu indicación para esta ronda.")}
      ${pausa}
      <div class="round-tag">Ronda ${E.ronda} de ${n}</div>
      <h2>${esc(titulo)}</h2>
      ${cuerpo}
      ${bloqueRetoExtra()}
      ${bloqueMision()}
      ${bloqueCastigo()}
      ${marcadorCorto()}
    </article>`;
}

/* ---------- ronda de votación ---------- */

function tituloVoto(r) {
  return NOMBRES_VOTO[r.clase] || "Votación";
}

function miVoto(r) {
  return VOTOS[claveVoto(E.partida, r.n, yo)] || null;
}

function puedoVotar(r) {
  const d = miDoc();
  return !(d.tarde && d.rondaEntrada === r.n);
}

function prepararVoto(r) {
  const partida = E.partida || 0;
  if (voto.partida === partida && voto.ronda === r.n) return;

  const doc = miVoto(r);
  const picks = (doc && doc.picks) ? { ...doc.picks } : {};
  const pendiente = (r.categorias || []).findIndex((_, i) => !picks[i]);
  voto = {
    partida,
    ronda: r.n,
    indice: pendiente === -1 ? (r.categorias || []).length : pendiente,
    picks,
    enviado: !!(doc && doc.listo)
  };
}

function pantallaVoto(r) {
  const revelando = !!inicioRevelado(E, r.n);
  const pausa = E.fase === "pausa"
    ? `<p class="castigo-aviso">La ronda está en pausa. El reloj se detuvo.</p>` : "";

  return `
    <article class="letter">
      ${cabeza(revelando ? "Así votó la familia." : "Vota en secreto: nadie ve tu papeleta.")}
      ${pausa}
      <div class="round-tag">Ronda ${E.ronda} de ${totalRondas()} · votación</div>
      <h2>${esc(tituloVoto(r))}</h2>
      ${revelando ? cuerpoRevelacion(r) : cuerpoVotacion(r)}
      ${bloqueCastigo()}
    </article>`;
}

function cuerpoVotacion(r) {
  if (!puedoVotar(r)) {
    return `<div class="espera">
      <div class="aro">★</div>
      <h2>Llegaste tarde a esta ronda</h2>
      <p class="micro">Ya había empezado la votación cuando entraste. En la siguiente ronda ya votas.</p>
    </div>`;
  }

  prepararVoto(r);

  const doc = miVoto(r);
  if (doc && doc.listo) return cuerpoEnviado(r);

  const total = (r.categorias || []).length;
  if (voto.indice >= total) return cuerpoRevisar(r);

  const i = voto.indice;
  const elegido = voto.picks[i];
  const lista = nombres().slice().sort((a, b) => a.localeCompare(b, "es"));
  const avance = Math.round((i / total) * 100);

  return `
    <div class="voto-paso">
      <span>Categoría ${i + 1} de ${total}</span>
      <div class="barra"><i style="width:${avance}%"></i></div>
    </div>
    <p class="voto-cat">${esc(r.categorias[i])}</p>
    <p class="micro">Toca a quién le queda mejor. Puedes votar por ti mismo.</p>
    <div class="voto-lista">
      ${lista.map(n => `<button type="button" data-pick="${i}" data-quien="${esc(n)}"
        class="${elegido === n ? "on" : ""}">${esc(n)}</button>`).join("")}
    </div>
    <div class="voto-nav">
      ${i > 0 ? `<button class="seal ghost small" type="button" data-cat="${i - 1}">← Anterior</button>` : ""}
      ${elegido ? `<button class="seal ghost small" type="button" data-cat="${Math.min(i + 1, total)}">Siguiente →</button>` : ""}
    </div>`;
}

function cuerpoRevisar(r) {
  const total = (r.categorias || []).length;
  const faltan = (r.categorias || []).filter((_, i) => !voto.picks[i]).length;

  return `
    <p class="micro">Revisa tu papeleta. Puedes cambiar lo que quieras antes de enviarla.</p>
    <ul class="voto-revista">
      ${(r.categorias || []).map((cat, i) => `
        <li>
          <span class="cat">${esc(cat)}</span>
          <button type="button" data-cat="${i}" class="${voto.picks[i] ? "" : "falta"}">
            ${voto.picks[i] ? esc(voto.picks[i]) : "Sin elegir"}
          </button>
        </li>`).join("")}
    </ul>
    ${faltan
      ? `<p class="micro">Te faltan ${faltan} ${faltan === 1 ? "categoría" : "categorías"}: toca la que falte para elegir.</p>`
      : `<button class="seal" id="enviarVoto" type="button">Enviar mi voto</button>`}
    <p class="micro">Un solo envío. Después ya no se puede cambiar.</p>`;
}

function cuerpoEnviado(r) {
  const listos = votosDeRonda(VOTOS, E, r.n).filter(v => v.listo).length;
  const esperados = votantesEsperados(E, GENTE);

  return `
    <div class="espera">
      <div class="aro">✓</div>
      <h2>Voto enviado</h2>
      <p class="micro">${listos} de ${esperados} ya votaron.</p>
    </div>
    <p class="micro">Cuando vote el último, los resultados aparecen aquí y en la tele, categoría por categoría.</p>`;
}

function cuerpoRevelacion(r) {
  const total = (r.categorias || []).length;
  const paso = pasoRevelado(E, r.n);

  if (paso < 0) {
    return `<div class="espera">
      <div class="aro">★</div>
      <h2>Resultados en un momento…</h2>
      <p class="micro">Guardemos silencio. Empiezan en unos segundos.</p>
    </div>`;
  }

  const resultados = contarCategorias(r, votosDeRonda(VOTOS, E, r.n));

  if (paso >= total) {
    const mios = titulosDe(yo, E, VOTOS);
    return `
      <div class="revela-final">
        <p class="micro">Se acabó la votación de ${esc(tituloVoto(r).toLowerCase())}.</p>
        <ul class="revela-lista">
          ${resultados.map(x => `
            <li>
              <span class="cat">${esc(x.categoria)}</span>
              <b>${x.ganadores.length ? x.ganadores.map(esc).join(" · ") : "Sin votos"}</b>
            </li>`).join("")}
        </ul>
        ${mios.length
          ? `<p class="titulos-ganados">Tus títulos: ${mios.map(esc).join(" · ")}.</p>`
          : `<p class="micro">Esta vez no te tocó título. Habrá más rondas.</p>`}
      </div>`;
  }

  const x = resultados[paso];
  const sub = (Date.now() - inicioRevelado(E, r.n)) % DURACION_CATEGORIA;
  const mostrar = sub >= 1800;

  return `
    <div class="revela">
      <p class="micro">Categoría ${paso + 1} de ${total}</p>
      <h3 class="revela-cat">${esc(x.categoria)}</h3>
      ${mostrar
        ? `<p class="revela-nombre">${x.ganadores.length ? x.ganadores.map(esc).join(" · ") : "Sin votos"}</p>
           <p class="micro">${x.votos ? x.votos + (x.votos === 1 ? " voto" : " votos") : ""}${x.ganadores.length > 1 ? " · empate" : ""}</p>`
        : `<p class="revela-espera" aria-hidden="true">…</p>`}
    </div>`;
}

/* ---------- ronda de preguntas abiertas ---------- */

function pantallaAbierta(r) {
  const ab = E.abierta;
  const activa = ab && ab.ronda === E.ronda && (ab.partida || 0) === (E.partida || 0);
  const pausa = E.fase === "pausa"
    ? `<p class="castigo-aviso">La ronda está en pausa. El reloj se detuvo.</p>` : "";

  if (!activa) {
    return `
      <article class="letter">
        ${cabeza("Preparando las preguntas abiertas…")}
        ${pausa}
        <div class="round-tag">Ronda ${E.ronda} de ${totalRondas()} · preguntas abiertas</div>
        <div class="espera">
          <div class="aro">★</div>
          <p class="micro">En un momento aparece la primera pregunta.</p>
        </div>
      </article>`;
  }

  const orden = Array.isArray(ab.orden) ? ab.orden : [];
  const actual = orden[ab.turno] || null;
  const soyTurno = !!actual && actual === yo;
  const agotada = relojAgotado(E);
  const pregunta = textoPreguntaAbierta(C, ab);

  let estado;
  if (agotada) {
    estado = actual
      ? (soyTurno
        ? "Se acabó el tiempo. Cuando termines de contestar, pulsa «Ya contesté» para cerrar la ronda."
        : `Se acabó el tiempo. La ronda espera a que ${actual} pulse «Ya contesté».`)
      : "Se acabó el tiempo. Cerrando la ronda…";
  } else if (soyTurno) {
    estado = "Es tu turno: contesta en voz alta. Cuando termines, pulsa «Ya contesté».";
  } else if (actual) {
    estado = `Escucha a ${actual}. Cuando termine, sigue la siguiente persona.`;
  } else {
    estado = "Preparando el turno…";
  }

  return `
    <article class="letter">
      ${cabeza(soyTurno ? "Te toca contestar en voz alta." : "Pregunta abierta para todos.")}
      ${pausa}
      <div class="round-tag">Ronda ${E.ronda} de ${totalRondas()} · preguntas abiertas</div>
      <h2>Pregunta abierta</h2>
      <p class="note abierta-pregunta">${esc(pregunta)}</p>
      <div class="abierta-turno ${soyTurno ? "mio" : ""} ${agotada ? "agotada" : ""}">
        <span>${agotada ? "Esperando a" : "Contesta ahora"}</span>
        <b>${actual ? esc(actual) : "—"}</b>
        <small>Turno ${orden.length ? Math.min((ab.turno || 0) + 1, orden.length) : 0} de ${orden.length}</small>
      </div>
      <p class="micro">${esc(estado)}</p>
      ${soyTurno ? `<button class="seal" id="abiertaConteste" type="button">Ya contesté</button>` : ""}
      <ul class="abierta-orden">
        ${orden.map((n, i) => `<li class="${i < ab.turno ? "hecho" : i === ab.turno ? "ahora" : ""}">
          <span>${i + 1}</span><b>${esc(n)}${n === yo ? " (tú)" : ""}</b>
          <em>${i < ab.turno ? "Ya contestó" : i === ab.turno ? (agotada ? "Esperando" : "En turno") : "En espera"}</em>
        </li>`).join("")}
      </ul>
      <p class="micro">Cuando terminen todos, cambia la pregunta y se reordena el turno. Al cerrar la ronda, todos reciben +3 puntos por honestidad y falta de decoro.</p>
    </article>`;
}

/* ---------- ronda de castigos ---------- */

function textoEsperaCastigo(cr) {
  const soyYo = cr.quien === yo;
  const agotada = relojAgotado(E);
  const falta = faltaBloqueoCastigo(cr);
  if (agotada) {
    if (soyYo) {
      return falta > 0
        ? `Se acabó el tiempo. El botón se desbloquea en ${fmtReloj(falta)} y la ronda espera a que lo pulses.`
        : "Se acabó el tiempo. Cuando lo hagas, pulsa «Ya lo hice» para cerrar la ronda.";
    }
    return `Se acabó el tiempo. La ronda espera a que ${cr.quien} pulse «Ya lo hice».`;
  }
  if (soyYo) {
    return falta > 0
      ? `El botón se desbloquea en ${fmtReloj(falta)}.`
      : "Ya puedes pulsar «Ya lo hice».";
  }
  return `${cr.quien} tiene que hacerlo y pulsar «Ya lo hice» en su celular.`;
}

function pantallaCastigosRonda(r) {
  const cr = E.castigoRonda;
  const activa = cr && cr.ronda === E.ronda && (cr.partida || 0) === (E.partida || 0) && cr.quien;
  const pausa = E.fase === "pausa"
    ? `<p class="castigo-aviso">La ronda está en pausa. El reloj se detuvo.</p>` : "";

  if (!activa) {
    return `
      <article class="letter">
        ${cabeza("Preparando la ronda de castigos…")}
        ${pausa}
        <div class="round-tag">Ronda ${E.ronda} de ${totalRondas()} · ronda de castigos</div>
        <div class="espera">
          <div class="aro">★</div>
          <p class="micro">En un momento sale el primer castigo.</p>
        </div>
      </article>`;
  }

  const texto = textoCastigoRonda(C, cr);
  const soyYo = cr.quien === yo;
  const bloqueado = faltaBloqueoCastigo(cr) > 0;
  const antes = (Array.isArray(cr.ya) ? cr.ya : []).filter(n => n !== cr.quien);
  const espera = textoEsperaCastigo(cr);

  return `
    <article class="letter">
      ${cabeza(soyYo ? "Te toca un castigo." : "Ronda de castigos.")}
      ${pausa}
      <div class="round-tag">Ronda ${E.ronda} de ${totalRondas()} · ronda de castigos</div>
      <h2>${soyYo ? "Tu castigo" : "Le tocó a " + esc(cr.quien)}</h2>
      <div class="castigo-turno ${soyYo ? "mio" : ""}">
        <span>Le tocó a</span>
        <b>${esc(cr.quien)}${soyYo ? " (tú)" : ""}</b>
      </div>
      <p class="note castigo-texto">${esc(texto)}</p>
      ${soyYo
        ? `<button class="seal" id="castigoHecho" type="button" data-lock="${bloqueado ? 1 : 0}" ${bloqueado ? "disabled" : ""}>Ya lo hice</button>
           <p class="micro" id="castigoEspera">${esc(espera)}</p>`
        : `<p class="micro">${esc(espera)}</p>`}
      ${antes.length ? `<p class="micro">En este ciclo ya pasaron: ${antes.map(esc).join(", ")}.</p>` : ""}
      <p class="micro">Solo ${esc(cr.quien)} puede pulsar «Ya lo hice». Al cerrar la ronda, todos reciben +3 puntos por su buen y ridículo desempeño.</p>
    </article>`;
}

function mirarCierre() {
  autoCerrarVotacion(store, E, VOTOS, GENTE);
}

/* ---------- cabecera ---------- */

function bannerAvisoRonda() {
  const av = E && E.avisoRonda;
  if (!av || !av.id) return "";
  if ((av.partida || 0) !== (E.partida || 0)) return "";
  if (!(E.ronda === av.ronda || E.ronda === av.ronda + 1)) return "";
  return `<p class="aviso-ronda" role="status">★ ${esc(av.texto)}</p>`;
}

function cabeza(sub) {
  return `
    <div class="exp">
      <span>Expediente <b>N.º ${String(E.ronda || 1).padStart(2, "0")}</b> · Ronda ${E.ronda || 1} de ${totalRondas() || "—"}</span>
      <span class="stamp">Confidencial</span>
    </div>
    <div class="to">
      <div class="kicker">Carta confidencial para</div>
      <h1>${esc(yo)}</h1>
      <p>${esc(sub)}</p>
    </div>
    <p class="center" style="margin:8px 0 0">
      <span class="live${E.fase === "pausa" ? " paused" : ""}">${E.fase === "pausa" ? "En pausa" : "En juego"}</span>
    </p>
    ${bannerAvisoRonda()}
    ${esRondaDeVoto(ronda()) && !inicioRevelado(E, E.ronda)
      ? `<div class="clock voto"><b>Votación</b></div>`
      : `<div class="clock"><b id="reloj">${fmtReloj(restanteRonda(E))}</b><span>restante</span></div>`}`;
}

function tituloBusqueda(r) {
  if (r.busca === yo) return "Busca a tu amigo secreto";
  if (r.modo === "locura") return "Cuando pase esto";
  return r.amigo === yo ? "Cuando te pregunten" : "La ronda está en marcha";
}

/* ---------- ronda de búsqueda ---------- */

function cuerpoBusqueda(r) {
  if (r.busca === yo) {
    if (r.modo === "locura") {
      const seña = r.respuestas && r.respuestas[r.amigo] !== undefined
        ? C.respuestas[r.respuestas[r.amigo]] : "";
      const ya = !!(miDoc().hechos || {})["r" + r.n + "_finde"];
      return `
        <div class="step"><div class="num">1</div><div><h3>Tu objetivo</h3>
          <p>Encuentra a tu amigo secreto sin que NADIE se dé cuenta de que lo estás buscando.</p></div></div>
        <div class="step"><div class="num">2</div><div><h3>Haz esto</h3>
          <p class="note" style="margin-top:8px">${esc(C.locuras[r.locura] || C.locuras[0])}</p>
          <p class="micro">Frente a todos.</p></div></div>
        <div class="step"><div class="num">3</div><div><h3>Cuando te responda</h3>
          <p>Si alguien hace esto, es tu amigo:</p>
          <p class="note" style="margin-top:8px">${esc(seña)}</p></div></div>
        <div class="step"><div class="num">4</div><div><h3>Cuando lo tengas</h3>
          <p>Toca <b>Lo encontré</b> y elige su nombre.</p></div></div>
        ${ya ? `<p class="hecho">Amigo secreto encontrado: +1 punto y reto o misión en pareja.</p>` : selectorEncontrar()}`;
    }
    const frase = r.pregunta !== undefined && C.preguntas[r.pregunta] ? C.preguntas[r.pregunta][1] : "";
    const ya = !!(miDoc().hechos || {})["r" + r.n + "_finde"];
    return `
      <div class="step"><div class="num">1</div><div><h3>Pregunta esto</h3>
        <p class="note" style="margin-top:8px">${esc(C.preguntas[r.pregunta] ? C.preguntas[r.pregunta][0] : "")}</p></div></div>
      <div class="step"><div class="num">2</div><div><h3>Cuando te respondan</h3>
        <p>Si alguien mete esta frase, es tu amigo:</p>
        <p class="note" style="margin-top:8px">${esc(frase)}</p></div></div>
      <div class="step"><div class="num">3</div><div><h3>Cuando la escuches</h3>
        <p>Toca <b>Lo encontré</b> y elige su nombre.</p></div></div>
      ${ya ? `<p class="hecho">Amigo secreto encontrado: +1 punto y reto o misión en pareja.</p>` : selectorEncontrar()}`;
  }

  if (r.modo === "locura") {
    const mia = r.respuestas ? r.respuestas[yo] : undefined;
    return `
      <div class="step"><div class="num">1</div><div><h3>Cuando pase esto</h3>
        <p>${esc(C.locuras[r.locura] || C.locuras[0])}</p></div></div>
      <div class="step"><div class="num">2</div><div><h3>Haz esto</h3>
        ${mia !== undefined
          ? `<p class="note" style="margin-top:8px">${esc(C.respuestas[mia])}</p>`
          : `<p>Esta ronda no tienes nada que hacer.</p>`}</div></div>`;
  }

  // En las rondas de pregunta solo participan el que busca y el amigo secreto.
  if (r.amigo !== yo) {
    return `<div class="espera">
      <div class="aro">★</div>
      <p class="micro">Disfruta la fiesta. Cuando te toque, tu carta te lo dirá.</p>
    </div>`;
  }

  const frase = r.pregunta !== undefined && C.preguntas[r.pregunta] ? C.preguntas[r.pregunta][1] : "";
  return `
    <div class="step"><div class="num">1</div><div><h3>Cuando te pregunten</h3>
      <p class="note" style="margin-top:8px">${esc(C.preguntas[r.pregunta] ? C.preguntas[r.pregunta][0] : "")}</p></div></div>
    <div class="step"><div class="num">2</div><div><h3>Contesta</h3>
      <p>Con naturalidad, y mete esta frase:</p>
      <p class="note" style="margin-top:8px">${esc(frase)}</p>
    </div></div>`;
}

function selectorEncontrar() {
  const usados = Number((miDoc().intentos || {})["r" + E.ronda]) || 0;
  const quedan = Math.max(0, 2 - usados);
  const bloqueado = quedan === 0;
  const otros = nombres().filter(n => n !== yo).sort();
  const hecho = (miDoc().hechos || {})["r" + E.ronda + "_finde"];
  if (hecho) return "";
  return `
    <div class="finder">
      <label for="quien">¿A quién encontraste?</label>
      <div class="pick">
        <select id="quien" ${bloqueado ? "disabled" : ""}>
          ${otros.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join("")}
        </select>
        <button id="encontre" type="button" ${bloqueado ? "disabled" : ""}>Lo encontré</button>
      </div>
      <p class="attempts">${bloqueado
        ? "Ya usaste tus dos intentos de esta ronda. El nombre real no se revela."
        : `Te ${quedan === 1 ? "queda 1 intento" : "quedan 2 intentos"}. Si fallas, el nombre real no se revela.`}</p>
    </div>`;
}

/* ---------- retos ---------- */

function cuerpoPersonal(r) {
  const idx = r.retos ? r.retos[yo] : undefined;
  if (idx === undefined) {
    return `<div class="espera"><div class="aro">★</div><p class="micro">Llegaste tarde a esta ronda: te toca esperar. En la siguiente ya juegas.</p></div>`;
  }
  const hecho = !!(miDoc().hechos || {})["r" + r.n + "_reto"];
  return `
    <p class="note">${esc(C.retos[idx])}</p>
    ${hecho
      ? `<p class="hecho">Ya lo marcaste como cumplido.</p>`
      : `<button class="seal" id="cumpliReto" type="button">Lo cumplí · +1 punto</button>`}`;
}

function cuerpoGrupal(r) {
  const hecho = !!(miDoc().hechos || {})["r" + r.n + "_grupal"];
  return `
    <p class="note">${esc(C.grupales[r.grupal] || C.grupales[0])}</p>
    ${hecho
      ? `<p class="hecho">Ya lo marcaste como cumplido.</p>`
      : `<button class="seal" id="cumpliGrupal" type="button">Lo cumplí · +1 punto</button>`}`;
}

/* ---------- misión ---------- */

function bloqueMision() {
  const m = misionMia();
  if (!m) return "";
  if (relojAgotado(E)) return "";
  const soyBuscador = m.a === yo;
  const companero = soyBuscador ? m.b : m.a;
  const info = C.misiones[m.mision] || ["Misión", ""];
  const secreta = misionEsSecreta(C, m);
  if (!secreta) {
    return `
      <div class="mission">
        <div class="lab">★ Reto en pareja</div>
        <strong>${esc(info[0])}</strong>
        <p>${esc(info[1])}</p>
      </div>
      <p class="micro">En pareja con <b class="victima">${esc(companero)}</b>.</p>
      <p class="micro"><b>Solo vale esta ronda:</b> si no lo marcan como cumplido antes de que termine, no cuenta.</p>
      ${soyBuscador
        ? `<div class="acciones"><button class="seal" id="misionOk" type="button">Cumplido</button></div>`
        : `<p class="micro">Tu compañero marca el resultado desde su carta.</p>`}`;
  }
  return `
    <div class="mission">
      <div class="lab">★ Misión secreta en pareja</div>
      <strong>${esc(info[0])}</strong>
      <p>${esc(info[1])}</p>
    </div>
    <p class="micro">En pareja con <b class="victima">${esc(companero)}</b>.</p>
    ${m.victima
      ? `<p class="micro"><b>Es secreta:</b> la víctima es <b class="victima">${esc(m.victima)}</b> y no debe darse cuenta de que es una misión. Si los descubre, ella gana el punto y ustedes no.</p>
         <p class="micro"><b>Solo vale esta ronda:</b> si no la marcan como cumplida antes de que termine, la víctima gana el punto.</p>`
      : `<p class="micro">Sin víctima asignada: solo tienen que cumplirla.</p>`}
    ${soyBuscador
      ? `<div class="acciones">
           <button class="seal" id="misionOk" type="button">Cumplida</button>
           <button class="seal ghost" id="misionMal" type="button">Nos atraparon</button>
         </div>
         <button class="seal ghost" id="misionCambiar" type="button" style="margin-top:8px">Cambiar misión y víctima</button>`
      : `<p class="micro">Tu compañero marca el resultado desde su carta.</p>`}`;
}

/* Reto de ambientación de esta ronda: sin víctima, sin puntos y sin botón. */
function bloqueRetoExtra() {
  if (!enJuego() || relojAgotado(E)) return "";
  const ex = extrasVigentes(E);
  if (!ex) return "";
  const g = (ex.grupos || []).find(x => x && Array.isArray(x.miembros) && x.miembros.includes(yo));
  if (!g) return "";
  const info = (C.misiones && C.misiones[g.mision]) || ["Reto", ""];
  let compania = "";
  if (g.miembros.length === 1) {
    const pareja = (ex.grupos || []).find(o =>
      o && o !== g && Array.isArray(o.miembros) && o.miembros.length > 1 && o.mision === g.mision
    );
    compania = pareja
      ? `<p class="micro">Te toca el mismo reto que a <b class="victima">${pareja.miembros.map(esc).join(" y ")}</b>: únete a ellos.</p>`
      : `<p class="micro">Comparte este reto con quien tenga el mismo.</p>`;
  } else {
    const otro = g.miembros.find(n => n !== yo) || "";
    const solo = (ex.grupos || []).find(o =>
      o && Array.isArray(o.miembros) && o.miembros.length === 1 && o.mision === g.mision
    );
    compania = `<p class="micro">En pareja con <b class="victima">${esc(otro)}</b>.${solo && solo.miembros[0] ? ` Se suma <b class="victima">${esc(solo.miembros[0])}</b>.` : ""}</p>`;
  }
  return `
    <div class="mission">
      <div class="lab">★ Reto en pareja · ambiente</div>
      <strong>${esc(info[0])}</strong>
      <p>${esc(info[1])}</p>
    </div>
    ${compania}
    <p class="micro">Sin víctima y sin puntos: es solo para ambientar. Vale lo que resta de esta ronda.</p>`;
}

function bloqueCastigo() {
  const lista = miDoc().castigos || [];
  if (!lista.length) return "";
  const ultimo = lista[lista.length - 1];
  return `<p class="castigo-aviso">Castigo del organizador: ${esc(ultimo.texto)}</p>`;
}

function marcadorCorto() {
  const filas = tablaPuntos(GENTE).slice(0, 8);
  if (filas.length < 2) return "";
  return `
    <div class="stats" style="margin-top:16px">
      <div class="stat"><b>${miPuntos()}</b><span>Tus puntos</span></div>
      <div class="stat"><b>${desglosePuntos(miDoc()).busqueda}</b><span>Búsquedas</span></div>
      <div class="stat"><b>${desglosePuntos(miDoc()).mision}</b><span>Misiones</span></div>
    </div>
    <details style="margin-top:12px">
      <summary style="cursor:pointer;font-size:.72rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase">Marcador</summary>
      <table class="tabla" style="margin-top:8px">
        <tbody>${filas.map(f => `<tr><td>${esc(f.nombre)}${f.nombre === yo ? " (tú)" : ""}</td><td>${f.puntos}</td></tr>`).join("")}</tbody>
      </table>
    </details>`;
}

/* ---------- final ---------- */

function pantallaFinal() {
  const filas = tablaPuntos(GENTE);
  const miPuesto = filas.findIndex(f => f.nombre === yo);
  const titulos = titulosDe(yo, E, VOTOS);
  return `
    <article class="letter">
      <div class="exp"><span>Expediente cerrado</span><span class="stamp">Fin</span></div>
      <div class="to">
        <div class="kicker">Nochebuena terminada</div>
        <h1>${esc(yo)}</h1>
        <p>${miPuesto === 0 ? "Quedaste en primer lugar. 👑" : `Quedaste en el lugar ${miPuesto + 1}.`}</p>
      </div>
      <div class="final-puntos"><b>${miPuntos()}</b><span>puntos</span></div>
      <div class="barra"><i style="width:${filas.length ? Math.round((miPuntos() / Math.max(1, filas[0].puntos)) * 100) : 0}%"></i></div>
      ${titulos.length
        ? `<div class="titulos">
            <b>Tus títulos de la noche</b>
            <ul>${titulos.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
          </div>`
        : ""}
      <details open style="margin-top:16px">
        <summary style="cursor:pointer;font-size:.72rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase">Tabla final</summary>
        <table class="tabla" style="margin-top:8px">
          <tbody>${filas.map((f, i) => `<tr><td>${i + 1} · ${esc(f.nombre)}${f.nombre === yo ? " (tú)" : ""}</td><td>${f.puntos}</td></tr>`).join("")}</table>
      </details>
      ${bloqueCastigo()}
      <a class="seal" href="${modoDemo() ? "invertir.html?demo=1" : "invertir.html"}" style="text-decoration:none">Ir a la subasta</a>
      <p class="micro">Gracias por jugar. Nos vemos en la próxima Nochebuena.</p>
    </article>`;
}

/* ---------- enlaces ---------- */

function enlazar() {
  document.querySelectorAll("[data-nombre]").forEach(b => {
    b.addEventListener("click", () => elegirNombre(b.dataset.nombre));
  });

  const cambiar = document.getElementById("cambiarYo");
  if (cambiar) cambiar.addEventListener("click", () => {
    localStorage.removeItem("nv_yo");
    yo = null;
    ultimoHtml = "";
    pintar();
  });

  const entrarPortada = document.getElementById("entrarBienvenida");
  if (entrarPortada) entrarPortada.addEventListener("click", () => {
    portada = false;
    ultimoHtml = "";
    pintar();
  });

  const quien = document.getElementById("quien");
  const boton = document.getElementById("encontre");
  if (boton) boton.addEventListener("click", () => {
    const nombre = quien.value;
    if (!nombre) return;
    if (!confirm(`¿Confirmas que encontraste a ${nombre}?`)) return;
    buscar(nombre);
  });

  const reto = document.getElementById("cumpliReto");
  if (reto) reto.addEventListener("click", () => cumplir("reto"));

  const grupal = document.getElementById("cumpliGrupal");
  if (grupal) grupal.addEventListener("click", () => cumplir("grupal"));

  const ok = document.getElementById("misionOk");
  if (ok) ok.addEventListener("click", () => cerrarMision("lograda"));

  const mal = document.getElementById("misionMal");
  if (mal) mal.addEventListener("click", () => cerrarMision("atrapada"));

  const cambiarM = document.getElementById("misionCambiar");
  if (cambiarM) cambiarM.addEventListener("click", cambiarMision);

  $$("[data-pick]").forEach(b => b.addEventListener("click", () => elegirVoto(Number(b.dataset.pick), b.dataset.quien)));
  $$("[data-cat]").forEach(b => b.addEventListener("click", () => irCategoria(Number(b.dataset.cat))));

  const enviar = document.getElementById("enviarVoto");
  if (enviar) enviar.addEventListener("click", enviarVoto);

  const abiertaBtn = document.getElementById("abiertaConteste");
  if (abiertaBtn) abiertaBtn.addEventListener("click", async () => {
    if (abiertaBtn.disabled) return;
    abiertaBtn.disabled = true;
    const res = await contestarAbierta(store, C, yo);
    if (!res || !res.ok) {
      abiertaBtn.disabled = false;
      aviso(res && res.motivo === "turno" ? "No es tu turno." : "No se pudo avanzar. Inténtalo otra vez.");
      pintar();
    }
  });

  const castigoBtn = document.getElementById("castigoHecho");
  if (castigoBtn) castigoBtn.addEventListener("click", async () => {
    if (castigoBtn.disabled) return;
    castigoBtn.disabled = true;
    const res = await completarCastigoRonda(store, C, yo);
    if (!res || !res.ok) {
      const cr = E && E.castigoRonda;
      const falta = cr ? faltaBloqueoCastigo(cr) : 0;
      castigoBtn.dataset.lock = falta > 0 ? "1" : "0";
      castigoBtn.disabled = falta > 0;
      if (res && res.motivo === "espera") {
        aviso("El botón todavía está bloqueado. Espera a que se cumpla el minuto.");
      } else if (res && res.motivo === "turno") {
        aviso("Ese castigo no es tuyo.");
      } else {
        aviso("No se pudo avanzar. Inténtalo otra vez.");
      }
      pintar();
    }
  });
}

async function elegirNombre(nombre) {
  if (!nombres().includes(nombre)) return;
  yo = nombre;
  localStorage.setItem("nv_yo", nombre);

  const previo = GENTE[miClave()];
  const datos = {
    nombre,
    visto: Date.now()
  };
  if (!previo) {
    datos.entro = Date.now();
    datos.rondaEntrada = E.ronda || 0;
    const enGuion = E.guion && E.guion.rondas.some(r => r.busca === nombre);
    if (enJuego() && !enGuion) datos.tarde = true;
  }
  try {
    await store.setDoc(COL.gente, miClave(), datos);
  } catch (e) { aviso("No se pudo guardar tu nombre. Revisa la conexión."); }

  // Si entró tarde, se acomoda en la partida al momento. Si falla, el panel
  // lo reintenta con el aviso.
  if (datos.tarde) {
    const ok = await acomodarEntradaTardia(store, C, nombre).catch(() => false);
    if (!ok) {
      store.setDoc(COL.estado, "principal", {
        avisoTarde: { nombre, ronda: E.ronda, at: Date.now() }
      }).catch(() => {});
    }
  }

  ultimoHtml = "";
  pintar();
  aviso("Listo, " + nombre + ". Ya estás dentro.");
}

/* ---------- acciones ---------- */

async function buscar(nombre) {
  const r = ronda();
  if (!r || r.tipo !== "busqueda" || r.busca !== yo) return;
  if (nombre === yo) return;
  if (relojAgotado(E)) { aviso("Se acabó el tiempo de la ronda."); pintar(); return; }

  if (nombre !== r.amigo) {
    let usados = 0;
    const res = await store.txDoc(COL.gente, miClave(), (d) => {
      const intentos = d.intentos || {};
      usados = Number(intentos["r" + r.n]) || 0;
      if (usados >= 2) return null;
      return { intentos: { ...intentos, ["r" + r.n]: usados + 1 } };
    });

    if (!res) {
      aviso("Ya usaste tus dos intentos de esta ronda.");
      pintar();
      return;
    }

    const quedan = Math.max(0, 2 - (usados + 1));
    aviso(quedan
      ? `No era ${nombre}. Te queda ${quedan} intento.`
      : `No era ${nombre}. Ya no te quedan intentos esta ronda.`);
    pintar();
    return;
  }

  const clave = claveMision(E.partida, r.n, yo, r.amigo);
  const res = await store.txDoc(COL.gente, miClave(), (d) => {
    const hechos = d.hechos || {};
    if (hechos["r" + r.n + "_finde"]) return null;
    const puntos = d.puntos || {};
    return {
      hechos: { ...hechos, ["r" + r.n + "_finde"]: Date.now() },
      encontradoEn: r.n,
      amigo: r.amigo,
      puntos: { ...puntos, busqueda: (puntos.busqueda || 0) + 1 }
    };
  });

  if (!res) { aviso("Ese hallazgo ya estaba registrado."); return; }

  let sorteo = null;
  const marco = await store.txEstado((est) => {
    if ((est.fase !== "jugando" && est.fase !== "pausa") || est.ronda !== r.n) return null;
    if (relojAgotado(est)) return null;
    const gente = est.gente || nombres();
    const usados = usadosConGuion(est.usados, est.guion);
    sorteo = sortearMision(C, yo, r.amigo, gente, usados);
    if (!sorteo) return null;
    let usadosNuevo = sorteo.clave
      ? marcarEnUsados(est.usados, "misiones", [sorteo.clave])
      : normalizarUsados(est.usados);
    const otros = gente.filter(n => n !== yo && n !== r.amigo);
    const extras = repartirRetosExtra(C, otros, usadosConGuion(usadosNuevo, est.guion), sorteo.clave ? [sorteo.clave] : []);
    if (extras.claves.length) usadosNuevo = marcarEnUsados(usadosNuevo, "misiones", extras.claves);
    sorteo.extras = extras.grupos;
    return {
      usados: usadosNuevo,
      extras: { partida: est.partida || 0, ronda: r.n, grupos: extras.grupos }
    };
  });
  if (!marco || !sorteo) { aviso("No se pudo sortear la misión."); pintar(); return; }

  await store.txDoc(COL.misiones, clave, (m) => {
    if (m.estado) return null;
    return {
      ronda: r.n, a: yo, b: r.amigo, partida: E.partida || 0,
      victima: sorteo.victima, mision: sorteo.mision, secreta: sorteo.secreta,
      estado: "activa", at: Date.now()
    };
  }, true);

  store.addEvento({ tipo: "busqueda", quien: yo, ronda: r.n, puntos: 1, detalle: "era " + r.amigo, partida: E.partida || 0 });
  aviso(sorteo.secreta
    ? "¡Amigo secreto encontrado! Ya tienen su misión secreta en pareja."
    : "¡Amigo secreto encontrado! Ya tienen su reto en pareja.");
  pintar();
}

async function cumplir(clase) {
  const r = ronda();
  if (!r) return;
  const llave = "r" + r.n + "_" + clase;
  const campo = clase === "reto" ? "reto" : "grupal";

  const res = await store.txDoc(COL.gente, miClave(), (d) => {
    const hechos = d.hechos || {};
    if (hechos[llave]) return null;
    const puntos = d.puntos || {};
    return {
      hechos: { ...hechos, [llave]: Date.now() },
      puntos: { ...puntos, [campo]: (puntos[campo] || 0) + 1 }
    };
  });

  if (!res) { aviso("Ya lo habías marcado."); return; }
  store.addEvento({ tipo: campo, quien: yo, ronda: r.n, puntos: 1, detalle: "", partida: E.partida || 0 });
  aviso("Anotado: +1 punto.");
  pintar();
}

async function cerrarMision(estado) {
  const m = misionMia();
  if (!m || m.a !== yo) return;
  if (relojAgotado(E)) {
    aviso("Se acabó el tiempo de la ronda.");
    expirarMisiones(store, E, MISIONES).catch(() => {});
    pintar();
    return;
  }
  const ok = await cerrarMisionDe(store, m, estado);
  if (!ok) { aviso("Esa misión ya se había cerrado."); pintar(); return; }
  if (estado === "lograda") {
    aviso((misionEsSecreta(C, m) ? "Misión cumplida" : "Reto cumplido") + ": +1 para cada uno.");
  } else {
    aviso("Los atraparon. Punto para " + (m.victima || "nadie") + ".");
  }
  pintar();
}

async function cambiarMision() {
  const m = misionMia();
  if (!m || m.a !== yo || m.estado !== "activa" || !misionEsSecreta(C, m)) return;
  if (relojAgotado(E)) { aviso("Se acabó el tiempo de la ronda."); pintar(); return; }
  let sorteo = null;
  const marco = await store.txEstado((est) => {
    const usados = usadosConGuion(est.usados, est.guion);
    sorteo = sortearMision(C, m.a, m.b, est.gente || nombres(), usados, { secretas: true });
    if (!sorteo) return null;
    return {
      usados: sorteo.clave
        ? marcarEnUsados(est.usados, "misiones", [sorteo.clave])
        : normalizarUsados(est.usados)
    };
  });
  if (!marco || !sorteo) { aviso("No se pudo cambiar la misión."); return; }
  const clave = claveMision(m.partida, m.ronda, m.a, m.b);
  const res = await store.txDoc(COL.misiones, clave, (x) =>
    x.estado === "activa"
      ? { mision: sorteo.mision, victima: sorteo.victima, secreta: true, cambio: Date.now() }
      : null
  );
  if (!res) { aviso("Esa misión ya se cerró."); return; }
  aviso("Misión y víctima nuevas.");
  pintar();
}

/* ---------- acciones de votación ---------- */

function irCategoria(i) {
  const r = ronda();
  if (!esRondaDeVoto(r)) return;
  const total = (r.categorias || []).length;
  voto.indice = Math.max(0, Math.min(i, total));
  pintar();
}

function elegirVoto(i, quien) {
  const r = ronda();
  if (!esRondaDeVoto(r)) return;
  if (!nombres().includes(quien)) return;

  voto.picks[i] = quien;
  voto.indice = Math.min(i + 1, (r.categorias || []).length);
  guardarVoto(false);
  pintar();
}

async function guardarVoto(listo) {
  const r = ronda();
  if (!esRondaDeVoto(r) || !yo) return;

  const datos = {
    nombre: yo,
    ronda: r.n,
    partida: E.partida || 0,
    picks: { ...voto.picks },
    listo: !!listo,
    at: Date.now()
  };

  try {
    await store.setDoc(COL.votos, claveVoto(E.partida, r.n, yo), datos);
    return true;
  } catch (e) {
    aviso("No se pudo guardar tu voto. Avisa al organizador.");
    return false;
  }
}

async function enviarVoto() {
  const r = ronda();
  if (!esRondaDeVoto(r)) return;

  const faltan = (r.categorias || []).filter((_, i) => !voto.picks[i]).length;
  if (faltan) { aviso("Te faltan " + faltan + " por votar."); return; }

  const guardado = await guardarVoto(true);
  if (!guardado) return;
  voto.enviado = true;
  aviso("Voto enviado. Suerte.");
  pintar();
}

/* ---------- reloj ---------- */

function actualizarReloj() {
  if (!E) return;
  const el = document.getElementById("reloj");
  if (el) {
    const ms = restanteRonda(E);
    el.textContent = fmtReloj(ms);
    el.parentElement.classList.toggle("corto", ms <= 60000 && E.fase === "jugando");
  }

  const cr = E.castigoRonda;
  const btn = document.getElementById("castigoHecho");
  if (btn && cr && cr.quien === yo) {
    const falta = faltaBloqueoCastigo(cr);
    const esp = document.getElementById("castigoEspera");
    if (esp) esp.textContent = textoEsperaCastigo(cr);
    if (falta <= 0 && btn.dataset.lock === "1") {
      btn.dataset.lock = "0";
      btn.disabled = false;
    }
  }

  const r = ronda();
  const especial = esRondaEspecial(r);
  const clave = especial ? `${E.ronda}|${relojAgotado(E) ? 1 : 0}` : "";
  if (clave !== especialAgotadaVista) {
    const antes = especialAgotadaVista;
    especialAgotadaVista = clave;
    const seAgoto = especial && antes === `${E.ronda}|0` && clave === `${E.ronda}|1`;
    if (seAgoto && !portada && yo) {
      ultimoHtml = "";
      pintar();
    }
  }
}

iniciar();
