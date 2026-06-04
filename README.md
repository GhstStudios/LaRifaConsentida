# La Rifa Consentida

Gestión de rifas con **Lotería Mexicana** (54 cartas). Tema negro y rojo.

## Cómo usar

1. Abre `index.html` en el navegador (doble clic o arrastra el archivo).
2. **Crea una rifa** con un nombre y pulsa «Crear rifa».
3. Arriba verás el **tablero completo**; las cartas asignadas se tachan solas.
4. Registra participantes: nombre, celular, número de cartas, cartas elegidas y estado (pagado / no pagado).
5. Los datos se guardan en el navegador (`localStorage`).

## Banner

Coloca tu imagen de banner en la carpeta del proyecto con el nombre:

`banner.png`

Si no existe, se muestra el título «La Rifa Consentida» con estilo negro y rojo.

## Cartas con imagen

Las ilustraciones están en `assets/cartas/` (1.png … 54.png), baraja tradicional de lotería mexicana. Origen: [Loteria-Mexicana](https://github.com/Miguel-Arturo-Madrigal-Escoto/Loteria-Mexicana) (GitHub).

## Archivos

- `index.html` — estructura de la página
- `styles.css` — estilos (negro / rojo)
- `loteria.js` — las 54 cartas
- `app.js` — lógica y persistencia
- `assets/cartas/` — imágenes de cada carta
