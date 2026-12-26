# Conexión y datos

La app funciona en dos modos: **real** (Firebase) y **de prueba** (`?demo=1`). Los dos ofrecen las mismas operaciones a las pantallas a través de `abrirStore()` en `assets/nucleo.js`.

## Modo real (Firestore)

- La configuración está en `FBCFG`, dentro de `assets/nucleo.js` (proyecto `navidad-mision`).
- Si Firebase no carga o la base no acepta la conexión en 8 segundos, las pantallas muestran «No hay conexión con la base» y ofrecen abrir el modo de prueba. El acceso se controla con las reglas de Firestore del proyecto; este repositorio no incluye reglas.
- Colecciones (`COL` en `assets/nucleo.js`):

| Colección | Documento | Qué guarda |
|---|---|---|
| `nv_estado` | `principal` | Fase, ronda, guion, invitados, tiempos, avisos de ronda especial, QR de la tele, link de Alexa, historial `usados` y retos de ambientación de la ronda (`extras`). |
| `nv_contenido` | `principal` | Copia editable del contenido: `{ listas, version }`. |
| `nv_gente` | `g_<nombre normalizado>` | Ficha de cada invitado: nombre, puntos por tipo, hechos, intentos, misión activa, castigos, última señal y entrada tardía. |
| `nv_misiones` | `p<partida>_r<ronda>_<pareja>` | Reto o misión en pareja: integrantes, actividad, si es secreta (`secreta`), víctima (solo en las «Operación…») y estado (`activa`, `lograda`, `atrapada` o `caducada`). |
| `nv_eventos` | automático | Registro de puntos reclamados y castigos; el panel muestra los 60 más recientes de la partida. |
| `nv_votos` | `p<partida>_r<ronda>_g_<nombre>` | Papeleta de cada invitado en cada votación. |
| `nv_subasta` | `principal` | Estado completo de la subasta. |
| `nv_subasta` | `llegadas` | Llegadas a la puja: lista de quién llegó y para qué subasta (`inicio`), y la hora fijada para que empiece sola la primera (`hastaInicio`, `hasta`). |

- **Guardar con `setEstado` y `setDoc`** fusiona campos (`merge: true`): lo que no se envía se conserva. Para borrar un campo o un mapa en Firestore hay que enviarlo como `null`, porque un objeto vacío no quita las llaves viejas. Por eso `estadoLobby()` y `limpiarFichasGente()` usan `null`, y por eso la subasta reemplaza el documento completo.
- **`txDoc(coleccion, id, fn, crearSiFalta, reemplazar)`** hace todo en una transacción: lee el documento, llama a `fn(actual)` y guarda lo que devuelva. Si `fn` devuelve `null`, no guarda nada. Con `crearSiFalta` crea el documento si no existe; con `reemplazar` sustituye el documento entero en vez de fusionar.
- **Llegadas a la puja**: `llegadas(cb)` escucha `nv_subasta/llegadas`; `marcarLlegada(nombre, inicio)` escribe sin leer antes (con `arrayUnion`, sin duplicar) una entrada `{ n: nombre, i: inicio }` en `lista`. Para la hora de inicio se usa `txDoc` sobre ese mismo documento.
- **Lecturas únicas para armar la subasta**: `leerGente()` y `leerVotos()` leen la colección completa una sola vez (sin escucha permanente). Solo las usan `invertir.html` y `puja.html` como respaldo cuando al terminar la partida la subasta todavía no existe.
- Los puntos de cada invitado se guardan por tipo en `puntos`: `busqueda`, `reto`, `grupal`, `mision`, `atrapado`, `abierta` y `castigosRonda`. El total es la suma de todos.
- `txEstado(fn)` es un atajo de `txDoc` sobre `nv_estado/principal` que crea el documento si falta.

## Modo de prueba (`?demo=1`)

- `modoDemo()` (en `assets/datos.js`) devuelve verdadero cuando la dirección trae `demo=1`.
- Los datos viven en `localStorage` de ese navegador, con el prefijo `nv_demo:`. Las pantallas abiertas en el mismo navegador se avisan entre sí con `BroadcastChannel("nv_demo")` y con el evento `storage`.
- Claves: `nv_demo:estado`, `nv_demo:contenido`, `nv_demo:gente`, `nv_demo:misiones`, `nv_demo:votos`, `nv_demo:eventos` (mapa por id, igual que Firestore) y `nv_demo:subasta` (guardada como `{ principal: ..., llegadas: ... }`).
- El modo de prueba no se comparte entre dispositivos: cada navegador tiene sus propios datos. Sirve para revisar diseño y flujos, no para jugar una partida real.
- `conservarDemo()` agrega `?demo=1` a los enlaces internos de la barra superior. Además, cada pantalla arma sus propios enlaces y QR con `demo=1` cuando corresponde (ver [pantallas.md](pantallas.md)).

## Claves locales (ambos modos)

| Clave | Para qué |
|---|---|
| `nv_yo` | Nombre elegido en este teléfono (invitado, subasta o cambio de puntos). |
| `nv_aviso_ronda` | Último aviso de ronda especial que ya se mostró en este teléfono. |

No cambian según el modo. En modo de prueba conviven en el mismo navegador con las claves `nv_demo:*`.

## Arranque de la subasta

`sbAsegurar()` (en `assets/subasta-comun.js`) crea la subasta sola en cuanto el estado queda en `fase: "final"` y hay invitados; se llama desde el menú, el panel, los dos mandos y la consola de la subasta, y como respaldo desde `invertir.html` y `puja.html` (estas dos solo leen votos e invitados una vez si la subasta todavía no existe). Una subasta solo es válida si su `version` coincide con `SUB.version` y su `partida` coincide con la de la partida actual (`sbVigente`); si no, se reemplaza el documento entero con una subasta nueva.

Todas las pantallas abiertas (menú, dos mandos, consola, tele y celulares) disparan con `sbAutoSiToca` / `sbAuto` las transiciones vencidas de las esperas (`pausaCatafixiaHasta`, `accionesHasta`, `esperaHasta`), una sola vez mediante `txDoc`. Para la primera puja, la tele, la consola y el mando escuchan `nv_subasta/llegadas` y llaman cada medio segundo a `sbRevisarInicio`: cuando están todos fijan la hora de inicio y, al vencer, abren la primera puja. Los celulares de los invitados no escuchan ese documento: solo escriben su llegada una vez.
