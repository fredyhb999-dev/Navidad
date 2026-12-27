# Reglas de la subasta

Al terminar la partida, los puntos se convierten en SnowCoins y se juega la subasta de regalos. Las reglas de la partida están en [juego.md](juego.md) y las pantallas en [pantallas.md](pantallas.md).

## Valores

Están en `SUB` (`assets/subasta-datos.js`):

| Valor | Cantidad | Para qué |
|---|---|---|
| `version` | 3 | Versión del estado de la subasta; los documentos de otra versión se descartan. |
| `tasa` | 258 | SnowCoins por cada punto |
| `minimo` | 100 | Puja mínima en SnowCoins |
| `pausaCatafixiaMs` | 30000 | Pausa fija tras cambiar por una caja de catafixia (30 segundos) |
| `accionesMs` | 300000 | Tiempo de las acciones en vivo (5 minutos) |
| `esperaMs` | 120000 | Tiempo entre rondas antes de la siguiente puja (2 minutos) |
| `inicioMs` | 120000 | Tiempo desde que llegan todos a la puja hasta que empieza sola la primera (2 minutos) |

## Arranque

- `sbAsegurar()` (en `assets/subasta-comun.js`) crea la subasta sola cuando el estado queda en `fase: "final"` y hay invitados. Se llama desde el menú, el panel, los dos mandos, la consola de la subasta, `invertir.html` y, como respaldo, `puja.html` (no desde la tele).
- El menú, el panel, los mandos y la consola ya tienen cargados los invitados y los votos. `invertir.html` y `puja.html` solo leen los votos (y la lista de invitados `puja.html`) una vez y solo si al terminar la partida la subasta todavía no existe; si ya existe, no leen nada extra.
- Una subasta solo vale si su `version` es la actual y su `partida` coincide con la de la partida actual (`sbVigente`). Si no, se arma una subasta nueva.
- «Reiniciar subasta» (en la consola y en el mando) vuelve a repartir carteras, lotes, cajas y cartas desde cero, con los puntos que haya en ese momento. Si se reinicia en el lobby, los invitados vuelven a registrar su llegada en la nueva subasta.

## Llegadas y comienzo de la primera puja

- Las llegadas se guardan en un documento aparte de la subasta (`nv_subasta/llegadas`), con la lista de quién llegó, para qué subasta (`inicio`) y la hora fijada para el arranque. Así los celulares de los invitados no reciben los avisos de llegada de los demás.
- Cada invitado, al estar en `puja.html` en `lobby` y con su nombre elegido, escribe una sola vez su nombre ahí. No hay latidos ni caducidad: si cierra la puja después de llegar, sigue contando. Si se reinicia la subasta en el lobby, vuelve a registrarse en la nueva.
- Solo la tele, la consola y el mando leen ese documento. Los celulares de los invitados no lo leen; solo ven «La primera puja está por comenzar».
- «Comenzar la primera puja» (consola y mando) está desactivado hasta que llegaron todos los invitados de la subasta.
- Cuando llega el último, la tele, la consola o el mando fijan la hora de inicio en `inicioMs` (2 minutos). Al vencer, la primera puja se abre sola (ronda 1, primer lote de la cola), una sola vez.
- La tele muestra cuántos llegaron, quiénes faltan y la cuenta atrás de 2 minutos. La consola y el mando muestran cuántos llegaron y quiénes faltan, sin números de la cuenta atrás.
- «Empezar sin los que faltan» (emergencia en consola y mando, en `lobby`) abre la primera puja al momento aunque no hayan llegado todos.
- Si se reinicia la subasta en el lobby, las llegadas y la hora de la subasta anterior dejan de contar; se limpian al fijar la hora nueva.

## Carteras y puntos

- Al preparar la subasta se guarda el total de puntos de cada invitado y su cartera: `puntos × 258 SC`. También se guardan los títulos de la noche que ganó en las votaciones.
- La cartera queda fija. La pantalla de cambio de puntos (`invertir.html`) es solo visual: «Vender» no suma ni duplica SnowCoins. La cartera solo cambia al ganar una puja (se descuenta la puja).
- Los dos invitados con menos puntos (desempate por orden alfabético) reciben al azar una carta de poder inicial. Está disponible desde la ronda 1.
- Los jugadores de la subasta son los invitados anotados en la partida (`E.gente`).

## Lotes y cajas

- Al inicio hay `n` cajas de catafixia (`C1`, `C2`…) con `n` invitados.
- Los lotes de subasta (`L1`, `L2`, `L3`…) los fabrica la app solos (`sbNuevoLote`): siempre hay al menos un lote listo en la cola (`sbAsegurarCola`). No hay tope de rondas: la subasta sigue hasta que el organizador pulsa «Terminar subasta».
- La app solo lleva el número de cada lote y una frase de «podría ser». El contenido real lo administra el organizador por su cuenta.
- Cada lote y cada caja tienen dos frases al azar: `pista` (la que se ve mientras se puja) y `contenido` (la que se muestra al abrirse). Las frases se renuevan al poner el lote en juego y al convertirse en caja.

## Fases

`lobby` → `puja` → `revelada` → `abierta` → `cartas` → `acciones` → `espera` → `puja`…, y en cualquier momento se puede llegar a `final`. Si la puja queda desierta: `puja` → `cartas` directo.

| Fase | Qué pasa |
|---|---|
| `lobby` | Los invitados entran, ven su cartera y registran su llegada. Cuando llegan todos se fija la hora: la primera puja empieza sola 2 minutos después. «Comenzar la primera puja» se activa al estar todos y la adelanta. |
| `puja` | El lote actual está en juego y las pujas están abiertas. Se cierra sola cuando ya decidieron todos los habilitados, o con la emergencia «Cerrar puja». |
| `revelada` | El ganador ya pagó y tiene el lote cerrado. Solo él decide su catafixia en su celular. Emergencia: «Que se quede con su regalo». |
| `abierta` | El ganador ya decidió y el regalo se abre. Si cambió por una caja hay una pausa fija de 30 segundos antes de habilitar «Listo para continuar»; si se quedó con su lote, se habilita al momento. Emergencias: «Dar por listo» y «Saltar espera» (solo con la pausa activa). |
| `cartas` | Momento de las cartas: se ejecutan y muestran las automáticas y las vencidas; cada integrante con cartas de poder disponibles puede usar las que quiera y pulsa «Ya estoy listo». Emergencia: «Cerrar el momento de las cartas». |
| `acciones` | 5 minutos de acciones en vivo. La tele marca la cuenta atrás; al llegar a cero sigue sola. Emergencia: «Saltar espera». |
| `espera` | 2 minutos antes de la siguiente puja. La tele marca la cuenta atrás; al llegar a cero empieza sola la siguiente puja. Emergencia: «Saltar espera». |
| `final` | La subasta terminó; el reparto final queda en la consola y en el mando. |

## Pujas

- Hay rondas ilimitadas. Cualquiera puede pujar si tiene al menos 100 SC y no trae Pereza en la ronda; tener regalos no limita.
- Cada habilitado decide una sola vez por ronda desde su celular con tres acciones:
  - «Guardar puja»: guarda un borrador que puede cambiar; no cuenta como enviado.
  - «Enviar puja»: cierra su decisión; ya no se puede cambiar.
  - «No puja»: cierra su decisión sin pujar.
- Solo cuenta lo enviado. «x de y ya enviaron» cuenta pujas enviadas y «No puja» de los habilitados (≥ 100 SC y sin Pereza en la ronda).
- La ronda se cierra sola cuando ya decidieron todos los habilitados. Si alguien no envía, el organizador puede cerrarla con la emergencia «Cerrar puja».
- Si al abrir una ronda no hay habilitados, se cierra sola como desierta.
- Al cerrar se descartan las pujas que no cumplan las reglas (mínimo, cartera o jugador bloqueado por Pereza):
  - **Sin pujas válidas** (todos «No puja» o cierre de emergencia sin pujas): el lote queda desierto, vuelve al final de la cola para otra ronda, no se cobra a nadie y se pasa directo al momento de las cartas.
  - **Empate en el monto más alto**: gana quien haya enviado primero su puja (orden de llegada a la base, no la hora del celular).
  - **Un solo monto más alto**: ese jugador gana, paga su puja y recibe el lote cerrado.
- Al ganar se descuenta la puja de la cartera (nunca queda negativa).
- La puja es un número entero de SnowCoins, mínimo 100 y máximo lo que tenga en su cartera.

## Catafixia

- En cuanto gana un lote, el ganador elige en su celular entre «Cambia tu regalo» (lo cambia por una caja de catafixia sin dueño, elegida al azar por la app) o «Me quedo con mi regalo». No se elige caja por número.
- Si se lo queda, el lote se abre y se muestra su contenido; «Listo para continuar» se habilita al momento.
- Si cambia su regalo: la caja que le toca pasa a ser suya y se abre; el lote que ganó se convierte en una caja de catafixia sin dueño, con frases nuevas, disponible para los siguientes ganadores. Hay una pausa fija de 30 segundos antes de habilitar «Listo para continuar»; en la tele se ve el regalo abierto y la cuenta atrás.
- Siempre hay cajas de catafixia: si por alguna razón no quedara ninguna libre, la app crea una nueva para el cambio.
- El cambio no mueve SnowCoins. La decisión se toma una sola vez.
- Cuando el ganador pulsa «Listo para continuar», empieza el momento de las cartas. Si no está listo tras la pausa, sigue esperando a que pulse.
- Emergencias: «Que se quede con su regalo» en `revelada` (decide por él); «Dar por listo» en `abierta` (empieza el momento de las cartas aunque la pausa siga o no haya pulsado); «Saltar espera» en `abierta` con la pausa activa solo quita el tiempo restante y habilita «Listo para continuar» (no inicia las cartas por sí solo).

## Cartas

- Las cartas son secretas: solo las ve el organizador en la consola y el mando, y cada dueño en su celular. La tele no dice nada hasta que se ejecutan.
- Cada carta tiene un dueño, una `ronda` (desde cuál se puede usar) y un `limite` (la ronda en que vence). Criterio de vencida: `limite < ronda` actual. Las iniciales tienen ronda 1 y límite 1.
- Las que se crean durante una ronda (por cadena o enviadas por el organizador según la fase) son para la ronda siguiente, salvo las enviadas por el organizador antes de que llegue el momento de las cartas de la ronda en curso.
- Hay dos tipos: **poder** (el dueño elige objetivo y la usa) y **castigo** (no se puede usar: se cumple sola).

| Carta | Tipo | Qué hace |
|---|---|---|
| Gula | poder | Se come un regalo que ya tenga dueño (no propio): el regalo pasa a ser suyo. |
| Envidia | poder | Si ya tiene regalo, lo cambia por el de otro jugador; si no tiene, le quita uno a otro. |
| Avaricia | poder | Le quita a su víctima el regalo que elija de entre los que tienen dueño (no propios): el regalo pasa a ser suyo. |
| Ira | poder | Un regalo con dueño (no propio) vuelve a la subasta: queda sin dueño, abierto y al final de la cola. |
| Lujuria | poder | Obliga a dos jugadores con regalo a intercambiar uno de sus regalos. |
| Soberbia | castigo | Pierde el último regalo que ganó, que vuelve a la subasta al final de la cola. |
| Pereza | castigo | Devuelve el último regalo que ganó a la subasta y no puja la ronda siguiente. |

### Momento de las cartas

- Al llegar al momento de las cartas (`sbEntrarCartas`) se ejecutan solas, en orden cronológico (ronda, límite y orden de creación), las cartas automáticas (Soberbia y Pereza disponibles en la ronda) y las vencidas (sin usar y con `limite` < ronda actual). Si una no se puede aplicar, se marca usada «Sin efecto».
- La lista de eventos se muestra en la tele y en la consola, un renglón por carta con el nombre de la carta y una frase clara de lo que hizo (sin el número de caja); no se borra dentro de la ronda y se limpia al empezar la siguiente (en la tele también se muestra durante `acciones`). Ejemplos: «Gula: Ana se come el regalo de Beto.», «Avaricia: Ana le quita el regalo a Carla.», «Soberbia: Ana pierde su último regalo.».
- Cada vez que se ejecuta una carta (automática, manual o por emergencia), la tele muestra un aviso con esa frase (por ejemplo, «Se está aplicando Gula: Ana se come el regalo de Beto.»), toca un timbre y, si el navegador tiene voz en español disponible, la lee completa. Las frases se forman en una cola: no se interrumpe la voz; cuando termina una, empieza la siguiente. El audio requiere pulsar una vez «Activar sonido» en la tele.
- Después, cada integrante con cartas de poder disponibles en la ronda (sin usar, con `ronda` ≤ ronda actual) puede usar las que quiera desde su celular. El uso manual solo se permite en `cartas`; si el objetivo no vale, la carta no se consume.
- Solo los que tienen cartas de poder disponibles deben pulsar «Ya estoy listo», las usen o no. Quien no tiene cartas no pulsa nada.
- «Ya estoy listo» cuenta en cuanto se pulsa aunque queden cartas sin usar; no hay 15 s ni 30 s de gracia. Después de pulsarlo ya no se pueden usar cartas esa ronda.
- Las cartas que no se usen quedan pendientes y se ejecutan solas al inicio del momento de las cartas de la ronda siguiente como vencidas.
- El momento se cierra cuando todos los que tenían cartas disponibles pulsaron «Ya estoy listo». Si nadie tiene cartas disponibles al entrar, pasa directo a `acciones`.
- No hay tope de tiempo en `cartas`. La emergencia «Cerrar el momento de las cartas» da por listos a todos.

### Cartas que envía y ejecuta el organizador

- **Enviar carta** (consola y mando): se puede en cualquier fase menos `final`. La carta queda secreta y es para el siguiente momento de cartas que ocurra:
  - misma ronda si aún no llega (`lobby` → ronda 1; `puja`, `revelada` o `abierta` → ronda actual);
  - ronda siguiente si ya pasó (`acciones` o `espera` → ronda actual + 1).
  - Si `cartas` está abierto: los castigos enviados se ejecutan al enviarlos (con objetivo automático; «Sin efecto» si no se pueden aplicar) y las de poder quedan para la ronda siguiente.
- **Ejecutar carta** (emergencia, consola y mando): solo en `abierta` o `cartas`; permite cartas disponibles (sin usar y con `ronda` ≤ ronda actual). No consume cartas futuras. Si no se puede aplicar con el objetivo elegido (o con el automático), queda marcada usada «Sin efecto».
- **Cartas al azar (botón del organizador en `puja.html`):** en el celular del organizador (nombre Fredy) hay un botón que pregunta cuántas cartas de poder mandar, hasta el número de participantes. Reparte al azar una carta de poder (Gula, Envidia, Avaricia, Ira o Lujuria) a cada uno de varios participantes distintos, incluido el organizador; las cartas pueden repetirse y no tiene tope de cartas sin usar por persona. Nunca reparte castigos (Soberbia ni Pereza). En `lobby` quedan para la ronda 1; en `puja`, `revelada` o `abierta`, para la ronda actual; en `acciones` o `espera`, para la siguiente. Si el momento de las cartas está abierto, se dan para esa misma ronda: si el destinatario ya había pulsado «Ya estoy listo», se le quita y se le vuelve a pedir para que pueda usar la carta. Esta regla es solo para este botón; «Enviar carta» manual mantiene su comportamiento.
- **Cadena de cartas:** cada vez que se ejecuta una carta de poder se crea una carta nueva secreta para un jugador al azar que tenga menos de 2 cartas activas. Se reparten como máximo `n + 2` cartas por cadena, contando las 2 iniciales. La carta nueva es para la ronda siguiente y sale de:
  1. El primer título de pecado que haya ganado el jugador (Soberbia, Avaricia, Lujuria, Ira, Gula, Envidia o Pereza).
  2. Si no tiene título de pecado y está entre los dos de menos puntos, una carta de poder al azar.
  3. En cualquier otro caso, un castigo al azar (Soberbia o Pereza).
- Las cartas enviadas por el organizador no cuentan para el límite de la cadena.

## Cuentas regresivas y avance solo

- Los relojes se ven solo en la tele: 30 segundos de pausa de catafixia (`abierta`), 5 minutos de acciones en vivo (`acciones`) y 2 minutos entre rondas (`espera`).
- En el celular el ganador ve su botón «Listo para continuar» bloqueado sin reloj. Los celulares, la consola y el mando no muestran números de espera; en `espera` dicen «La siguiente puja está por comenzar».
- La primera puja empieza sola 2 minutos después de que llegue el último invitado a la puja (ver «Llegadas y comienzo de la primera puja»); «Comenzar la primera puja» la adelanta. Las siguientes empiezan solas al llegar a cero.
- Las fechas límite viven en el estado de la subasta (`pausaCatafixiaHasta`, `accionesHasta`, `esperaHasta`) o, para la primera puja, en el documento de llegadas (`hastaInicio` y `hasta`). Cualquier pantalla abierta llama a `sbAutoSiToca` y, si toca, `sbAuto` aplica la transición vencida una sola vez mediante una transacción. La tele, la consola y el mando llaman además a `sbRevisarInicio`, que fija la hora de inicio cuando están todos y abre la primera puja cuando vence.
- «Saltar espera» (emergencia): en `acciones` termina los 5 minutos y sigue (a `espera`, o a `final` si hay terminación pendiente); en `espera` empieza ya la siguiente puja (o reparte si hubiera terminación pendiente); en `abierta` con pausa activa solo quita la pausa.

## Terminar subasta y reparto final

- «Terminar subasta» está en la consola y en el mando, no aparece en `lobby` y pide confirmación.
- En una ronda (`puja`, `revelada`, `abierta`, `cartas` o `acciones`): la ronda actual se juega completa (incluido el momento de las cartas y los 5 minutos de acciones en vivo) y después se reparte sin la espera de 2 minutos. Mientras está pendiente se indica «Última ronda».
- En la espera de 2 minutos (`espera`): termina y reparte al momento.
- En `final`: las cajas de catafixia que quedaron sin dueño se reparten al azar entre los invitados y se abren. Los lotes de subasta que quedaron sin dueño se dejan como están.
- El reparto final se ve en la consola y en el mando de la subasta. La tele y los celulares de los invitados no muestran carteras ni el reparto final.

## Controles normales y de emergencia

En el proceso normal el organizador solo necesita «Comenzar la primera puja», «Enviar carta» (en cualquier momento menos en `final`) y «Terminar subasta». El resto son controles de emergencia, separados en la consola y en el mando:

| Emergencia | Cuándo aparece | Qué hace |
|---|---|---|
| Empezar sin los que faltan | `lobby` | Abre la primera puja al momento aunque no hayan llegado todos. |
| Cerrar puja | `puja` | Cierra las pujas con lo enviado. |
| Que se quede con su regalo | `revelada` | Decide por el ganador que se queda con su lote. |
| Dar por listo | `abierta` | Da por listo al ganador y empieza el momento de las cartas. |
| Saltar espera | `abierta` con pausa, `acciones`, `espera` | En `abierta` solo quita la pausa; en `acciones` y `espera` adelanta el avance. |
| Cerrar el momento de las cartas | `cartas` | Da por listos a todos y pasa a `acciones`. |
| Ejecutar carta | `abierta` o `cartas` | Ejecuta una carta disponible; si no se puede aplicar, «Sin efecto». |
| Reiniciar subasta | Consola (siempre); mando (fuera de `final`) | Vuelve a repartir todo desde cero. |

Además, en `puja.html` del celular del organizador (cuando el nombre elegido es Fredy) hay dos accesos flotantes al centro del lado derecho: el primero ejecuta la primera emergencia de la fase actual (la misma que encabeza el bloque de emergencia del mando) y el segundo abre el mando de la subasta, que tiene «← Volver al juego» para regresar a `puja.html`.

Para empezar de cero después de la subasta, ver «Terminar, reiniciar y nueva partida» en [juego.md](juego.md).
