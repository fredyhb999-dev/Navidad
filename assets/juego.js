/* ============================================================
   Juego · guion, sorteos y cuentas
   Todo lo que no toca la pantalla ni la base.
   ============================================================ */

function semillaNueva() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
}

function hash(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function azar(semilla) {
  let a = hash(String(semilla));
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function barajar(lista, r) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Cada quien busca a alguien distinto, nunca a sí mismo. */
function desarreglo(nombres, r) {
  for (let intento = 0; intento < 500; intento++) {
    const orden = barajar(nombres, r);
    let bien = true;
    for (let i = 0; i < nombres.length; i++) {
      if (orden[i] === nombres[i]) { bien = false; break; }
    }
    if (bien) {
      const mapa = {};
      nombres.forEach((n, i) => { mapa[n] = orden[i]; });
      return mapa;
    }
  }
  // Salida segura: rotación (nunca deja a alguien consigo mismo).
  const orden = nombres.slice();
  const mapa = {};
  orden.forEach((n, i) => { mapa[n] = orden[(i + 1) % orden.length]; });
  return mapa;
}

/* ---------- guion ---------- */

function construirGuion(nombres, semilla, contenido) {
  const n = nombres.length;
  const r = azar("guion-" + semilla);
  const orden = barajar(nombres, azar("orden-" + semilla));
  const amigos = desarreglo(nombres, r);

  const rondas = [];
  let busquedas = 0;
  let retosPersonales = 0;
  let grupos = 0;

  for (let numero = 1; numero <= 2 * n; numero++) {
    const esBusqueda = numero % 2 === 1;

    if (esBusqueda) {
      const busca = orden[busquedas];
      const amigo = amigos[busca];
      const modo = busquedas % 2 === 0 ? "locura" : "pregunta";
      const ronda = { n: numero, tipo: "busqueda", busca, amigo, modo };

      if (modo === "locura") {
        ronda.locura = Math.floor(busquedas / 2) % contenido.locuras.length;
        const otros = nombres.filter(x => x !== busca);
        const indice = barajar(contenido.respuestas.map((_, i) => i), r);
        ronda.respuestas = {};
        otros.forEach((quien, i) => { ronda.respuestas[quien] = indice[i % indice.length]; });
      } else {
        ronda.pregunta = Math.floor(busquedas / 2) % contenido.preguntas.length;
      }
      rondas.push(ronda);
      busquedas++;
      continue;
    }

    const esPersonal = (numero / 2) % 2 === 1;
    if (esPersonal) {
      const indice = barajar(contenido.retos.map((_, i) => i), r);
      const retos = {};
      nombres.forEach((quien, i) => { retos[quien] = indice[i % indice.length]; });
      rondas.push({ n: numero, tipo: "personal", retos });
      retosPersonales++;
    } else {
      rondas.push({ n: numero, tipo: "grupal", grupal: grupos % contenido.grupales.length });
      grupos++;
    }
  }

  return { rondas, total: rondas.length };
}

/* Ronda extra para quien llega tarde: busca a alguien al final. */
function rondaTardia(numero, busca, gente, contenido) {
  const otros = gente.filter(x => x !== busca);
  const amigo = otros[Math.floor(Math.random() * otros.length)];
  const indices = revolver(contenido.respuestas.map((_, i) => i));
  const respuestas = {};
  otros.forEach((quien, i) => { respuestas[quien] = indices[i % indices.length]; });
  return {
    n: numero,
    tipo: "busqueda",
    busca,
    amigo,
    modo: "locura",
    locura: Math.floor(Math.random() * contenido.locuras.length),
    respuestas,
    tardia: true
  };
}

/* ---------- misiones ---------- */

function sortearMision(contenido, a, b, gente) {
  const otros = gente.filter(x => x !== a && x !== b);
  return {
    mision: Math.floor(Math.random() * contenido.misiones.length),
    victima: otros.length ? elegir(otros) : null
  };
}

function claveMision(partida, ronda, a, b) {
  return "p" + (partida || 0) + "_r" + ronda + "_" + clavePareja(a, b);
}

/* ---------- puntos ---------- */

function totalPuntos(doc) {
  if (!doc) return 0;
  const p = doc.puntos || {};
  return Object.keys(p).reduce((t, k) => t + (Number(p[k]) || 0), 0);
}

function desglosePuntos(doc) {
  const p = (doc && doc.puntos) || {};
  return {
    busqueda: Number(p.busqueda) || 0,
    mision: Number(p.mision) || 0,
    atrapado: Number(p.atrapado) || 0,
    castigo: Number(p.castigo) || 0,
    total: totalPuntos(doc)
  };
}

function nombreDe(doc, id) {
  if (doc && doc.nombre) return doc.nombre;
  const clave = id || (doc && doc.id) || "";
  if (typeof E !== "undefined" && E && Array.isArray(E.gente)) {
    const hallado = E.gente.find(n => claveGente(n) === clave);
    if (hallado) return hallado;
  }
  return clave.replace(/^g_/, "") || "—";
}

function tablaPuntos(gente) {
  const docs = gente || {};
  const pendientes = new Set(Object.keys(docs));
  const filas = [];

  const registrados = (typeof E !== "undefined" && E && Array.isArray(E.gente)) ? E.gente : [];
  registrados.forEach((n) => {
    const id = claveGente(n);
    const d = docs[id] || {};
    pendientes.delete(id);
    filas.push({ nombre: n, puntos: totalPuntos(d), visto: d.visto || 0 });
  });
  pendientes.forEach((id) => {
    const d = docs[id] || {};
    filas.push({ nombre: nombreDe(d, id), puntos: totalPuntos(d), visto: d.visto || 0 });
  });

  return filas.sort((a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre));
}

/* ---------- contenido ---------- */

function faltantes(contenido, n) {
  const salida = [];
  Object.keys(NECESITA).forEach((clave) => {
    const pide = NECESITA[clave](n);
    const hay = (contenido[clave] || []).length;
    if (hay < pide) {
      salida.push({
        clave,
        nombre: NOMBRES_CONTENIDO[clave],
        hay,
        pide,
        falta: pide - hay
      });
    }
  });
  return salida;
}

function contenidoCompleto(contenido) {
  const vacios = Object.keys(NECESITA).filter(k => !(contenido[k] || []).length);
  return { ok: vacios.length === 0, vacios };
}

/* ---------- tiempos ---------- */

function restanteRonda(estado, ahora = Date.now()) {
  if (!estado) return 0;
  if (estado.fase === "pausa") return Math.max(0, estado.restantePausa || 0);
  if (estado.fase !== "jugando") return 0;
  return Math.max(0, (estado.finRonda || 0) - ahora);
}

function rondaDe(estado, numero) {
  const guion = estado && estado.guion;
  if (!guion || !guion.rondas) return null;
  return guion.rondas[numero - 1] || null;
}

function esRondaDeBusqueda(ronda) {
  return !!ronda && ronda.tipo === "busqueda";
}

/* ---------- campana ---------- */

async function reclamarCampana(store, ronda, quien) {
  const res = await store.txEstado((est) => {
    const campana = est.campana;
    if (campana && campana.ronda >= ronda) return null;
    return { campana: { ronda, por: quien, at: Date.now() } };
  });
  return !!res;
}

function sonarAlexa(url) {
  if (!url) return;
  const limpio = String(url).trim();
  if (!/^https?:\/\//i.test(limpio)) return;
  try {
    fetch(limpio, { mode: "no-cors" }).catch(() => {});
  } catch (e) {}
  try {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.src = limpio;
  } catch (e) {}
}

/* ---------- estado del juego ---------- */

async function avanzarSiToca(store, estado, quien) {
  if (!estado || estado.fase !== "jugando") return false;
  if (Date.now() < (estado.finRonda || 0)) return false;

  let nueva = 0;
  const res = await store.txEstado((est) => {
    if (est.fase !== "jugando") return null;
    if (Date.now() < (est.finRonda || 0)) return null;
    const total = est.guion ? est.guion.rondas.length : est.rondas;
    if (est.ronda >= total) {
      return { fase: "final", finRonda: Date.now() };
    }
    nueva = est.ronda + 1;
    return {
      ronda: nueva,
      finRonda: Date.now() + (est.minutos || 10) * 60000
    };
  });

  if (res && nueva) {
    const gana = await reclamarCampana(store, nueva, quien);
    if (gana) sonarAlexa(res.alexa);
    return true;
  }
  if (res) return true;
  return false;
}
