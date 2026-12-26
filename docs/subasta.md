# Reglas de la subasta

Al terminar la partida, los puntos se convierten en SnowCoins y se juega la subasta de regalos. Las reglas de la partida están en [juego.md](juego.md) y las pantallas en [pantallas.md](pantallas.md).

## Valores

Están en `SUB` (`assets/subasta-datos.js`):

| Valor | Cantidad | Para qué |
|---|---|---|
| `tasa` | 258 | SnowCoins por cada punto |
| `minimo` | 100 | Puja mínima en SnowCoins |
| `robo` | 516 | Lo que quita la carta Avaricia |

## Arranque

- `sbAsegurar()` (en `assets/subasta-comun.js`) crea la subasta sola cuando el estado queda en `fase: "final"` y hay invitados. Se llama desde el menú, el panel, los dos mandos y la consola de la subasta.
- Una subasta solo vale si su `partida` coincide con la de la partida actual (`sbVigente`). Si se juega otra partida, se arma una subasta nueva.
- Si se cambian las rondas de subasta antes de la primera puja, se vuelve a repartir todo. Si la subasta ya empezó, el cambio se aplica al reiniciarla.
- «Reiniciar subasta» (en la consola) vuelve a repartir carteras, lotes, cajas y cartas desde cero, con los puntos que haya en ese momento.

## Carteras y puntos

- Al preparar la subasta se guarda el total de puntos de cada invitado y su cartera: `puntos × 258 SC`. También se guardan los títulos de la noche que ganó en las votaciones.
- La cartera queda fija. La pantalla de cambio de puntos (`invertir.html`) es solo visual: «Vender» no suma ni duplica SnowCoins. La cartera solo cambia al ganar una puja (se descuenta la puja) o con la carta Avaricia.
- Los dos invitados con menos puntos (desempate por orden alfabético) reciben al azar una carta de poder inicial. Está disponible desde la ronda 1.
- Los jugadores de la subasta son los invitados anotados en la partida (`E.gente`).

## Lotes y cajas

- Con `n` invitados y `r` rondas de subasta (1, 2 o 3; se elige en el panel y por defecto es 1) se reparten `n × r` lotes de subasta (`L1`, `L2`…) más `n` cajas de catafixia (`C1`, `C2`…). En total, `n × (r + 1)` regalos.
- La app solo lleva el número de cada lote y una frase de «podría ser». El contenido real lo administra el organizador por su cuenta.
- Cada lote y cada caja tienen dos frases al azar: `pista` (la que se ve mientras se puja) y `contenido` (la que se muestra al abrirse). Las frases se renuevan al poner el lote en juego y al convertirse en caja.

## Fases

`lobby` → `puja` ⇄ `empate` → `revelada` → `abierta` → `cartas` → (`puja` de nuevo o `final`).

| Fase | Qué pasa |
|---|---|
| `lobby` | Los invitados entran y ven su cartera. Todavía no se puja. |
| `puja` | El lote actual está en juego y las pujas están abiertas. El organizador las cierra. |
| `empate` | Varias pujas empataron en el monto más alto. Se resuelve con un reto: el organizador elige al ganador y paga su puja. |
| `revelada` | El ganador ya pagó y tiene el lote cerrado. Solo él decide su catafixia en su celular. El organizador puede cerrarla por él con «Que se quede con su regalo». |
| `abierta` | El ganador ya decidió y el regalo se abre: todos ven qué le tocó. |
| `cartas` | Momento de las cartas: se muestran los efectos de la ronda y se pueden usar cartas de poder. El organizador pasa a la siguiente ronda o termina la subasta. |
| `final` | La subasta terminó y el reparto queda a la vista. |

## Pujas

- Cada jugador puede pujar una vez y cambiar su puja mientras las pujas sigan abiertas. La puja es un número entero de SnowCoins, mínimo 100 y máximo lo que tenga en su cartera.
- No puede pujar quien tenga `Pereza` en la ronda en curso (`sinPuja`).
- Si un jugador ya tiene tantos regalos como rondas de subasta (`tope`) y a otro le falta al menos uno, no puede pujar hasta que todos tengan regalo. Así nadie se queda sin oportunidad.
- Al cerrar las pujas se descartan las que no cumplan las reglas (mínimo, cartera o jugador bloqueado):
  - **Sin pujas válidas**: el lote es para el jugador sin regalo que tenga menos cartera (desempate alfabético; si todos tienen regalo, el de menos cartera de todos) y paga `min(258, su cartera)`.
  - **Empate en el monto más alto**: pasa a `empate` y se resuelve con un reto. El ganador paga el monto de su puja.
  - **Un solo monto más alto**: ese jugador gana, paga su puja y recibe el lote cerrado.
- Al ganar se descuenta la puja de la cartera (nunca queda negativa).

## Catafixia

- En cuanto gana un lote, el ganador elige en su celular entre quedárselo o cambiarlo por una caja de catafixia sin dueño.
- Si se lo queda, el lote se abre y se muestra su contenido.
- Si cambia por una caja: la caja pasa a ser suya y se abre; el lote que ganó se convierte en una caja de catafixia sin dueño, con frases nuevas, disponible para los siguientes ganadores.
- El cambio no mueve SnowCoins. La decisión se toma una sola vez; la consola y el mando de la subasta pueden cerrarla por el ganador con «Que se quede con su regalo» si no elige a tiempo.

## Cartas

- Las cartas son secretas: solo las ve el organizador en la consola y cada dueño en su celular. La tele no dice nada hasta que se ejecutan.
- Cada carta tiene un dueño, una `ronda` (desde cuál se puede usar) y un `limite` (la ronda en que vence). Las iniciales son de la ronda 1. Las que se crean durante una ronda (por cadena, por Avaricia o enviadas por el organizador) son para la ronda siguiente.
- Hay dos tipos: **poder** (el dueño elige objetivo y la usa) y **castigo** (no se puede usar: se cumple sola).

| Carta | Tipo | Qué hace |
|---|---|---|
| Gula | poder | Se come un regalo que ya tenga dueño: el regalo pasa a ser suyo. |
| Envidia | poder | Si ya tiene regalo, lo cambia por el de otro jugador; si no tiene, le quita uno a otro. |
| Avaricia | poder | Le quita hasta 516 SC a otro jugador (lo que tenga, si es menos) y la víctima recibe un Vale de regalo para la ronda siguiente. |
| Ira | poder | Un regalo con dueño vuelve a la subasta: queda sin dueño, abierto y al final de la cola. |
| Lujuria | poder | Obliga a dos jugadores con regalo a intercambiar uno de sus regalos. |
| Vale de regalo | poder | Toma un regalo de la cola de la subasta y se lo queda abierto. No se envía desde el panel: se obtiene con Avaricia. |
| Soberbia | castigo | Pierde el último regalo que ganó, que vuelve a la subasta al final de la cola. |
| Pereza | castigo | Devuelve el último regalo que ganó a la subasta y no puja la ronda siguiente. |

- **Uso manual:** una carta de poder se puede usar en las fases `abierta` o `cartas`, siempre que la ronda en curso sea igual o mayor que la `ronda` de la carta. El organizador también puede ejecutar cualquier carta desde la consola o el mando de la subasta, con objetivo elegido o automático.
- **Cartas que se cumplen solas:** al pasar al momento de las cartas (`sbPasar`) se disparan con objetivo automático las cartas vencidas de rondas anteriores. Después, si en la ronda no hubo ningún uso manual ni cartas vencidas, se disparan también las cartas de la propia ronda que nadie usó. Las de tipo castigo (Soberbia y Pereza) se aplican así sobre su dueño.
- **Cadena de cartas:** cada vez que se ejecuta una carta de poder (menos el Vale) se crea una carta nueva secreta para un jugador al azar que tenga menos de 2 cartas activas. Se reparten como máximo `n + 2` cartas por cadena, contando las 2 iniciales. La carta nueva sale de:
  1. El primer título de pecado que haya ganado el jugador (Soberbia, Avaricia, Lujuria, Ira, Gula, Envidia o Pereza).
  2. Si no tiene título de pecado y está entre los dos de menos puntos, una carta de poder al azar.
  3. En cualquier otro caso, un castigo al azar (Soberbia o Pereza).
- El organizador también puede enviar una carta nueva a cualquier jugador desde la consola o el mando; esas cartas no cuentan para el límite de la cadena.

## Reparto final

- «Terminar y repartir sobrantes» pide confirmación y pasa la subasta a `final`.
- Las cajas de catafixia que quedaron sin dueño se reparten al azar entre los invitados (siempre hay una caja sin dueño por invitado, así que toca una a cada uno) y se abren para que todos vean su contenido.
- Los lotes de subasta que quedaron sin dueño se dejan como están.
- El reparto final se ve en la consola, en la tele de la subasta y en el mando de la subasta.

Para empezar de cero después de la subasta, ver «Terminar, reiniciar y nueva partida» en [juego.md](juego.md).
