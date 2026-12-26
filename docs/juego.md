# Reglas de la partida

Esta página describe cómo funcionan las rondas y los puntos. El contenido que sale en cada ronda se explica en [contenido.md](contenido.md) y las pantallas en [pantallas.md](pantallas.md).

## Invitados

- Se juega con un mínimo de 4 invitados y un máximo de 20 (`MIN_GENTE` y `MAX_GENTE` en `assets/datos.js`).
- Cada nombre tiene hasta 18 letras; no se admiten dos nombres que suenen igual (se comparan sin tildes, mayúsculas ni espacios repetidos).
- Cada invitado elige su nombre una vez en su teléfono y el teléfono lo recuerda. Puede cambiarlo desde su carta.
- Con la partida terminada la lista queda cerrada (no se agregan ni quitan invitados) para no alterar la subasta.

## Fases

`lobby` (preparación) → `jugando` ↔ `pausa` → `final`. La pausa congela el reloj de la ronda; al reanudar sigue con el tiempo que le quedaba.

## Guion

- Se arma al empezar con los invitados de ese momento y una semilla nueva.
- Tiene `2n + 5` rondas para `n` invitados:
  - `2n` rondas base que alternan búsqueda (números impares) y reto (pares).
  - Las búsquedas alternan locura (la primera, la tercera…) y pregunta con frase (la segunda, la cuarta…). Cada invitado busca una vez y nunca se busca a sí mismo; el amigo secreto es un reparto sin coincidencias.
  - Los retos alternan personales (cada invitado recibe uno distinto) y de grupo (el mismo para todos).
  - 3 votaciones insertadas entre las rondas base, separadas entre sí y de los extremos: una de cada tema (`pecados`, `cualidades`, `apodos`), en orden sorteado.
  - Una ronda de preguntas abiertas fija justo después de la segunda votación.
  - Una ronda de castigos fija justo después de la tercera votación.
- Las rondas llevan número corrido; el panel muestra el guion completo solo al organizador.

## Puntos

| Acción | Puntos | Quién los recibe |
|---|---|---|
| Encontrar al amigo secreto | +1 | Quien busca (solo si confirma «Lo encontré» dentro de la ronda) |
| Reto en pareja cumplido | +1 | Cada uno de la pareja (en el registro, +2) |
| Misión secreta cumplida | +1 | Cada uno de la pareja (en el registro, +2) |
| Misión secreta descubierta o no marcada a tiempo | +1 | La víctima |
| Retos de ambientación | 0 | Nadie (son solo para ambientar) |
| Reto personal cumplido | +1 | Quien lo marca |
| Reto de grupo cumplido | +1 | Quien lo marca |
| Cerrar la ronda de preguntas abiertas | +3 | Todos los invitados de la partida |
| Cerrar la ronda de castigos | +3 | Todos los invitados de la partida |
| Castigo del organizador | 0 | No resta ni suma |

- Cada punto se anota una sola vez por persona y ronda; los candados están en la ficha del invitado (`hechos` e `intentos`) y en las misiones y votos.
- Los puntos se guardan por tipo en la ficha (`busqueda`, `reto`, `grupal`, `mision`, `atrapado`, `abierta`, `castigosRonda`); el total es la suma de todos.
- Los castigos manuales solo se muestran en la carta del invitado y en el registro; no cambian los puntos.
- Al cerrar una ronda especial, el premio de +3 se reconcilia desde el estado (`premiarRondaEspecial`), con candado por persona y ronda; por eso no se duplica aunque varias pantallas lo vean a la vez.
- El registro de la partida anota cada punto reclamado con quién, qué, ronda, puntos y hora.

## Búsqueda

- Quien busca no ve el nombre de su amigo secreto: ve lo que debe hacer o preguntar y la seña o frase que debe soltar su amigo. Lo descubre al ver quién hace la seña o suelta la frase.
- En las rondas de locura, el resto de invitados ve la locura y la respuesta que le toca hacer. Las respuestas se reparten sin repetir mientras alcancen; el amigo secreto recibe una distinta a la de los demás.
- En las rondas de pregunta solo participan quien busca y su amigo secreto; el resto ve un mensaje de espera.
- Para marcar «Lo encontré» hay que elegir el nombre y confirmar. Si el nombre no es el amigo secreto, gasta un intento; hay 2 intentos por ronda y el nombre real no se revela. Si se agotan, el selector queda deshabilitado hasta la siguiente ronda.
- Al acertar dentro del tiempo de la ronda: +1 punto, se anota el hallazgo y se sortea la actividad en pareja. Si el tiempo termina sin confirmar «Lo encontré», no se gana el punto y no se genera nada.

## Retos y misiones en pareja

- La pareja es quien buscó y su amigo secreto. La actividad se sortea con el historial de `misiones` (ver [contenido.md](contenido.md)).
- Hay dos tipos según el nombre de la actividad:
  - **Retos en pareja** (las que no empiezan con «Operación…», las 11 propuestas de la familia): son retos públicos, sin víctima y sin secreto. El que buscó pulsa «Cumplido» y cada uno gana +1 punto. Si la ronda termina sin pulsarlo, no cuenta para nadie.
  - **Misiones secretas** (las que empiezan con «Operación…», las 7 actuales): llevan una víctima elegida al azar entre los demás invitados (si no hay nadie más, queda sin víctima). La misión es secreta: la víctima no debe darse cuenta de que es una misión.
- En las misiones secretas, quien buscó puede cerrarla como «Cumplida» (+1 para cada uno) o «Nos atraparon» (+1 para la víctima si la tiene). También puede cambiarla por otra misión secreta y otra víctima; el cambio no cierra la misión ni da puntos.
- Si la víctima descubre la misión, gana el punto ella y la pareja no gana nada. Si la ronda termina y no se pulsó nada, la misión se cierra como atrapada y la víctima gana el punto igual que si los hubiera descubierto.
- Todas las actividades en pareja duran solo lo que queda de la ronda en curso: nunca pasan a la siguiente. Al terminar la ronda o la partida se cierran solas.
- El panel y el mando del juego pueden cerrar la misma misión con «Cumplida» o «Atrapada» (en los retos, solo «Cumplido»); solo la primera vez surte efecto.
- La carta de quien no es el buscador muestra la actividad y avisa que su compañero marca el resultado.

### Retos de ambientación

- En el momento en que el que busca confirma «Lo encontré», además de la actividad de la pareja se reparten retos públicos entre los demás invitados:
  - Se forman parejas al azar y cada pareja recibe un reto distinto de las propuestas públicas (las que no empiezan con «Operación…»). Si sobra una persona, le toca el mismo reto que a una de las parejas y se suma a ella.
  - Son solo para ambientar: no tienen víctima, no dan puntos y no se marcan desde el celular. El celular muestra el reto, con quién va y quién se suma si hay alguien solo.
  - Duran solo lo que queda de esa ronda; al terminar la ronda desaparecen y nunca pasan a la siguiente.
- Los retos de ambientación también gastan el historial de `misiones` para no repetirse dentro de la misma oleada. Si se acaban los retos públicos disponibles, se empiezan a repetir.

## Votaciones

- Cada votación tiene un tema y varias categorías (una persona por categoría). Se puede votar por uno mismo. Los títulos posibles están en [contenido.md](contenido.md).
- Votan todos los invitados anotados, menos quien entró tarde en esa misma ronda; quien ya estaba vota aunque no haya abierto su carta.
- El voto es secreto: nadie ve la papeleta de otro. Cada quien elige en su teléfono, revisa y envía una sola vez; después ya no se puede cambiar.
- La votación se cierra sola cuando ha votado el último que se esperaba; si falta alguien, el organizador puede cerrarla a mano.
- «Repetir selección» (solo antes de revelar) borra las papeletas de esa ronda y vuelve a sortear las categorías; en `pecados`, que son fijas, quedan iguales.
- Al cerrarse la votación empieza la revelación: 4 segundos de espera y luego una categoría cada 6 segundos (los primeros 1.8 segundos de cada una muestran «…»). Los empates comparten título. La tele y los teléfonos muestran la misma revelación.
- Los títulos ganados se acumulan en la carta final, en la tabla final y en la subasta.
- Mientras no empieza la revelación, el reloj no cierra la votación: espera al último voto o al organizador. Una vez revelada, el reloj se ajusta para alcanzar a terminar y después la ronda avanza.

## Rondas especiales fijas

Las dos rondas especiales son fijas en el guion y no se pueden saltar desde el panel ni desde el mando: `avanzarRonda` las ignora y solo se cierran cuando la persona en turno pulsa su botón después de que se agotó el tiempo. Mientras tanto, el reloj puede llegar a cero y la ronda espera.

### Preguntas abiertas (después de la 2.ª votación)

- Se elige una pregunta abierta (con el historial de `abiertas`) y un orden aleatorio de turnos.
- Todos contestan en voz alta. La persona en turno pulsa «Ya contesté» en su celular y pasa la siguiente.
- Mientras no se agote el tiempo, al contestar la última persona se cambia la pregunta (sin repetir la anterior si hay más) y se reordena el turno.
- Cuando se agota el tiempo, la ronda espera a que la persona en turno pulse «Ya contesté»; al hacerlo se cierra.
- Al cerrar, todos reciben +3 puntos («Recibiste +3 puntos por honestidad y falta de decoro.») y avanza la siguiente ronda.

### Ronda de castigos (después de la 3.ª votación)

- A cada paso se elige un castigo rápido al azar (con el historial de `castigos`) y una persona, sin repetir persona hasta que pasen todas; al completar el ciclo empieza otro.
- Solo la persona asignada puede pulsar «Ya lo hice» en su celular. Su botón se desbloquea 1 minuto después de asignado el castigo (`BLOQUEO_CASTIGO_RONDA = 60000`).
- Mientras no se agote el tiempo, al pulsar «Ya lo hice» se asigna el siguiente castigo y la siguiente persona.
- Cuando se agota el tiempo, la ronda espera a que la persona en turno pulse «Ya lo hice» (después de su minuto de bloqueo); al hacerlo se cierra.
- Al cerrar, todos reciben +3 puntos («Recibiste +3 puntos por tu buen y ridículo desempeño.») y avanza la siguiente ronda.

Al cerrarse cualquiera de las dos, el aviso queda en el estado (`avisoRonda`) y se muestra en las cartas de esa ronda y de la siguiente; cada teléfono lo avisa una sola vez.

## Reloj y avance

- Cada ronda dura los minutos elegidos (5, 8, 10, 12, 15 o 20; 10 por defecto). El panel permite cambiar la duración para las siguientes rondas y sumar +2 o +5 minutos; el mando suma +1 o +2 minutos.
- Las rondas normales (búsqueda, retos y votación ya revelada) avanzan solas al agotarse el tiempo: cualquiera de las pantallas abiertas lo intenta cada pocos segundos, pero el cambio se hace una sola vez.
- El organizador puede avanzar antes de tiempo (panel o mando) salvo en rondas especiales; también pausar o reanudar. El panel permite además retroceder una ronda («← Ronda anterior»), lo que reinicia el reloj y limpia los datos de la ronda especial en curso (preguntas abiertas o castigos).
- Al entrar a una ronda nueva suena la campana una sola vez si hay un link de Alexa guardado. La campana la reclama la primera pantalla que cambia de ronda; el panel también puede tocarla a mano.
- El link de Alexa debe empezar con `http://` o `https://`; se guarda en `estado.alexa`.

## Entrada tardía

- Si alguien se anota o elige su nombre con la partida ya empezada y no estaba en el guion, entra como tardío (`tarde`): espera la ronda actual y se acomoda al momento con `acomodarEntradaTardia`.
- Se le asignan los retos personales de las rondas que faltan y se le agrega una búsqueda al final del guion (modo locura, con un amigo secreto al azar que no sea él); el total de rondas sube en una. No se duplica si se reintenta.
- Si la ronda de preguntas abiertas está corriendo y aún hay tiempo, entra a la fila de turnos.
- No vota en la votación que ya estaba corriendo cuando entró; en las siguientes sí.
- Si la ronda que está corriendo es de retos personales, le toca esperar a la siguiente; en los retos personales que faltan ya tiene el suyo.
- El panel lo marca como «tarde» y reintenta acomodarlo si el primer intento falló (`avisoTarde`).

## Terminar, reiniciar y nueva partida

- **Terminar** (panel o mando): pasa a `final`, muestra la tabla final en la tele, el panel y los teléfonos, y la subasta se arma sola con los puntos.
- **Volver a jugar (conserva puntos)**: arma un guion nuevo con las mismas personas y empieza en la ronda 1 sin borrar puntos; limpia votos, misiones, registro, subasta y las marcas de ronda de las fichas (hechos, intentos, castigos, misión activa, última señal). Está disponible en el panel (en marcha y al final) y en el mando.
- **Volver al inicio sin borrar** (solo panel, al final): limpia votos, misiones, registro, subasta y fichas de quien ya no está en la lista, y vuelve a `lobby` conservando puntos e invitados.
- **Nueva partida (borra puntos)**: vuelve a `lobby` con los mismos invitados y todo en cero: borra puntos, hechos, intentos, castigos, misión activa, votos, misiones, registro y subasta. Conserva la lista de invitados y el historial de actividades usadas. Está disponible al final en el panel, el mando, el mando de la subasta y el menú (cuando el juego y la subasta ya terminaron). Después hay que pulsar «Empezar la partida» en el panel.
