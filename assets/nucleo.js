/* ============================================================
   Núcleo · conexión y estado compartido
   Dos modos:
   - firestore: la base del proyecto (el modo real)
   - demo: solo este navegador, para revisar el diseño sin base
   ============================================================ */

const FBCFG = {
  apiKey: "AIzaSyCwPf-Z_IU_JVB7ahSfwymXQVFEYzUAGs0",
  authDomain: "navidad-mision.firebaseapp.com",
  projectId: "navidad-mision",
  storageBucket: "navidad-mision.firebasestorage.app",
  messagingSenderId: "322870126271",
  appId: "1:322870126271:web:ec8f743c8a843d4827080a"
};

const COL = {
  estado: "nv_estado",
  contenido: "nv_contenido",
  gente: "nv_gente",
  misiones: "nv_misiones",
  eventos: "nv_eventos",
  votos: "nv_votos",
  subasta: "nv_subasta"
};

/* ---------- adaptador de demostración ---------- */

function crearStoreDemo() {
  const P = "nv_demo:";
  const canal = "BroadcastChannel" in window ? new BroadcastChannel("nv_demo") : null;
  const oyentes = { estado: [], contenido: [], gente: [], misiones: [], eventos: [], votos: [], subasta: [], llegadas: [] };

  const leer = (k, porDefecto) => {
    try {
      const v = localStorage.getItem(P + k);
      return v ? JSON.parse(v) : porDefecto;
    } catch (e) { return porDefecto; }
  };
  /* Los eventos se guardan como mapa por id, igual que en Firestore. */
  const leerEventos = () => {
    const crudo = leer("eventos", {});
    if (Array.isArray(crudo)) {
      const mapa = {};
      crudo.filter(Boolean).forEach((e, i) => {
        const id = e.id || ("e" + i + "_" + Math.random().toString(36).slice(2, 6));
        mapa[id] = { ...e, id };
      });
      return mapa;
    }
    return crudo || {};
  };
  const valorInicial = (tipo) => ({
    estado: () => leer("estado", null),
    contenido: () => leer("contenido", null),
    gente: () => leer("gente", {}),
    misiones: () => leer("misiones", {}),
    eventos: () => leerEventos(),
    votos: () => leer("votos", {}),
    subasta: () => (leer("subasta", {}) || {}).principal || null,
    llegadas: () => (leer("subasta", {}) || {}).llegadas || null
  }[tipo])();
  const escribir = (k, v) => {
    localStorage.setItem(P + k, JSON.stringify(v));
    if (canal) canal.postMessage(k);
    emitir(k);
  };
  const emitir = (k) => {
    if (k === "subasta") {
      const todo = leer("subasta", {}) || {};
      oyentes.subasta.forEach(cb => cb(todo.principal || null));
      oyentes.llegadas.forEach(cb => cb(todo.llegadas || null));
      return;
    }
    const mapa = {
      estado: ["estado", leer("estado", null)],
      contenido: ["contenido", leer("contenido", null)],
      gente: ["gente", leer("gente", {})],
      misiones: ["misiones", leer("misiones", {})],
      eventos: ["eventos", leerEventos()],
      votos: ["votos", leer("votos", {})]
    }[k];
    if (mapa) oyentes[mapa[0]].forEach(cb => cb(mapa[1]));
  };
  if (canal) canal.onmessage = (e) => emitir(e.data);
  window.addEventListener("storage", (e) => {
    if (e.key && e.key.startsWith(P)) emitir(e.key.slice(P.length));
  });

  const suscribir = (tipo, cb) => {
    oyentes[tipo].push(cb);
    // Se lee al disparar el aviso, no antes: si hubo un cambio mientras
    // tanto, el primer valor no puede tapar el estado más reciente.
    setTimeout(() => cb(valorInicial(tipo)), 0);
    return () => { oyentes[tipo] = oyentes[tipo].filter(x => x !== cb); };
  };

  /* En demo se guarda con nombres cortos; la app usa COL.*. */
  const corto = (nombre) => String(nombre).replace(/^nv_/, "");

  const txDoc = async (coleccion, id, fn, crearSiFalta = false, reemplazar = false) => {
    coleccion = corto(coleccion);
    const todo = leer(coleccion, {});
    const existe = Object.prototype.hasOwnProperty.call(todo, id);
    if (!existe && !crearSiFalta) return null;
    const actual = existe ? todo[id] : {};
    const salida = fn({ ...actual });
    if (salida === null || salida === undefined) return null;
    todo[id] = reemplazar ? salida : { ...actual, ...salida };
    escribir(coleccion, todo);
    return todo[id];
  };

  const sumar = async (coleccion, id, campo, delta) => {
    return txDoc(coleccion, id, (d) => {
      const puntos = d.puntos || {};
      return { puntos: { ...puntos, [campo]: (puntos[campo] || 0) + delta } };
    });
  };

  const txEstado = (fn) => {
    const actual = leer("estado", {});
    const salida = fn({ ...actual });
    if (salida === null || salida === undefined) return null;
    escribir("estado", { ...actual, ...salida });
    return { ...actual, ...salida };
  };

  return {
    modo: "demo",
    probar: async () => true,
    estado: (cb) => suscribir("estado", cb),
    contenido: (cb) => suscribir("contenido", cb),
    gente: (cb) => suscribir("gente", cb),
    misiones: (cb) => suscribir("misiones", cb),
    eventos: (cb) => suscribir("eventos", cb),
    votos: (cb) => suscribir("votos", cb),
    subasta: (cb) => suscribir("subasta", cb),
    llegadas: (cb) => suscribir("llegadas", cb),

    async leerGente() { return { ...leer("gente", {}) }; },
    async leerVotos() { return { ...leer("votos", {}) }; },

    /* Marca la llegada sin leer antes: solo agrega el nombre si no estaba. */
    async marcarLlegada(nombre, inicio) {
      const todo = leer("subasta", {}) || {};
      const actual = todo.llegadas || {};
      const lista = Array.isArray(actual.lista) ? actual.lista.slice() : [];
      if (lista.some(x => x && x.n === nombre && x.i === inicio)) return;
      lista.push({ n: nombre, i: inicio });
      todo.llegadas = { ...actual, lista };
      escribir("subasta", todo);
    },

    async setEstado(patch) {
      const actual = leer("estado", {});
      escribir("estado", { ...actual, ...patch });
    },
    async txEstado(fn) { return txEstado(fn); },
    async txDoc(coleccion, id, fn, crearSiFalta = false, reemplazar = false) {
      return txDoc(coleccion, id, fn, crearSiFalta, reemplazar);
    },
    async setDoc(coleccion, id, datos) {
      coleccion = corto(coleccion);
      if (coleccion === "estado") return this.setEstado(datos);
      if (coleccion === "contenido") {
        escribir("contenido", { ...leer("contenido", {}), ...datos });
        return;
      }
      const todo = leer(coleccion, {});
      todo[id] = { ...(todo[id] || {}), ...datos };
      escribir(coleccion, todo);
    },
    async sumarPuntos(id, campo, delta) {
      return sumar("gente", id, campo, delta);
    },
    async borrarDoc(coleccion, id) {
      coleccion = corto(coleccion);
      if (coleccion === "eventos") {
        const eventos = leerEventos();
        delete eventos[id];
        escribir("eventos", eventos);
        return;
      }
      const todo = leer(coleccion, {});
      delete todo[id];
      escribir(coleccion, todo);
    },
    async addEvento(ev) {
      const eventos = leerEventos();
      const id = "e" + Date.now() + Math.random().toString(36).slice(2, 6);
      eventos[id] = { ...ev, id, at: (ev && ev.at) || Date.now() };
      const ids = Object.keys(eventos);
      if (ids.length > 400) {
        ids.sort((a, b) => (eventos[b].at || 0) - (eventos[a].at || 0));
        ids.slice(400).forEach(k => { delete eventos[k]; });
      }
      escribir("eventos", eventos);
    }
  };
}

/* ---------- adaptador de Firestore ---------- */

function crearStoreFire() {
  if (!window.firebase) throw new Error("Firebase no cargó");
  if (!firebase.apps.length) firebase.initializeApp(FBCFG);
  const db = firebase.firestore();
  const inc = firebase.firestore.FieldValue.increment;

  const leerCol = (nombre) => (cb) =>
    db.collection(nombre).onSnapshot(
      (snap) => {
        const datos = {};
        snap.forEach((d) => { datos[d.id] = { id: d.id, ...d.data() }; });
        cb(datos);
      },
      (e) => console.warn("Sin permiso para leer " + nombre, e.code)
    );

  const objDoc = (nombre, id) => (cb) =>
    db.collection(nombre).doc(id).onSnapshot(
      (d) => cb(d.exists ? { id: d.id, ...d.data() } : null),
      (e) => console.warn("Sin permiso para leer " + nombre + "/" + id, e.code)
    );

  const leerColUnaVez = (nombre) => db.collection(nombre).get().then((snap) => {
    const datos = {};
    snap.forEach((d) => { datos[d.id] = { id: d.id, ...d.data() }; });
    return datos;
  });

  return {
    modo: "firestore",
    async probar() {
      await db.collection(COL.estado).doc("principal").get();
      return true;
    },
    estado: objDoc(COL.estado, "principal"),
    contenido: objDoc(COL.contenido, "principal"),
    gente: leerCol(COL.gente),
    misiones: leerCol(COL.misiones),
    eventos: leerCol(COL.eventos),
    votos: leerCol(COL.votos),
    subasta: objDoc(COL.subasta, "principal"),
    llegadas: objDoc(COL.subasta, "llegadas"),

    leerGente: () => leerColUnaVez(COL.gente),
    leerVotos: () => leerColUnaVez(COL.votos),

    marcarLlegada(nombre, inicio) {
      return db.collection(COL.subasta).doc("llegadas").set(
        { lista: firebase.firestore.FieldValue.arrayUnion({ n: nombre, i: inicio }) },
        { merge: true }
      );
    },

    setEstado(patch) {
      return db.collection(COL.estado).doc("principal").set(patch, { merge: true });
    },
    txEstado(fn) {
      return this.txDoc(COL.estado, "principal", fn, true);
    },
    async txDoc(nombre, id, fn, crearSiFalta = false, reemplazar = false) {
      const ref = db.collection(nombre).doc(id);
      return db.runTransaction(async (t) => {
        const snap = await t.get(ref);
        const actual = snap.exists ? snap.data() : {};
        if (!snap.exists && !crearSiFalta) return null;
        const salida = fn({ ...actual });
        if (salida === null || salida === undefined) return null;
        if (reemplazar) t.set(ref, salida);
        else t.set(ref, salida, { merge: true });
        return { ...actual, ...salida };
      });
    },
    setDoc(nombre, id, datos) {
      return db.collection(nombre).doc(id).set(datos, { merge: true });
    },
    sumarPuntos(id, campo, delta) {
      return db.collection(COL.gente).doc(id).set(
        { puntos: { [campo]: inc(delta) } }, { merge: true }
      );
    },
    borrarDoc(nombre, id) {
      return db.collection(nombre).doc(id).delete();
    },
    addEvento(ev) {
      return db.collection(COL.eventos).add({ ...ev, at: Date.now() });
    }
  };
}

/* ---------- arranque ---------- */

async function abrirStore() {
  if (modoDemo()) return crearStoreDemo();

  let store;
  try {
    store = crearStoreFire();
  } catch (e) {
    return { error: "sin-firebase", detalle: e.message };
  }

  try {
    await Promise.race([
      store.probar(),
      new Promise((_, mal) => setTimeout(() => mal(new Error("tiempo de espera")), 8000))
    ]);
    return store;
  } catch (e) {
    return { error: "sin-permiso", detalle: "La base de datos no acepta la conexión." };
  }
}

/* Muestra el aviso de base cerrada en cualquier pantalla. */
function pintarErrorBase(pantalla, detalle) {
  const caja = document.getElementById("app") || document.body;
  caja.innerHTML = `
    <section class="panel-error">
      <h1>No hay conexión con la base</h1>
      <p>${esc(detalle || "La base de datos no acepta la conexión.")}</p>
      <p class="micro">El organizador debe abrir el permiso en Firebase. Mientras tanto puedes ver el diseño con
      <a href="?demo=1">el modo de prueba</a>.</p>
    </section>`;
  pantalla.ocultarCarga?.();
}

/* ---------- modo de prueba ---------- */

/* En modo de prueba, los enlaces internos de la barra conservan ?demo=1. */
function conservarDemo() {
  if (!modoDemo()) return;
  document.querySelectorAll(".topbar a.chip[href]").forEach(a => {
    const href = a.getAttribute("href");
    if (!href || /^(https?:|mailto:|#)/i.test(href)) return;
    if (/[?&]demo=1(?:&|$)/.test(href)) return;
    a.setAttribute("href", href + (href.includes("?") ? "&" : "?") + "demo=1");
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", conservarDemo);
} else {
  conservarDemo();
}

/* ---------- pantalla siempre encendida ---------- */

/* Mientras la página está visible, pide al navegador que no apague ni bloquee
   la pantalla. Algunos navegadores solo lo permiten después de un toque o
   teclazo, así que también se reintenta con cada gesto y al volver a la
   página. Si el sistema lo rechaza, se avisa una sola vez. */
let centinelaPantalla = null;
let pidiendoPantalla = false;
let avisadoPantalla = false;
let huboGestoPantalla = false;

function avisarPantalla() {
  if (avisadoPantalla) return;
  avisadoPantalla = true;
  aviso("No se pudo mantener la pantalla encendida. Desactiva el ahorro de batería o el modo de bajo consumo.", 6500);
}

function hayWakeLock() {
  return !!(navigator.wakeLock && typeof navigator.wakeLock.request === "function");
}

async function mantenerPantallaEncendida() {
  if (!hayWakeLock() || document.visibilityState !== "visible") return;
  if (centinelaPantalla || pidiendoPantalla) return;
  pidiendoPantalla = true;
  try {
    const centinela = await navigator.wakeLock.request("screen");
    centinelaPantalla = centinela;
    centinela.addEventListener("release", () => {
      if (centinelaPantalla === centinela) centinelaPantalla = null;
      if (document.visibilityState === "visible") setTimeout(mantenerPantallaEncendida, 500);
    });
  } catch (e) {
    if (huboGestoPantalla) avisarPantalla();
  } finally {
    pidiendoPantalla = false;
  }
}

function alGestoPantalla() {
  huboGestoPantalla = true;
  if (!hayWakeLock()) {
    if (avisadoPantalla) return;
    avisadoPantalla = true;
    aviso("Este navegador no permite mantener la pantalla encendida. Usa uno actualizado y abre la página con https.", 6500);
    return;
  }
  if (!centinelaPantalla) mantenerPantallaEncendida();
}

function iniciarPantallaEncendida() {
  if (hayWakeLock()) {
    mantenerPantallaEncendida();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") mantenerPantallaEncendida();
    });
  }
  ["pointerdown", "keydown"].forEach((evento) => {
    document.addEventListener(evento, alGestoPantalla, { capture: true, passive: true });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarPantallaEncendida);
} else {
  iniciarPantallaEncendida();
}
