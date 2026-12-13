'use strict';

const TILE = {
  GRASS: 0, GRASS2: 1, FLOWER: 2, TREE: 3, WATER: 4, PATH: 5, WALL: 6,
  ROOF: 7, DOOR: 8, WOOD: 9, CFLOOR: 10, CWALL: 11, CRYSTAL: 12,
  LFLOOR: 13, LWALL: 14, BONES: 15, WATER2: 16, FLOWER2: 17
};

const SOLID_TILES = new Set([
  TILE.TREE, TILE.WATER, TILE.WALL, TILE.ROOF, TILE.DOOR,
  TILE.CWALL, TILE.LWALL, TILE.CRYSTAL, TILE.WATER2
]);

const MAPS = {};

function blankMap(id, name, w, h, fill) {
  const tiles = new Uint8Array(w * h);
  tiles.fill(fill);
  return {
    id, name, w, h, tiles,
    npcs: [], portals: [], spawns: [], pickups: [],
    dark: false,
    spawn: { x: 2 * 16 + 8, y: 2 * 16 + 8 }
  };
}

function setT(m, x, y, t) {
  if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.tiles[y * m.w + x] = t;
}

function fillRectT(m, x, y, w, h, t) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setT(m, i, j, t);
}

function scatterT(m, rng, t, n, x0, y0, x1, y1) {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((rng() * (x1 - x0)) | 0);
    const y = y0 + ((rng() * (y1 - y0)) | 0);
    setT(m, x, y, t);
  }
}

function house(m, x, y) {
  fillRectT(m, x, y, 7, 1, TILE.WALL);
  fillRectT(m, x, y + 1, 1, 2, TILE.WALL);
  fillRectT(m, x + 6, y + 1, 1, 2, TILE.WALL);
  fillRectT(m, x + 1, y + 1, 5, 2, TILE.ROOF);
  setT(m, x + 2, y + 3, TILE.WALL);
  setT(m, x + 3, y + 3, TILE.DOOR);
  setT(m, x + 4, y + 3, TILE.WALL);
}

function buildVillage() {
  const rng = mulberry32(101);
  const m = blankMap('village', 'Aldea de Eldoria', 40, 30, TILE.GRASS);
  scatterT(m, rng, TILE.GRASS2, 140, 1, 1, 38, 28);
  scatterT(m, rng, TILE.FLOWER, 26, 1, 1, 38, 28);
  for (let x = 0; x < 40; x++) { setT(m, x, 0, TILE.TREE); setT(m, x, 29, TILE.TREE); }
  for (let y = 0; y < 30; y++) { setT(m, 0, y, TILE.TREE); setT(m, 39, y, TILE.TREE); }
  fillRectT(m, 30, 18, 7, 7, TILE.WATER);
  fillRectT(m, 19, 1, 2, 27, TILE.PATH);
  fillRectT(m, 3, 14, 33, 2, TILE.PATH);
  house(m, 5, 4);
  house(m, 27, 4);
  house(m, 5, 20);
  fillRectT(m, 8, 8, 1, 6, TILE.PATH);
  fillRectT(m, 30, 8, 1, 6, TILE.PATH);
  fillRectT(m, 8, 17, 1, 6, TILE.PATH);
  m.npcs = [
    { id: 'elder', name: 'Anciano Maren', x: 10 * 16 + 8, y: 11 * 16 + 8 },
    { id: 'shop', name: 'Bruno el Comerciante', x: 31 * 16 + 8, y: 10 * 16 + 8 },
    { id: 'lia', name: 'Lia', x: 9 * 16 + 8, y: 26 * 16 + 8 },
    { id: 'vila', name: 'Aldeano Tom', x: 25 * 16 + 8, y: 17 * 16 + 8 }
  ];
  m.portals = [
    { x: 18, y: 28, w: 4, h: 2, to: 'forest', tx: 16 * 16 + 8, ty: 3 * 16 + 8 }
  ];
  m.spawn = { x: 20 * 16 + 8, y: 24 * 16 + 8 };
  return m;
}

function buildForest() {
  const rng = mulberry32(202);
  const m = blankMap('forest', 'Bosque Umbrío', 64, 44, TILE.GRASS);
  scatterT(m, rng, TILE.GRASS2, 220, 2, 2, 61, 41);
  scatterT(m, rng, TILE.FLOWER, 40, 2, 2, 61, 41);
  for (let x = 0; x < 64; x++) {
    setT(m, x, 0, TILE.TREE); setT(m, x, 1, TILE.TREE);
    setT(m, x, 42, TILE.TREE); setT(m, x, 43, TILE.TREE);
  }
  for (let y = 0; y < 44; y++) {
    setT(m, 0, y, TILE.TREE); setT(m, 1, y, TILE.TREE);
    setT(m, 62, y, TILE.TREE); setT(m, 63, y, TILE.TREE);
  }
  fillRectT(m, 12, 2, 10, 7, TILE.GRASS);
  fillRectT(m, 16, 2, 2, 6, TILE.PATH);
  for (let i = 0; i < 110; i++) {
    const x = 2 + ((rng() * 60) | 0);
    const y = 2 + ((rng() * 40) | 0);
    if (x >= 12 && x <= 21 && y <= 9) continue;
    if (x >= 53) continue;
    if (x >= 15 && x <= 19 && y >= 18 && y <= 26) continue;
    setT(m, x, y, TILE.TREE);
  }
  fillRectT(m, 54, 12, 8, 20, TILE.CWALL);
  fillRectT(m, 54, 21, 6, 2, TILE.CFLOOR);
  setT(m, 60, 21, TILE.CWALL);
  setT(m, 60, 22, TILE.CWALL);
  m.portals = [
    { x: 14, y: 0, w: 4, h: 2, to: 'village', tx: 20 * 16 + 8, ty: 27 * 16 + 8 },
    { x: 58, y: 21, w: 2, h: 2, to: 'cave', tx: 2 * 16 + 8, ty: 20 * 16 + 8 }
  ];
  const herbSpots = [[9, 9], [44, 7], [30, 33], [50, 28], [22, 38]];
  for (const [hx, hy] of herbSpots) {
    setT(m, hx, hy, TILE.GRASS2);
    m.pickups.push({ kind: 'herb', x: hx * 16 + 8, y: hy * 16 + 8 });
  }
  m.spawns = [
    { type: 'slime', count: 8, rect: [6, 10, 44, 28] },
    { type: 'goblin', count: 7, rect: [20, 14, 32, 24] }
  ];
  m.spawn = { x: 16 * 16 + 8, y: 3 * 16 + 8 };
  return m;
}

function buildCave() {
  const rng = mulberry32(303);
  const m = blankMap('cave', 'Caverna Cristalina', 56, 40, TILE.CFLOOR);
  fillRectT(m, 0, 0, 56, 2, TILE.CWALL);
  fillRectT(m, 0, 38, 56, 2, TILE.CWALL);
  fillRectT(m, 0, 0, 2, 40, TILE.CWALL);
  fillRectT(m, 54, 0, 2, 40, TILE.CWALL);
  for (let i = 0; i < 70; i++) {
    const x = 3 + ((rng() * 49) | 0);
    const y = 3 + ((rng() * 33) | 0);
    setT(m, x, y, TILE.CWALL);
    if (rng() < 0.6) setT(m, x + 1, y, TILE.CWALL);
    if (rng() < 0.4) setT(m, x, y + 1, TILE.CWALL);
  }
  fillRectT(m, 0, 19, 4, 2, TILE.CFLOOR);
  fillRectT(m, 52, 19, 4, 2, TILE.CFLOOR);
  scatterT(m, rng, TILE.CRYSTAL, 12, 4, 4, 50, 16);
  scatterT(m, rng, TILE.CRYSTAL, 12, 4, 24, 50, 36);
  m.dark = true;
  m.portals = [
    { x: 0, y: 19, w: 2, h: 2, to: 'forest', tx: 56 * 16 + 8, ty: 22 * 16 + 8 },
    { x: 54, y: 19, w: 2, h: 2, to: 'lair', tx: 2 * 16 + 8, ty: 10 * 16 + 8 }
  ];
  m.spawns = [
    { type: 'bat', count: 6, rect: [4, 4, 46, 32] },
    { type: 'skel', count: 5, rect: [10, 8, 40, 28] }
  ];
  m.spawn = { x: 2 * 16 + 8, y: 20 * 16 + 8 };
  return m;
}

function buildLair() {
  const rng = mulberry32(404);
  const m = blankMap('lair', 'Cripta del Rey Esqueleto', 26, 20, TILE.LFLOOR);
  fillRectT(m, 0, 0, 26, 2, TILE.LWALL);
  fillRectT(m, 0, 18, 26, 2, TILE.LWALL);
  fillRectT(m, 0, 0, 2, 20, TILE.LWALL);
  fillRectT(m, 24, 0, 2, 20, TILE.LWALL);
  fillRectT(m, 6, 6, 2, 2, TILE.LWALL);
  fillRectT(m, 18, 6, 2, 2, TILE.LWALL);
  fillRectT(m, 6, 12, 2, 2, TILE.LWALL);
  fillRectT(m, 18, 12, 2, 2, TILE.LWALL);
  scatterT(m, rng, TILE.BONES, 8, 3, 3, 22, 16);
  fillRectT(m, 0, 9, 2, 2, TILE.LFLOOR);
  m.dark = true;
  m.portals = [
    { x: 0, y: 9, w: 2, h: 2, to: 'cave', tx: 52 * 16 + 8, ty: 20 * 16 + 8 }
  ];
  m.spawns = [
    { type: 'skel', count: 1, rect: [8, 4, 10, 4] },
    { type: 'boss', count: 1, rect: [12, 8, 2, 2] }
  ];
  m.spawn = { x: 2 * 16 + 8, y: 10 * 16 + 8 };
  return m;
}

function initMaps() {
  MAPS.village = buildVillage();
  MAPS.forest = buildForest();
  MAPS.cave = buildCave();
  MAPS.lair = buildLair();
}
