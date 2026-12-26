# Contenido

El contenido son las listas de actividades que el juego sortea. Hay tres piezas:

1. **`actividades.txt`** (raíz): copia de referencia para leer y editar a mano. No la lee la app.
2. **`assets/datos.js` → `CONTENIDO`**: contenido de arranque; es lo que se usa si no existe copia editable en la base.
3. **Base (`nv_contenido/principal`)**: copia editable que guarda el panel. Se usa solo si existe, trae `listas` y su `version` es mayor o igual a `CONTENIDO_VERSION` (2). Al usarse se mezcla sobre `CONTENIDO` (`{ ...CONTENIDO, ...listas }`).

Los cambios que se hacen desde la pestaña «Contenido» del panel se guardan en la base; no reescriben `actividades.txt` ni `assets/datos.js`. `npm run verificar` comprueba que `actividades.txt` y `CONTENIDO` coincidan.

## Listas

| Sección en `actividades.txt` | Clave | Nombre en pantalla | Formato |
|---|---|---|---|
| 1. Locura del buscador | `locuras` | Locuras | Una línea |
| 2. Respuestas de locura | `respuestas` | Respuestas | Una línea |
| 3. Preguntas con frase | `preguntas` | Preguntas con frase | `pregunta \|\| frase` |
| 4. Retos personales | `retos` | Retos personales | Una línea |
| 5. Retos de grupo | `grupales` | Retos de grupo | Una línea |
| 6. Misiones en equipo | `misiones` | Misiones | `nombre \|\| descripción` |
| 7. Castigos rápidos | `castigos` | Castigos rápidos | Una línea |
| 8. Castigos largos | `castigosLargos` | Castigos largos (solo manuales) | Una línea |
| 9. Preguntas abiertas | `abiertas` | Preguntas abiertas | Una línea |
| 10. Notas de la familia | — | — | Se ignora |

- En `actividades.txt`, las líneas que empiezan con `###` son encabezados o comentarios; las de `---` o `===` son separadores; las líneas en blanco se ignoran.
- En `preguntas` y `misiones`, las dos partes van separadas por `||`. Si una línea no tiene las dos partes, el panel avisa antes de guardar y la descarta.
- En `misiones`, las que tienen nombre que empieza con «Operación» (por ejemplo «Operación Escondite») se juegan como **misiones secretas** con víctima; las demás son **retos en pareja** públicos, sin víctima. Para agregar una misión secreta nueva, nómbrala «Operación …».
- Al guardar desde el panel se ignoran las líneas vacías y se recortan los espacios al inicio y al final.
- El texto exacto de cada actividad (sin contar espacios al inicio y al final) es su identidad para el historial: si se cambia una palabra, cuenta como actividad nueva.

## Cuánto contenido se necesita

`NECESITA` (en `assets/datos.js`) calcula el mínimo para `n` invitados:

| Lista | Mínimo |
|---|---|
| `locuras`, `respuestas`, `retos` | `n` |
| `preguntas` | `max(5, ceil(0.6 × n))` |
| `abiertas`, `grupales`, `misiones`, `castigos` | `ceil(n / 2)` |
| `castigosLargos` | Sin mínimo |

- `contenidoCompleto()` exige que ninguna lista de `NECESITA` esté vacía para poder empezar la partida.
- Si hay listas por debajo del mínimo para la cantidad de invitados, el panel lo señala y pide confirmación antes de empezar; no lo impide.

## Propuestas de la familia e historial de usadas

- Las propuestas de la familia van primero en cada lista de `CONTENIDO`. `FAMILIA_CONTEO` (en `assets/juego.js`) guarda cuántas de las primeras actividades de cada lista base cuentan como de la familia: locuras 3, respuestas 0, preguntas 6, abiertas 19, retos 12, grupales 10, misiones 11, castigos 13 y castigosLargos 2. En castigos y castigos largos, lo familiar se reconoce en las dos listas juntas.
- El juego recuerda lo ya usado en `estado.usados`, por lista y con la clave de cada texto (`claveItem`). El historial se conserva entre partidas hasta que se borra desde la pestaña «Contenido» del panel («Borrar historial de usadas»); borrarlo no cambia las rondas ya armadas de la partida en curso.
- Orden de selección: primero lo de la familia que no ha salido, luego lo actual que no ha salido y al final lo ya usado, del más antiguo al más reciente. Lo usado se repite en ese orden, sin sortear; entre lo no usado, unas listas eligen al azar (respuestas, retos, castigos y misiones) y otras respetan el orden de la lista (locuras, preguntas, grupales y preguntas abiertas).
- Al armar el guion, el historial efectivo incluye lo que el propio guion ya reservó (`usadosConGuion`) y cada ronda lleva su `marca`; al entrar en la ronda, la marca se aplica a `usados`. Así no se repite una actividad dentro de la misma partida mientras haya alternativas.
- En las preguntas abiertas, al terminar todos con una pregunta y si aún hay tiempo, se elige otra distinta de la anterior si hay alternativas.
- En los castigos manuales (panel y mando) se mezclan las dos listas en este orden: rápidos de familia, largos de familia, rápidos actuales y largos actuales. El sorteo sigue el historial de `castigos`.

## Votaciones

- `BANCO_VOTOS` (en `assets/datos.js`) tiene los títulos de las tres votaciones: `pecados` (7 fijos), `cualidades` (20) y `apodos` (20). `NOMBRES_VOTO` da el nombre visible de cada una.
- En `pecados` se juegan los 7 títulos. En `cualidades` y `apodos` se sortean tantos títulos como invitados haya (`min(n, banco)`).
- Si el panel usa «Repetir selección», las categorías de `cualidades` o `apodos` se vuelven a sortear; las de `pecados` son siempre las mismas.
