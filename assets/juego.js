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

/* ---------- historial de actividades usadas ---------- */

/* Clave estable de una actividad: no cambia aunque se reordene la lista. */
function claveItem(item) {
  const texto = Array.isArray(item) ? item.join(" || ") : String(item == null ? "" : item);
  return "k" + hash(texto.trim()).toString(36);
}

/* Cuántas actividades de la familia encabezan cada lista del contenido base. */
const FAMILIA_CONTEO = {
  locuras: 3,
  respuestas: 0,
  preguntas: 6,
  abiertas: 19,
  retos: 12,
  grupales: 10,
  misiones: 11,
  castigos: 13,
  castigosLargos: 2
};

let _familiasBase = null;
function familiasBase() {
  if (_familiasBase) return _familiasBase;
  const mapa = {};
  const base = (typeof CONTENIDO !== "undefined" && CONTENIDO) ? CONTENIDO : {};
  Object.keys(FAMILIA_CONTEO).forEach((k) => {
    const set = new Set();
    const lista = base[k] || [];
    for (let i = 0; i < FAMILIA_CONTEO[k] && i < lista.length; i++) {
      set.add(claveItem(lista[i]));
    }
    mapa[k] = set;
  });
  _familiasBase = mapa;
  return mapa;
}

function esFamilia(clave, claveLista) {
  const fam = familiasBase();
  if (claveLista === "castigos" || claveLista === "castigosLargos") {
    return !!((fam.castigos && fam.castigos.has(clave)) || (fam.castigosLargos && fam.castigosLargos.has(clave)));
  }
  return !!(fam[claveLista] && fam[claveLista].has(clave));
}

function normalizarUsados(usados) {
  const base = (usados && typeof usados === "object") ? usados : {};
  const salida = {};
  Object.keys(base).forEach((k) => {
    if (Array.isArray(base[k])) salida[k] = base[k].slice();
  });
  return salida;
}

/* Mueve las claves usadas al final (lo más reciente queda al final). */
function marcarEnUsados(usados, clave, keys) {
  const base = normalizarUsados(usados);
  const nuevas = [];
  (keys || []).forEach((k) => {
    if (k && !nuevas.includes(k)) nuevas.push(k);
  });
  if (!nuevas.length) return base;
  const actuales = (base[clave] || []).filter(k => !nuevas.includes(k));
  return { ...base, [clave]: actuales.concat(nuevas) };
}

function anotarEnMarca(marca, clave, keys) {
  const m = marca || {};
  const lista = Array.isArray(m[clave]) ? m[clave].slice() : [];
  (keys || []).forEach((k) => {
    if (k && !lista.includes(k)) lista.push(k);
  });
  return { ...m, [clave]: lista };
}

function aplicarMarca(usados, marca) {
  let salida = normalizarUsados(usados);
  if (!marca || typeof marca !== "object") return salida;
  Object.keys(marca).forEach((k) => {
    if (Array.isArray(marca[k]) && marca[k].length) {
      salida = marcarEnUsados(salida, k, marca[k]);
    }
  });
  return salida;
}

/* Historial efectivo: lo ya usado más lo que el guion tiene reservado. */
function usadosConGuion(usados, guion) {
  let salida = normalizarUsados(usados);
  const rondas = (guion && guion.rondas) || [];
  rondas.forEach((r) => { salida = aplicarMarca(salida, r && r.marca); });
  return salida;
}

/* Prioridad: familia sin usar → actual sin usar → lo usado más antiguo. */
function ordenarCandidatos(candidatos, historial) {
  const hist = Array.isArray(historial) ? historial : [];
  const pos = new Map();
  hist.forEach((k, i) => { if (k) pos.set(k, i); });
  const familiaNueva = [];
  const actualNueva = [];
  const usadas = [];
  candidatos.forEach((c) => {
    if (pos.has(c.clave)) usadas.push({ c, i: pos.get(c.clave) });
    else if (c.familia) familiaNueva.push(c);
    else actualNueva.push(c);
  });
  usadas.sort((a, b) =>
    (a.i - b.i) ||
    (Number(b.c.familia) - Number(a.c.familia)) ||
    (a.c.indice - b.c.indice)
  );
  const usadasOrden = usadas.map(x => x.c);
  return {
    niveles: [familiaNueva, actualNueva, usadasOrden],
    todos: [...familiaNueva, ...actualNueva, ...usadasOrden]
  };
}

function elegirCandidato(candidatos, historial, opciones) {
  const op = opciones || {};
  let cands = (candidatos || []).slice();
  if (op.excluir && cands.length > 1) {
    const excl = Array.isArray(op.excluir) ? op.excluir : [op.excluir];
    const filtrados = cands.filter(c => !excl.includes(c.clave));
    if (filtrados.length) cands = filtrados;
  }
  if (!cands.length) return null;
  const { niveles } = ordenarCandidatos(cands, historial);
  const nivelUsado = niveles.findIndex(n => n.length);
  if (nivelUsado < 0) return null;
  const nivel = niveles[nivelUsado];
  const r = typeof op.rng === "function" ? op.rng : null;
  // Lo ya usado se repite del más antiguo al más reciente, sin sortear.
  const elegido = r && nivelUsado < 2 ? nivel[Math.floor(r() * nivel.length)] : nivel[0];
  return { ...elegido, total: cands.length };
}

function candidatosDeLista(claveLista, contenido) {
  const lista = (contenido && contenido[claveLista]) || [];
  return lista.map((item, indice) => {
    const clave = claveItem(item);
    return { indice, item, clave, familia: esFamilia(clave, claveLista) };
  });
}

function elegirItemDe(claveLista, contenido, usados, opciones) {
  const cands = candidatosDeLista(claveLista, contenido);
  const hist = (usados && Array.isArray(usados[claveLista])) ? usados[claveLista] : [];
  return elegirCandidato(cands, hist, opciones);
}

/* ---------- guion ---------- */

const TIPOS_VOTO = ["pecados", "cualidades", "apodos"];

function construirGuion(nombres, semilla, contenido, usados) {
  const n = nombres.length;
  const r = azar("guion-" + semilla);
  const orden = barajar(nombres, azar("orden-" + semilla));
  const amigos = desarreglo(nombres, r);

  let local = normalizarUsados(usados);
  const tomar = (claveLista, opciones) => {
    const sel = elegirItemDe(claveLista, contenido, local, opciones || {});
    if (sel) local = marcarEnUsados(local, claveLista, [sel.clave]);
    return sel;
  };

  const base = [];
  let busquedas = 0;

  for (let numero = 1; numero <= 2 * n; numero++) {
    const esBusqueda = numero % 2 === 1;

    if (esBusqueda) {
      const busca = orden[busquedas];
      const amigo = amigos[busca];
      const modo = busquedas % 2 === 0 ? "locura" : "pregunta";
      const ronda = { n: numero, tipo: "busqueda", busca, amigo, modo };
      let marca = {};

      if (modo === "locura") {
        const sel = tomar("locuras");
        ronda.locura = sel ? sel.indice : 0;
        marca = anotarEnMarca(marca, "locuras", sel ? [sel.clave] : []);

        const otros = nombres.filter(x => x !== busca);
        ronda.respuestas = {};
        otros.forEach((quien) => {
          const selResp = tomar("respuestas", { rng: r });
          if (!selResp) return;
          ronda.respuestas[quien] = selResp.indice;
          marca = anotarEnMarca(marca, "respuestas", [selResp.clave]);
        });
      } else {
        const sel = tomar("preguntas");
        ronda.pregunta = sel ? sel.indice : 0;
        marca = anotarEnMarca(marca, "preguntas", sel ? [sel.clave] : []);
      }
      ronda.marca = marca;
      base.push(ronda);
      busquedas++;
      continue;
    }

    const esPersonal = (numero / 2) % 2 === 1;
    if (esPersonal) {
      const retos = {};
      let marca = {};
      nombres.forEach((quien) => {
        const sel = tomar("retos", { rng: r });
        if (!sel) return;
        retos[quien] = sel.indice;
        marca = anotarEnMarca(marca, "retos", [sel.clave]);
      });
      base.push({ n: numero, tipo: "personal", retos, marca });
    } else {
      const sel = tomar("grupales");
      base.push({
        n: numero, tipo: "grupal",
        grupal: sel ? sel.indice : 0,
        marca: anotarEnMarca({}, "grupales", sel ? [sel.clave] : [])
      });
    }
  }

  const conVotos = repartirVotos(base, n, r);

  /* Rondas fijas: preguntas abiertas tras la 2.ª votación y
     castigos tras la 3.ª votación. */
  const rondas = [];
  let votosVistos = 0;
  conVotos.forEach((ronda) => {
    rondas.push(ronda);
    if (ronda.tipo === "voto") {
      votosVistos++;
      if (votosVistos === 2) rondas.push({ tipo: "abierta", marca: {} });
      if (votosVistos === 3) rondas.push({ tipo: "castigos", marca: {} });
    }
  });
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
function rondaTardia(numero, busca, gente, contenido, usados) {
  const otros = (gente || []).filter(x => x !== busca);
  if (!otros.length) return null;
  const amigo = elegir(otros);
  let local = normalizarUsados(usados);
  let marca = {};

  const selLoc = elegirItemDe("locuras", contenido, local, {});
  if (selLoc) {
    local = marcarEnUsados(local, "locuras", [selLoc.clave]);
    marca = anotarEnMarca(marca, "locuras", [selLoc.clave]);
  }

  const respuestas = {};
  otros.forEach((quien) => {
    const sel = elegirItemDe("respuestas", contenido, local, { rng: Math.random });
    if (!sel) return;
    respuestas[quien] = sel.indice;
    local = marcarEnUsados(local, "respuestas", [sel.clave]);
    marca = anotarEnMarca(marca, "respuestas", [sel.clave]);
  });

  return {
    n: numero,
    tipo: "busqueda",
    busca,
    amigo,
    modo: "locura",
    locura: selLoc ? selLoc.indice : 0,
    respuestas,
    marca,
    tardia: true
  };
}

/* Acomoda a quien entró con la partida ya empezada: le asigna los retos
   personales que faltan y le agrega una búsqueda al final. Se puede
   llamar varias veces sin duplicar nada. */
async function acomodarEntradaTardia(store, C, nombre) {
  if (!store || !nombre) return false;
  const res = await store.txEstado((est) => {
    const limpiaAviso = est && est.avisoTarde && est.avisoTarde.nombre === nombre ? { avisoTarde: null } : null;
    if (!est || !est.guion) return limpiaAviso;
    if (est.fase !== "jugando" && est.fase !== "pausa") return limpiaAviso;
    const guion = est.guion;
    if (guion.rondas.some(r => r.busca === nombre)) return limpiaAviso;

    let usados = usadosConGuion(est.usados, guion);
    const rondas = guion.rondas.map(r => ({
      ...r,
      retos: r.retos ? { ...r.retos } : r.retos,
      marca: r.marca ? { ...r.marca } : r.marca
    }));

    const desde = (est.ronda || 0) + 1;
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

    const patch = { guion: { ...guion, rondas, total: rondas.length } };
    if (limpiaAviso) patch.avisoTarde = null;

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
  return !!res;
}

/* ---------- misiones ---------- */

function candidatosDeMisiones(contenido) {
  const lista = (contenido && contenido.misiones) || [];
  return lista.map((item, indice) => {
    const clave = claveItem(item);
    return { indice, item, clave, familia: esFamilia(clave, "misiones") };
  });
}

/* Las misiones con nombre «Operación…» son secretas y llevan víctima;
   las demás de la lista son retos en pareja en público. */
function esMisionSecreta(item) {
  const nombre = Array.isArray(item) ? item[0] : item;
  const texto = String(nombre || "").trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return /^operacion(?:\b|$)/.test(texto);
}

function candidatosRetoPublico(contenido) {
  return candidatosDeMisiones(contenido).filter(c => !esMisionSecreta(c.item));
}

function misionEsSecreta(contenido, m) {
  if (m && typeof m.secreta === "boolean") return m.secreta;
  const item = contenido && contenido.misiones && m ? contenido.misiones[m.mision] : null;
  return esMisionSecreta(item);
}

function sortearMision(contenido, a, b, gente, usados, opciones) {
  const op = opciones || {};
  const otros = (gente || []).filter(x => x !== a && x !== b);
  let cands = candidatosDeMisiones(contenido);
  if (op.secretas) cands = cands.filter(c => esMisionSecreta(c.item));
  const sel = elegirCandidato(cands, (usados && usados.misiones) || [], { rng: Math.random });
  const mision = sel ? sel.indice : 0;
  const secreta = esMisionSecreta(contenido && contenido.misiones && contenido.misiones[mision]);
  return {
    mision,
    victima: secreta && otros.length ? elegir(otros) : null,
    secreta,
    clave: sel ? sel.clave : null
  };
}

/* Retos de ambientación para los demás invitados: parejas al azar con retos
   públicos distintos; si sobra una persona, le toca el mismo reto que a una
   de las parejas para que se sume a ella. */
function repartirRetosExtra(contenido, nombres, usados, excluirClaves) {
  const gente = barajar((nombres || []).filter(Boolean), Math.random);
  const grupos = [];
  const claves = [];
  const excluidas = (excluirClaves || []).slice();
  let hist = normalizarUsados(usados);
  const cands = candidatosRetoPublico(contenido);
  const parejas = [];
  let solo = null;
  for (let i = 0; i < gente.length; i += 2) {
    if (i + 1 < gente.length) parejas.push([gente[i], gente[i + 1]]);
    else solo = gente[i];
  }
  parejas.forEach((miembros) => {
    const sel = elegirCandidato(cands, hist.misiones || [], { rng: Math.random, excluir: excluidas });
    const mision = sel ? sel.indice : 0;
    if (sel) {
      hist = marcarEnUsados(hist, "misiones", [sel.clave]);
      excluidas.push(sel.clave);
      claves.push(sel.clave);
    }
    grupos.push({ miembros, mision });
  });
  if (solo) {
    if (parejas.length) {
      const base = grupos[Math.floor(Math.random() * grupos.length)];
      grupos.push({ miembros: [solo], mision: base.mision });
    } else {
      const sel = elegirCandidato(cands, hist.misiones || [], { rng: Math.random, excluir: excluidas });
      const mision = sel ? sel.indice : 0;
      if (sel) claves.push(sel.clave);
      grupos.push({ miembros: [solo], mision });
    }
  }
  return { grupos, claves };
}

/* Retos de ambientación vigentes en la ronda actual. */
function extrasVigentes(estado) {
  const ex = estado && estado.extras;
  if (!ex || !Array.isArray(ex.grupos)) return null;
  if (estado.fase !== "jugando" && estado.fase !== "pausa") return null;
  if ((ex.partida || 0) !== ((estado.partida) || 0)) return null;
  if (ex.ronda !== estado.ronda) return null;
  return ex;
}

function claveMision(partida, ronda, a, b) {
  return "p" + (partida || 0) + "_r" + ronda + "_" + clavePareja(a, b);
}

/* ---------- castigos manuales (rápidos y largos) ---------- */

function castigosManualesCandidatos(contenido) {
  const armar = (lista, origen) => (lista || []).map((item) => {
    const clave = claveItem(item);
    return { texto: item, clave, origen, familia: esFamilia(clave, origen) };
  });
  const rapidos = armar(contenido && contenido.castigos, "castigos");
  const largos = armar(contenido && contenido.castigosLargos, "castigosLargos");
  return rapidos.filter(c => c.familia)
    .concat(largos.filter(c => c.familia))
    .concat(rapidos.filter(c => !c.familia))
    .concat(largos.filter(c => !c.familia));
}

function elegirCastigoManual(contenido, usados) {
  const cands = castigosManualesCandidatos(contenido);
  const hist = (usados && Array.isArray(usados.castigos)) ? usados.castigos : [];
  const sel = elegirCandidato(cands, hist, { rng: Math.random });
  return sel ? { texto: sel.texto, clave: sel.clave, origen: sel.origen } : null;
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
    abierta: Number(p.abierta) || 0,
    castigosRonda: Number(p.castigosRonda) || 0,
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

/* ¿Ya se agotó el tiempo? En pausa cuenta el restante congelado. */
function relojAgotado(estado, ahora = Date.now()) {
  if (!estado) return false;
  if (estado.fase === "pausa") return (estado.restantePausa || 0) <= 0;
  if (estado.fase !== "jugando") return false;
  return ahora >= (estado.finRonda || 0);
}

function rondaDe(estado, numero) {
  const guion = estado && estado.guion;
  if (!guion || !guion.rondas) return null;
  return guion.rondas[numero - 1] || null;
}

function esRondaDeBusqueda(ronda) {
  return !!ronda && ronda.tipo === "busqueda";
}

/* ---------- rondas especiales: preguntas abiertas y castigos ---------- */

const BLOQUEO_CASTIGO_RONDA = 60000;
const TEXTO_AVISO_ABIERTA = "Recibiste +3 puntos por honestidad y falta de decoro.";
const TEXTO_AVISO_CASTIGOS = "Recibiste +3 puntos por tu buen y ridículo desempeño.";

function esRondaAbierta(ronda) {
  return !!ronda && ronda.tipo === "abierta";
}

function esRondaCastigos(ronda) {
  return !!ronda && ronda.tipo === "castigos";
}

function esRondaEspecial(ronda) {
  return esRondaAbierta(ronda) || esRondaCastigos(ronda);
}

function textoPreguntaAbierta(C, ab) {
  if (!ab || !C || !Array.isArray(C.abiertas)) return "";
  return C.abiertas[ab.pregunta] || "";
}

function textoCastigoRonda(C, cr) {
  if (!cr || !C || !Array.isArray(C.castigos)) return "";
  return C.castigos[cr.castigo] || "";
}

function faltaBloqueoCastigo(cr, ahora = Date.now()) {
  if (!cr) return 0;
  return Math.max(0, (cr.asignadoEn || 0) + BLOQUEO_CASTIGO_RONDA - ahora);
}

function iniciarAbierta(est, C) {
  const ahora = Date.now();
  const usadosEff = usadosConGuion(est.usados, est.guion);
  const sel = elegirItemDe("abiertas", C, usadosEff, {});
  return {
    abierta: {
      ronda: est.ronda,
      partida: est.partida || 0,
      pregunta: sel ? sel.indice : 0,
      clave: sel ? sel.clave : null,
      orden: revolver((est.gente || []).slice()),
      turno: 0,
      inicio: ahora
    },
    usados: sel ? marcarEnUsados(est.usados, "abiertas", [sel.clave]) : normalizarUsados(est.usados)
  };
}

/* Elige al siguiente participante sin repetir hasta que todos pasen. */
function siguienteParticipanteCastigo(gente, anterior, yaPrevio) {
  const lista = (gente || []).filter(Boolean);
  if (!lista.length) return { quien: null, ya: [] };
  if (!anterior) {
    const quien = elegir(lista);
    return { quien, ya: [quien] };
  }
  let ya = (Array.isArray(yaPrevio) ? yaPrevio : []).filter(n => lista.includes(n));
  if (lista.includes(anterior) && !ya.includes(anterior)) ya = ya.concat([anterior]);
  let candidatos = lista.filter(n => !ya.includes(n));
  let nuevoCiclo = false;
  if (!candidatos.length) {
    nuevoCiclo = true;
    ya = [];
    candidatos = lista.filter(n => n !== anterior);
    if (!candidatos.length) candidatos = lista;
  }
  const quien = elegir(candidatos);
  return { quien, ya: nuevoCiclo ? [quien] : ya.concat([quien]) };
}

function iniciarCastigoRonda(est, C) {
  const ahora = Date.now();
  const gente = (est.gente || []).slice();
  if (!gente.length) return null;
  const usadosEff = usadosConGuion(est.usados, est.guion);
  const sel = elegirItemDe("castigos", C, usadosEff, { rng: Math.random });
  if (!sel) return null;
  const p = siguienteParticipanteCastigo(gente, null, []);
  return {
    castigoRonda: {
      ronda: est.ronda,
      partida: est.partida || 0,
      quien: p.quien,
      castigo: sel.indice,
      clave: sel.clave,
      asignadoEn: ahora,
      ya: p.ya,
      serial: 1
    },
    usados: marcarEnUsados(est.usados, "castigos", [sel.clave])
  };
}

function siguienteCastigoRonda(est, C, crActual, ahora) {
  const gente = (est.gente || []).slice();
  const p = siguienteParticipanteCastigo(gente, crActual.quien, crActual.ya);
  if (!p.quien) return null;
  const usadosEff = usadosConGuion(est.usados, est.guion);
  const sel = elegirItemDe("castigos", C, usadosEff, { rng: Math.random });
  if (!sel) return null;
  return {
    castigoRonda: {
      ronda: est.ronda,
      partida: est.partida || 0,
      quien: p.quien,
      castigo: sel.indice,
      clave: sel.clave,
      asignadoEn: ahora,
      ya: p.ya,
      serial: (Number(crActual.serial) || 1) + 1
    },
    usados: marcarEnUsados(est.usados, "castigos", [sel.clave])
  };
}

/* ¿La ronda actual necesita que se cree su estado especial? */
function necesitaRondaEspecial(est) {
  if (!est || (est.fase !== "jugando" && est.fase !== "pausa")) return false;
  const r = rondaDe(est, est.ronda);
  const partida = est.partida || 0;
  if (esRondaAbierta(r)) {
    const ab = est.abierta;
    return !(ab && ab.ronda === est.ronda && (ab.partida || 0) === partida &&
      Array.isArray(ab.orden) && ab.orden.length && ab.turno < ab.orden.length);
  }
  if (esRondaCastigos(r)) {
    const cr = est.castigoRonda;
    return !(cr && cr.ronda === est.ronda && (cr.partida || 0) === partida && cr.quien);
  }
  return false;
}

/* Crea el estado inicial de la ronda especial en cuanto la ronda actual lo pide. */
async function asegurarRondaEspecial(store, C) {
  if (!store) return null;
  try {
    return await store.txEstado((est) => {
      if (!est || (est.fase !== "jugando" && est.fase !== "pausa")) return null;
      const r = rondaDe(est, est.ronda);
      const partida = est.partida || 0;
      if (esRondaAbierta(r)) {
        const ab = est.abierta;
        if (ab && ab.ronda === est.ronda && (ab.partida || 0) === partida &&
            Array.isArray(ab.orden) && ab.orden.length && ab.turno < ab.orden.length) return null;
        return iniciarAbierta(est, C);
      }
      if (esRondaCastigos(r)) {
        const cr = est.castigoRonda;
        if (cr && cr.ronda === est.ronda && (cr.partida || 0) === partida && cr.quien) return null;
        return iniciarCastigoRonda(est, C);
      }
      return null;
    });
  } catch (e) {
    return null;
  }
}

function avisoDeCierre(est, tipo, ahora) {
  const partida = est.partida || 0;
  return {
    id: "p" + partida + "_" + tipo + "_r" + est.ronda,
    tipo,
    ronda: est.ronda,
    partida,
    at: ahora,
    texto: tipo === "abierta" ? TEXTO_AVISO_ABIERTA : TEXTO_AVISO_CASTIGOS,
    nombres: (est.gente || []).slice()
  };
}

function transicionEstadoEspecial(est, ahora) {
  const total = est.guion ? est.guion.rondas.length : (est.rondas || 0);
  const base = { abierta: null, castigoRonda: null, restantePausa: null };
  if (est.ronda >= total) {
    return { ...base, fase: "final", finRonda: 0 };
  }
  const nueva = est.ronda + 1;
  const nr = rondaDe(est, nueva);
  return {
    ...base,
    ronda: nueva,
    fase: "jugando",
    finRonda: ahora + (est.minutos || 10) * 60000,
    usados: aplicarMarca(est.usados, nr && nr.marca)
  };
}

async function tocarCampanaNuevaRonda(store, estadoNuevo, quien) {
  if (!estadoNuevo || estadoNuevo.fase !== "jugando" || !estadoNuevo.ronda) return false;
  const sono = await reclamarCampana(store, estadoNuevo.ronda, quien || "ronda");
  if (sono) sonarAlexa(estadoNuevo.alexa);
  return !!sono;
}

/* +3 a cada participante del cierre (con candado por persona y ronda). */
async function premiarRondaEspecial(store, aviso) {
  if (!store || !aviso || !aviso.id) return 0;
  const nombres = Array.isArray(aviso.nombres) ? aviso.nombres : [];
  const esAbierta = aviso.tipo === "abierta";
  const campo = esAbierta ? "abierta" : "castigosRonda";
  const llave = "r" + aviso.ronda + "_" + campo;
  const tipoEvento = esAbierta ? "abierta" : "castigoRonda";
  const detalle = esAbierta ? "honestidad y falta de decoro" : "buen y ridículo desempeño";
  let total = 0;

  for (const nombre of nombres) {
    if (!nombre) continue;
    let dio = false;
    try {
      await store.txDoc(COL.gente, claveGente(nombre), (d) => {
        dio = false;
        const hechos = d.hechos || {};
        if (hechos[llave]) return null;
        const puntos = d.puntos || {};
        dio = true;
        return {
          nombre,
          hechos: { ...hechos, [llave]: aviso.at || Date.now() },
          puntos: { ...puntos, [campo]: (puntos[campo] || 0) + 3 }
        };
      }, true);
    } catch (e) { continue; }
    if (dio) {
      total++;
      try {
        store.addEvento({
          tipo: tipoEvento, quien: nombre, ronda: aviso.ronda, puntos: 3,
          detalle, partida: aviso.partida || 0
        });
      } catch (e) {}
    }
  }
  return total;
}

const _avisosEnCurso = new Set();
function reconciliarAvisoRonda(store, estado) {
  const aviso = estado && estado.avisoRonda;
  if (!store || !aviso || !aviso.id) return;
  if (_avisosEnCurso.has(aviso.id)) return;
  _avisosEnCurso.add(aviso.id);
  Promise.resolve()
    .then(() => premiarRondaEspecial(store, aviso))
    .catch(() => {});
}

/* La persona en turno pulsa «Ya contesté». */
async function contestarAbierta(store, C, yo) {
  let motivo = null;
  let cierre = null;
  const res = await store.txEstado((est) => {
    motivo = null;
    cierre = null;
    if (!est || (est.fase !== "jugando" && est.fase !== "pausa")) return null;
    const r = rondaDe(est, est.ronda);
    if (!esRondaAbierta(r)) return null;
    const ab = est.abierta;
    if (!ab || ab.ronda !== est.ronda || (ab.partida || 0) !== (est.partida || 0)) { motivo = "preparando"; return null; }
    const orden = Array.isArray(ab.orden) ? ab.orden : [];
    if (ab.turno < 0 || ab.turno >= orden.length) return null;
    if (orden[ab.turno] !== yo) { motivo = "turno"; return null; }

    const ahora = Date.now();
    if (relojAgotado(est, ahora)) {
      cierre = avisoDeCierre(est, "abierta", ahora);
      return { ...transicionEstadoEspecial(est, ahora), avisoRonda: cierre };
    }

    const siguiente = ab.turno + 1;
    if (siguiente < orden.length) {
      return { abierta: { ...ab, turno: siguiente } };
    }

    /* Ya contestaron todos: cambia la pregunta y se reordena el turno. */
    const usadosEff = usadosConGuion(est.usados, est.guion);
    const previa = ab.clave || (C && C.abiertas && C.abiertas[ab.pregunta] ? claveItem(C.abiertas[ab.pregunta]) : null);
    const sel = elegirItemDe("abiertas", C, usadosEff, { excluir: previa });
    if (!sel) { motivo = "sin-preguntas"; return null; }
    return {
      abierta: {
        ronda: est.ronda,
        partida: est.partida || 0,
        pregunta: sel.indice,
        clave: sel.clave,
        orden: revolver((est.gente || []).slice()),
        turno: 0,
        inicio: ab.inicio || ahora
      },
      usados: marcarEnUsados(est.usados, "abiertas", [sel.clave])
    };
  });

  if (!res) return { ok: false, motivo: motivo || "sin-cambios" };
  if (cierre) {
    const premio = await premiarRondaEspecial(store, cierre);
    await tocarCampanaNuevaRonda(store, res, yo || "abierta");
    return { ok: true, cerrada: true, premio, estado: res };
  }
  return { ok: true, cerrada: false, estado: res };
}

/* La persona castigada pulsa «Ya lo hice» (bloqueado 1 minuto). */
async function completarCastigoRonda(store, C, yo) {
  let motivo = null;
  let cierre = null;
  const res = await store.txEstado((est) => {
    motivo = null;
    cierre = null;
    if (!est || (est.fase !== "jugando" && est.fase !== "pausa")) return null;
    const r = rondaDe(est, est.ronda);
    if (!esRondaCastigos(r)) return null;
    const cr = est.castigoRonda;
    if (!cr || cr.ronda !== est.ronda || (cr.partida || 0) !== (est.partida || 0) || !cr.quien) { motivo = "preparando"; return null; }
    if (cr.quien !== yo) { motivo = "turno"; return null; }

    const ahora = Date.now();
    if (ahora < (cr.asignadoEn || 0) + BLOQUEO_CASTIGO_RONDA) { motivo = "espera"; return null; }

    if (relojAgotado(est, ahora)) {
      cierre = avisoDeCierre(est, "castigos", ahora);
      return { ...transicionEstadoEspecial(est, ahora), avisoRonda: cierre };
    }

    const siguiente = siguienteCastigoRonda(est, C, cr, ahora);
    if (!siguiente) { motivo = "sin-castigos"; return null; }
    return siguiente;
  });

  if (!res) return { ok: false, motivo: motivo || "sin-cambios" };
  if (cierre) {
    const premio = await premiarRondaEspecial(store, cierre);
    await tocarCampanaNuevaRonda(store, res, yo || "castigos");
    return { ok: true, cerrada: true, premio, estado: res };
  }
  return { ok: true, cerrada: false, estado: res };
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
  if (!relojAgotado(estado)) return false;

  // Las rondas especiales solo cierran cuando la persona en turno pulsa su botón.
  const actual = rondaDe(estado, estado.ronda);
  if (esRondaEspecial(actual)) return false;

  // La votación no se corta por reloj: espera al último voto o al organizador.
  if (esRondaDeVoto(actual) && !inicioRevelado(estado, actual.n)) return false;

  let nueva = 0;
  const res = await store.txEstado((est) => {
    nueva = 0;
    if (est.fase !== "jugando") return null;
    if (!relojAgotado(est)) return null;
    const r = rondaDe(est, est.ronda);
    if (esRondaEspecial(r)) return null;
    if (esRondaDeVoto(r) && !inicioRevelado(est, r.n)) return null;
    const total = est.guion ? est.guion.rondas.length : est.rondas;
    if (est.ronda >= total) {
      return { fase: "final", finRonda: Date.now(), extras: null };
    }
    nueva = est.ronda + 1;
    const nr = rondaDe(est, nueva);
    return {
      ronda: nueva,
      fase: "jugando",
      restantePausa: null,
      finRonda: Date.now() + (est.minutos || 10) * 60000,
      usados: aplicarMarca(est.usados, nr && nr.marca),
      extras: null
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
    store.borrarDoc(COL.subasta, "principal").catch(() => {}),
    store.borrarDoc(COL.subasta, "llegadas").catch(() => {})
  ]);
}

/* Estado de la noche en el lobby. Los mapas van en null para que la base
   los borre al fusionar: un objeto vacío no quita las llaves viejas. */
function estadoLobby() {
  return {
    fase: "lobby", ronda: 0, guion: null, inicio: null, finRonda: 0, campana: null,
    avisoTarde: null, ultimoCastigo: null, cierres: null, restantePausa: null,
    teleQr: false, abierta: null, castigoRonda: null, avisoRonda: null, extras: null
  };
}

/* Deja las fichas de invitados sin hechos, intentos ni castigos de la partida
   anterior. Con borrarPuntos también borra los puntos. */
async function limpiarFichasGente(store, nombres, borrarPuntos) {
  await Promise.all((nombres || []).map(nombre => {
    const datos = {
      hechos: null, intentos: null, castigos: [], mision: null,
      visto: 0, tarde: false, rondaEntrada: 0
    };
    if (borrarPuntos) datos.puntos = null;
    return store.setDoc(COL.gente, claveGente(nombre), datos).catch(() => {});
  }));
}

/* Empieza de cero: borra puntos y vestigios, conserva invitados y el
   historial de usados; deja todo listo en «Preparar la partida». */
async function nuevaPartidaDeCero(store, estado, gente, misiones, votos, eventos) {
  const nombres = (estado && estado.gente) || [];
  /* Primero se cierra la noche: así nadie vuelve a armar la subasta de la partida vieja. */
  await store.setEstado(estadoLobby());
  await limpiarVestigios(store, estado, gente, misiones, votos, eventos);
  await limpiarFichasGente(store, nombres, true);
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
    nueva = 0;
    alexa = null;
    if (est.fase !== "jugando" && est.fase !== "pausa") return null;
    // Las rondas especiales no se pueden saltar desde el panel ni el mando.
    const r = rondaDe(est, est.ronda);
    if (esRondaEspecial(r)) return null;
    const total = est.guion ? est.guion.rondas.length : est.rondas;
    if (est.ronda >= total) return { fase: "final", finRonda: 0, restantePausa: null, extras: null };
    nueva = est.ronda + 1;
    alexa = est.alexa;
    const nr = rondaDe(est, nueva);
    return {
      ronda: nueva, fase: "jugando", restantePausa: null,
      finRonda: Date.now() + (est.minutos || 10) * 60000,
      usados: aplicarMarca(est.usados, nr && nr.marca),
      extras: null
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
  return store.setEstado({ fase: "final", finRonda: 0, extras: null });
}

/* Empieza una partida nueva con las mismas personas y los puntos que ya tienen. */
async function reiniciarJuego(store, estado, contenido, quien) {
  const nombres = (estado && estado.gente) || [];
  if (nombres.length < MIN_GENTE) return null;

  const semilla = semillaNueva();
  const usadosBase = normalizarUsados(estado && estado.usados);
  const guion = construirGuion(nombres, semilla, contenido, usadosBase);
  const ronda1 = guion.rondas[0];
  const ahora = Date.now();
  const minutos = (estado && estado.minutos) || 10;

  await limpiarFichasGente(store, nombres, false);

  await store.setEstado({
    ...estadoLobby(),
    fase: "jugando", ronda: 1, rondas: guion.total,
    guion, semilla, partida: ahora, inicio: ahora,
    finRonda: ahora + minutos * 60000,
    usados: aplicarMarca(usadosBase, ronda1 && ronda1.marca)
  });

  if (await reclamarCampana(store, 1, quien)) sonarAlexa(estado && estado.alexa);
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
      }, true).catch(() => {});
    }
    store.addEvento({ tipo: "mision", quien: m.a + " + " + m.b, ronda: m.ronda, puntos: 2, detalle: "cumplida", partida: m.partida || 0 });
  } else if (m.victima && estado === "atrapada") {
    await store.txDoc(COL.gente, claveGente(m.victima), (d) => {
      const p = d.puntos || {};
      return { nombre: m.victima, puntos: { ...p, atrapado: (p.atrapado || 0) + 1 } };
    }, true).catch(() => {});
    store.addEvento({ tipo: "atrapado", quien: m.victima, ronda: m.ronda, puntos: 1, detalle: m.a + " y " + m.b, partida: m.partida || 0 });
  }
  return true;
}

const _cerrandoMisiones = new Set();

/* Lo que no se cerró antes de que acabara su ronda se cierra solo: si era una
   misión con víctima, la víctima gana el punto; si era un reto, no cuenta. */
async function expirarMisiones(store, estado, misiones) {
  if (!store || !estado) return;
  const partida = estado.partida || 0;
  const enRonda = (estado.fase === "jugando" || estado.fase === "pausa") && !relojAgotado(estado);
  const vencidas = Object.values(misiones || {}).filter(m =>
    m && m.estado === "activa" && (m.partida || 0) === partida &&
    !(enRonda && m.ronda === estado.ronda)
  );
  for (const m of vencidas) {
    if (_cerrandoMisiones.has(m.id)) continue;
    _cerrandoMisiones.add(m.id);
    try {
      await cerrarMisionDe(store, m, m.victima ? "atrapada" : "caducada");
    } catch (e) {} finally {
      _cerrandoMisiones.delete(m.id);
    }
  }
}

async function castigar(store, estado, quien, texto) {
  if (!quien || !texto) return false;
  const ahora = Date.now();
  const clave = claveItem(texto);

  const res = await store.txDoc(COL.gente, claveGente(quien), (d) => {
    const lista = d.castigos || [];
    return { nombre: quien, castigos: lista.concat([{ texto, at: ahora }]) };
  }).catch(() => null);

  if (!res) return false;

  await store.txEstado((est) => ({
    ultimoCastigo: { quien, texto, at: ahora },
    usados: marcarEnUsados(est.usados, "castigos", [clave])
  })).catch(() => {});
  store.addEvento({ tipo: "castigo", quien, ronda: (estado && estado.ronda) || 0, puntos: 0, detalle: texto, partida: (estado && estado.partida) || 0 });
  return true;
}
