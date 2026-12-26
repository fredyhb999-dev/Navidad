/* ============================================================
   SnowCoin Exchange · el paso entre los puntos y la subasta
   ============================================================ */

let store = null;
let E = null;
let GENTE = {};
let S = null;
let yo = null;
let vendido = false;
let sinEstado = false;
let ultimoHtml = "";
let detenerGrafica = null;
let genteLista = false;
let armandoPara = null;

const app = () => document.getElementById("app");
const esDemo = new URLSearchParams(location.search).get("demo") === "1";

function urlBase() {
  const limpio = location.href.split(/[?#]/)[0];
  return limpio.replace(/[^/]*$/, "");
}

function enlace(pagina) {
  return urlBase() + pagina + (esDemo ? "?demo=1" : "");
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString("es-MX");
}

function nombres() {
  return (E && Array.isArray(E.gente) && E.gente) || [];
}

function puntosDe(nombre) {
  const d = GENTE[claveGente(nombre)] || {};
  return Object.values(d.puntos || {}).reduce((t, v) => t + (Number(v) || 0), 0);
}

/* La cartera se fija una sola vez al preparar la subasta.
   Esta pantalla solo lee: vender no suma ni acumula SnowCoins. */
function scDe(nombre) {
  if (S && sbVigente(S, E) && S.cartera && Object.prototype.hasOwnProperty.call(S.cartera, nombre)) {
    return Number(S.cartera[nombre]) || 0;
  }
  return puntosDe(nombre) * (Number(SUB && SUB.tasa) || 258);
}

/* ---------- pantallas ---------- */

function cabecera() {
  return `
    <header class="inv-hero">
      <img class="inv-promo" src="assets/snowcoin-promo.webp" alt="SnowCoin, la moneda de la noche" width="720" height="720">
      <div>
        <span class="inv-kicker">Misión Secreta · Nochebuena</span>
        <h1>SnowCoin <em>Exchange</em></h1>
        <p>El mercado que convierte tus puntos.</p>
      </div>
    </header>`;
}

function pantallaCargando() {
  return `<div class="cargando"><div><div class="aro"></div>Abriendo el mercado…</div></div>`;
}

function pantallaNombre() {
  return `
    ${cabecera()}
    <section class="inv-nombre">
      <span class="inv-kicker">Antes de vender</span>
      <h2>¿Quién eres?</h2>
      <p>Elige tu nombre para ver tus puntos de la partida.</p>
      <div class="nombres">
        ${nombres().map(n => `<button data-soy="${esc(n)}" type="button">${esc(n)}</button>`).join("")}
      </div>
    </section>`;
}

function pantallaEspera() {
  return `
    ${cabecera()}
    <section class="inv-espera">
      <div class="aro">★</div>
      <h2>Esperando la lista</h2>
      <p>En cuanto el organizador tenga invitados, aquí verás tus puntos.</p>
    </section>`;
}

function vistaMercado() {
  const tasa = (Number(SUB && SUB.tasa) || 258).toFixed(2);
  return `
    <section class="inv-mercado ${vendido ? "vendido" : ""}">
      <div class="inv-live"><i aria-hidden="true"></i> Mercado abierto · en vivo</div>
      <div class="inv-precio">
        <div>
          <span class="inv-par">Punto → SnowCoin</span>
          <b><span id="invTasa">${tasa}</span><small>SC</small></b>
        </div>
        <span id="invDelta" class="inv-delta">▲ +0.00%</span>
      </div>
      <div class="inv-grafica"><canvas id="grafica" aria-label="Gráfica del tipo de cambio"></canvas></div>
      <div class="inv-eje"><span>hace 1 hora</span><span>ahora</span></div>
    </section>`;
}

function vistaPosicion(puntos, sc) {
  return `
    <section class="inv-posicion">
      <img class="inv-coin" src="assets/snowcoin.webp" alt="" width="520" height="486">
      <div>
        <span class="inv-rotulo">Tu posición</span>
        <h2>${esc(yo)}</h2>
        <p>${puntos} ${puntos === 1 ? "punto" : "puntos"} de la partida</p>
      </div>
      <div class="inv-saldo"><b>${fmtNum(sc)}</b><span>SnowCoins</span></div>
    </section>
    <button class="inv-vender" id="vender" type="button">Vender</button>
    <p class="inv-nota">Tipo de cambio garantizado: ${Number(SUB && SUB.tasa) || 258} SC por punto.</p>`;
}

function vistaRecibo(puntos, sc) {
  return `
    <section class="inv-recibo">
      <div class="inv-check" aria-hidden="true">✓</div>
      <span class="inv-rotulo">Operación cerrada</span>
      <h2>Vendiste ${puntos} ${puntos === 1 ? "punto" : "puntos"}</h2>
      <div class="inv-total">${fmtNum(sc)} <span>SnowCoins</span></div>
      <p>Ya están en tu cartera para la subasta.</p>
      <a class="inv-aceptar" href="${enlace("puja.html")}">Aceptar</a>
    </section>`;
}

function vista() {
  if (!E) return sinEstado ? pantallaEspera() : pantallaCargando();
  if (yo && !nombres().includes(yo)) yo = null;
  if (!nombres().length) return pantallaEspera();
  if (!yo) return pantallaNombre();

  const puntos = puntosDe(yo);
  const sc = scDe(yo);

  return `
    ${cabecera()}
    ${vistaMercado()}
    ${vendido ? vistaRecibo(puntos, sc) : vistaPosicion(puntos, sc)}`;
}

/* ---------- pintura ---------- */

function pintar() {
  if (!store) return;
  if (E && yo && !nombres().includes(yo)) {
    yo = null;
    localStorage.removeItem("nv_yo");
  }

  const html = vista();
  if (html !== ultimoHtml) {
    if (detenerGrafica) { detenerGrafica(); detenerGrafica = null; }
    app().innerHTML = html;
    ultimoHtml = html;
    enlazar();
  }
}

/* ---------- venta ---------- */

function venderPuntos() {
  const b = document.getElementById("vender");
  if (!b || b.disabled) return;
  b.disabled = true;
  b.innerHTML = `<span class="inv-girando" aria-hidden="true"></span> Vendiendo…`;
  try { navigator.vibrate && navigator.vibrate([70, 40, 110]); } catch (e) {}
  // Solo cambia la vista. La cartera de la subasta no se toca ni se duplica.
  setTimeout(() => { vendido = true; pintar(); }, 850);
}

/* ---------- gráfica ---------- */

function iniciarGrafica() {
  const canvas = document.getElementById("grafica");
  if (!canvas) return;
  if (detenerGrafica) { detenerGrafica(); detenerGrafica = null; }

  const ctx = canvas.getContext("2d");
  const cont = canvas.parentElement;
  const N = 64;
  const base = Number(SUB && SUB.tasa) || 258;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let ancho = 320;
  let alto = 170;
  let datos = [];
  let valor = base;
  let desplazamiento = 0;
  let raf = 0;
  let vivo = true;
  let ultimo = 0;

  function paso(v, b) {
    const deriva = (Math.random() - 0.5) * b * 0.0032;
    const vuelta = (b - v) * 0.12;
    return Math.max(b * 0.982, Math.min(b * 1.018, v + deriva + vuelta));
  }

  for (let i = 0; i < N; i++) {
    valor = paso(valor, base);
    datos.push(valor);
  }

  function ajustar() {
    ancho = Math.max(240, cont.clientWidth || 320);
    alto = Math.max(140, cont.clientHeight || 170);
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    canvas.style.width = ancho + "px";
    canvas.style.height = alto + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function dibujar() {
    const w = ancho, h = alto;
    const padX = 6, padY = 14;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,.06)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padY + (h - padY * 2) * i / 4;
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(w - padX, y);
      ctx.stroke();
    }

    let min = Math.min(...datos);
    let max = Math.max(...datos);
    const margen = Math.max((max - min) * 0.35, base * 0.003);
    min -= margen;
    max += margen;
    const escalaY = v => padY + (h - padY * 2) * (1 - (v - min) / (max - min));
    const pasoX = (w - padX * 2) / (N - 2);
    const xDe = i => padX + (i - desplazamiento) * pasoX;

    const yBase = escalaY(base);
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = "rgba(216,168,78,.22)";
    ctx.beginPath();
    ctx.moveTo(padX, yBase);
    ctx.lineTo(w - padX, yBase);
    ctx.stroke();
    ctx.restore();

    const grad = ctx.createLinearGradient(0, padY, 0, h - padY);
    grad.addColorStop(0, "rgba(240,207,139,.26)");
    grad.addColorStop(1, "rgba(240,207,139,0)");

    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = xDe(i), y = escalaY(datos[i]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineTo(xDe(N - 1), h - padY);
    ctx.lineTo(xDe(0), h - padY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = xDe(i), y = escalaY(datos[i]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#f0cf8b";
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(240,207,139,.5)";
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    const xi = w - padX;
    const yi = escalaY(datos[N - 1]);
    ctx.beginPath();
    ctx.arc(xi, yi, 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(240,207,139,.18)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(xi, yi, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff3d0";
    ctx.fill();

    const tasaEl = document.getElementById("invTasa");
    const txt = datos[N - 1].toFixed(2);
    if (tasaEl && tasaEl.textContent !== txt) tasaEl.textContent = txt;

    const deltaEl = document.getElementById("invDelta");
    if (deltaEl) {
      const delta = ((datos[N - 1] - datos[0]) / datos[0]) * 100;
      const texto = (delta >= 0 ? "▲ +" : "▼ ") + delta.toFixed(2) + "%";
      if (deltaEl.textContent !== texto) deltaEl.textContent = texto;
      deltaEl.classList.toggle("down", delta < 0);
    }
  }

  function bucle(t) {
    if (!vivo) return;
    if (!ultimo) ultimo = t;
    const dt = Math.min(120, t - ultimo);
    ultimo = t;
    desplazamiento += dt / 900;
    while (desplazamiento >= 1) {
      desplazamiento -= 1;
      datos.shift();
      datos.push(paso(datos[datos.length - 1], base));
    }
    dibujar();
    raf = requestAnimationFrame(bucle);
  }

  function alRedimensionar() {
    ajustar();
    dibujar();
  }

  ajustar();
  dibujar();
  raf = requestAnimationFrame(bucle);
  window.addEventListener("resize", alRedimensionar);

  detenerGrafica = () => {
    vivo = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", alRedimensionar);
  };
}

/* ---------- enlaces ---------- */

function enlazar() {
  document.querySelectorAll("[data-soy]").forEach(b => {
    b.addEventListener("click", () => {
      yo = b.dataset.soy;
      localStorage.setItem("nv_yo", yo);
      ultimoHtml = "";
      pintar();
    });
  });

  const vender = document.getElementById("vender");
  if (vender) vender.addEventListener("click", venderPuntos);

  iniciarGrafica();
}

/* ---------- arranque ---------- */

async function iniciar() {
  store = await abrirStore();
  if (!store || store.error) {
    pintarErrorBase({}, store && store.detalle);
    return;
  }

  yo = localStorage.getItem("nv_yo") || null;

  store.estado((est) => { E = est; mirarRedireccion(); talVezArmar(); pintar(); });
  store.gente((todos) => { GENTE = todos || {}; genteLista = true; talVezArmar(); pintar(); });
  store.subasta((sub) => {
    S = sub;
    mirarRedireccion();
    talVezArmar();
    pintar();
  });

  setTimeout(pintar, 1600);
  setTimeout(() => {
    if (E) return;
    sinEstado = true;
    pintar();
  }, 2500);
}

/* Si la subasta ya está en marcha, el cambio no tiene nada que hacer. */
function mirarRedireccion() {
  if (!E || !S || !S.fase || S.fase === "lobby") return;
  if (!sbVigente(S, E)) return;
  location.replace(enlace("puja.html"));
}

/* Al terminar la partida, la subasta se arma sola. Si otra pantalla no la armó,
   esta lee los votos una sola vez para calcular los títulos de la noche. */
function talVezArmar() {
  if (!store || !E || E.fase !== "final" || !genteLista) return;
  const lista = nombres();
  if (!lista.length) return;
  if (S && sbVigente(S, E)) return;
  const marca = [E.partida || 0, lista.length].join(":");
  if (armandoPara === marca) return;
  armandoPara = marca;
  store.leerVotos()
    .then((votos) => sbAsegurar(store, E, GENTE, votos || {}))
    .catch(() => { if (armandoPara === marca) armandoPara = null; });
}

iniciar();
