# La odisea de Juan

Aventura web estática de Escritores en Rivas. **Para jugar, abre `index.html` directamente**; la portada permite comenzar la aventura y el botón Reiniciar vuelve a ella en la misma pestaña. No hace falta servidor, Python ni conexión a internet.

## Cambiar el texto y las imágenes

- `story.json` contiene los 46 nodos, sus decisiones y los finales alternativos, numerados como las slides 47 a 50. Cada slide usa `assets/img/Slide_X.webp` si existe; si no se puede cargar, se conserva el fondo definido en la historia. Las escenas WebP están optimizadas para cargar más rápido en móvil.
- `assets/scenes/slide-01.svg` a `slide-50.svg` son los fondos predeterminados y reemplazables. Sustituye una imagen manteniendo su nombre y extensión, o cambia la ruta `background` correspondiente en `story.json`.
- `assets/img/cover.png` es la imagen independiente de la portada; si no está disponible, se muestra `assets/scenes/slide-01.svg`.
- `app.js`, `styles.css` e `index.html` contienen la interfaz del juego.
- `assets/logo-escritores-en-rivas.png` es el logotipo facilitado.
- `assets/The lord's quest.mp3` se reproduce en bucle al comenzar la aventura, para no competir con la carga inicial de la página. Usa el botón Música para pausarla o reanudarla.

`story-data.js` es una copia de `story.json` que permite cargar los datos al abrir el HTML como archivo local. Si editas el JSON, vuelve a generarla ejecutando `python build_story_data.py`; el servidor solo sería necesario para el desarrollo web, no para jugar.
