# Misión Secreta Navideña

Juego de fiesta para una noche de Navidad: una misión secreta por rondas desde el celular y, al final, una subasta de regalos con SnowCoins.

Son páginas estáticas: no hay que compilar nada. Se abren desde cualquier hosting estático (por ejemplo, GitHub Pages) y leen y escriben en la base de Firebase configurada en `assets/nucleo.js`.

## Arranque rápido

1. Publica o sirve la carpeta del proyecto tal como está.
2. Abre `menu.html`: reúne los accesos a todas las pantallas y marca lo que toca hacer.
3. En `admin.html`, anota a los invitados, revisa el contenido y pulsa «Empezar la partida».
4. Cada invitado entra con el QR de `index.html`; la sala sigue la partida en `tele.html` y el organizador puede llevar los botones desde `mando.html`.
5. Al terminar la partida se arma sola la subasta: cada invitado entra por `invertir.html` y sigue en `puja.html`, con `subasta.html` y `mando-subasta.html` para el organizador.

El paso a paso de cada pantalla está en [docs/pantallas.md](docs/pantallas.md).

## Modo real y modo de prueba

- **Modo real:** es el que se usa sin poner nada en la dirección. Se conecta a la base de Firebase; los detalles están en [docs/conexion.md](docs/conexion.md).
- **Modo de prueba:** se activa agregando `?demo=1` a cualquier página (por ejemplo, `menu.html?demo=1`). Todo queda guardado en ese navegador y no toca la base real. Los enlaces, QR y botones internos conservan `?demo=1` mientras se navega.

## Documentación

- [docs/juego.md](docs/juego.md): reglas de la partida, rondas, puntos, votaciones, rondas especiales y entradas tardías.
- [docs/subasta.md](docs/subasta.md): reglas de la subasta, pujas, catafixia, cartas y reparto final.
- [docs/contenido.md](docs/contenido.md): listas de actividades, formato, contenido editable e historial de usadas.
- [docs/pantallas.md](docs/pantallas.md): qué hace cada página y cómo se conectan entre sí.
- [docs/conexion.md](docs/conexion.md): Firebase, colecciones, modo de prueba y reglas de guardado.

## Verificación

Comando único, después de cualquier cambio:

```bash
npm run verificar
```

También funciona `node verificar.cjs`. No instala dependencias ni modifica archivos; revisa la sintaxis de los scripts, que `actividades.txt` coincida con el contenido de arranque y que existan los recursos locales citados.
