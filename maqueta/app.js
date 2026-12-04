/* ============================================================
   Maqueta · Misión Secreta Navideña
   Datos de ejemplo, sin base de datos. Solo para revisar diseño.
   ============================================================ */

const M = {
  view: "guest",
  role: "carlos",
  found: false,
  outcome: null,          // null | "ok" | "caught"
  round: 1,
  rounds: 10,
  left: 9 * 60 + 42,
  running: true,
  joined: 4,
  total: 5,
  points: { carlos: 1, dani: 0, ana: 0, beto: 0, elena: 0 },
  catcher: "elena",
  mi: 0,
  alexa: true,
  castigo: null
};

const PEOPLE = ["Ana", "Beto", "Carlos", "Dani", "Elena"];

const DEMO = {
  seeker: "Carlos",
  friend: "Dani",
  victim: "Elena",
  locura: "Ponte de pie, levanta los brazos y grita: «¡Feliz Navidad, familia!»",
  mision: "Operación Escondite",
  misionTexto: "Escóndanse juntos detrás del árbol durante una canción entera, sin que nadie sospeche que están juntos.",
  respuestaAmigo: "Da tres saltitos en tu lugar",
  respuestaOtra: "Levanta un vaso imaginario y di «¡salud!»"
};

/* ---------- utilidades ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(t) {
  return String(t).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function fmt(s) {
  s = Math.max(0, Math.floor(s));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), 2600);
}

/* ---------- nieve ---------- */

function snow() {
  const box = $(".snow");
  if (!box) return;
  const flakes = ["❄", "❅", "❆", "·", "✳"];
  let html = "";
  for (let i = 0; i < 22; i++) {
    const size = 8 + Math.random() * 12;
    html += `<i style="left:${(Math.random() * 100).toFixed(2)}%;font-size:${size.toFixed(0)}px;` +
      `opacity:${(0.25 + Math.random() * 0.5).toFixed(2)};` +
      `animation-duration:${(11 + Math.random() * 14).toFixed(1)}s;` +
      `animation-delay:-${(Math.random() * 20).toFixed(1)}s;` +
      `--drift:${(-40 + Math.random() * 80).toFixed(0)}px">${flakes[i % flakes.length]}</i>`;
  }
  box.innerHTML = html;
}

/* ---------- QR de mentira (solo maqueta) ---------- */

function fakeQR(size = 25) {
  let seed = 20261224;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

  const isFinder = (x, y) => {
    const inBox = (ox, oy) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
    return inBox(0, 0) ? [x, y] : inBox(size - 7, 0) ? [x - (size - 7), y] : inBox(0, size - 7) ? [x, y - (size - 7)] : null;
  };

  let cells = "";
  const quiet = 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const f = isFinder(x, y);
      let on;
      if (f) {
        const [fx, fy] = f;
        const ring = fx === 0 || fx === 6 || fy === 0 || fy === 6;
        const core = fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4;
        on = ring || core;
      } else {
        on = rnd() > 0.52;
      }
      if (on) cells += `<rect x="${x + quiet}" y="${y + quiet}" width="1" height="1"/>`;
    }
  }
  const total = size + quiet * 2;
  return `<svg viewBox="0 0 ${total} ${total}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Código QR de ejemplo">` +
    `<rect width="${total}" height="${total}" fill="#fffdf5"/><g fill="#0b2b22">${cells}</g></svg>`;
}

/* ---------- carta del invitado ---------- */

function clockBlock() {
  return `<div class="clock"><b id="clockText">${fmt(M.left)}</b><span>restante</span></div>`;
}

function liveTag() {
  return `<p class="center" style="margin:8px 0 0"><span class="live${M.running ? "" : " paused"}">` +
    `${M.running ? "En juego" : "En pausa"}</span></p>`;
}

function letterHead(name, kicker, sub) {
  return `
    <div class="exp">
      <span>Expediente <b>N.º 01</b> · Ronda ${M.round} de ${M.rounds}</span>
      <span class="stamp">Confidencial</span>
    </div>
    <div class="to">
      <div class="kicker">${kicker}</div>
      <h1>${esc(name)}</h1>
      <p>${sub}</p>
    </div>
    ${liveTag()}
    ${clockBlock()}`;
}

function finderBlock() {
  const options = PEOPLE.filter(n => n !== DEMO.seeker)
    .map(n => `<option value="${n}"${n === DEMO.friend ? " selected" : ""}>${n}</option>`)
    .join("");
  return `
    <div class="finder">
      <label for="pickName">¿A quién encontraste?</label>
      <div class="pick">
        <select id="pickName">${options}</select>
        <button id="foundBtn" type="button">Lo encontré</button>
      </div>
      <p class="attempts">Intentos usados: <b>0 de 1</b> · Si te equivocas, el nombre real no se revela.</p>
    </div>`;
}

function statsBlock(who) {
  const key = who.toLowerCase();
  const mid = who === DEMO.seeker
    ? [M.found ? 1 : 0, "Encontrados"]
    : who === DEMO.friend
      ? [M.outcome === "ok" ? 1 : 0, "Misión"]
      : [1, "Señas"];
  return `
    <div class="stats">
      <div class="stat"><b>${M.points[key]}</b><span>Tus puntos</span></div>
      <div class="stat"><b>${mid[0]}</b><span>${mid[1]}</span></div>
      <div class="stat"><b>${M.outcome === "caught" ? 1 : 0}</b><span>Castigos</span></div>
    </div>`;
}

function missionBlock(withButtons) {
  return `
    <div class="mission">
      <div class="lab">★ Misión secreta en pareja</div>
      <strong>${esc(DEMO.mision)}</strong>
      <p>${esc(DEMO.misionTexto)}</p>
    </div>
    <p class="micro">Tu víctima es <b>${esc(DEMO.victim)}</b>. Si los atrapa, ella gana el punto y ustedes no.</p>
    ${withButtons ? `
      <div class="pick" style="margin-top:10px">
        <button id="okBtn" class="seal small" type="button" style="flex:1">Cumplió la misión</button>
        <button id="caughtBtn" class="seal ghost small" type="button" style="flex:1">Los atraparon</button>
      </div>` : ""}`;
}

function viewCarlos() {
  let body;
  if (!M.found) {
    body = `
      <span class="round-tag">Ronda ${M.round} · búsqueda</span>
      <h2>Encuentra a tu amigo secreto</h2>
      <div class="step">
        <div class="num">1</div>
        <div><h3>Tu objetivo</h3><p>Busca a <b>${esc(DEMO.friend)}</b> sin que se dé cuenta de que lo estás buscando.</p></div>
      </div>
      <div class="step">
        <div class="num">2</div>
        <div><h3>La señal</h3><p>Di en voz alta la locura de la ronda. Solo tu amigo secreto te responderá con la seña que verás aquí abajo.</p></div>
      </div>
      <div class="step">
        <div class="num">3</div>
        <div><h3>Cuando te responda</h3><p>Toca <b>Lo encontré</b> y elige su nombre. El sorteo de la misión lo hace la app al instante.</p></div>
      </div>
      <p class="note">${esc(DEMO.locura)}</p>
      <p class="micro">Respuesta que estás esperando: «${esc(DEMO.respuestaAmigo)}»</p>
      ${finderBlock()}
      ${statsBlock(DEMO.seeker)}`;
  } else {
    body = `
      <span class="round-tag">Ronda ${M.round} · misión</span>
      <h2>¡Encontraste a ${esc(DEMO.friend)}!</h2>
      <div class="step">
        <div class="num">✓</div>
        <div><h3>Punto de búsqueda</h3><p>Ganaste <b>+1 punto</b>. Ese punto ya es tuyo aunque la misión falle.</p></div>
      </div>
      ${missionBlock(M.outcome === null)}
      ${M.outcome ? `
        <p class="note">${M.outcome === "ok"
          ? "Misión cumplida: +1 para cada uno."
          : `Los atrapó ${esc(M.catcher)}: +1 para ella, 0 para ustedes.`}</p>` : ""}
      ${statsBlock(DEMO.seeker)}`;
  }

  $("#letter").innerHTML = letterHead(
    DEMO.seeker,
    "Carta confidencial para",
    M.found ? "Tu amigo secreto ya está identificado." : "Tienes una sola oportunidad por ronda."
  ) + body;
}

function viewDani() {
  $("#letter").innerHTML = letterHead(
    DEMO.friend,
    "Carta confidencial para",
    "Alguien te está buscando esta ronda."
  ) + `
    <span class="round-tag">Ronda ${M.round} · fuiste encontrado</span>
    <h2>${esc(DEMO.seeker)} te encontró</h2>
    <div class="step">
      <div class="num">✓</div>
      <div><h3>Qué pasó</h3><p>Diste tu seña y te identificaron. En este momento no ganas ni pierdes puntos.</p></div>
    </div>
    <div class="step">
      <div class="num">2</div>
      <div><h3>La seña de esta ronda</h3><p>«${esc(DEMO.respuestaAmigo)}». Nadie más en la sala tenía esta respuesta.</p></div>
    </div>
    ${missionBlock(false)}
    <p class="note">Si cumplen la misión, ganan +1 cada uno. Si ${esc(DEMO.victim)} los atrapa, ella gana +1 y ustedes quedan en 0.</p>
    ${statsBlock(DEMO.friend)}`;
}

function viewAna() {
  $("#letter").innerHTML = letterHead(
    "Ana",
    "Carta confidencial para",
    "Esta ronda no eres el amigo secreto de nadie."
  ) + `
    <span class="round-tag">Ronda ${M.round} · respuesta</span>
    <h2>Cuando te pregunten, responde así</h2>
    <p class="note">${esc(DEMO.respuestaOtra)}</p>
    <div class="step">
      <div class="num">1</div>
      <div><h3>La locura de la ronda</h3><p>${esc(DEMO.locura)}</p></div>
    </div>
    <div class="step">
      <div class="num">2</div>
      <div><h3>Tu papel</h3><p>Responde con tu seña y sigue la fiesta. No reveles la respuesta de nadie más.</p></div>
    </div>
    <p class="micro">Tu seña es distinta a la del amigo secreto: así nadie puede copiarla.</p>
    ${statsBlock("Ana")}`;
}

function renderGuest() {
  if (M.role === "carlos") viewCarlos();
  else if (M.role === "dani") viewDani();
  else viewAna();
  bindGuest();
}

/* ---------- enlaces de la carta ---------- */

function bindGuest() {
  const pick = $("#foundBtn");
  if (pick) {
    pick.addEventListener("click", () => {
      const name = $("#pickName").value;
      if (name === DEMO.friend) {
        M.found = true;
        M.points.carlos += 1;
        renderGuest();
        toast("¡Amigo secreto encontrado! Misión sorteada.");
      } else {
        toast(`No era ${name}. Sigue buscando: el nombre real no se revela.`);
      }
    });
  }
  const ok = $("#okBtn");
  if (ok) {
    ok.addEventListener("click", () => {
      M.outcome = "ok";
      M.points.carlos += 1;
      M.points.dani += 1;
      renderGuest();
      toast("Misión cumplida: +1 para Carlos y +1 para Dani.");
    });
  }
  const caught = $("#caughtBtn");
  if (caught) {
    caught.addEventListener("click", () => {
      M.outcome = "caught";
      M.points[M.catcher.toLowerCase()] += 1;
      renderGuest();
      toast(`Los atrapó ${M.catcher}: +1 para ella.`);
    });
  }
}

/* ---------- cambio de vista y de papel ---------- */

function setView(v) {
  M.view = v;
  $$(".switch button").forEach(b => {
    const on = b.dataset.view === v;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", String(on));
  });
  $("#guest").hidden = v !== "guest";
  $("#admin").hidden = v !== "admin";
  if (v === "guest") renderGuest();
  else renderAdmin();
}

function setRole(r) {
  M.role = r;
  $$(".chip[data-role]").forEach(b => b.classList.toggle("on", b.dataset.role === r));
  renderGuest();
}

/* ============================================================
   Panel del organizador
   ============================================================ */

const CONTENT = [
  { k: "Locuras", have: 10, need: (n) => n },
  { k: "Respuestas", have: 12, need: (n) => n },
  { k: "Retos personales", have: 10, need: (n) => n },
  { k: "Retos grupales", have: 5, need: (n) => Math.ceil(n / 2) },
  { k: "Misiones", have: 7, need: (n) => Math.ceil(n / 2) },
  { k: "Castigos", have: 7, need: (n) => Math.ceil(n / 2) }
];

const ROSTER = [
  { n: "Ana", in: true },
  { n: "Beto", in: true },
  { n: "Carlos", in: true },
  { n: "Dani", in: true },
  { n: "Elena", in: false }
];

const MISIONES = [
  ["Operación Escondite", "Escóndanse juntos detrás del árbol durante una canción entera, sin que nadie sospeche que están juntos."],
  ["Brindis Falso", "Consigan que un tercero brinde con ustedes sin decirle por qué."],
  ["Coro Sorpresa", "Canten juntos el estribillo de un villancico frente a dos personas."],
  ["Foto Comprometedora", "Tómense una foto juntos con el gorro de Papá Noel sin que los vean."]
];

const CASTIGOS = [
  "Canta el estribillo de «Noche de paz» de pie, frente a todos.",
  "Imita a un reno durante treinta segundos.",
  "Baila «Jingle Bell Rock» sin música.",
  "Cuenta un chiste navideño. Si nadie se ríe, cuenta otro.",
  "Dale un abrazo de oso a la persona que tengas más lejos."
];

const SEARCH = [
  ["Carlos", "Dani"], ["Ana", "Beto"], ["Beto", "Elena"], ["Dani", "Ana"], ["Elena", "Carlos"]
];
const CHALLENGE = [
  "Personal · Ana", "Grupal · Todos", "Personal · Beto", "Grupal · Todos", "Personal · Elena"
];

function scriptRows() {
  const rows = [];
  for (let r = 1; r <= M.rounds; r++) {
    const search = r % 2 === 1;
    const i = Math.floor((r - 1) / 2);
    const now = r === M.round;
    const pair = SEARCH[i] || ["—", "—"];
    rows.push(`<tr class="${now ? "now" : ""}">
      <td><b>${r}</b></td>
      <td><span class="pill ${search ? "search" : i % 2 === 0 ? "person" : "group"}">${search ? "Búsqueda" : "Reto"}</span></td>
      <td class="name">${search ? pair[0] : CHALLENGE[i].split(" · ")[1]}</td>
      <td>${search ? `Busca a <b>${pair[1]}</b>` : CHALLENGE[i]}</td>
    </tr>`);
  }
  return rows.join("");
}

const SING = {
  "Locuras": "locura", "Respuestas": "respuesta", "Retos personales": "reto personal",
  "Retos grupales": "reto grupal", "Misiones": "misión", "Castigos": "castigo"
};

function countsBlock() {
  const n = 12; // previsión de invitados
  const missing = CONTENT.map(c => ({ k: c.k, m: c.need(n) - c.have })).filter(x => x.m > 0);
  return `
    <div class="counts">
      ${CONTENT.map(c => {
        const need = c.need(M.total);
        return `<div><span class="k">${c.k}</span><b class="${c.have < need ? "low" : ""}">${c.have} <em>de ${need}</em></b></div>`;
      }).join("")}
    </div>
    ${missing.length ? `<div class="warnbox" style="margin-top:10px">Para <b>${n} invitados</b> faltarían: ${missing.map(x => `${x.m} ${x.m === 1 ? SING[x.k] : x.k.toLowerCase()}`).join(", ")}.</div>` : ""}`;
}

function adminHead() {
  const search = M.round % 2 === 1;
  return `
    <div class="admin-head">
      <div>
        <h1>Nochebuena 2026</h1>
        <p>Ronda ${M.round} de ${M.rounds} · ${search ? "búsqueda del amigo secreto" : "reto de la ronda"} · ${M.joined} de ${M.total} conectados</p>
      </div>
      <div class="admin-clock">
        <b id="adminClock">${fmt(M.left)}</b>
        <span>${M.running ? "Corriendo" : "En pausa"}</span>
      </div>
    </div>
    <div class="controls">
      <button class="ctl go" id="pauseBtn">${M.running ? "Pausar" : "Reanudar"}</button>
      <button class="ctl" id="prevBtn">← Ronda anterior</button>
      <button class="ctl" id="nextBtn">Siguiente ronda →</button>
      <button class="ctl" id="plus2">+2 min</button>
      <button class="ctl" id="plus5">+5 min</button>
      <button class="ctl" id="bellBtn">🔔 Tocar campana</button>
      <button class="ctl warn" id="endBtn">Terminar juego</button>
    </div>`;
}

function panelInvitados() {
  return `
    <section class="panel">
      <h2>Invitados <span>${M.joined}/${M.total}</span></h2>
      <p class="lead">Quien no haya abierto la carta, aparece en gris.</p>
      <ul class="roster">
        ${ROSTER.map(p => `<li class="${p.in ? "in" : ""}"><span class="dot"></span><span class="nm">${p.n}</span><span class="tag">${p.in ? "Conectado" : "Sin abrir"}</span></li>`).join("")}
      </ul>
    </section>`;
}

function panelContenido() {
  return `
    <section class="panel">
      <h2>Contenido <span>Actividades</span></h2>
      <p class="lead">La app avisa si falta material para la gente anotada.</p>
      ${countsBlock()}
    </section>`;
}

function panelQR() {
  return `
    <section class="panel">
      <h2>Código QR <span>Uno para todos</span></h2>
      <div class="qrwrap">
        <div class="qr">${fakeQR(25)}</div>
        <div class="qrtext">
          <b>Escanéalo una vez</b>
          Cada invitado elige su nombre y el teléfono lo recuerda.
          <div class="qrurl">fredyhb999-dev.github.io/Navidad</div>
        </div>
      </div>
    </section>`;
}

function panelMision() {
  const m = MISIONES[M.mi] || MISIONES[0];
  return `
    <section class="panel">
      <h2>Misión activa <span>Ronda ${M.round}</span></h2>
      <div class="missioncard">
        <div class="who"><b>Carlos</b> + <b>Dani</b> → víctima <b>Elena</b></div>
        <strong>${esc(m[0])}</strong>
        <small>${esc(m[1])}</small>
      </div>
      <div class="controls" style="margin:10px 0 0">
        <button class="ctl" id="rerollBtn">🎲 Sortear otra misión</button>
        <button class="ctl" id="okAdmin">Marcar como cumplida</button>
      </div>
    </section>`;
}

function panelCastigos() {
  return `
    <section class="panel">
      <h2>Castigos <span>Al azar o a dedo</span></h2>
      <p class="lead">El sorteo elige persona y castigo. También puedes aplicarlo a alguien concreto.</p>
      ${M.castigo ? `<div class="castigo"><em>${esc(M.castigo.t)}</em><b>${esc(M.castigo.p)}</b></div>` : ""}
      <div class="controls" style="margin:8px 0 0">
        <button class="ctl" id="castigoBtn">🎲 Sortear castigo</button>
      </div>
      <div class="pick" style="margin-top:8px">
        <select id="castigoWho">${PEOPLE.map(p => `<option>${p}</option>`).join("")}</select>
        <button id="castigoSpecial" type="button">Especial</button>
      </div>
    </section>`;
}

function panelAlexa() {
  return `
    <section class="panel">
      <h2>Campana <span>Alexa</span></h2>
      <div class="alexa">
        <span class="led${M.alexa ? "" : " off"}"></span>
        <div>
          <b>${M.alexa ? "Rutina enlazada" : "Sin enlazar"}</b>
          <small>${M.alexa ? "Suena sola al cambiar de ronda. La tele y el panel no la duplican." : "Abre Virtual Smart Home y enlaza la rutina."}</small>
        </div>
      </div>
      <p class="micro" style="margin-top:10px">La tele es el reloj maestro: aunque se cierre, las cartas siguen avanzando. Solo se pierde el aviso de la campana.</p>
    </section>`;
}

function panelGuion() {
  return `
    <section class="panel wide">
      <h2>Guion completo <span>${M.rounds} rondas · ${M.total} invitados</span></h2>
      <p class="lead">Solo lo ve el organizador. La fila dorada es la ronda que está corriendo.</p>
      <div class="tablewrap">
        <table class="script">
          <thead><tr><th>#</th><th>Tipo</th><th>Protagonista</th><th>Asignación</th></tr></thead>
          <tbody>${scriptRows()}</tbody>
        </table>
      </div>
    </section>`;
}

function renderAdmin() {
  $("#admin").innerHTML = adminHead() +
    `<div class="grid">
      ${panelInvitados()}
      ${panelContenido()}
      ${panelQR()}
      ${panelMision()}
      ${panelCastigos()}
      ${panelAlexa()}
      ${panelGuion()}
    </div>`;
  bindAdmin();
}

/* ---------- acciones del panel ---------- */

function bindAdmin() {
  $("#pauseBtn").addEventListener("click", () => {
    M.running = !M.running;
    renderAdmin();
    toast(M.running ? "Ronda reanudada. La campana ya avisó." : "Ronda en pausa.");
  });

  $("#prevBtn").addEventListener("click", () => {
    if (M.round > 1) { M.round--; M.left = 10 * 60; renderAdmin(); }
    else toast("Ya estás en la primera ronda.");
  });

  $("#nextBtn").addEventListener("click", () => {
    if (M.round < M.rounds) { M.round++; M.left = 10 * 60; renderAdmin(); toast("Ronda nueva. Alexa toca la campana."); }
    else toast("Era la última ronda.");
  });

  $("#plus2").addEventListener("click", () => { M.left += 120; renderAdmin(); toast("Dos minutos más."); });
  $("#plus5").addEventListener("click", () => { M.left += 300; renderAdmin(); toast("Cinco minutos más."); });

  $("#bellBtn").addEventListener("click", () => {
    M.alexa = true;
    renderAdmin();
    toast("Campana sonando en la sala.");
  });

  $("#endBtn").addEventListener("click", () => {
    M.running = false;
    M.left = 0;
    renderAdmin();
    toast("Juego terminado. Ya se puede ver el marcador final.");
  });

  $("#rerollBtn").addEventListener("click", () => {
    M.mi = (M.mi + 1) % MISIONES.length;
    renderAdmin();
    toast("Misión sorteada de nuevo.");
  });

  $("#okAdmin").addEventListener("click", () => {
    toast("Misión marcada como cumplida: +1 para los dos.");
  });

  $("#castigoBtn").addEventListener("click", () => {
    M.castigo = {
      p: PEOPLE[Math.floor(Math.random() * PEOPLE.length)],
      t: CASTIGOS[Math.floor(Math.random() * CASTIGOS.length)]
    };
    renderAdmin();
    toast(`Castigo para ${M.castigo.p}.`);
  });

  $("#castigoSpecial").addEventListener("click", () => {
    const who = $("#castigoWho").value;
    M.castigo = { p: who, t: CASTIGOS[Math.floor(Math.random() * CASTIGOS.length)] };
    renderAdmin();
    toast(`Castigo especial para ${who}.`);
  });
}

/* ---------- reloj ---------- */

function tick() {
  if (!M.running || M.left <= 0) return;
  M.left--;
  const c = $("#clockText");
  if (c) c.textContent = fmt(M.left);
  const a = $("#adminClock");
  if (a) a.textContent = fmt(M.left);
  if (M.left === 0) {
    M.running = false;
    toast("Se acabó el tiempo de la ronda.");
    if (M.view === "guest") renderGuest(); else renderAdmin();
  }
}

/* ---------- arranque ---------- */

function init() {
  snow();

  $$(".switch button").forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));
  $$(".chip[data-role]").forEach(b => b.addEventListener("click", () => setRole(b.dataset.role)));

  renderGuest();
  setInterval(tick, 1000);
}

init();
