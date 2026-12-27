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

- Arriba muestra tres píldoras: **Juego** (sin empezar, ronda actual de total, en pausa o terminado), **Subasta** (sin preparar, preparando, preparada, pujando, ganador, regalo abierto, cartas, acciones en vivo, entre rondas o terminada) e **Invitados** (anotados y conectados). Un invitado cuenta como conectado si dio señal en los últimos 2 minutos.
- La píldora de **Subasta** muestra el avance de la fase: «x de y ya enviaron» en `puja`, «x de y ya están listos» en `cartas`, «Última ronda» si hay terminación pendiente y los regalos repartidos en las demás. El menú también dispara solo el avance vencido de las esperas.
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

- **En el inicio (`lobby`)**: minutos por ronda (5, 8, 10, 12, 15 o 20), título de la noche, «Empezar la partida» (se activa con 4 invitados o más), resumen de rondas y aviso si falta contenido. Debajo, los paneles de invitados, QR, resumen de contenido, tele y mando.
- **En marcha (`jugando` o `pausa`)**: botones «Pausar» / «Reanudar», «← Ronda anterior», «Siguiente ronda →» (desactivado en rondas especiales), «+2 min», «+5 min», «🔔 Tocar campana», «Volver a jugar» y «Terminar». El panel de la ronda describe lo que toca y permite cambiar los minutos de las rondas siguientes y abrir la tele.
  - En votación: cuántos ya votaron, «Cerrar votación», «Repetir selección» y la lista de categorías.
  - En preguntas abiertas: pregunta, persona en turno, orden de turnos y aviso cuando se acaba el tiempo.
  - En ronda de castigos: castigo, persona asignada, cuenta del bloqueo de 1 minuto y quiénes ya pasaron en el ciclo.
  - Otros paneles: puntos, misiones y retos activos (en los retos públicos, «Cumplido»; en las misiones secretas, «Cumplida» y «Atrapada»), retos de ambientación de la ronda (sin puntos) y las actividades pendientes de una ronda se cierran solas al cambiarla, castigos («🎲 Sortear castigo» y «Castigo especial» a la persona elegida), campana de Alexa (guardar link y probar), QR, mando y guion completo (número, tipo, quién y asignación; la ronda actual va resaltada).
- **Al final (`final`)**: tabla con puesto, invitado, búsquedas, misiones, atrapó, preguntas abiertas, castigos en ronda, títulos y total; títulos de la noche por votación; botones «Ir a la subasta», «Volver a jugar (conserva puntos)», «Nueva partida (borra puntos)» y «Volver al inicio sin borrar»; más los paneles de QR y tele.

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
- Misiones y retos activos: «Cumplido» en los retos públicos; «Cumplida» y «Atrapada» en las misiones secretas. Lo pendiente se cierra solo al cambiar de ronda.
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
  - **Búsqueda**: quien busca no ve el nombre de su amigo secreto; ve lo que debe hacer o preguntar, la seña o frase que espera, y el selector «Lo encontré» con los intentos que quedan. Lo descubre por la seña o la frase. En locura, los demás ven la locura y su respuesta. En pregunta, el amigo secreto ve la pregunta y la frase; el resto ve un mensaje de espera.
  - **Reto personal o de grupo**: el texto y el botón «Lo cumplí · +1 punto» (o «Ya lo marcaste como cumplido»). Quien entró tarde a un reto personal ve que le toca esperar a la siguiente.
  - **Misión o reto activo**: nombre y descripción. Si es un reto público: «Reto en pareja», pareja, aviso de que solo vale esta ronda y, para quien buscó, «Cumplido» (+1 cada uno). Si es una misión secreta: «Misión secreta en pareja», pareja, víctima, aviso de que es secreta, que la víctima no debe darse cuenta y que si no la marcan antes de que termine la ronda la víctima gana el punto; para quien buscó, «Cumplida», «Nos atraparon» y «Cambiar misión y víctima»; su pareja solo ve la información.
  - **Reto en pareja · ambiente**: si en la ronda alguien encontró a su amigo, cada invitado restante ve el reto público que le tocó, con su compañero (y quién se suma si alguien quedó solo). Sin víctima, sin puntos y sin botón; solo vale lo que resta de la ronda.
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
- Al terminar la partida arma la subasta si todavía no existe (lee los votos una sola vez; si ya existe, no lee nada extra).
- Si la subasta ya salió del inicio (`lobby`) y es de la partida actual, redirige sola a `puja.html`.

## puja.html

- Si la subasta no está lista o no es de la partida actual, muestra «Un momento»; si al terminar la partida nadie la armó, esta pantalla la arma leyendo una sola vez invitados y votos.
- Si el teléfono no tiene un nombre válido de la subasta, pide elegir nombre.
- En `lobby`, al tener su nombre elegido, registra su llegada una sola vez (sin leer nada); así la tele, la consola y el mando saben quién ya está en la puja.
- Arriba: nombre, SnowCoins, cuántos regalos y cuántas cartas tiene.
- **Aviso de última ronda** si hay terminación pendiente: «Última ronda. La subasta termina al completar esta ronda.».
- **Por fase**:
  - `lobby`: «Ya estás dentro» con los puntos convertidos a SnowCoins y «La primera puja está por comenzar.».
  - `puja`: ronda, lote, pista y «x de y ya enviaron» (pujas enviadas y «No puja» de los habilitados). Campo para la puja (mínimo 100 SC, máximo la cartera) con «Enviar puja», «Guardar puja» y «No puja». «Guardar puja» deja un borrador que se puede cambiar; «Enviar puja» y «No puja» cierran la decisión y ya no se cambian. Avisa si no puede pujar por Pereza o por tener menos de 100 SC.
  - `revelada`: los demás ven quién ganó y por cuánto. El ganador ve «Cambia tu regalo» (la app elige una caja de catafixia libre al azar, sin selector de caja) o «Me quedo con mi regalo».
  - `abierta`: el dueño ve qué le tocó y «Listo para continuar»; el botón aparece bloqueado, sin reloj, durante la pausa de 30 segundos si cambió su regalo. Los demás ven quién abrió su regalo.
  - `cartas`: quien tiene cartas de poder disponibles ve «Ya estoy listo» y puede usar cartas desde el botón 🃏; si ya pulsó, ve «Ya estás listo». Quien no tiene cartas ve un mensaje de espera.
  - `acciones`: «Acciones en vivo» (sin reloj).
  - `espera`: «La siguiente puja está por comenzar» (sin reloj).
  - `final`: «Subasta terminada» y «Gracias por jugar.» (sin lista de regalos).
- **Tus regalos**: lista de lotes ganados con su contenido si están abiertos o «cerrado» si no; se muestra durante la subasta, pero no en `final`.
- **Cartas**: botón flotante 🃏 con el número de cartas sin usar; abre la ventana «Tus cartas». Las de castigo solo muestran su texto y que se cumplen solas. Las de poder muestran cuándo estarán disponibles, si están vencidas (se ejecutarán solas al empezar el momento de las cartas), o sus objetivos y «Usar» solo en `cartas` y si la ronda ya llegó a la de la carta; después de «Ya estoy listo» ya no se pueden usar. Si no hay objetivo válido, indica que no se puede aplicar ahora. Lujuria pide dos objetivos.
- **Accesos del organizador**: si el nombre elegido en ese teléfono es Fredy, aparecen al centro del lado derecho tres botones redondos solo con icono:
  - **⚡** ejecuta la primera opción de los controles de emergencia del mando según la fase («Empezar sin los que faltan» en `lobby`, «Cerrar puja», «Que se quede con su regalo», «Dar por listo», «Cerrar el momento de las cartas» o «Saltar espera»).
  - **🕹** abre `mando-subasta.html`.
  - **🎲** pregunta cuántas cartas de poder mandar (de 1 al número de participantes) y reparte al azar una carta de poder (Gula, Envidia, Avaricia, Ira o Lujuria) a cada participante distinto, incluido Fredy: pueden repetirse cartas, nunca manda castigos y no hay tope de cartas acumuladas. En `lobby` quedan para la ronda 1; en `puja`, `revelada` o `abierta`, para la ronda actual; en `acciones` o `espera`, para la siguiente. Con el momento de las cartas abierto se dan para esa ronda; si el destinatario ya había pulsado «Ya estoy listo», se le quita ese «listo» y se le pide otra vez para que pueda usar la carta. Al terminar muestra un aviso con quién recibió qué. Esta regla de desmarcar «Ya estoy listo» es solo para este botón; «Enviar carta» manual no cambia.
  - Los botones llevan su descripción como texto de accesibilidad y ayuda (no visible).

## subasta.html

### Consola (sin `?tv=1`)

- Si no hay subasta válida: «La subasta se arma sola» con las direcciones de celulares y tele.
- Con subasta: fase, ronda, jugadores, tasa y aviso «Última ronda» si hay terminación pendiente. Paneles:
  - **Estado**: lote actual, pista y lo que corresponde a la fase: en `lobby`, cuántos ya están en la puja, quiénes faltan por llegar y si ya están todos; en `puja`, pujas enviadas de habilitados; en `revelada`, ganador y monto; en `abierta`, qué se abrió y si la pausa de catafixia sigue en curso; en `cartas`, cuántos ya están listos, quiénes faltan y la lista de eventos de la ronda con las mismas frases claras que la tele; en `acciones`, la lista de eventos; en `espera`, que la siguiente puja está por comenzar. Si la puja quedó desierta, lo avisa.
  - **Control**: botones normales según la fase: «Comenzar la primera puja» en `lobby`, desactivado hasta que llegaron todos, y «Terminar subasta» (con confirmación) desde la primera puja; en `espera` termina al momento y en las demás fases marca la última ronda. Con terminación pendiente se muestra desactivado como «Terminación pendiente · última ronda». Ya con todos en la puja, «Comenzar la primera puja» adelanta el inicio; si no se pulsa, la primera puja empieza sola a los 2 minutos.
  - **Controles de emergencia**: «Empezar sin los que faltan» (`lobby`), «Cerrar puja» (`puja`), «Que se quede con su regalo» (`revelada`), «Dar por listo» (`abierta`), «Saltar espera» (`abierta` con pausa activa, `acciones` o `espera`), «Cerrar el momento de las cartas» (`cartas`) y «Reiniciar subasta» (siempre en la consola).
  - **Carteras**: invitado, SnowCoins, regalos y cartas activas.
  - **Cartas secretas**: tabla de cartas (dueño, carta, tipo y estado: disponible, para la ronda N, usada o usada sin efecto). Bloque **Ejecutar carta** (emergencia, solo en `abierta` o `cartas`): elegir una carta disponible (ronda ≤ actual) y un objetivo o automático (dos objetivos en Lujuria) y «Ejecutar»; si no se puede aplicar queda «Sin efecto». Bloque **Enviar carta**: formulario para enviar una carta nueva en secreto a un jugador, en cualquier fase menos `final`.
  - **Los regalos**: todos los lotes y cajas con tipo, dueño y contenido o «cerrado».
  - **Celulares**: QR y dirección de `invertir.html`; **Pantalla de la sala**: enlace a `subasta.html?tv=1`; **Mando de la subasta**: enlace y QR a `mando-subasta.html`.

### Tele de la subasta (`subasta.html?tv=1`)

- Sin subasta válida: «La subasta está por comenzar».
- `lobby`: QR y «Escanéenlo y empiecen» (lleva a `invertir.html`, con `demo=1` en modo de prueba), cuántos ya están en la puja de los invitados, quiénes faltan por llegar y, ya con todos, la cuenta atrás de 2 minutos para que empiece sola la primera puja.
- `puja`: ronda, lote, pista y «x de y ya enviaron».
- `revelada`: ganador y monto.
- `abierta`: dueño, qué le tocó y, durante la pausa de catafixia, la cuenta atrás de 30 segundos; después, que espera a que pulse «Listo para continuar».
- `cartas`: lista de eventos de la ronda (una por renglón, con el nombre de la carta y una frase clara de lo que hizo, sin número de caja; las «Sin efecto» se distinguen) y cuántos ya están listos.
- `acciones`: cuenta atrás de 5 minutos y, si las hubo, la lista de eventos de la ronda.
- `espera`: «La siguiente puja está por comenzar» con la cuenta atrás de 2 minutos.
- `final`: «Subasta terminada» (sin reparto final).
- No muestra carteras, saldos ni reparto final: la columna derecha queda vacía para que se vea el fondo navideño. El contenido va en la columna izquierda, alineado arriba y debajo del encabezado.
- **Aviso de cartas**: cuando se ejecuta una carta (automática, manual o por emergencia), la tele muestra un aviso con la frase de lo que hizo (por ejemplo, «Se está aplicando Gula: Ana se come el regalo de Beto.»), toca un timbre y, si el navegador lo permite, lee la frase completa con voz. Si se ejecutan varias cartas, se forman en una cola: termina de decir una frase y hasta entonces empieza la siguiente, sin interrumpir la voz. Para que el navegador deje reproducir audio hace falta pulsar una vez el botón «🔊 Activar sonido» al abrir la tele; después queda activo mientras la tele siga abierta. Los avisos ya existentes al abrir la tele no se reproducen.
- Arriba se muestra «Última ronda» mientras hay terminación pendiente. La tele dispara sola el avance vencido y actualiza las cuentas atrás cada medio segundo; es la única pantalla de la subasta que muestra relojes.

## mando-subasta.html

- Si no hay subasta válida: mensaje de que se arma sola al terminar el juego.
- Estado con fase, ronda y detalle (sin relojes): en `lobby`, «En la puja: x de y ya están» y, cuando ya están todos, «Ya están todos · la primera puja está por comenzar»; en `puja`, lote y «x de y ya enviaron»; en `cartas`, cuántos ya están listos; en `espera`, «La siguiente puja está por comenzar»; con terminación pendiente, aviso de «Última ronda».
- Botones normales: «Comenzar la primera puja» (`lobby`, desactivado hasta que llegaron todos; ya con todos, adelanta el inicio y si no se pulsa la primera puja empieza sola a los 2 minutos), «Terminar subasta» (con confirmación; no en `lobby`, desactivado como «Terminación pendiente · última ronda» si ya está marcada) y el bloque **Enviar carta** (siempre visible menos en `final`). En `lobby` indica quiénes faltan por llegar.
- **Controles de emergencia**, separados en su propio bloque: «Empezar sin los que faltan» (`lobby`), «Cerrar puja», «Que se quede con su regalo», «Dar por listo», «Saltar espera», «Cerrar el momento de las cartas» y «Reiniciar subasta» según la fase.
- **Ejecutar carta** (emergencia, bloque aparte): elegir una carta disponible (ronda ≤ actual), ver su texto y objetivo(s), y «Ejecutar carta» solo en `abierta` o `cartas`; avisa de que si no se puede aplicar queda «Sin efecto». Las cartas de rondas futuras no se muestran.
- Muestra las carteras.
- Arriba tiene «← Volver al juego», que regresa a `puja.html` (conserva `demo=1` en modo de prueba).
- Al terminar: «Subasta terminada» y «Nueva partida (borra puntos)».

## Enlaces y QR

- Cada pantalla arma sus direcciones desde la suya (`urlBase()`) y les agrega `?demo=1` (o `&demo=1`) en modo de prueba: menú, panel, consola de subasta, tele de la subasta, `invertir.html`, `index.html` y el QR de `tele.html`.
- `conservarDemo()` (en `assets/nucleo.js`) agrega `?demo=1` a los enlaces de la barra superior cuando se navega en modo de prueba.
- Los QR se dibujan con la librería `qrcode-generator`, que se carga desde un CDN en las páginas que los muestran; si no está disponible, se muestra la dirección escrita.
