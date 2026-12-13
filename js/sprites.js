'use strict';

const SPR = { tiles: [], hero: {}, heroF: {}, enemies: {}, enemiesF: {}, npcs: {}, items: {}, ready: false };

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function pxSprite(rows, pal) {
  let w = 0;
  for (const r of rows) if (r.length > w) w = r.length;
  const c = makeCanvas(w, rows.length);
  const x = c.getContext('2d');
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let i = 0; i < row.length; i++) {
      const col = pal[row[i]];
      if (col) {
        x.fillStyle = col;
        x.fillRect(i, y, 1, 1);
      }
    }
  }
  return c;
}

function flipSprite(c) {
  const f = makeCanvas(c.width, c.height);
  const x = f.getContext('2d');
  x.translate(c.width, 0);
  x.scale(-1, 1);
  x.drawImage(c, 0, 0);
  return f;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HERO_PAL = {
  o: '#241a2c', h: '#8a4b22', s: '#f2c79a', e: '#241a2c',
  r: '#b23a3a', R: '#7e2434', b: '#6b4226', g: '#c9a227'
};

const HERO_DOWN0 = [
  "................",
  ".....oooooo.....",
  "....ohhhhhho....",
  "...ohhhhhhhho...",
  "...ohssssssho...",
  "...osesssseso...",
  "...osssmmssso...",
  "....osssssso....",
  "..oorrrrrrrroo..",
  "..oRrrrrrrrrRo..",
  ".osrrrrrrrrrrso.",
  ".osorRRRRRRroso.",
  "..o.rrggggrr.o..",
  "...obbo..obbo...",
  "...obbo..obbo...",
  "...obbb..bbbo..."
];

const HERO_DOWN1 = [
  "................",
  ".....oooooo.....",
  "....ohhhhhho....",
  "...ohhhhhhhho...",
  "...ohssssssho...",
  "...osesssseso...",
  "...osssmmssso...",
  "....osssssso....",
  "..oorrrrrrrroo..",
  "..oRrrrrrrrrRo..",
  ".osrrrrrrrrrrso.",
  ".osorRRRRRRroso.",
  "..o.rrggggrr.o..",
  "....obbbbbbo....",
  "....obbo.obbo...",
  "...obbb...bbbo.."
];

const HERO_UP0 = [
  "................",
  ".....oooooo.....",
  "....ohhhhhho....",
  "...ohhhhhhhho...",
  "...ohhhhhhhho...",
  "...ohhhhhhhho...",
  "....ohhhhhho....",
  "....osssssso....",
  "..oorrrrrrrroo..",
  "..oRrrrrrrrrRo..",
  ".osrrrrrrrrrrso.",
  ".osorRRRRRRroso.",
  "..o.rrrrrrrr.o..",
  "...obbo..obbo...",
  "...obbo..obbo...",
  "...obbb..bbbo..."
];

const HERO_UP1 = [
  "................",
  ".....oooooo.....",
  "....ohhhhhho....",
  "...ohhhhhhhho...",
  "...ohhhhhhhho...",
  "...ohhhhhhhho...",
  "....ohhhhhho....",
  "....osssssso....",
  "..oorrrrrrrroo..",
  "..oRrrrrrrrrRo..",
  ".osrrrrrrrrrrso.",
  ".osorRRRRRRroso.",
  "..o.rrrrrrrr.o..",
  "....obbbbbbo....",
  "....obbo.obbo...",
  "...obbb...bbbo.."
];

const HERO_RIGHT0 = [
  "................",
  "......ooooo.....",
  ".....ohhhho.....",
  "....ohhhhho.....",
  "....ohhssseo....",
  "....ohssseo.....",
  ".....ossso......",
  "....oorrrroo....",
  "....oRrrrrro....",
  "....osrrrrro....",
  "....osoRRRro....",
  ".....o.rggr.....",
  ".....obbo.......",
  ".....obbo.......",
  ".....obbb.......",
  "................"
];

const HERO_RIGHT1 = [
  "................",
  "......ooooo.....",
  ".....ohhhho.....",
  "....ohhhhho.....",
  "....ohhssseo....",
  "....ohssseo.....",
  ".....ossso......",
  "....oorrrroo....",
  "....oRrrrrro....",
  "....osrrrrro....",
  "....osoRRRro....",
  ".....o.rggr.....",
  ".....obbbbo.....",
  "......obbo......",
  "......obbb......",
  "................"
];

const SWORD_ROWS = [
  "..........ww",
  ".........www",
  "........www.",
  ".......www..",
  "......www...",
  ".....www....",
  ".h..www.....",
  ".hh.w.......",
  "..hhh.......",
  ".h.hh.......",
  "hh.........."
];
const SWORD_PAL = { w: '#e6ecf4', h: '#8a5a2a' };

const SLIME_ROWS = [
  "....oooo....",
  "...oggggo...",
  "..oggggggo..",
  ".oggggggggo.",
  ".ogeggggego.",
  "oggggmgggggo",
  "oggggggggggo",
  ".oooooooooo."
];
const SLIME_PAL = { o: '#1d4a22', g: '#57c14f', e: '#173d1d', m: '#2c6e2f' };

const GOBLIN_ROWS = [
  "...oooooooo...",
  "..oggggggggo..",
  "..ogeggggego..",
  "..oggggggggo..",
  "...oggmmggo...",
  "....oooooo....",
  "..ooorrrroo...",
  ".ogorRRRRrogo.",
  ".ogorRRRRrogo.",
  "..oorrrrrroo..",
  "...obbbbbo....",
  "...ob..bo.....",
  "...ob..bo.....",
  "...oo..oo....."
];
const GOBLIN_PAL = { o: '#20261c', g: '#6fae4a', e: '#c03030', m: '#2c4028', r: '#a03a3a', R: '#6e2626', b: '#5a3a20' };

const GOBLIN_ROWS2 = [
  "...oooooooo...",
  "..oggggggggo..",
  "..ogeggggego..",
  "..oggggggggo..",
  "...oggmmggo...",
  "....oooooo....",
  "..ooorrrroo...",
  ".ogorRRRRrogo.",
  ".ogorRRRRrogo.",
  "..oorrrrrroo..",
  "...obbbbbo....",
  "..ob....bo....",
  ".ob......bo...",
  ".oo......oo..."
];

const BAT_ROWS = [
  "o..........o",
  "oo........oo",
  "ooo..oo..ooo",
  ".ooooppoooo.",
  "..oppppppo..",
  "...peppep...",
  "....oppo....",
  ".....o.o...."
];
const BAT_PAL = { o: '#3a2145', p: '#7a4a8f', e: '#e04040' };

const BAT_ROWS2 = [
  "............",
  "............",
  "....oooo....",
  "...oppppo...",
  ".oopeppepoo.",
  ".oppppppppo.",
  "..o.opo.o...",
  "............"
];

const SKEL_ROWS = [
  "...oooooo...",
  "..ommmmmmo..",
  "..omemmemo..",
  "..ommmmmmo..",
  "...ommmmo...",
  "....oooo....",
  "..oommmmoo..",
  ".omommmomo..",
  ".omommmomo..",
  "..oommmmoo..",
  "....mm.mm...",
  "...omm.mmo..",
  "....om.mo...",
  "....oo.oo..."
];
const SKEL_PAL = { o: '#6b675a', m: '#e8e6da', e: '#15130f' };

const SKEL_ROWS2 = [
  "...oooooo...",
  "..ommmmmmo..",
  "..omemmemo..",
  "..ommmmmmo..",
  "...ommmmo...",
  "....oooo....",
  "..oommmmoo..",
  ".omommmomo..",
  ".omommmomo..",
  "..oommmmoo..",
  "....mm.mm...",
  "...omm.mmo..",
  "...om...mo..",
  "...oo...oo.."
];

const BOSS_ROWS = [
  "..g...gg...g......",
  "..gg.gggg.gg......",
  "...gggggggg.......",
  "..oommmmmmoo......",
  "..ommmmmmmmo......",
  "..omemmmmemo......",
  "..ommmmmmmmo......",
  "...ommmmmmo.......",
  "....oooooo........",
  "..oommmmmmoo......",
  ".omommmmmomo......",
  ".omommmmmomo......",
  "..oommmmmmoo......",
  "....ommmmmo.......",
  "...omm..mmo.......",
  "...omm..mmo.......",
  "...omm..mmo.......",
  "...ooo..ooo......."
];
const BOSS_PAL = { o: '#5a544a', m: '#d8d4c4', g: '#d4af37', e: '#ff3b3b' };

const BOSS_ROWS2 = [
  "..g...gg...g......",
  "..gg.gggg.gg......",
  "...gggggggg.......",
  "..oommmmmmoo......",
  "..ommmmmmmmo......",
  "..omemmmmemo......",
  "..ommmmmmmmo......",
  "...ommmmmmo.......",
  "....oooooo........",
  ".oooommmmmmooo....",
  ".omoommmmmmomo....",
  ".omoommmmmmomo....",
  "..oommmmmmoo......",
  "....ommmmmo.......",
  "...omm..mmo.......",
  "...omm..mmo.......",
  "...omm..mmo.......",
  "...ooo..ooo......."
];

const HERB_ROWS = [
  "....g...",
  "..g.g...",
  ".ggGgg..",
  "..gGg.g.",
  "...G..g.",
  "...G....",
  "..gG....",
  "....G..."
];
const HERB_PAL = { g: '#57c14f', G: '#2c6e2f' };

const SHARD_ROWS = [
  "...cc...",
  "..cccc..",
  ".ccCccc.",
  ".ccccCc.",
  ".cCcccc.",
  "..cccc..",
  "...cc...",
  "...cc..."
];
const SHARD_PAL = { c: '#59d7e8', C: '#bdf3fb' };

const COIN_ROWS = [
  ".ooooo.",
  "oyyyyyo",
  "oyyYyyo",
  "oyyYyyo",
  "oyyyyyo",
  ".ooooo."
];
const COIN_PAL = { y: '#e8c33a', Y: '#fff3b0', o: '#a8842a' };

const POTION_ROWS = [
  "...oo...",
  "...oo...",
  "..oPPo..",
  ".oPWPPo.",
  ".oPPPPo.",
  ".oPPPPo.",
  "..oooo.."
];
const POTION_PAL = { P: '#e05a5a', W: '#f4a0a0', o: '#5a2430' };

const NPC_ROWS_BEARD = [
  "...oooooo...",
  "..ohhhhhho..",
  "..ohhhhhho..",
  "..ohessesho.",
  "..ohsssssho.",
  "...owwwwo...",
  "..oorrrroo..",
  ".osorrrroso.",
  ".osorrrroso.",
  "..oorrrroo..",
  "...orrrro...",
  "...orrrro...",
  "...obbbo....",
  "...ooooo...."
];

const NPC_ROWS_YOUNG = [
  "...oooooo...",
  "..ohhhhhho..",
  "..ohhhhhho..",
  "..ohessesho.",
  "..ohsssssho.",
  "...oossso...",
  "..oorrrroo..",
  ".osorrrroso.",
  ".osorrrroso.",
  "..oorrrroo..",
  "...orrrro...",
  "...orrrro...",
  "...obbbo....",
  "...ooooo...."
];

function npcSprite(robe, hair, beard) {
  const pal = { o: '#241a2c', h: hair, s: '#f2c79a', e: '#241a2c', r: robe, b: '#5a3a20', w: '#e8e6da' };
  return pxSprite(beard ? NPC_ROWS_BEARD : NPC_ROWS_YOUNG, pal);
}

function buildTiles() {
  const T = [];
  const rng = mulberry32(1337);

  function base(fill) {
    const c = makeCanvas(16, 16);
    const x = c.getContext('2d');
    x.fillStyle = fill;
    x.fillRect(0, 0, 16, 16);
    return { c, x };
  }

  function specks(o, colors, n) {
    for (let i = 0; i < n; i++) {
      o.x.fillStyle = colors[(rng() * colors.length) | 0];
      o.x.fillRect((rng() * 15) | 0, (rng() * 15) | 0, 1 + ((rng() * 2) | 0), 1);
    }
    return o;
  }

  let grass = base('#4f9143');
  specks(grass, ['#447f39', '#5ba24d', '#3e7433'], 26);
  T[TILE.GRASS] = grass.c;

  let grass2 = base('#5a9d4a');
  specks(grass2, ['#4d8a3f', '#69ad58', '#457f38'], 22);
  T[TILE.GRASS2] = grass2.c;

  let flower = base('#4f9143');
  specks(flower, ['#447f39', '#5ba24d'], 18);
  flower.x.fillStyle = '#e26aa5';
  flower.x.fillRect(4, 5, 2, 2);
  flower.x.fillRect(11, 10, 2, 2);
  flower.x.fillStyle = '#f2e26a';
  flower.x.fillRect(10, 3, 1, 1);
  flower.x.fillRect(3, 12, 1, 1);
  T[TILE.FLOWER] = flower.c;

  let flower2 = base('#4f9143');
  specks(flower2, ['#447f39', '#5ba24d'], 18);
  flower2.x.fillStyle = '#e26aa5';
  flower2.x.fillRect(5, 5, 2, 2);
  flower2.x.fillRect(10, 11, 2, 2);
  flower2.x.fillStyle = '#f2e26a';
  flower2.x.fillRect(9, 4, 1, 1);
  flower2.x.fillRect(4, 12, 1, 1);
  T[TILE.FLOWER2] = flower2.c;

  let tree = base('#4f9143');
  specks(tree, ['#447f39', '#3e7433'], 12);
  tree.x.fillStyle = '#2c5e2e';
  tree.x.fillRect(4, 1, 8, 2);
  tree.x.fillRect(2, 3, 12, 6);
  tree.x.fillRect(3, 9, 10, 2);
  tree.x.fillStyle = '#3f8a42';
  tree.x.fillRect(4, 3, 4, 3);
  tree.x.fillRect(9, 6, 3, 2);
  tree.x.fillStyle = '#5a3a20';
  tree.x.fillRect(7, 11, 3, 4);
  tree.x.fillStyle = '#3f2814';
  tree.x.fillRect(6, 11, 1, 4);
  tree.x.fillRect(10, 11, 1, 4);
  T[TILE.TREE] = tree.c;

  let water = base('#2b6cb0');
  water.x.fillStyle = '#4a8fd4';
  water.x.fillRect(1, 4, 6, 1);
  water.x.fillRect(9, 9, 5, 1);
  water.x.fillRect(3, 13, 4, 1);
  water.x.fillStyle = '#1e4f8a';
  water.x.fillRect(6, 1, 5, 1);
  water.x.fillRect(11, 6, 4, 1);
  T[TILE.WATER] = water.c;

  let water2 = base('#2b6cb0');
  water2.x.fillStyle = '#4a8fd4';
  water2.x.fillRect(2, 2, 5, 1);
  water2.x.fillRect(10, 7, 4, 1);
  water2.x.fillRect(4, 11, 5, 1);
  water2.x.fillStyle = '#1e4f8a';
  water2.x.fillRect(8, 5, 4, 1);
  water2.x.fillRect(1, 10, 3, 1);
  T[TILE.WATER2] = water2.c;

  let path = base('#c9a86a');
  specks(path, ['#b08d52', '#d4b87e', '#a5834b'], 24);
  T[TILE.PATH] = path.c;

  let wall = base('#8f8a99');
  wall.x.fillStyle = '#6a6575';
  wall.x.fillRect(0, 4, 16, 1);
  wall.x.fillRect(0, 9, 16, 1);
  wall.x.fillRect(0, 14, 16, 1);
  wall.x.fillRect(5, 0, 1, 4);
  wall.x.fillRect(11, 5, 1, 4);
  wall.x.fillRect(3, 10, 1, 4);
  wall.x.fillStyle = '#a5a0b0';
  wall.x.fillRect(0, 0, 16, 1);
  T[TILE.WALL] = wall.c;

  let roof = base('#a04040');
  roof.x.fillStyle = '#7d2f2f';
  roof.x.fillRect(0, 3, 16, 1);
  roof.x.fillRect(0, 7, 16, 1);
  roof.x.fillRect(0, 11, 16, 1);
  roof.x.fillRect(0, 15, 16, 1);
  roof.x.fillStyle = '#b85454';
  roof.x.fillRect(2, 1, 3, 1);
  roof.x.fillRect(9, 5, 3, 1);
  roof.x.fillRect(4, 9, 3, 1);
  T[TILE.ROOF] = roof.c;

  let door = base('#7a4a26');
  door.x.fillStyle = '#5f3a1e';
  door.x.fillRect(5, 0, 1, 16);
  door.x.fillRect(10, 0, 1, 16);
  door.x.fillStyle = '#3f2814';
  door.x.fillRect(0, 0, 1, 16);
  door.x.fillRect(15, 0, 1, 16);
  door.x.fillRect(0, 0, 16, 1);
  door.x.fillRect(0, 15, 16, 1);
  door.x.fillStyle = '#c9a227';
  door.x.fillRect(12, 8, 2, 2);
  T[TILE.DOOR] = door.c;

  let wood = base('#a3743f');
  wood.x.fillStyle = '#8a5f33';
  wood.x.fillRect(0, 5, 16, 1);
  wood.x.fillRect(0, 10, 16, 1);
  wood.x.fillStyle = '#b5854c';
  wood.x.fillRect(2, 2, 5, 1);
  wood.x.fillRect(9, 7, 4, 1);
  T[TILE.WOOD] = wood.c;

  let cfloor = base('#57504a');
  specks(cfloor, ['#4a443d', '#655c55', '#3f3a35'], 22);
  T[TILE.CFLOOR] = cfloor.c;

  let cwall = base('#3a352f');
  cwall.x.fillStyle = '#4a443d';
  cwall.x.fillRect(1, 1, 6, 5);
  cwall.x.fillRect(9, 2, 5, 4);
  cwall.x.fillRect(2, 9, 5, 4);
  cwall.x.fillRect(10, 10, 4, 4);
  cwall.x.fillStyle = '#2a2622';
  cwall.x.fillRect(1, 6, 6, 1);
  cwall.x.fillRect(9, 6, 5, 1);
  T[TILE.CWALL] = cwall.c;

  let crystal = base('#57504a');
  specks(crystal, ['#4a443d', '#655c55'], 12);
  crystal.x.fillStyle = '#59d7e8';
  crystal.x.fillRect(6, 4, 4, 2);
  crystal.x.fillRect(5, 6, 6, 4);
  crystal.x.fillRect(6, 10, 4, 2);
  crystal.x.fillStyle = '#bdf3fb';
  crystal.x.fillRect(6, 6, 2, 3);
  T[TILE.CRYSTAL] = crystal.c;

  let lfloor = base('#3a3230');
  lfloor.x.fillStyle = '#2c2624';
  lfloor.x.fillRect(0, 7, 16, 1);
  lfloor.x.fillRect(7, 0, 1, 16);
  specks(lfloor, ['#423a37', '#322b29'], 10);
  T[TILE.LFLOOR] = lfloor.c;

  let lwall = base('#221d1c');
  lwall.x.fillStyle = '#332c2a';
  lwall.x.fillRect(1, 2, 6, 5);
  lwall.x.fillRect(9, 3, 5, 4);
  lwall.x.fillRect(2, 10, 5, 4);
  lwall.x.fillRect(10, 11, 4, 3);
  lwall.x.fillStyle = '#443a38';
  lwall.x.fillRect(0, 0, 16, 1);
  T[TILE.LWALL] = lwall.c;

  let bones = base('#3a3230');
  bones.x.fillStyle = '#2c2624';
  bones.x.fillRect(0, 7, 16, 1);
  bones.x.fillRect(7, 0, 1, 16);
  bones.x.fillStyle = '#cfcabb';
  bones.x.fillRect(3, 10, 6, 1);
  bones.x.fillRect(9, 5, 4, 1);
  bones.x.fillRect(4, 4, 3, 3);
  bones.x.fillStyle = '#15130f';
  bones.x.fillRect(5, 5, 1, 1);
  T[TILE.BONES] = bones.c;

  return T;
}

function buildSprites() {
  SPR.hero.down = [pxSprite(HERO_DOWN0, HERO_PAL), pxSprite(HERO_DOWN1, HERO_PAL)];
  SPR.hero.up = [pxSprite(HERO_UP0, HERO_PAL), pxSprite(HERO_UP1, HERO_PAL)];
  SPR.hero.right = [pxSprite(HERO_RIGHT0, HERO_PAL), pxSprite(HERO_RIGHT1, HERO_PAL)];
  SPR.hero.left = [flipSprite(SPR.hero.right[0]), flipSprite(SPR.hero.right[1])];

  const slime = pxSprite(SLIME_ROWS, SLIME_PAL);
  const goblin0 = pxSprite(GOBLIN_ROWS, GOBLIN_PAL);
  const goblin1 = pxSprite(GOBLIN_ROWS2, GOBLIN_PAL);
  const bat0 = pxSprite(BAT_ROWS, BAT_PAL);
  const bat1 = pxSprite(BAT_ROWS2, BAT_PAL);
  const skel0 = pxSprite(SKEL_ROWS, SKEL_PAL);
  const skel1 = pxSprite(SKEL_ROWS2, SKEL_PAL);
  const boss0 = pxSprite(BOSS_ROWS, BOSS_PAL);
  const boss1 = pxSprite(BOSS_ROWS2, BOSS_PAL);

  SPR.enemies = { slime, goblin: goblin0, bat: bat0, skel: skel0, boss: boss0 };
  SPR.frames = {
    slime: [slime],
    goblin: [goblin0, goblin1],
    bat: [bat0, bat1],
    skel: [skel0, skel1],
    boss: [boss0, boss1]
  };
  SPR.framesF = {
    goblin: [flipSprite(goblin0), flipSprite(goblin1)],
    bat: [flipSprite(bat0), flipSprite(bat1)],
    skel: [flipSprite(skel0), flipSprite(skel1)]
  };

  SPR.npcs.elder = npcSprite('#9aa0ac', '#e8e6da', true);
  SPR.npcs.shop = npcSprite('#3b6ea5', '#5a3a20', false);
  SPR.npcs.lia = npcSprite('#3f8a5c', '#e0c34a', false);
  SPR.npcs.vila = npcSprite('#8a5fb0', '#4a3020', false);

  SPR.items.herb = pxSprite(HERB_ROWS, HERB_PAL);
  SPR.items.shard = pxSprite(SHARD_ROWS, SHARD_PAL);
  SPR.items.coin = pxSprite(COIN_ROWS, COIN_PAL);
  SPR.items.potion = pxSprite(POTION_ROWS, POTION_PAL);

  SPR.sword = pxSprite(SWORD_ROWS, SWORD_PAL);
  SPR.tiles = buildTiles();
  SPR.ready = true;
}
