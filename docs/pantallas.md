# Pantallas y flujos

Son páginas estáticas que comparten la misma base (o el mismo navegador en modo de prueba). Las reglas están en [juego.md](juego.md) y [subasta.md](subasta.md); la conexión, en [conexion.md](conexion.md).

| Archivo | Para quién | Qué hace |
|---|---|---|
| `menu.html` | Organizador (computadora) | Punto de partida: estado de la noche, a dónde ir y accesos con QR. |
| `admin.html` | Organizador (computadora) | Panel completo: invitados, contenido, juego, registro, QR y guion. |
| `mando.html` | Organizador (celular) | Botones grandes para llevar la partida en marcha. |
| `tele.html` | Sala (TV por HDMI) | Pantalla pública de la partida; nunca muestra secretos. |
| `index.html` | Cada invitado (celular) | Portada, elección de nombre y carta personal de cada ronda. |
| `invertir.html` | Cada invitado (celular) | Cambio visual de puntos a SnowCoins antes de pujar. |
| `puja.html` | Cada invitado (celular) | Pujas, catafixia y cartas de la subasta. |
| `subasta.html` | Organizador (computadora) | Consola de la subasta; con `?tv=1` es la tele de la subasta. |
| `mando-subasta.html` | Organizador (celular) | Botones grandes para llevar la subasta. |

## Comportamiento común

- Las cartas de `index.html` y `puja.html` miden al menos 900 px de alto y crecen con su contenido: toda la página se desplaza de forma normal, sin desplazamiento interno dentro de la carta.
- Mientras la página está abierta y visible, `assets/nucleo.js` pide al navegador que no apague ni bloquee la pantalla (Screen Wake Lock). Si el navegador lo exige, lo vuelve a pedir con el primer toque o teclazo y al regresar a la página. Si no está disponible o el sistema lo rechaza (por ejemplo, por el ahorro de batería o el modo de bajo consumo), muestra un aviso una sola vez. Requiere una conexión segura (https o `localhost`).

## menu.html

- Arriba muestra tres píldoras: **Juego** (sin empezar, ronda actual de total, en pausa o terminado), **Subasta** (sin preparar, preparando, preparada, pujando, empate, ganador, regalo abierto, cartas o terminada) e **Invitados** (anotados y conectados). Un invitado cuenta como conectado si dio señal en los últimos 2 minutos.
- «Ir a lo que sigue» lleva a la pantalla que toca: panel en el inicio, mando del juego en marcha, consola de la subasta al terminar el juego o si ya terminó, y mando de la subasta cuando la subasta está lista o en curso.
- Tarjetas en tres grupos:
  - **Invitados**: «Carta del invitado» (`index.html`, con QR a `index.html`) y «Puja» (`puja.html`, con QR a `invertir.html`).
  - **Organizador**: «Panel» (`admin.html`), «Mando del juego» (`mando.html`), «Consola de la subasta» (`subasta.html`) y «Mando de la subasta» (`mando-subasta.html`).
  - **Pantallas**: «Tele del juego» (`tele.html`) y «Tele de la subasta» (`subasta.html?tv=1`).
- Cada tarjeta abre su página en otra pestaña; las que tienen QR lo despliegan con «Ver QR» y muestran su dirección.
- Si el juego y la subasta ya terminaron, aparece el bloque «Empezar de nuevo» con «Nueva partida (borra puntos)». Conserva invitados e historial de usadas y borra puntos, misiones, votos y subasta (ver [juego.md](juego.md)).
- Al abrirse, si el juego terminó, asegura que la subasta se arme sola.

## admin.html

Cabecera con el título de la noche, la fase, la ronda actual, invitados, conectados (últimos 2 minutos) y el reloj de la ronda (o la etiqueta «Votación» mientras no empieza la revelación). Cuatro pestañas:

### Juego

- **En el inicio (`lobby`)**: minutos por ronda (5, 8, 10, 12, 15 o 20), título de la noche, «Empezar la partida» (se activa con 4 invitados o más), resumen de rondas y aviso si falta contenido. Debajo, los paneles de invitados, rondas de subasta, QR, resumen de contenido, tele y mando.
- **En marcha (`jugando` o `pausa`)**: botones «Pausar» / «Reanudar», «← Ronda anterior», «Siguiente ronda →» (desactivado en rondas especiales), «+2 min», «+5 min», «🔔 Tocar campana», «Volver a jugar» y «Terminar». El panel de la ronda describe lo que toca y permite cambiar los minutos de las rondas siguientes y abrir la tele.
  - En votación: cuántos ya votaron, «Cerrar votación», «Repetir selección» y la lista de categorías.
  - En preguntas abiertas: pregunta, persona en turno, orden de turnos y aviso cuando se acaba el tiempo.
  - En ronda de castigos: castigo, persona asignada, cuenta del bloqueo de 1 minuto y quiénes ya pasaron en el ciclo.
  - Otros paneles: rondas de subasta, puntos, misiones activas (con «Cumplida» y «Atrapada»), castigos («🎲 Sortear castigo» y «Castigo especial» a la persona elegida), campana de Alexa (guardar link y probar), QR, mando y guion completo (número, tipo, quién y asignación; la ronda actual va resaltada).
- **Al final (`final`)**: tabla con puesto, invitado, búsquedas, misiones, atrapó, preguntas abiertas, castigos en ronda, títulos y total; títulos de la noche por votación; botones «Ir a la subasta», «Volver a jugar (conserva puntos)», «Nueva partida (borra puntos)» y «Volver al inicio sin borrar»; más los paneles de rondas de subasta, QR y tele.

### Invitados

- Lista con estado de cada uno (conectado, sin abrir o sin entrar; marca «tarde» a quien entró con la partida empezada), formulario para agregar (máximo 18 letras y 20 invitados) y botón para quitar (solo fuera de juego y antes del final).
- Tabla de puntos por invitado.

### Contenido

- Aviso de si el contenido alcanza para la cantidad de invitados.
- «Actividades ya usadas»: cuántas van por lista y botón «Borrar historial de usadas».
- Un editor por lista con el texto (una actividad por línea; `||` en preguntas y misiones), cuántas hay contra el mínimo y «Guardar». Al guardar se recortan espacios, se ignoran líneas vacías y se pide confirmación si hay preguntas o misiones con formato incompleto. Se guarda en la base (ver [contenido.md](contenido.md)).

### Registro

- Últimos 60 movimientos de la partida actual (hora, quién, qué y ronda).
- Paneles de castigos y campana de Alexa.
- Auditoría por persona: puntos y última señal.

## mando.html

- En el inicio: aviso de que hay que abrir el panel para anotar invitados y empezar.
- En marcha: ronda actual y tipo, reloj (o «Votación» antes de revelar) y estado en juego o en pausa. Botones: «Pausar» / «Reanudar», «Siguiente ronda» (desactivado en rondas especiales), «+1 minuto» y «+2 minutos».
- En rondas especiales muestra la pregunta y el turno, o el castigo y a quién le tocó, sin botón para saltarla.
- En votación: «Cerrar votación · x de y» hasta que empieza la revelación.
- Misiones activas con «Cumplida» y «Atrapada».
- «Castigo especial»: elegir persona y «Mandar castigo» (avisa si esa persona todavía no abre su carta).
- «Volver a jugar · conserva puntos» y «Terminar la partida».
- Al terminar: «Volver a jugar» y «Nueva partida (borra puntos)».

## tele.html

- Nunca muestra secretos (ni amigos secretos, ni misiones, ni papeletas).
- **QR de entrada**: solo aparece cuando el organizador activa «Mostrar QR en la tele» en el panel. Lleva a `index.html` y conserva `?demo=1` en modo de prueba.
- **Inicio**: cuántos invitados ya entraron de los anotados.
- **Rondas normales**: número de ronda, reloj y marcador con los 7 primeros lugares. En pausa lo indica.
- **Votación**: antes de revelar, título de la votación, cuántos ya votaron y títulos en juego. Al cerrarse: 4 segundos de «Guarden silencio…», luego una categoría cada 6 segundos (los primeros 1.8 segundos muestran «…»), con los ganadores (los empates comparten título) y la lista de lo ya ganado; al final, todos los títulos repartidos.
- **Preguntas abiertas**: pregunta actual, persona en turno, orden de turnos con su estado y reloj; cuando se acaba el tiempo, indica que espera a la persona en turno.
- **Ronda de castigos**: a quién le tocó, el castigo, quiénes ya pasaron en el ciclo y reloj.
- **Final**: «¡Feliz Navidad!» con la tabla completa de puntos (en dos columnas si hay más de 8 invitados).
- También intenta cerrar la votación cuando entra el último voto y avanzar las rondas normales cuando se agota el reloj.

## index.html

- **Portada**: imagen de bienvenida y botón «Entrar a la Nochebuena».
- **Elección de nombre**: si el teléfono no tiene nombre guardado, lista de invitados para elegir («Elige tu nombre una sola vez. Este teléfono lo recordará.»). Si aún no hay invitados, muestra «Un momento».
- **Inicio (`lobby`)**: «Ya estás dentro», cuántos invitados hay, hora de inicio, duración de las rondas y «No soy …» para cambiar de nombre.
- **Carta de la ronda**: expediente con número de ronda, nombre, estado en juego o en pausa, reloj (o etiqueta «Votación» antes de revelar) y aviso de ronda especial si acaba de cerrarse una. Vibra al cambiar de ronda.
  - **Búsqueda**: quien busca ve a su amigo secreto, lo que debe hacer o preguntar, la seña o frase que espera, y el selector «Lo encontré» con los intentos que quedan. En locura, los demás ven la locura y su respuesta. En pregunta, el amigo secreto ve la pregunta y la frase; el resto ve un mensaje de espera.
  - **Reto personal o de grupo**: el texto y el botón «Lo cumplí · +1 punto» (o «Ya lo marcaste como cumplido»). Quien entró tarde a un reto personal ve que le toca esperar a la siguiente.
  - **Misión activa**: nombre y descripción, pareja, víctima y, para quien buscó, «Cumplida», «Nos atraparon» y «Cambiar misión y víctima»; su pareja solo ve la información.
  - **Castigo del organizador**: aviso con el último castigo recibido.
  - **Marcador corto**: puntos propios, búsquedas, misiones y un desplegable con la tabla.
  - **Votación**: una categoría a la vez, se elige a una persona (se puede votar por uno mismo), «← Anterior» y «Siguiente →», revisión de la papeleta y «Enviar mi voto» cuando no falta ninguna categoría. Después del envío ya no se cambia. Quien entró tarde a esa ronda ve que no le toca votar. Al revelarse, muestra los resultados con el mismo ritmo que la tele.
  - **Preguntas abiertas**: pregunta, persona en turno, orden de turnos y botón «Ya contesté» solo para quien está en turno.
  - **Ronda de castigos**: a quién le tocó y el castigo; solo la persona asignada tiene «Ya lo hice», bloqueado 1 minuto con cuenta regresiva.
- **Final**: puesto, puntos, barra comparativa, títulos de la noche, tabla final, castigo si lo hubo y botón «Ir a la subasta» (a `invertir.html`, conservando `?demo=1` en modo de prueba).

## invertir.html

- **Elección de nombre** si no hay nombre guardado o si el guardado ya no está en la lista.
- **Mercado**: precio del punto en SnowCoins, gráfica animada y porcentaje de cambio. La gráfica es decorativa: oscila alrededor de la tasa fija y el texto recuerda que el tipo de cambio garantizado es 258 SC por punto.
- **Tu posición**: puntos de la partida y SnowCoins. Si la subasta ya está preparada, muestra la cartera de la subasta; si no, calcula `puntos × 258`.
- **Vender**: animación y recibo «Vendiste X puntos / N SnowCoins» con «Aceptar», que lleva a `puja.html`. No modifica la cartera.
- Si la subasta ya salió del inicio (`lobby`) y es de la partida actual, redirige sola a `puja.html`.

## puja.html

- Si la subasta no está lista o no es de la partida actual, muestra «Un momento». Si el teléfono no tiene un nombre válido de la subasta, pide elegir nombre.
- Arriba: nombre, SnowCoins, cuántos regalos y cuántas cartas tiene.
- **Por fase**:
  - `lobby`: «Ya estás dentro» con los puntos convertidos a SnowCoins.
  - `puja`: ronda, lote, pista, cuántos ya pujaron, campo para la puja (mínimo 100 SC, máximo la cartera) y «Pujar» o «Cambiar mi puja». Avisa si no puede pujar por Pereza o por haber llegado al tope de regalos.
  - `empate`: quiénes se lo juegan con un reto.
  - `revelada`: los demás ven quién ganó y por cuánto. El ganador ve la catafixia: elegir una caja y «Catafixia», o «Me quedo con mi regalo».
  - `abierta`: el dueño ve qué le tocó; los demás, quién abrió su regalo.
  - `cartas`: aviso de que el organizador lleva el momento de las cartas; si tiene cartas, puede usarlas.
  - `final`: «Subasta terminada».
- **Tus regalos**: lista de lotes ganados con su contenido si están abiertos o «cerrado» si no.
- **Cartas**: botón flotante 🃏 con el número de cartas sin usar; abre la ventana «Tus cartas». Las de castigo solo muestran su texto. Las de poder muestran sus objetivos y «Usar» cuando la fase es `abierta` o `cartas` y la ronda ya llegó a la de la carta; si no, indican cuándo estarán disponibles. Lujuria pide dos objetivos.

## subasta.html

### Consola (sin `?tv=1`)

- Si no hay subasta válida: «La subasta se arma sola» con las direcciones de celulares y tele.
- Con subasta: fase, ronda, jugadores y tasa. Paneles:
  - **Estado**: lote actual, pista y lo que corresponde a la fase (pujas recibidas, empate, ganador, regalo abierto o momento de las cartas).
  - **Control**: botones según la fase («Comenzar la primera puja», «Cerrar pujas», selector de ganador del reto y «Resolver empate», «Que se quede con su regalo», «Siguiente ronda · momento de cartas», «Comenzar puja» y «Terminar y repartir sobrantes») y siempre «Reiniciar subasta».
  - **Carteras**: invitado, SnowCoins, regalos y cartas activas.
  - **Cartas secretas**: tabla de cartas (dueño, carta, tipo, ronda o «usada») con «Ejecutar»; formulario para ejecutar una carta con objetivo elegido o automático (dos objetivos en Lujuria); formulario para enviar una carta nueva en secreto a un jugador (no ofrece Vale).
  - **Los regalos**: todos los lotes y cajas con tipo, dueño y contenido o «cerrado».
  - **Celulares**: QR y dirección de `invertir.html`; **Pantalla de la sala**: enlace a `subasta.html?tv=1`; **Mando de la subasta**: enlace y QR a `mando-subasta.html`.

### Tele de la subasta (`subasta.html?tv=1`)

- Sin subasta válida: «La subasta está por comenzar».
- `lobby`: QR y «Escanéenlo y empiecen» (lleva a `invertir.html`, con `demo=1` en modo de prueba).
- `puja`: ronda, lote, pista y cuántos ya pujaron.
- `empate`: nombres y «Se resuelve con un reto».
- `revelada`: ganador y monto.
- `abierta`: dueño y qué le tocó.
- `cartas`: efectos de la última ejecución o «Sin cartas esta ronda».
- `final`: «Así quedó el reparto» con los regalos de cada quien.
- A la derecha, siempre: carteras con SnowCoins y número de regalos.

## mando-subasta.html

- Si no hay subasta válida: mensaje de que se arma sola al terminar el juego.
- Estado con fase, ronda y detalle, y botones grandes según la fase: «Comenzar la primera puja», «Cerrar pujas», un botón por cada empatado («toca al que ganó el reto»), «Que se quede con su regalo», «Siguiente ronda · momento de cartas», «Comenzar puja» y «Terminar y repartir sobrantes».
- **Cartas activas**: elegir una carta, ver su texto y objetivo(s), y «Ejecutar carta» (solo en `abierta` o `cartas` y desde la ronda de la carta). También permite enviar una carta nueva en secreto. Muestra las carteras.
- Al terminar: «Subasta terminada» y «Nueva partida (borra puntos)».

## Enlaces y QR

- Cada pantalla arma sus direcciones desde la suya (`urlBase()`) y les agrega `?demo=1` (o `&demo=1`) en modo de prueba: menú, panel, consola de subasta, tele de la subasta, `invertir.html`, `index.html` y el QR de `tele.html`.
- `conservarDemo()` (en `assets/nucleo.js`) agrega `?demo=1` a los enlaces de la barra superior cuando se navega en modo de prueba.
- Los QR se dibujan con la librería `qrcode-generator`, que se carga desde un CDN en las páginas que los muestran; si no está disponible, se muestra la dirección escrita.
