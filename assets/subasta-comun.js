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

function sbDisponible(s, carta) {
  return !!carta && !carta.usada && (s.ronda || 0) >= (carta.ronda || 1);
}

function sbPuedePujar(s, nombre) {
  if (!s || s.fase !== "puja" || !s.pujasAbiertas) return false;
  if ((s.sinPuja || {})[nombre] === s.ronda) return false;
  const tope = Number(s.tope) || 1;
  if (sbRegalos(s, nombre).length >= tope) {
    const alguienSin = sbNombres(s).some(n => n !== nombre && sbRegalos(s, n).length === 0);
    if (alguienSin) return false;
  }
  return true;
}

function sbEstadoInicial(E, GENTE, VOTOS) {
  const nombres = (E && E.gente) || [];
  const total = nombres.length;
  const rondas = Math.min(3, Math.max(1, Number(E && E.rondasSubasta) || 1));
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

  /* Un lote por invitado y por ronda de subasta, más una caja por invitado. */
  const lotes = {};
  const orden = [];
  for (let i = 1; i <= total * rondas; i++) {
    const id = "L" + i;
    lotes[id] = {
      id, nombre: "Lote " + i, tipo: "subasta",
      dueno: null, abierto: false, ganado: 0,
      pista: sbFrase(), contenido: sbFrase()
    };
    orden.push(id);
  }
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

  return {
    fase: "lobby", ronda: 0, loteActual: null, orden, lotes,
    pujas: {}, pujasAbiertas: false, ganador: null, empate: null, catafixia: null,
    cartera, titulos, puntos, bajos, cartas, golpeManual: false, ultimo: null,
    cartasEnviadas: 2, seq, sinPuja: {}, sobrantes: [], inicio: Date.now(),
    partida: (E && E.partida) || 0, tope: rondas, rondasSubasta: rondas
  };
}

/* Una subasta solo vale si es de la partida actual. */
function sbVigente(s, E) {
  if (!s || !s.fase || !E) return false;
  if (s.partida === undefined || s.partida === null) return false;
  return (s.partida || 0) === (E.partida || 0);
}

let sbAsegurando = null;

/* Crea la subasta sola cuando la partida termina. */
function sbAsegurar(store, E, GENTE, VOTOS) {
  if (!store || !E || E.fase !== "final") return Promise.resolve(null);
  const nombres = E.gente || [];
  if (!nombres.length) return Promise.resolve(null);

  const marca = [E.partida || 0, nombres.length, E.rondasSubasta || 1].join(":");
  if (sbAsegurando === marca) return Promise.resolve(null);
  sbAsegurando = marca;

  return store.txDoc(COL.subasta, "principal", (s) => {
    if (sbVigente(s, E)) {
      /* Si cambian las rondas antes de la primera puja, se vuelve a repartir. */
      const rondas = Math.min(3, Math.max(1, Number(E.rondasSubasta) || 1));
      if (s.fase === "lobby" && (Number(s.rondasSubasta) || 1) !== rondas) {
        return sbEstadoInicial(E, GENTE, VOTOS);
      }
      return null;
    }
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
  return {
    ...s,
    lotes: { ...(s.lotes || {}) },
    cartera: { ...(s.cartera || {}) },
    cartas: { ...(s.cartas || {}) },
    sinPuja: { ...(s.sinPuja || {}) },
    pujas: { ...(s.pujas || {}) },
    orden: ((s.orden || []).slice())
  };
}

/* ---------- pujas ---------- */

function sbPujar(store, nombre, monto) {
  return sbTx(store, (s) => {
    if (!sbPuedePujar(s, nombre)) return null;
    const m = Math.floor(Number(monto));
    if (!m || m < SUB.minimo || m > (s.cartera[nombre] || 0)) return null;
    const st = sbClonar(s);
    st.pujas = { ...(st.pujas || {}), [nombre]: m };
    return st;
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
  st.empate = null;
  return st;
}

function sbCerrar(store) {
  return sbTx(store, (s) => {
    if (s.fase !== "puja" || !s.pujasAbiertas) return null;

    const entradas = Object.entries(s.pujas || {})
      .map(([n, m]) => [n, Math.floor(Number(m))])
      .filter(([n, m]) => m >= SUB.minimo && m <= (s.cartera[n] || 0) && sbPuedePujar(s, n));

    if (!entradas.length) {
      const sin = sbNombres(s).filter(n => sbRegalos(s, n).length === 0);
      const pool = sin.length ? sin : sbNombres(s);
      const elegido = pool.slice().sort((a, b) =>
        ((s.cartera[a] || 0) - (s.cartera[b] || 0)) || a.localeCompare(b, "es")
      )[0];
      const precio = Math.min(SUB.tasa, s.cartera[elegido] || 0);
      return sbGanar(s, elegido, precio);
    }

    const max = Math.max(...entradas.map(e => e[1]));
    const top = entradas.filter(e => e[1] === max).map(e => e[0]);
    if (top.length > 1) {
      const st = sbClonar(s);
      st.fase = "empate";
      st.empate = top;
      st.pujasAbiertas = false;
      return st;
    }
    return sbGanar(s, top[0], max);
  });
}

function sbResolver(store, nombre) {
  return sbTx(store, (s) => {
    if (s.fase !== "empate" || !(s.empate || []).includes(nombre)) return null;
    const monto = Math.floor(Number((s.pujas || {})[nombre] || 0));
    return sbGanar(s, nombre, monto);
  });
}

/* ---------- catafixia ---------- */

function sbCatafixia(store, nombre, cajaId) {
  return sbTx(store, (s) => {
    if (!s.ganador || s.ganador.nombre !== nombre || s.fase !== "revelada") return null;
    const lote = s.lotes[s.loteActual];
    if (!lote) return null;
    const st = sbClonar(s);

    if (cajaId) {
      const caja = st.lotes[cajaId];
      if (!caja || caja.tipo !== "catafixia" || caja.dueno) return null;
      st.lotes = {
        ...st.lotes,
        [st.loteActual]: { ...lote, dueno: null, tipo: "catafixia", abierto: false, ganado: 0, pista: sbFrase(), contenido: sbFrase() },
        [cajaId]: { ...caja, dueno: nombre, abierto: true, ganado: st.ronda }
      };
      st.fase = "abierta";
      st.loteActual = cajaId;
      st.catafixia = { eleccion: "cambio", caja: cajaId };
      return st;
    }

    st.fase = "abierta";
    st.lotes = { ...st.lotes, [st.loteActual]: { ...lote, abierto: true } };
    st.catafixia = { eleccion: "queda" };
    return st;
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
  const claves = Object.keys(s.lotes || {});
  const regalos = Object.values(s.lotes || {}).filter(l => l.dueno);

  if (c.clave === "gula") {
    const lote = s.lotes[objetivo];
    if (!lote || !lote.dueno) return null;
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
      if (!lote || !lote.dueno) return null;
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
    if (!lote || !lote.dueno) return null;
    const antes = lote.dueno;
    s.lotes[objetivo] = { ...lote, dueno: null, tipo: "subasta", abierto: true };
    s.orden.push(objetivo);
    ev.objetivo = antes;
    ev.detalle = lote.nombre;
  } else if (c.clave === "lujuria") {
    if (!Array.isArray(objetivo) || objetivo.length !== 2) return null;
    const a = objetivo[0], b = objetivo[1];
    const la = sbRegalos(s, a)[0];
    const lb = sbRegalos(s, b)[0];
    if (!la || !lb || a === b) return null;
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

  if (c.clave === "gula" || c.clave === "ira") {
    return regalos.length ? alAzar(regalos).id : null;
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

/* ---------- avance ---------- */

function sbIniciarRonda(store) {
  return sbTx(store, (s) => {
    if (s.fase !== "lobby" && s.fase !== "cartas") return null;
    const orden = (s.orden || []).slice();
    if (!orden.length) return null;
    const lote = orden.shift();
    const st = sbClonar(s);
    st.lotes = {
      ...st.lotes,
      [lote]: { ...st.lotes[lote], pista: sbFrase(), contenido: sbFrase() }
    };
    st.fase = "puja";
    st.ronda = (st.ronda || 0) + 1;
    st.loteActual = lote;
    st.orden = orden;
    st.pujas = {};
    st.pujasAbiertas = true;
    st.ganador = null;
    st.empate = null;
    st.catafixia = null;
    st.golpeManual = false;
    st.ultimo = null;
    return st;
  });
}

function sbPasar(store) {
  return sbTx(store, (s) => {
    if (s.fase !== "abierta" && s.fase !== "cartas") return null;
    const st = sbClonar(s);
    const eventos = [];

    const disparar = (id) => {
      if (!st.cartas[id] || st.cartas[id].usada) return;
      const objetivo = sbObjetivoAuto(st, st.cartas[id]);
      const ev = sbAplicar(st, id, objetivo);
      if (ev) eventos.push(ev);
    };

    const pendientes = Object.values(st.cartas)
      .filter(c => !c.usada && (c.limite || 0) < st.ronda)
      .map(c => c.id);
    pendientes.forEach(disparar);

    if (!(st.golpeManual || pendientes.length)) {
      Object.values(st.cartas)
        .filter(c => !c.usada && c.limite === st.ronda)
        .map(c => c.id)
        .forEach(disparar);
    }

    return {
      ...st,
      fase: "cartas",
      golpeManual: false,
      ultimo: eventos.length ? eventos : (s.ultimo || null)
    };
  });
}

function sbUsarCarta(store, cartaId, objetivo, yo) {
  return sbTx(store, (s) => {
    if (!["abierta", "cartas"].includes(s.fase)) return null;
    const c = s.cartas[cartaId];
    if (!c || c.usada || c.dueno !== yo) return null;
    if (!sbDisponible(s, c)) return null;
    const st = sbClonar(s);
    const ev = sbAplicar(st, cartaId, objetivo);
    if (!ev) return null;
    return { ...st, golpeManual: true, ultimo: [ev], fase: "cartas" };
  });
}

function sbEjecutarCarta(store, cartaId, objetivo) {
  return sbTx(store, (s) => {
    if (!["abierta", "cartas"].includes(s.fase)) return null;
    const c = s.cartas[cartaId];
    if (!c || c.usada) return null;
    const st = sbClonar(s);
    const obj = objetivo || sbObjetivoAuto(st, st.cartas[cartaId]);
    const ev = sbAplicar(st, cartaId, obj);
    if (!ev) return null;
    return { ...st, golpeManual: true, ultimo: [ev], fase: "cartas" };
  });
}

function sbEnviarCarta(store, dueno, clave) {
  return sbTx(store, (s) => {
    const dato = SUB.cartas[clave];
    if (!dato || !s.cartera[dueno]) return null;
    const st = sbClonar(s);
    sbNuevaCarta(st, dueno, clave, dato.tipo, "host");
    return st;
  });
}

function sbTerminar(store) {
  return sbTx(store, (s) => {
    const st = sbClonar(s);
    const lotes = { ...st.lotes };
    const cajas = Object.values(lotes)
      .filter(l => l.tipo === "catafixia" && !l.dueno)
      .map(l => l.id);
    const orden = sbNombres(st).slice();
    for (let i = orden.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [orden[i], orden[j]] = [orden[j], orden[i]];
    }
    cajas.forEach((id, i) => {
      const n = orden[i % orden.length];
      lotes[id] = { ...lotes[id], dueno: n, abierto: true, ganado: st.ronda };
    });
    st.fase = "final";
    st.lotes = lotes;
    st.sobrantes = cajas;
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
