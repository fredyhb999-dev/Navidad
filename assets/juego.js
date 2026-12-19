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

const TIPOS_VOTO = ["pecados", "cualidades", "apodos"];

function construirGuion(nombres, semilla, contenido) {
  const n = nombres.length;
  const r = azar("guion-" + semilla);
  const orden = barajar(nombres, azar("orden-" + semilla));
  const amigos = desarreglo(nombres, r);

  const base = [];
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
      base.push(ronda);
      busquedas++;
      continue;
    }

    const esPersonal = (numero / 2) % 2 === 1;
    if (esPersonal) {
      const indice = barajar(contenido.retos.map((_, i) => i), r);
      const retos = {};
      nombres.forEach((quien, i) => { retos[quien] = indice[i % indice.length]; });
      base.push({ n: numero, tipo: "personal", retos });
      retosPersonales++;
    } else {
      base.push({ n: numero, tipo: "grupal", grupal: grupos % contenido.grupales.length });
      grupos++;
    }
  }

  const rondas = repartirVotos(base, n, r);
  rondas.forEach((ronda, i) => { ronda.n = i + 1; });

  return { rondas, total: rondas.length };
}

/* Tres rondas de votación, separadas entre sí y de los extremos. */
function repartirVotos(base, n, r) {
  const posiciones = elegirPosiciones(base.length, TIPOS_VOTO.length, r);
  const clases = barajar(TIPOS_VOTO, r);
  const salida = base.slice();

  posiciones.forEach((pos, i) => {
    const clase = clases[i];
    const categorias = categoriasDeVoto(clase, n, azar("voto-" + clase + "-" + pos));
    salida.splice(pos + i, 0, { tipo: "voto", clase, categorias });
  });

  return salida;
}

/* Posiciones de inserción (0-based) que dejan rondas normales en medio. */
function elegirPosiciones(total, cuantas, r) {
  if (total <= cuantas + 2) {
    return Array.from({ length: cuantas }, (_, i) => i + 1);
  }

  const libres = [];
  for (let i = 2; i <= total - 2; i++) libres.push(i);

  // Primero tres rondas normales en medio; si no cabe, se relaja.
  for (const brecha of [3, 2, 1]) {
    for (let intento = 0; intento < 500; intento++) {
      const mezcla = barajar(libres, r);
      const elegidas = [];
      for (const cand of mezcla) {
        if (elegidas.length >= cuantas) break;
        if (elegidas.every(x => Math.abs(x - cand) >= brecha)) elegidas.push(cand);
      }
      if (elegidas.length === cuantas) return elegidas.sort((a, b) => a - b);
    }
  }

  return libres.slice(0, cuantas);
}

function categoriasDeVoto(clase, n, r) {
  const banco = (typeof BANCO_VOTOS !== "undefined" && BANCO_VOTOS[clase]) || [];
  if (clase === "pecados") return banco.slice();
  return barajar(banco, r || Math.random).slice(0, Math.max(1, Math.min(n, banco.length)));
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

  // La votación no se corta por reloj: espera al último voto o al organizador.
  const actual = rondaDe(estado, estado.ronda);
  if (esRondaDeVoto(actual) && !inicioRevelado(estado, actual.n)) return false;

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

/* ---------- votación ---------- */

const ESPERA_REVELAR = 4000;
const DURACION_CATEGORIA = 6000;

function esRondaDeVoto(ronda) {
  return !!ronda && ronda.tipo === "voto";
}

function claveVoto(partida, ronda, nombre) {
  return "p" + (partida || 0) + "_r" + ronda + "_" + claveGente(nombre);
}

function votosDeRonda(votos, estado, ronda) {
  const partida = (estado && estado.partida) || 0;
  return Object.values(votos || {}).filter(v =>
    v && v.ronda === ronda && (v.partida || 0) === partida
  );
}

/* Quiénes pueden votar: los que ya estaban cuando arrancó la ronda. */
function votantesEsperados(estado, gente) {
  const nombres = (estado && estado.gente) || [];
  const docs = gente || {};
  return nombres.filter(n => {
    const d = docs[claveGente(n)] || {};
    return !(d.tarde && d.rondaEntrada === estado.ronda);
  }).length;
}

function contarCategorias(ronda, votos) {
  const categorias = (ronda && ronda.categorias) || [];
  const cuentas = categorias.map(() => ({}));

  (votos || []).forEach(v => {
    if (!v || !v.listo) return;
    categorias.forEach((_, i) => {
      const quien = v.picks && v.picks[i];
      if (!quien) return;
      cuentas[i][quien] = (cuentas[i][quien] || 0) + 1;
    });
  });

  return cuentas.map((cuenta, i) => {
    const max = Math.max(0, ...Object.values(cuenta));
    const ganadores = Object.keys(cuenta).filter(k => cuenta[k] === max && max > 0);
    return { categoria: categorias[i], ganadores, votos: max };
  });
}

function inicioRevelado(estado, ronda) {
  const cierres = (estado && estado.cierres) || {};
  return cierres[ronda] || 0;
}

/* -1 esperando, 0..n-1 categoría en turno, n o más cuando ya terminó. */
function pasoRevelado(estado, ronda, ahora = Date.now()) {
  const inicio = inicioRevelado(estado, ronda);
  if (!inicio || ahora < inicio) return -1;
  return Math.floor((ahora - inicio) / DURACION_CATEGORIA);
}

/* Cierra la votación sola en cuanto entra el último voto. */
function autoCerrarVotacion(store, estado, votos, gente) {
  if (!estado || !store) return;
  if (estado.fase !== "jugando" && estado.fase !== "pausa") return;

  const r = rondaDe(estado, estado.ronda);
  if (!esRondaDeVoto(r)) return;
  if (inicioRevelado(estado, r.n)) return;

  const esperados = votantesEsperados(estado, gente);
  const listos = votosDeRonda(votos, estado, r.n).filter(v => v.listo).length;
  if (esperados > 0 && listos >= esperados) {
    cerrarVotacion(store, estado).catch(() => {});
  }
}

async function cerrarVotacion(store, estado) {
  const ronda = estado && estado.ronda;
  if (!ronda) return null;

  return store.txEstado((est) => {
    if (est.ronda !== ronda) return null;
    if (est.cierres && est.cierres[ronda]) return null;

    const actual = rondaDe(est, ronda);
    const total = (actual && actual.categorias || []).length;
    const inicio = Date.now() + ESPERA_REVELAR;
    const finRevelacion = inicio + total * DURACION_CATEGORIA + 45000;

    return {
      cierres: { ...(est.cierres || {}), [ronda]: inicio },
      finRonda: Math.max(est.finRonda || 0, finRevelacion)
    };
  });
}

/* Títulos ganados por una persona en las rondas ya reveladas. */
function titulosDe(nombre, estado, votos) {
  const rondas = (estado && estado.guion && estado.guion.rondas) || [];
  const salida = [];
  rondas.filter(esRondaDeVoto).forEach(r => {
    if (!inicioRevelado(estado, r.n)) return;
    contarCategorias(r, votosDeRonda(votos, estado, r.n)).forEach(x => {
      if (x.ganadores.includes(nombre)) salida.push(x.categoria);
    });
  });
  return salida;
}

/* Vuelve a sortear las categorías de una ronda de votación. */
function revolverCategorias(ronda, n) {
  const previas = (ronda.categorias || []).join("|");
  for (let intento = 0; intento < 20; intento++) {
    const nuevas = categoriasDeVoto(ronda.clase, n, Math.random);
    if (nuevas.join("|") !== previas) return nuevas;
  }
  return categoriasDeVoto(ronda.clase, n, Math.random);
}

/* ---------- acciones compartidas ---------- */

/* Borra los vestigios de la partida anterior: votos, misiones, registro,
   subasta y fichas de invitados que ya no están en la lista. */
async function limpiarVestigios(store, estado, gente, misiones, votos, eventos) {
  const nombres = (estado && estado.gente) || [];
  const enLista = new Set(nombres.map(claveGente));
  await Promise.all([
    ...Object.keys(votos || {}).map(id => store.borrarDoc(COL.votos, id).catch(() => {})),
    ...Object.keys(misiones || {}).map(id => store.borrarDoc(COL.misiones, id).catch(() => {})),
    ...Object.keys(eventos || {}).map(id => store.borrarDoc(COL.eventos, id).catch(() => {})),
    ...Object.keys(gente || {}).filter(id => !enLista.has(id)).map(id =>
      store.borrarDoc(COL.gente, id).catch(() => {})
    ),
    store.borrarDoc(COL.subasta, "principal").catch(() => {})
  ]);
}

/* Empieza de cero: borra puntos y vestigios, conserva invitados y deja todo
   listo en «Preparar la partida» para pulsar «Empezar la partida» en el panel. */
async function nuevaPartidaDeCero(store, estado, gente, misiones, votos, eventos) {
  const nombres = (estado && estado.gente) || [];
  /* Primero se cierra la noche: así nadie vuelve a armar la subasta de la partida vieja. */
  await store.setEstado({
    fase: "lobby", ronda: 0, guion: null, finRonda: 0, campana: null,
    avisoTarde: null, ultimoCastigo: null, cierres: {}, restantePausa: null,
    teleQr: false
  });
  await limpiarVestigios(store, estado, gente, misiones, votos, eventos);
  await Promise.all(nombres.map(nombre =>
    store.setDoc(COL.gente, claveGente(nombre), {
      puntos: {}, hechos: {}, intentos: {}, castigos: [], mision: null,
      visto: 0, tarde: false, rondaEntrada: 0
    }).catch(() => {})
  ));
}

async function alternarFase(store) {
  return store.txEstado((est) => {
    if (est.fase === "jugando") {
      return { fase: "pausa", restantePausa: Math.max(0, (est.finRonda || 0) - Date.now()) };
    }
    if (est.fase === "pausa") {
      return { fase: "jugando", finRonda: Date.now() + (est.restantePausa || 0), restantePausa: null };
    }
    return null;
  });
}

async function avanzarRonda(store, quien) {
  let nueva = 0;
  let alexa = null;

  await store.txEstado((est) => {
    if (est.fase !== "jugando" && est.fase !== "pausa") return null;
    const total = est.guion ? est.guion.rondas.length : est.rondas;
    if (est.ronda >= total) return { fase: "final", finRonda: 0 };
    nueva = est.ronda + 1;
    alexa = est.alexa;
    return {
      ronda: nueva, fase: "jugando", restantePausa: null,
      finRonda: Date.now() + (est.minutos || 10) * 60000
    };
  });

  if (!nueva) return { nueva: 0 };
  const sono = await reclamarCampana(store, nueva, quien);
  if (sono) sonarAlexa(alexa);
  return { nueva, sono };
}

async function sumarMinutosRonda(store, m) {
  return store.txEstado((est) => {
    if (est.fase === "pausa") return { restantePausa: (est.restantePausa || 0) + m * 60000 };
    if (est.fase === "jugando") return { finRonda: Math.max(Date.now(), est.finRonda || 0) + m * 60000 };
    return null;
  });
}

async function terminarPartida(store) {
  return store.setEstado({ fase: "final", finRonda: 0 });
}

/* Empieza una partida nueva con las mismas personas y los puntos que ya tienen. */
async function reiniciarJuego(store, estado, contenido, quien) {
  const nombres = (estado && estado.gente) || [];
  if (nombres.length < MIN_GENTE) return null;

  const semilla = semillaNueva();
  const guion = construirGuion(nombres, semilla, contenido);
  const ahora = Date.now();
  const minutos = estado.minutos || 10;

  await Promise.all(nombres.map(nombre =>
    store.setDoc(COL.gente, claveGente(nombre), {
      hechos: {}, intentos: {}, castigos: [], tarde: false, rondaEntrada: 0, mision: null, visto: 0
    }).catch(() => {})
  ));

  await store.setEstado({
    fase: "jugando", ronda: 1, rondas: guion.total,
    guion, semilla, partida: ahora, inicio: ahora,
    finRonda: ahora + minutos * 60000,
    campana: null, cierres: {}, ultimoCastigo: null, avisoTarde: null,
    restantePausa: null, teleQr: false
  });

  if (await reclamarCampana(store, 1, quien)) sonarAlexa(estado.alexa);
  return { guion };
}

async function cerrarMisionDe(store, m, estado) {
  if (!m || m.estado !== "activa") return false;

  const res = await store.txDoc(COL.misiones, m.id, (x) =>
    x.estado === "activa" ? { estado, cerrada: Date.now() } : null
  );
  if (!res) return false;

  if (estado === "lograda") {
    for (const quien of [m.a, m.b]) {
      await store.txDoc(COL.gente, claveGente(quien), (d) => {
        const p = d.puntos || {};
        return { nombre: quien, puntos: { ...p, mision: (p.mision || 0) + 1 } };
      }).catch(() => {});
    }
    store.addEvento({ tipo: "mision", quien: m.a + " + " + m.b, ronda: m.ronda, puntos: 2, detalle: "cumplida", partida: (estado && estado.partida) || 0 });
  } else if (m.victima) {
    await store.txDoc(COL.gente, claveGente(m.victima), (d) => {
      const p = d.puntos || {};
      return { nombre: m.victima, puntos: { ...p, atrapado: (p.atrapado || 0) + 1 } };
    }).catch(() => {});
    store.addEvento({ tipo: "atrapado", quien: m.victima, ronda: m.ronda, puntos: 1, detalle: m.a + " y " + m.b, partida: (estado && estado.partida) || 0 });
  }
  return true;
}

async function castigar(store, estado, quien, texto) {
  if (!quien || !texto) return false;

  const res = await store.txDoc(COL.gente, claveGente(quien), (d) => {
    const lista = d.castigos || [];
    return { nombre: quien, castigos: lista.concat([{ texto, at: Date.now() }]) };
  }).catch(() => null);

  if (!res) return false;

  await store.setEstado({ ultimoCastigo: { quien, texto, at: Date.now() } });
  store.addEvento({ tipo: "castigo", quien, ronda: (estado && estado.ronda) || 0, puntos: 0, detalle: texto, partida: (estado && estado.partida) || 0 });
  return true;
}
