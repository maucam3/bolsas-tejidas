# Lilián Cuevas · Handwoven bags

*¡Una ventana al arte!* Online store for Lilián Cuevas' handwoven bags, with real product photos and live recoloring on those photos.

**👉 Live site: <https://maucam3.github.io/bolsas-tejidas/>**

> The store itself is in Spanish.

## Features

- **The window**: a real bag, cut out from its photo, sits on a wrought-iron window. Drag the moon and its light moves across the stitches.
- **The studio**: four real bags on one stage. Swipe to change bag, tap to look closely, tilt with the mouse.
- **Try another color**: the bag is re-knitted stitch by stitch in the new color, keeping the texture of the photo.
- **How it is made**: the bag knits itself, row by row, as you scroll. At the end night falls and it hops onto the window sill, lit by the rising moon.
- Respects *reduced motion* and falls back to plain photos without WebGL2.
- **Order list** stored in the browser, with a thumbnail of the chosen color (sending is simulated; prices pending).
- **Share**: copies a link to the exact bag and color.

## Install as an app

The store is an installable web app (PWA) that also opens offline.

- **Android (Chrome)**: open the link → *Install app* button in the header, or menu ⋮ → *Install app*.
- **iPhone (Safari)**: open the link → Share button → *Add to Home Screen*.
- **Desktop (Chrome or Edge)**: install icon in the address bar.

## Run locally

Plain HTML, CSS and JavaScript, no dependencies. From this folder:

```bash
python -m http.server 5500
```

then open <http://localhost:5500>.

## Files

- `index.html`: page structure.
- `styles.css`: styles, animations and responsive layout.
- `colores.js`: placeholder yarn colors (to be replaced with the real ones).
- `escena.js`: WebGL2 engine (volume, recolor, knitting, moonlight) and springs.
- `estudio.js`: the studio (bags, views, colors, gestures, order button, share link).
- `portada.js`, `proceso.js`: the window hero and the scroll-knitted bag.
- `app.js`: order list and installable app.
- `herramientas/`: Python scripts, run in order, that turn photos into the cut-outs (`-corte.webp`), maps (`-mapa.jpg`) and thumbnails (`-mini.webp`) in `img/`. Usage: `python -E -P <script> <repo folder> <work folder>`.
- `prototipo/`: earlier lab, not linked from the store.
- `guia-fotos/`: photo-session checklist (tripod, 4-direction lighting for relief, turntable for 3D). Not linked from the store, `noindex`.
- `img/`: web-sized photos, recolor maps and the logo.

Version history: `v0.1` tag = first version with real photos and the Lilián Cuevas brand.
