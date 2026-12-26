/* ============================================================
   Verificación del proyecto · un solo comando: npm run verificar
   Revisa sintaxis, contenido y recursos locales. No modifica nada.
   ============================================================ */

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

const RAIZ = __dirname;
const ASSETS = path.join(RAIZ, "assets");

let total = 0;
const fallos = [];

function ok(texto) {
  total++;
  console.log("  ✓ " + texto);
}

function mal(texto, detalle) {
  total++;
  fallos.push(texto + (detalle ? ": " + detalle : ""));
  console.log("  ✗ " + texto);
  if (detalle) console.log("      " + detalle);
}

function esLocal(ref) {
  return !!ref && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref);
}

function existeArchivo(ruta) {
  try {
    return fs.statSync(ruta).isFile();
  } catch (e) {
    return false;
  }
}

/* ---------- 1. sintaxis de los scripts ---------- */

console.log("Sintaxis de los scripts");
const scripts = fs.readdirSync(ASSETS).filter(f => f.endsWith(".js")).sort();
if (!scripts.length) mal("No hay scripts en assets/");
for (const archivo of scripts) {
  try {
    execFileSync(process.execPath, ["--check", path.join(ASSETS, archivo)], { stdio: "pipe" });
    ok("assets/" + archivo);
  } catch (e) {
    const salida = String((e.stderr && e.stderr.toString()) || e.message || "")
      .trim().split(/\r?\n/).slice(0, 4).join(" | ");
    mal("assets/" + archivo, salida);
  }
}

/* ---------- 2. actividades.txt contra CONTENIDO ---------- */

console.log("");
console.log("Contenido (actividades.txt y assets/datos.js)");

const SECCIONES = {
  1: { clave: "locuras", tipo: "flat" },
  2: { clave: "respuestas", tipo: "flat" },
  3: { clave: "preguntas", tipo: "pair" },
  4: { clave: "retos", tipo: "flat" },
  5: { clave: "grupales", tipo: "flat" },
  6: { clave: "misiones", tipo: "pair" },
  7: { clave: "castigos", tipo: "flat" },
  8: { clave: "castigosLargos", tipo: "flat" },
  9: { clave: "abiertas", tipo: "flat" }
};

function leerSeccionesTexto() {
  let texto = fs.readFileSync(path.join(RAIZ, "actividades.txt"), "utf8");
  texto = texto.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const secciones = {};
  let actual = null;
  for (const linea of texto.split("\n")) {
    const m = linea.match(/^###\s+(\d+)\.\s+/);
    if (m) {
      actual = Number(m[1]);
      secciones[actual] = [];
      continue;
    }
    if (actual === null) continue;
    const t = linea.trim();
    if (!t || t.startsWith("###") || t.startsWith("---") || t.startsWith("===")) continue;
    if (!SECCIONES[actual]) continue;
    secciones[actual].push(t);
  }
  return secciones;
}

let contenido = null;
let secciones = null;
try {
  const ctx = vm.createContext({});
  const codigo = fs.readFileSync(path.join(ASSETS, "datos.js"), "utf8");
  vm.runInContext(codigo, ctx, { filename: "assets/datos.js", timeout: 3000 });
  contenido = vm.runInContext("CONTENIDO", ctx);
} catch (e) {
  mal("Cargar CONTENIDO de assets/datos.js", e.message);
}

if (contenido) {
  try {
    secciones = leerSeccionesTexto();
  } catch (e) {
    mal("Leer actividades.txt", e.message);
  }
}

if (contenido && secciones) {
  for (const [num, def] of Object.entries(SECCIONES)) {
    const enTexto = secciones[num];
    const lista = contenido[def.clave];
    if (!Array.isArray(enTexto)) {
      mal("actividades.txt no tiene la sección " + num + " (" + def.clave + ")");
      continue;
    }
    if (!Array.isArray(lista)) {
      mal("assets/datos.js no tiene la lista " + def.clave);
      continue;
    }

    const enDatos = lista.map(x => {
      if (def.tipo === "pair") {
        if (!Array.isArray(x) || x.length !== 2) return "(formato inválido: " + JSON.stringify(x) + ")";
        return x.join(" || ");
      }
      return String(x);
    });

    const iguales = enTexto.length === enDatos.length && enTexto.every((v, i) => v === enDatos[i]);
    if (iguales) {
      ok(def.clave + ": " + enDatos.length + " coinciden");
      continue;
    }

    let detalle = "actividades.txt: " + enTexto.length + " · datos.js: " + enDatos.length;
    const max = Math.max(enTexto.length, enDatos.length);
    for (let i = 0; i < max; i++) {
      if (enTexto[i] !== enDatos[i]) {
        detalle += " · primera diferencia en la línea " + (i + 1) +
          " | txt: " + JSON.stringify(enTexto[i] === undefined ? "(no está)" : enTexto[i]) +
          " | datos: " + JSON.stringify(enDatos[i] === undefined ? "(no está)" : enDatos[i]);
        break;
      }
    }
    mal(def.clave + " no coincide entre actividades.txt y assets/datos.js", detalle);
  }
}

/* ---------- 3. recursos locales citados ---------- */

console.log("");
console.log("Recursos locales");

function revisarFuente(nombreArchivo, baseDir, refs) {
  const faltan = [];
  for (const ref of refs) {
    let limpia = ref.split("#")[0].split("?")[0];
    try { limpia = decodeURIComponent(limpia); } catch (e) {}
    if (!limpia) continue;
    const destino = limpia.startsWith("/")
      ? path.join(RAIZ, limpia.slice(1))
      : path.join(baseDir, limpia);
    if (!existeArchivo(destino)) faltan.push(ref);
  }
  if (faltan.length) mal(nombreArchivo + ": faltan " + faltan.join(", "));
  else ok(nombreArchivo + ": " + refs.length + (refs.length === 1 ? " referencia" : " referencias"));
}

/* HTML de la raíz: atributos src y href */
const paginas = fs.readdirSync(RAIZ).filter(f => f.endsWith(".html")).sort();
for (const archivo of paginas) {
  const html = fs.readFileSync(path.join(RAIZ, archivo), "utf8");
  const refs = [];
  const re = /\b(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    if (esLocal(m[1])) refs.push(m[1]);
  }
  revisarFuente(archivo, RAIZ, refs);
}

/* CSS de assets: url(...) */
const hojas = fs.readdirSync(ASSETS).filter(f => f.endsWith(".css")).sort();
for (const archivo of hojas) {
  const css = fs.readFileSync(path.join(ASSETS, archivo), "utf8");
  const refs = [];
  const re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s"']+))\s*\)/gi;
  let m;
  while ((m = re.exec(css))) {
    const ref = m[1] || m[2] || m[3] || "";
    if (esLocal(ref)) refs.push(ref);
  }
  revisarFuente("assets/" + archivo, ASSETS, refs);
}

/* JS de assets: rutas que empiezan con assets/ */
for (const archivo of scripts) {
  const js = fs.readFileSync(path.join(ASSETS, archivo), "utf8");
  const refs = [];
  const re = /\bassets\/[A-Za-z0-9_./-]+/g;
  let m;
  while ((m = re.exec(js))) {
    const ref = m[0].replace(/[.,;:]+$/, "");
    if (!refs.includes(ref)) refs.push(ref);
  }
  if (refs.length) revisarFuente("assets/" + archivo, RAIZ, refs);
}

/* ---------- resultado ---------- */

console.log("");
if (fallos.length) {
  console.log("✗ " + fallos.length + (fallos.length === 1 ? " fallo" : " fallos") + " de " + total + " comprobaciones.");
  process.exit(1);
} else {
  console.log("✓ Todo bien: " + total + " comprobaciones.");
}
