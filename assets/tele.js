/* ============================================================
   Pantalla de la sala · reloj maestro y marcador
   Nunca muestra secretos: ni amigos, ni misiones.
   ============================================================ */

let store = null;
let E = null;
let C = CONTENIDO;
let GENTE = {};
let ultimoHtml = "";
let ultimaRonda = null;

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

  store.estado((est) => { E = est; alCambiar(); pintar(); });
  store.contenido((doc) => { if (doc && doc.listas) C = doc.listas; pintar(); });
  store.gente((todos) => { GENTE = todos || {}; pintar(); });

  setInterval(actualizarReloj, 1000);
  setInterval(() => {
    if (E && E.fase === "jugando" && Date.now() >= (E.finRonda || 0)) {
      avanzarSiToca(store, E, "tele");
    }
  }, 2000);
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

  if (!E || !E.fase || E.fase === "lobby") html = vistaLobby();
  else if (E.fase === "final") html = vistaFinal();
  else html = vistaRonda();

  if (html !== ultimoHtml) {
    tvApp().innerHTML = html;
    ultimoHtml = html;
  }
  actualizarReloj();
}

/* ---------- lobby ---------- */

function vistaLobby() {
  const url = urlBase() + "index.html";
  const svg = qrSvg(url);
  const dentro = Object.keys(GENTE).length;
  const anotados = (E && E.gente || []).length;
  document.getElementById("tvEstado").textContent = "En espera";

  return `
    <div class="tv-lobby">
      <div>
        ${svg ? `<div class="qr-grande">${svg}</div>` : `<div class="qr-grande" style="display:grid;place-items:center;min-height:220px;color:#2a1b14;font-weight:800;font-size:.8rem">${esc(url)}</div>`}
      </div>
      <div>
        <h1><em>Nochebuena 2026</em>Escanéalo y elige tu nombre</h1>
        <p>Tu carta secreta aparece en el teléfono. Solo tú la ves.</p>
        <div class="cuenta"><i></i> ${dentro} de ${anotados || "—"} ya entraron</div>
        <p class="micro" style="margin-top:14px;max-width:34ch">Cuando el organizador dé la señal, empieza la primera ronda.</p>
      </div>
    </div>`;
}

/* ---------- ronda ---------- */

function vistaRonda() {
  const r = rondaDe(E, E.ronda);
  const filas = tablaPuntos(GENTE).slice(0, 7);
  const pausa = E.fase === "pausa";
  document.getElementById("tvEstado").textContent = pausa ? "En pausa" : `Ronda ${E.ronda}`;
  document.getElementById("tvEstado").className = "pill " + (pausa ? "person" : "search");

  const contenido = r ? textoPublico(r) : "";

  return `
    <div class="tv-cuerpo">
      <div class="tv-izq">
        <div class="tv-ronda">${pausa ? "En pausa" : `Ronda ${E.ronda} de ${totalRondas()}`} · ${r ? etiqueta(r) : ""}</div>
        <h1 class="tv-titulo">${r ? titulo(r) : "Preparando la ronda"}</h1>
        <div class="tv-timer${pausa ? " corto" : ""}" id="tvReloj">${fmtReloj(restanteRonda(E))}</div>
        <p class="tv-pie">${r ? pie(r) : ""}</p>
        ${contenido}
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

function etiqueta(r) {
  return r.tipo === "busqueda"
    ? `búsqueda · ${r.modo}`
    : r.tipo === "personal" ? "reto personal" : "reto de grupo";
}

function titulo(r) {
  if (r.tipo === "personal") return "Cada quien su reto";
  if (r.tipo === "grupal") return "Reto para todos";
  return r.modo === "locura" ? "La locura de la ronda" : "La pregunta de la ronda";
}

function pie(r) {
  if (r.tipo === "busqueda") {
    return r.modo === "locura"
      ? "Quien busca ya sabe a quién. Los demás solo responden."
      : "Escucha con atención: hay una frase escondida.";
  }
  if (r.tipo === "personal") return "Cada invitado tiene el suyo en su carta. Nadie más lo ve.";
  return "Lo hace todo el grupo al mismo tiempo.";
}

function textoPublico(r) {
  if (r.tipo === "grupal") {
    const t = C.grupales[r.grupal] || "";
    return `<div class="tv-locura"><b>Reto de grupo</b>${esc(t)}</div>`;
  }
  if (r.tipo === "personal") return "";
  if (r.modo === "locura") {
    const t = C.locuras[r.locura] || "";
    return `<div class="tv-locura"><b>Locura de la ronda</b>${esc(t)}</div>`;
  }
  const p = C.preguntas[r.pregunta];
  return `<div class="tv-locura"><b>Pregunta de la ronda</b>${esc(p ? p[0] : "")}</div>`;
}

/* ---------- final ---------- */

function vistaFinal() {
  const filas = tablaPuntos(GENTE);
  document.getElementById("tvEstado").textContent = "Fin";
  document.getElementById("tvEstado").className = "pill group";
  return `
    <div class="tv-final">
      <h1>¡Feliz Navidad!</h1>
      <p>Así quedó la noche</p>
      <ol>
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
  const el = document.getElementById("tvReloj");
  if (!el || !E) return;
  const ms = restanteRonda(E);
  el.textContent = fmtReloj(ms);
  el.classList.toggle("corto", ms <= 60000 || E.fase === "pausa");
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
