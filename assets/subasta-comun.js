/* ============================================================
   Subasta · lógica compartida (estado, pujas, cartas y catafixia)
   ============================================================ */

function sbNombres(s) {
  return Object.keys((s && s.cartera) || {});
}

function sbFrase() {
  return SUB.frases[Math.floor(Math.random() * SUB.frases.length)];
}

function sbRegalos(s, nombre) {
  return Object.values((s && s.lotes) || {}).filter(l => l.dueno === nombre);
}

function sbVersionValida(s) {
  return !!s && s.version === SUB.version;
}

function sbDisponible(s, carta) {
  return !!carta && !carta.usada && (s.ronda || 0) >= (carta.ronda || 1);
}

function sbBloqueadoPereza(s, nombre) {
  return (s.sinPuja || {})[nombre] === s.ronda;
}

/* Habilitados para decidir en la puja: tienen al menos la puja mínima y no traen Pereza. */
function sbHabilitados(s) {
  return sbNombres(s).filter(n =>
    (s.cartera[n] || 0) >= SUB.minimo && !sbBloqueadoPereza(s, n)
  );
}

function sbYaDecidio(s, nombre) {
  return !!((s.pujas || {})[nombre]) || ((s.noPuja || {})[nombre] === s.ronda);
}

/* Enviadas cuenta pujas enviadas y «No puja» de los habilitados. */
function sbEnviados(s) {
  return sbHabilitados(s).filter(n => sbYaDecidio(s, n)).length;
}

function sbPuedePujar(s, nombre) {
  if (!s || s.fase !== "puja" || !s.pujasAbiertas) return false;
  return sbHabilitados(s).includes(nombre) && !sbYaDecidio(s, nombre);
}

/* Solo los que tienen cartas de poder disponibles en la ronda deben pulsar «Ya estoy listo». */
function sbCartasUsables(s, nombre) {
  return Object.values((s && s.cartas) || {}).filter(c => {
    if (c.dueno !== nombre || !sbDisponible(s, c)) return false;
    const dato = SUB.cartas[c.clave];
    return !!dato && dato.tipo === "poder";
  });
}

function sbListosFaltan(s) {
  return (s.esperandoListo || []).filter(n => !(s.listos || []).includes(n));
}

function sbPausaCatafixiaRestante(s, ahora = Date.now()) {
  if (!s || s.fase !== "abierta") return 0;
  return Math.max(0, (s.pausaCatafixiaHasta || 0) - ahora);
}

function sbPausaCatafixiaActiva(s, ahora = Date.now()) {
  return sbPausaCatafixiaRestante(s, ahora) > 0;
}

/* ---------- lotes y estado inicial ---------- */

function sbSeqCarta(id) {
  const n = Number(String(id || "").replace(/\D/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function sbNuevoLote(s) {
  s.seqLotes = (s.seqLotes || 0) + 1;
  const id = "L" + s.seqLotes;
  if (!s.lotes) s.lotes = {};
  s.lotes[id] = {
    id, nombre: "Lote " + s.seqLotes, tipo: "subasta",
    dueno: null, abierto: false, ganado: 0,
    pista: sbFrase(), contenido: sbFrase()
  };
  return id;
}

/* Caja de catafixia extra: solo se usa si por alguna razón no queda ninguna libre. */
function sbNuevaCaja(s) {
  s.seqLotes = (s.seqLotes || 0) + 1;
  const id = "L" + s.seqLotes;
  if (!s.lotes) s.lotes = {};
  s.lotes[id] = {
    id, nombre: "Caja extra", tipo: "catafixia",
    dueno: null, abierto: false, ganado: 0,
    pista: sbFrase(), contenido: sbFrase()
  };
  return id;
}

/* La cola siempre tiene al menos un lote listo para la siguiente puja. */
function sbAsegurarCola(s) {
  if (!s.lotes) s.lotes = {};
  if (!Array.isArray(s.orden)) s.orden = [];
  if (!s.orden.length) s.orden = s.orden.concat(sbNuevoLote(s));
  return s;
}

function sbEstadoInicial(E, GENTE, VOTOS) {
  const nombres = (E && E.gente) || [];
  const total = nombres.length;
  const cartera = {}, titulos = {}, puntos = {};

  nombres.forEach(nombre => {
    puntos[nombre] = totalPuntos(GENTE[claveGente(nombre)]);
    cartera[nombre] = puntos[nombre] * SUB.tasa;
    titulos[nombre] = titulosDe(nombre, E, VOTOS);
  });

  const porPuntos = nombres.slice().sort((a, b) =>
    (puntos[a] - puntos[b]) || a.localeCompare(b, "es")
  );
  const bajos = porPuntos.slice(0, 2);

  /* Una caja de catafixia por invitado; los lotes de subasta se fabrican solos. */
  const lotes = {};
  for (let i = 1; i <= total; i++) {
    const id = "C" + i;
    lotes[id] = {
      id, nombre: "Caja " + i, tipo: "catafixia",
      dueno: null, abierto: false, ganado: 0,
      pista: sbFrase(), contenido: sbFrase()
    };
  }

  const cartas = {};
  let seq = 0;
  const baraja = PODERES.slice();
  for (let i = baraja.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [baraja[i], baraja[j]] = [baraja[j], baraja[i]];
  }
  bajos.forEach((nombre, i) => {
    seq++;
    const clave = baraja[i % baraja.length];
    cartas["k" + seq] = {
      id: "k" + seq, clave, tipo: "poder", dueno: nombre,
      ronda: 1, limite: 1, usada: false, origen: "inicial", at: Date.now()
    };
  });

  const s = {
    version: SUB.version,
    fase: "lobby", ronda: 0, loteActual: null,
    orden: [], lotes, seqLotes: 0,
    pujas: {}, borradores: {}, noPuja: {}, pujasAbiertas: false, seqPujas: 0,
    ganador: null, catafixia: null, desierta: null,
    pausaCatafixiaHasta: null, accionesHasta: null, esperaHasta: null,
    terminarPendiente: false,
    esperandoListo: [], listos: [], eventos: [],
    cartera, titulos, puntos, bajos, cartas,
    cartasEnviadas: 2, seq, sinPuja: {}, sobrantes: [],
    inicio: Date.now(), partida: (E && E.partida) || 0
  };
  sbAsegurarCola(s);
  return s;
}

/* Una subasta solo vale si es de esta versión y de la partida actual. */
function sbVigente(s, E) {
  if (!sbVersionValida(s) || !s.fase || !E) return false;
  if (s.partida === undefined || s.partida === null) return false;
  return (s.partida || 0) === (E.partida || 0);
}

let sbAsegurando = null;

/* Crea la subasta sola cuando la partida termina. */
function sbAsegurar(store, E, GENTE, VOTOS) {
  if (!store || !E || E.fase !== "final") return Promise.resolve(null);
  const nombres = E.gente || [];
  if (!nombres.length) return Promise.resolve(null);

  const marca = [E.partida || 0, nombres.length].join(":");
  if (sbAsegurando === marca) return Promise.resolve(null);
  sbAsegurando = marca;

  return store.txDoc(COL.subasta, "principal", (s) => {
    if (sbVigente(s, E)) return null;
    return sbEstadoInicial(E, GENTE, VOTOS);
  }, true, true).catch((e) => {
    sbAsegurando = null;
    throw e;
  });
}

/* Cada movimiento de la subasta reemplaza el documento completo: los mapas
   internos (pujas, cartas, lotes) no se fusionan con los de la ronda anterior. */
function sbTx(store, fn) {
  return store.txDoc(COL.subasta, "principal", fn, true, true);
}

function sbClonar(s) {
  const pujas = {};
  Object.entries(s.pujas || {}).forEach(([n, p]) => { pujas[n] = { ...p }; });
  return {
    ...s,
    lotes: { ...(s.lotes || {}) },
    cartera: { ...(s.cartera || {}) },
    cartas: { ...(s.cartas || {}) },
    sinPuja: { ...(s.sinPuja || {}) },
    noPuja: { ...(s.noPuja || {}) },
    borradores: { ...(s.borradores || {}) },
    pujas,
    orden: (s.orden || []).slice(),
    eventos: (s.eventos || []).slice(),
    esperandoListo: (s.esperandoListo || []).slice(),
    listos: (s.listos || []).slice()
  };
}

/* ---------- llegadas y primera puja ---------- */

const SB_DOC_LLEGADAS = "llegadas";

/* Nombres de la subasta que ya llegaron a la puja, en el orden de la cartera. */
function sbLlegaron(llegadas, S) {
  const nombres = sbNombres(S);
  if (!llegadas || !S || !S.inicio) return [];
  const inicio = S.inicio;
  const vistos = new Set();
  (llegadas.lista || []).forEach(x => {
    if (x && x.i === inicio) vistos.add(x.n);
  });
  return nombres.filter(n => vistos.has(n));
}

function sbFaltanLlegar(llegadas, S) {
  const llegaron = new Set(sbLlegaron(llegadas, S));
  return sbNombres(S).filter(n => !llegaron.has(n));
}

/* Hora en que la primera puja abre sola; 0 si todavía no se fija. */
function sbInicioHasta(llegadas, S) {
  if (!llegadas || !S || !S.inicio || llegadas.hastaInicio !== S.inicio) return 0;
  return Number(llegadas.hasta) || 0;
}

function sbEsperaInicioRestante(llegadas, S, ahora = Date.now()) {
  if (!sbVersionValida(S) || S.fase !== "lobby") return 0;
  const hasta = sbInicioHasta(llegadas, S);
  return hasta ? Math.max(0, hasta - ahora) : 0;
}

/* ---------- pujas ---------- */

function sbMontoValido(s, nombre, monto) {
  const m = Math.floor(Number(monto));
  if (!Number.isFinite(m) || m < SUB.minimo || m > (s.cartera[nombre] || 0)) return null;
  return m;
}

/* Guarda un borrador: no cuenta como enviado y se puede cambiar. */
function sbGuardarPuja(store, nombre, monto) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || !sbPuedePujar(s, nombre)) return null;
    const m = sbMontoValido(s, nombre, monto);
    if (!m) return null;
    const st = sbClonar(s);
    st.borradores = { ...st.borradores, [nombre]: m };
    return st;
  });
}

/* Envía la puja: queda cerrada y ya no se puede cambiar. */
function sbEnviarPuja(store, nombre, monto) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || !sbPuedePujar(s, nombre)) return null;
    const m = sbMontoValido(s, nombre, monto);
    if (!m) return null;
    const st = sbClonar(s);
    st.seqPujas = (st.seqPujas || 0) + 1;
    st.pujas = { ...st.pujas, [nombre]: { monto: m, orden: st.seqPujas } };
    delete st.borradores[nombre];
    if (!sbHabilitados(st).every(n => sbYaDecidio(st, n))) return st;
    return sbResolverPuja(st, Date.now());
  });
}

/* No puja: también cierra la decisión de la ronda. */
function sbNoPuja(store, nombre) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || !sbPuedePujar(s, nombre)) return null;
    const st = sbClonar(s);
    st.noPuja = { ...st.noPuja, [nombre]: st.ronda };
    delete st.borradores[nombre];
    if (!sbHabilitados(st).every(n => sbYaDecidio(st, n))) return st;
    return sbResolverPuja(st, Date.now());
  });
}

function sbGanar(s, nombre, monto) {
  const st = sbClonar(s);
  st.cartera = { ...st.cartera, [nombre]: Math.max(0, (st.cartera[nombre] || 0) - monto) };
  const lote = st.lotes[st.loteActual];
  st.lotes = { ...st.lotes, [st.loteActual]: { ...lote, dueno: nombre, abierto: false, ganado: st.ronda } };
  st.fase = "revelada";
  st.pujasAbiertas = false;
  st.ganador = { nombre, monto };
  st.catafixia = null;
  st.desierta = null;
  st.pausaCatafixiaHasta = null;
  st.accionesHasta = null;
  st.esperaHasta = null;
  st.esperandoListo = [];
  st.listos = [];
  st.borradores = {};
  return st;
}

/* Cierra la puja con lo enviado: gana la puja más alta y, en empate, la que llegó primero. */
function sbResolverPuja(s, ahora) {
  const st = sbClonar(s);
  st.pujasAbiertas = false;

  const validas = Object.entries(st.pujas || {})
    .map(([nombre, p]) => ({
      nombre,
      monto: Math.floor(Number(p && p.monto)),
      orden: Number(p && p.orden) || 0
    }))
    .filter(x =>
      x.monto >= SUB.minimo &&
      x.monto <= (st.cartera[x.nombre] || 0) &&
      !sbBloqueadoPereza(st, x.nombre)
    );

  if (!validas.length) {
    /* Ronda desierta: el lote vuelve al final de la cola y no se cobra a nadie. */
    const loteId = st.loteActual;
    if (loteId && st.lotes[loteId]) {
      st.lotes = {
        ...st.lotes,
        [loteId]: { ...st.lotes[loteId], tipo: "subasta", dueno: null, abierto: false, ganado: 0 }
      };
      st.orden = (st.orden || []).concat(loteId);
    }
    st.desierta = loteId || null;
    st.loteActual = null;
    st.ganador = null;
    st.catafixia = null;
    st.pausaCatafixiaHasta = null;
    st.esperandoListo = [];
    st.listos = [];
    return sbEntrarCartas(st, ahora);
  }

  validas.sort((a, b) => (b.monto - a.monto) || (a.orden - b.orden));
  return sbGanar(st, validas[0].nombre, validas[0].monto);
}

/* Emergencia: cierra la puja sin esperar a que envíen todos los habilitados. */
function sbCerrar(store) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || s.fase !== "puja" || !s.pujasAbiertas) return null;
    return sbResolverPuja(s, Date.now());
  });
}

/* ---------- catafixia y apertura ---------- */

function sbCatafixia(store, nombre, cambiar) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s)) return null;
    if (!s.ganador || s.ganador.nombre !== nombre || s.fase !== "revelada") return null;
    const lote = s.lotes[s.loteActual];
    if (!lote) return null;
    const st = sbClonar(s);
    const ahora = Date.now();
    st.esperandoListo = [];
    st.listos = [];

    if (cambiar) {
      let libres = Object.values(st.lotes).filter(l => l.tipo === "catafixia" && !l.dueno);
      if (!libres.length) libres = [st.lotes[sbNuevaCaja(st)]];
      const caja = libres[Math.floor(Math.random() * libres.length)];
      const cajaId = caja.id;
      st.lotes = {
        ...st.lotes,
        [st.loteActual]: {
          ...lote, dueno: null, tipo: "catafixia", abierto: false, ganado: 0,
          pista: sbFrase(), contenido: sbFrase()
        },
        [cajaId]: { ...caja, dueno: nombre, abierto: true, ganado: st.ronda }
      };
      st.fase = "abierta";
      st.loteActual = cajaId;
      st.catafixia = { eleccion: "cambio", caja: cajaId };
      st.pausaCatafixiaHasta = ahora + SUB.pausaCatafixiaMs;
      st.accionesHasta = null;
      st.esperaHasta = null;
      return st;
    }

    st.fase = "abierta";
    st.lotes = { ...st.lotes, [st.loteActual]: { ...lote, abierto: true } };
    st.catafixia = { eleccion: "queda" };
    st.pausaCatafixiaHasta = null;
    st.accionesHasta = null;
    st.esperaHasta = null;
    return st;
  });
}

/* El ganador pulsa «Listo para continuar»: empieza el momento de las cartas. */
function sbContinuar(store, nombre) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || s.fase !== "abierta") return null;
    if (!s.ganador || s.ganador.nombre !== nombre) return null;
    const ahora = Date.now();
    if (s.pausaCatafixiaHasta && s.pausaCatafixiaHasta > ahora) return null;
    const st = sbClonar(s);
    st.pausaCatafixiaHasta = 0;
    return sbEntrarCartas(st, ahora);
  });
}

/* Emergencia en «abierta»: da por listo al ganador aunque la pausa siga o no haya pulsado. */
function sbDarPorListo(store) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || s.fase !== "abierta") return null;
    const st = sbClonar(s);
    st.pausaCatafixiaHasta = 0;
    return sbEntrarCartas(st, Date.now());
  });
}

/* ---------- cartas ---------- */

function sbUltimoRegalo(s, nombre) {
  const lista = sbRegalos(s, nombre).sort((a, b) => (a.ganado || 0) - (b.ganado || 0));
  return lista[lista.length - 1] || null;
}

function sbNuevaCarta(s, dueno, clave, tipo, origen, ronda) {
  s.seq = (s.seq || 0) + 1;
  const id = "k" + s.seq;
  const r = ronda || Math.max(1, (s.ronda || 0) + 1);
  s.cartas[id] = {
    id, clave, tipo, dueno, ronda: r, limite: r,
    usada: false, origen: origen || "cadena", at: Date.now()
  };
  return id;
}

function sbClavePara(s, dueno) {
  const titulos = s.titulos[dueno] || [];
  for (const t of titulos) {
    const k = PECADOS_CLAVE[String(t).trim().toLowerCase()];
    if (k) return k;
  }
  if ((s.bajos || []).includes(dueno)) return PODERES[Math.floor(Math.random() * PODERES.length)];
  return CASTIGOS[Math.floor(Math.random() * CASTIGOS.length)];
}

function sbCadena(s) {
  const n = sbNombres(s).length;
  if (!n) return;
  if ((s.cartasEnviadas || 0) >= n + 2) return;

  const activas = (quien) => Object.values(s.cartas).filter(c => c.dueno === quien && !c.usada).length;
  const candidatos = sbNombres(s).filter(x => activas(x) < 2);
  if (!candidatos.length) return;

  const dueno = candidatos[Math.floor(Math.random() * candidatos.length)];
  const clave = sbClavePara(s, dueno);
  sbNuevaCarta(s, dueno, clave, SUB.cartas[clave].tipo, "cadena");
  s.cartasEnviadas = (s.cartasEnviadas || 0) + 1;
}

function sbAplicar(s, cartaId, objetivo) {
  const c = s.cartas[cartaId];
  if (!c || c.usada) return null;
  if ((s.ronda || 0) < (c.ronda || 1)) return null;

  const ev = { clave: c.clave, dueno: c.dueno, objetivo: null, detalle: "" };

  if (c.clave === "gula") {
    const lote = s.lotes[objetivo];
    if (!lote || !lote.dueno || lote.dueno === c.dueno) return null;
    const antes = lote.dueno;
    s.lotes[objetivo] = { ...lote, dueno: c.dueno, ganado: s.ronda };
    ev.objetivo = antes;
    ev.detalle = lote.nombre;
  } else if (c.clave === "envidia") {
    const mio = sbRegalos(s, c.dueno)[0];
    if (mio) {
      const suyo = Object.values(s.lotes).find(l => l.dueno === objetivo && l.dueno !== c.dueno);
      if (!suyo) return null;
      s.lotes[mio.id] = { ...mio, dueno: objetivo };
      s.lotes[suyo.id] = { ...suyo, dueno: c.dueno };
      ev.objetivo = objetivo;
      ev.detalle = `${mio.nombre} por ${suyo.nombre}`;
    } else {
      const lote = s.lotes[objetivo];
      if (!lote || !lote.dueno || lote.dueno === c.dueno) return null;
      const antes = lote.dueno;
      s.lotes[objetivo] = { ...lote, dueno: c.dueno, ganado: s.ronda };
      ev.objetivo = antes;
      ev.detalle = lote.nombre;
    }
  } else if (c.clave === "avaricia") {
    if (!objetivo || objetivo === c.dueno) return null;
    const saldo = s.cartera[objetivo] || 0;
    const monto = Math.min(SUB.robo, saldo);
    if (monto <= 0) return null;
    s.cartera[objetivo] = saldo - monto;
    s.cartera[c.dueno] = (s.cartera[c.dueno] || 0) + monto;
    sbNuevaCarta(s, objetivo, "vale", "poder", "vale");
    ev.objetivo = objetivo;
    ev.detalle = monto + " SC";
  } else if (c.clave === "ira") {
    const lote = s.lotes[objetivo];
    if (!lote || !lote.dueno || lote.dueno === c.dueno) return null;
    const antes = lote.dueno;
    s.lotes[objetivo] = { ...lote, dueno: null, tipo: "subasta", abierto: true };
    s.orden.push(objetivo);
    ev.objetivo = antes;
    ev.detalle = lote.nombre;
  } else if (c.clave === "lujuria") {
    if (!Array.isArray(objetivo) || objetivo.length !== 2) return null;
    const a = objetivo[0], b = objetivo[1];
    if (!a || !b || a === b) return null;
    const la = sbRegalos(s, a)[0];
    const lb = sbRegalos(s, b)[0];
    if (!la || !lb) return null;
    s.lotes[la.id] = { ...la, dueno: b };
    s.lotes[lb.id] = { ...lb, dueno: a };
    ev.objetivo = `${a} y ${b}`;
    ev.detalle = `${la.nombre} por ${lb.nombre}`;
  } else if (c.clave === "soberbia") {
    const mio = sbUltimoRegalo(s, c.dueno);
    if (!mio) return null;
    s.lotes[mio.id] = { ...mio, dueno: null, tipo: "subasta", abierto: true };
    s.orden.push(mio.id);
    ev.objetivo = c.dueno;
    ev.detalle = mio.nombre;
  } else if (c.clave === "pereza") {
    const mio = sbUltimoRegalo(s, c.dueno);
    if (!mio) return null;
    s.lotes[mio.id] = { ...mio, dueno: null, tipo: "subasta", abierto: true };
    s.orden.push(mio.id);
    s.sinPuja[c.dueno] = (s.ronda || 0) + 1;
    ev.objetivo = c.dueno;
    ev.detalle = mio.nombre;
  } else if (c.clave === "vale") {
    const loteId = objetivo || (s.orden || [])[0];
    if (!loteId || !(s.orden || []).includes(loteId)) return null;
    s.orden = s.orden.filter(x => x !== loteId);
    s.lotes[loteId] = { ...s.lotes[loteId], dueno: c.dueno, abierto: true, ganado: s.ronda };
    sbAsegurarCola(s);
    ev.objetivo = c.dueno;
    ev.detalle = s.lotes[loteId].nombre;
  } else {
    return null;
  }

  s.cartas[cartaId] = { ...c, usada: true, usadaEn: s.ronda };
  if (c.tipo === "poder" && c.clave !== "vale") sbCadena(s);
  return ev;
}

function sbObjetivoAuto(s, c) {
  const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const regalos = Object.values(s.lotes || {}).filter(l => l.dueno);
  const ajenos = regalos.filter(l => l.dueno !== c.dueno);

  if (c.clave === "gula" || c.clave === "ira") {
    return ajenos.length ? alAzar(ajenos).id : null;
  }
  if (c.clave === "envidia") {
    if (sbRegalos(s, c.dueno).length) {
      const otros = sbNombres(s).filter(n => n !== c.dueno && sbRegalos(s, n).length);
      return otros.length ? alAzar(otros) : null;
    }
    return regalos.length ? alAzar(regalos).id : null;
  }
  if (c.clave === "avaricia") {
    const otros = sbNombres(s).filter(n => n !== c.dueno && (s.cartera[n] || 0) > 0);
    return otros.length ? alAzar(otros) : null;
  }
  if (c.clave === "lujuria") {
    const con = sbNombres(s).filter(n => sbRegalos(s, n).length);
    if (con.length < 2) return null;
    const a = alAzar(con);
    const b = alAzar(con.filter(n => n !== a));
    return [a, b];
  }
  if (c.clave === "vale") {
    return (s.orden || [])[0] || null;
  }
  return null;
}

/* Ejecuta una carta y la apunta en la lista de la tele. Si no se puede aplicar
   y la ejecución es forzada (automática, vencida o de emergencia), la marca usada «Sin efecto». */
function sbEjecutarCartaInterna(s, cartaId, objetivo, forzarSinEfecto) {
  const c = s.cartas[cartaId];
  if (!c || c.usada) return null;
  if ((s.ronda || 0) < (c.ronda || 1)) return null;

  const obj = (objetivo === undefined || objetivo === null) ? sbObjetivoAuto(s, c) : objetivo;
  let ev = sbAplicar(s, cartaId, obj);

  if (!ev && forzarSinEfecto) {
    ev = { clave: c.clave, dueno: c.dueno, objetivo: null, detalle: "Sin efecto", sinEfecto: true };
    s.cartas[cartaId] = { ...s.cartas[cartaId], usada: true, usadaEn: s.ronda, sinEfecto: true };
  }
  if (!ev) return null;

  s.eventos = (s.eventos || []).concat(ev);
  return ev;
}

function sbCerrarCartasInterno(s, ahora) {
  s.fase = "acciones";
  s.accionesHasta = ahora + SUB.accionesMs;
  s.esperaHasta = null;
  s.pausaCatafixiaHasta = null;
  return s;
}

/* Empieza el momento de las cartas: ejecuta castigos disponibles y vencidas, en orden. */
function sbEntrarCartas(s, ahora) {
  s.fase = "cartas";
  s.pujasAbiertas = false;
  s.pausaCatafixiaHasta = null;
  s.accionesHasta = null;
  s.esperaHasta = null;

  const ronda = s.ronda || 0;
  const ids = Object.values(s.cartas || {})
    .filter(c => {
      if (c.usada) return false;
      const dato = SUB.cartas[c.clave];
      const r = c.ronda || 1;
      const lim = c.limite || r;
      return lim < ronda || (dato && dato.tipo === "castigo" && r <= ronda);
    })
    .sort((a, b) =>
      ((a.ronda || 1) - (b.ronda || 1)) ||
      ((a.limite || 0) - (b.limite || 0)) ||
      (sbSeqCarta(a.id) - sbSeqCarta(b.id))
    )
    .map(c => c.id);

  ids.forEach(id => sbEjecutarCartaInterna(s, id, null, true));

  s.esperandoListo = sbNombres(s).filter(n => sbCartasUsables(s, n).length > 0);
  s.listos = [];
  if (!s.esperandoListo.length) return sbCerrarCartasInterno(s, ahora);
  return s;
}

/* Un integrante con cartas disponibles pulsa «Ya estoy listo»; no hay tiempo de gracia. */
function sbYaListo(store, nombre) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || s.fase !== "cartas") return null;
    if (!(s.esperandoListo || []).includes(nombre)) return null;
    if ((s.listos || []).includes(nombre)) return null;
    const st = sbClonar(s);
    st.listos = (st.listos || []).concat(nombre);
    if ((st.esperandoListo || []).every(n => st.listos.includes(n))) {
      return sbCerrarCartasInterno(st, Date.now());
    }
    return st;
  });
}

/* Emergencia: cierra el momento de las cartas dando por listos a todos. */
function sbCerrarCartas(store) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || s.fase !== "cartas") return null;
    const st = sbClonar(s);
    st.listos = (st.esperandoListo || []).slice();
    return sbCerrarCartasInterno(st, Date.now());
  });
}

function sbUsarCarta(store, cartaId, objetivo, yo) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || s.fase !== "cartas") return null;
    if ((s.listos || []).includes(yo)) return null;
    const c = s.cartas[cartaId];
    if (!c || c.usada || c.dueno !== yo) return null;
    const dato = SUB.cartas[c.clave];
    if (!dato || dato.tipo !== "poder") return null;
    if (!sbDisponible(s, c)) return null;
    if ((c.limite || c.ronda || 1) < (s.ronda || 0)) return null;
    const st = sbClonar(s);
    const ev = sbEjecutarCartaInterna(st, cartaId, objetivo, false);
    return ev ? st : null;
  });
}

/* Emergencia: ejecuta una carta desde la consola o el mando. */
function sbEjecutarCarta(store, cartaId, objetivo) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || !["abierta", "cartas"].includes(s.fase)) return null;
    const c = s.cartas[cartaId];
    if (!c || c.usada) return null;
    if ((s.ronda || 0) < (c.ronda || 1)) return null;
    const st = sbClonar(s);
    const ev = sbEjecutarCartaInterna(st, cartaId, objetivo, true);
    return ev ? st : null;
  });
}

/* Carta enviada por el organizador: se puede usar en el siguiente momento de cartas
   (misma ronda si todavía no llega; siguiente si ya pasó). Los castigos enviados
   con el momento abierto se cumplen solos en el acto. */
function sbEnviarCarta(store, dueno, clave) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || !s.fase || s.fase === "final") return null;
    const dato = SUB.cartas[clave];
    if (!dato || clave === "vale" || s.cartera[dueno] === undefined) return null;

    const f = s.fase;
    const actual = s.ronda || 0;
    const momentoAbierto = f === "cartas";
    const inmediata = momentoAbierto && dato.tipo === "castigo";
    let ronda;
    if (inmediata || f === "lobby") ronda = 1;
    else if (f === "puja" || f === "revelada" || f === "abierta") ronda = Math.max(1, actual);
    else ronda = Math.max(1, actual + 1);
    if (inmediata) ronda = Math.max(1, actual);

    const st = sbClonar(s);
    const id = sbNuevaCarta(st, dueno, clave, dato.tipo, "host", ronda);
    if (inmediata) sbEjecutarCartaInterna(st, id, null, true);
    return st;
  });
}

/* Botón del organizador: reparte al azar una carta a varios participantes
   distintos. Puede repetir tipo de carta, no manda Vale y no respeta el tope
   de cartas activas. Con el momento de las cartas abierto, las de poder se
   pueden usar en esa misma ronda (se vuelve a pedir «Ya estoy listo»). */
function sbCartasAlAzar(store, cantidad) {
  let reparto = [];
  return sbTx(store, (s) => {
    reparto = [];
    if (!sbVersionValida(s) || !s.fase || s.fase === "final") return null;
    const nombres = sbNombres(s);
    const total = nombres.length;
    const cuantas = Math.min(total, Math.floor(Number(cantidad) || 0));
    if (!total || cuantas < 1) return null;
    const claves = Object.keys(SUB.cartas).filter(k => k !== "vale");
    if (!claves.length) return null;
    const destinos = barajar(nombres, Math.random).slice(0, cuantas);
    const f = s.fase;
    const actual = s.ronda || 0;
    const momentoAbierto = f === "cartas";
    const st = sbClonar(s);
    destinos.forEach((dueno) => {
      const clave = claves[Math.floor(Math.random() * claves.length)];
      const dato = SUB.cartas[clave];
      const inmediata = momentoAbierto && dato.tipo === "castigo";
      let ronda;
      if (inmediata || f === "lobby") ronda = 1;
      else if (f === "puja" || f === "revelada" || f === "abierta" || momentoAbierto) ronda = Math.max(1, actual);
      else ronda = Math.max(1, actual + 1);
      if (inmediata) ronda = Math.max(1, actual);
      const id = sbNuevaCarta(st, dueno, clave, dato.tipo, "host", ronda);
      if (inmediata) {
        sbEjecutarCartaInterna(st, id, null, true);
      } else if (momentoAbierto) {
        if (!st.esperandoListo.includes(dueno)) st.esperandoListo = st.esperandoListo.concat(dueno);
        st.listos = (st.listos || []).filter(n => n !== dueno);
      }
      reparto.push({ dueno, clave, ronda });
    });
    return st;
  }).then((res) => (res ? reparto : null));
}

/* ---------- emergencia rápida ---------- */

/* Primera opción del bloque de controles de emergencia del mando, según la fase. */
function sbPrimeraEmergencia(s) {
  const f = s && s.fase;
  if (f === "lobby") {
    return {
      clave: "iniciar", texto: "Empezar sin los que faltan", corto: "Empezar ya",
      confirmar: "¿Empezar la primera puja sin los que faltan?", hecho: "Primera puja abierta."
    };
  }
  if (f === "puja") return { clave: "cerrar", texto: "Cerrar puja", hecho: "Puja cerrada con lo enviado." };
  if (f === "revelada") return { clave: "queda", texto: "Que se quede con su regalo", corto: "Que se quede", hecho: "Se queda con su regalo." };
  if (f === "abierta") return { clave: "listo", texto: "Dar por listo", hecho: "Listo: empieza el momento de las cartas." };
  if (f === "cartas") return { clave: "cerrarCartas", texto: "Cerrar el momento de las cartas", corto: "Cerrar cartas", hecho: "Momento de las cartas cerrado." };
  if (f === "acciones" || f === "espera") return { clave: "saltar", texto: "Saltar espera", hecho: "Espera saltada." };
  return null;
}

function sbHacerEmergencia(store, s) {
  const e = sbPrimeraEmergencia(s);
  if (!e) return Promise.resolve(null);
  if (e.clave === "iniciar") return sbIniciarRonda(store);
  if (e.clave === "cerrar") return sbCerrar(store);
  if (e.clave === "queda") return s.ganador ? sbCatafixia(store, s.ganador.nombre, false) : Promise.resolve(null);
  if (e.clave === "listo") return sbDarPorListo(store);
  if (e.clave === "cerrarCartas") return sbCerrarCartas(store);
  if (e.clave === "saltar") return sbSaltarEspera(store);
  return Promise.resolve(null);
}

/* ---------- avance, esperas y terminación ---------- */

/* Toma el primer lote de la cola y abre una puja nueva. */
function sbAbrirPuja(s, ahora) {
  const orden = (s.orden || []).slice();
  if (!orden.length) orden.push(sbNuevoLote(s));
  const loteId = orden.shift();
  const lote = s.lotes[loteId];

  s.orden = orden;
  s.lotes = {
    ...s.lotes,
    [loteId]: {
      ...lote, tipo: "subasta", dueno: null, abierto: false, ganado: 0,
      pista: sbFrase(), contenido: sbFrase()
    }
  };
  s.fase = "puja";
  s.ronda = (s.ronda || 0) + 1;
  s.loteActual = loteId;
  s.pujas = {};
  s.borradores = {};
  s.noPuja = {};
  s.pujasAbiertas = true;
  s.ganador = null;
  s.catafixia = null;
  s.desierta = null;
  s.pausaCatafixiaHasta = null;
  s.accionesHasta = null;
  s.esperaHasta = null;
  s.esperandoListo = [];
  s.listos = [];
  s.eventos = [];

  sbAsegurarCola(s);
  if (!sbHabilitados(s).length) return sbResolverPuja(s, ahora);
  return s;
}

/* «Comenzar la primera puja»: las siguientes se abren solas desde la espera. */
function sbIniciarRonda(store) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || s.fase !== "lobby") return null;
    return sbAbrirPuja(sbClonar(s), Date.now());
  });
}

let sbFijandoInicio = null;
let sbArrancandoInicio = null;

/* Con todos en la puja, fija la hora de inicio (2 minutos) y limpia llegadas viejas. */
function sbFijarInicio(store, S) {
  if (!store || !sbVersionValida(S) || S.fase !== "lobby") return Promise.resolve(null);
  if (sbFijandoInicio === S.inicio) return Promise.resolve(null);
  sbFijandoInicio = S.inicio;
  const hasta = Date.now() + SUB.inicioMs;
  return store.txDoc(COL.subasta, SB_DOC_LLEGADAS, (d) => {
    const nombres = sbNombres(S);
    if (!nombres.length || sbFaltanLlegar(d, S).length) return null;
    if (sbInicioHasta(d, S)) return null;
    return {
      partida: S.partida,
      lista: (d.lista || []).filter(x => x && x.i === S.inicio),
      hasta,
      hastaInicio: S.inicio
    };
  }, true).catch((e) => {
    sbFijandoInicio = null;
    throw e;
  });
}

/* La tele, la consola y el mando llaman esto cada medio segundo: fijan la hora
   cuando ya llegaron todos y abren la primera puja cuando vence. */
function sbRevisarInicio(store, E, S, llegadas) {
  if (!store || !S || !E || !sbVigente(S, E) || S.fase !== "lobby") return Promise.resolve(null);
  if (sbFaltanLlegar(llegadas, S).length) return Promise.resolve(null);
  const hasta = sbInicioHasta(llegadas, S);
  if (!hasta) return sbFijarInicio(store, S);
  if (Date.now() < hasta) return Promise.resolve(null);
  if (sbArrancandoInicio === S.inicio) return Promise.resolve(null);
  sbArrancandoInicio = S.inicio;
  return sbIniciarRonda(store).catch((e) => {
    sbArrancandoInicio = null;
    throw e;
  });
}

function sbTocaAuto(s, ahora = Date.now()) {
  if (!sbVersionValida(s)) return false;
  if (s.fase === "acciones") return !!s.accionesHasta && ahora >= s.accionesHasta;
  if (s.fase === "espera") return !!s.esperaHasta && ahora >= s.esperaHasta;
  return false;
}

/* Cualquier pantalla abierta dispara una sola vez la transición vencida. */
function sbAuto(store) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s)) return null;
    const ahora = Date.now();
    if (s.fase === "acciones") {
      if (!s.accionesHasta || ahora < s.accionesHasta) return null;
      const st = sbClonar(s);
      st.accionesHasta = null;
      if (st.terminarPendiente) return sbRepartoFinal(st, ahora);
      st.fase = "espera";
      st.esperaHasta = ahora + SUB.esperaMs;
      return st;
    }
    if (s.fase === "espera") {
      if (!s.esperaHasta || ahora < s.esperaHasta) return null;
      const st = sbClonar(s);
      st.esperaHasta = null;
      if (st.terminarPendiente) return sbRepartoFinal(st, ahora);
      return sbAbrirPuja(st, ahora);
    }
    return null;
  });
}

function sbAutoSiToca(store, s, ahora = Date.now()) {
  if (!sbTocaAuto(s, ahora)) return Promise.resolve(null);
  return sbAuto(store);
}

/* Emergencia: salta lo que falte de la pausa de catafixia, las acciones o la espera. */
function sbSaltarEspera(store) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s)) return null;
    const ahora = Date.now();
    const st = sbClonar(s);

    if (s.fase === "abierta" && s.pausaCatafixiaHasta && s.pausaCatafixiaHasta > ahora) {
      st.pausaCatafixiaHasta = 0;
      return st;
    }
    if (s.fase === "acciones" && s.accionesHasta) {
      st.accionesHasta = null;
      if (s.terminarPendiente) return sbRepartoFinal(st, ahora);
      st.fase = "espera";
      st.esperaHasta = ahora + SUB.esperaMs;
      return st;
    }
    if (s.fase === "espera" && s.esperaHasta) {
      st.esperaHasta = null;
      if (s.terminarPendiente) return sbRepartoFinal(st, ahora);
      return sbAbrirPuja(st, ahora);
    }
    return null;
  });
}

/* Reparto final: las cajas sin dueño al azar, una por invitado; los lotes sin dueño se quedan. */
function sbRepartoFinal(s, ahora) {
  const st = sbClonar(s);
  const lotes = { ...st.lotes };
  const cajas = Object.values(lotes)
    .filter(l => l.tipo === "catafixia" && !l.dueno)
    .map(l => l.id);
  const orden = sbNombres(st);
  for (let i = orden.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }
  cajas.forEach((id, i) => {
    if (!orden.length) return;
    const nombre = orden[i % orden.length];
    lotes[id] = { ...lotes[id], dueno: nombre, abierto: true, ganado: st.ronda };
  });
  st.fase = "final";
  st.lotes = lotes;
  st.sobrantes = cajas;
  st.pujasAbiertas = false;
  st.pausaCatafixiaHasta = null;
  st.accionesHasta = null;
  st.esperaHasta = null;
  st.terminarPendiente = false;
  st.esperandoListo = [];
  st.listos = [];
  return st;
}

/* «Terminar subasta»: en una ronda deja terminarla completa; en la espera de 2 minutos termina al momento. */
function sbTerminar(store) {
  return sbTx(store, (s) => {
    if (!sbVersionValida(s) || !s.fase || s.fase === "lobby" || s.fase === "final") return null;
    const ahora = Date.now();
    const st = sbClonar(s);
    if (s.fase === "espera") {
      st.esperaHasta = null;
      return sbRepartoFinal(st, ahora);
    }
    if (s.terminarPendiente) return null;
    st.terminarPendiente = true;
    return st;
  });
}

/* ---------- objetivos para los selectores ---------- */

function sbObjetivos(s, carta, yo) {
  if (!carta) return [];
  const dueno = yo || carta.dueno;

  if (carta.clave === "gula" || carta.clave === "ira") {
    return Object.values(s.lotes)
      .filter(l => l.dueno && l.dueno !== dueno)
      .map(l => ({ id: l.id, texto: `${l.dueno}: ${l.nombre}` }));
  }
  if (carta.clave === "envidia") {
    if (sbRegalos(s, dueno).length) {
      return sbNombres(s)
        .filter(n => n !== dueno && sbRegalos(s, n).length)
        .map(n => ({ id: n, texto: n }));
    }
    return Object.values(s.lotes)
      .filter(l => l.dueno && l.dueno !== dueno)
      .map(l => ({ id: l.id, texto: `${l.dueno}: ${l.nombre}` }));
  }
  if (carta.clave === "avaricia") {
    return sbNombres(s)
      .filter(n => n !== dueno && (s.cartera[n] || 0) > 0)
      .map(n => ({ id: n, texto: `${n}: ${s.cartera[n]} SC` }));
  }
  if (carta.clave === "lujuria") {
    return sbNombres(s)
      .filter(n => sbRegalos(s, n).length)
      .map(n => ({ id: n, texto: n }));
  }
  if (carta.clave === "vale") {
    return (s.orden || []).map(id => ({ id, texto: `${s.lotes[id].nombre} · ${s.lotes[id].pista}` }));
  }
  return [];
}
