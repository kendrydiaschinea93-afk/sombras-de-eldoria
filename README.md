# Sombras de Eldoria 🗡️

RPG de acción 2D en pixel art, hecho a mano con HTML5 Canvas y JavaScript puro (cero dependencias). Los gráficos son pixel art generado por código, el audio es chiptune sintetizado con WebAudio.

![gameplay](https://img.shields.io/badge/hecho_con-Canvas%20%2B%20JS%20vanilla-8a5fb0)

## Cómo jugar

Abre `index.html` en tu navegador (doble clic), o sirve la carpeta:

```bash
npx serve .
# o
python3 -m http.server 8000
```

## Controles

| Tecla | Acción |
|---|---|
| WASD / Flechas | Moverse |
| Espacio | Atacar |
| Mayús | Golpe giratorio (20 PM) |
| E / Enter | Interactuar / avanzar diálogo |
| I | Inventario (usar / equipar objetos) |
| Q | Registro de misiones |
| M | Música on/off |
| N / C (título) | Nueva partida / Continuar |

## Características

- **Mundo de 4 zonas**: la Aldea de Eldoria, el Bosque Umbrío, la Caverna Cristalina (con oscuridad dinámica) y la Cripta del Rey Esqueleto.
- **Combate en tiempo real**: ataque en cono, golpe giratorio con coste de PM, knockback, números de daño, partículas y sacudida de pantalla.
- **5 tipos de enemigos** con IA (deambular → perseguir → atacar) y reaparición: slimes, goblins, murciélagos, esqueletos y un **jefe final** con embestida telegrafiada y fase de furia que invoca esqueletos.
- **Cadena de 4 misiones principales** con el Anciano Maren (eliminar, recolectar, jefe) + misión secundaria repetible de recolección con Lia.
- **Inventario y equipo completo**: 4 armas, 4 armaduras, 2 reliquias, pociones y éteres. Tienda con 9 objetos.
- **Progresión**: niveles, EXP, PV/PM, oro; subida de nivel con curación total.
- **Guardado automático** en `localStorage` (cada 15 s, al cambiar de mapa y al completar misiones).
- **UI completa**: HUD con barras, minimapa en tiempo real, diálogos, tienda, registro de misiones, pantallas de título/muerte/victoria.
- **Audio procedural**: efectos y música chiptune en bucle generados con WebAudio (sin ficheros).
- Detalles: linterna de luz en zonas oscuras, hierbas y fragmentos coleccionables, monedas que sueltan los enemigos, scanlines CRT.

## Estructura

```
index.html      Punto de entrada (dos canvas: mundo pixelado + UI nítida)
style.css       Layout, escalado pixelado, scanlines
js/sprites.js   Pixel art (sprites y tiles dibujados píxel a píxel)
js/audio.js     Sintetizador de efectos y música
js/items.js     Catálogo de objetos y tienda
js/quests.js    Misiones principales y secundaria
js/maps.js      Generación de los 4 mapas (tiles, portales, spawns, NPCs)
js/entities.js  Enemigos, IA, colisiones y física
js/ui.js        HUD, menús, minimapa, diálogos
js/game.js      Bucle principal, combate, guardado, estados
```
