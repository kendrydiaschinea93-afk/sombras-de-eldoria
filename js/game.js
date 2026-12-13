'use strict';

const VIEW_W = 320;
const VIEW_H = 192;
const SCALE = 3;

const gameCanvas = document.getElementById('game');
const gameCtx = gameCanvas.getContext('2d');
const uctx = document.getElementById('ui').getContext('2d');
uctx.imageSmoothingEnabled = false;
gameCtx.imageSmoothingEnabled = false;

const G = {
  state: 'title',
  time: 0,
  last: 0,
  map: null,
  player: null,
  enemies: [],
  pickups: [],
  particles: [],
  popups: [],
  cam: { x: 0, y: 0 },
  shake: 0,
  hitStop: 0,
  fade: 0,
  bossIntro: 0,
  ambient: [],
  ambientT: 0,
  rings: [],
  portalCd: 0,
  msg: '',
  msgT: 0,
  saveT: 0,
  victoryT: 0,
  wantAttack: false,
  wantSpin: false,
  quest: { index: 0, active: false, side: 'none' },
  flags: { bossDead: false, herbs: [] },
  ui: { invSel: 0, shopSel: 0, dlgName: '', dlgLines: [], dlgEnd: null },
  keys: {}
};

const AMBIENT = {
  village: { color: '#e8e26a', vy: -7, life: 5, sway: true },
  forest: { colors: ['#7ac74f', '#a5d86e', '#d8a24a'], vy: 20, life: 5, sway: true },
  cave: { color: '#8a94a0', vy: 6, life: 6 },
  lair: { colors: ['#ff7a4a', '#ffb84a'], vy: -24, life: 4 }
};

function makePlayer() {
  return {
    x: 0, y: 0, dir: 'down', animT: 0, frame: 0, moving: false,
    level: 1, xp: 0, hp: 100, maxHp: 100, mp: 50, maxMp: 50,
    gold: 30,
    inv: { potion_s: 2 },
    equip: { weapon: 'rusty_sword', armor: 'cloth_armor', trinket: null },
    atkCd: 0, spinCd: 0, invuln: 0, attackT: 0,
    killCounts: {}
  };
}

function xpNeed(l) {
  return 40 + l * 35 + l * l * 12;
}

function recalcMax() {
  const p = G.player;
  const trinket = p.equip.trinket ? ITEMS[p.equip.trinket] : null;
  p.maxHp = 90 + p.level * 15 + (trinket && trinket.hp ? trinket.hp : 0);
  p.maxMp = 40 + p.level * 6;
  p.hp = Math.min(p.hp, p.maxHp);
  p.mp = Math.min(p.mp, p.maxMp);
}

function playerAtk() {
  const p = G.player;
  const t = p.equip.trinket ? ITEMS[p.equip.trinket] : null;
  return 2 + p.level + ITEMS[p.equip.weapon].atk + (t && t.atk ? t.atk : 0);
}

function playerDef() {
  const p = G.player;
  const t = p.equip.trinket ? ITEMS[p.equip.trinket] : null;
  return ITEMS[p.equip.armor].def + (t && t.def ? t.def : 0);
}

function addItem(id, n) {
  G.player.inv[id] = (G.player.inv[id] || 0) + n;
}

function removeItem(id, n) {
  G.player.inv[id] = Math.max(0, (G.player.inv[id] || 0) - n);
}

function countItem(id) {
  return G.player.inv[id] || 0;
}

function invList() {
  return Object.keys(G.player.inv).filter(id => G.player.inv[id] > 0);
}

function questProgress(q) {
  if (q.type === 'kill') return G.player.killCounts[q.target] || 0;
  return countItem(q.item);
}

function showMsg(m) {
  G.msg = m;
  G.msgT = 2.6;
}

function makePop(x, y, txt, color) {
  return { x, y, txt, color, life: 0.9, vy: -34 };
}

function spawnParticles(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 30 + Math.random() * 70;
    G.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 30,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.7,
      color,
      size: 1 + ((Math.random() * 2) | 0)
    });
  }
}

function updateParticles(dt) {
  for (const pt of G.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 140 * dt;
    pt.life -= dt;
  }
  G.particles = G.particles.filter(pt => pt.life > 0);
}

function updatePopups(dt) {
  for (const p of G.popups) {
    p.y += p.vy * dt;
    p.life -= dt;
  }
  G.popups = G.popups.filter(p => p.life > 0);
}

function grantXp(n) {
  const p = G.player;
  p.xp += n;
  showMsg('+' + n + ' EXP');
  while (p.xp >= xpNeed(p.level)) {
    p.xp -= xpNeed(p.level);
    p.level++;
    recalcMax();
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    G.popups.push(makePop(p.x, p.y - 26, '¡NIVEL ' + p.level + '!', '#ffd34d'));
    pushRing(p.x, p.y - 4, '#ffd34d', 40);
    spawnParticles(p.x, p.y - 8, 16, '#ffe9a0');
    Sfx.level();
  }
}

function hasSave() {
  try {
    return !!localStorage.getItem('eldoria_save');
  } catch (e) {
    return false;
  }
}

function saveGame() {
  try {
    const p = G.player;
    if (!p) return;
    const data = {
      v: 1,
      map: G.map.id, x: p.x, y: p.y,
      level: p.level, xp: p.xp, hp: p.hp, mp: p.mp, gold: p.gold,
      inv: p.inv, equip: p.equip, killCounts: p.killCounts,
      quest: G.quest, flags: G.flags
    };
    localStorage.setItem('eldoria_save', JSON.stringify(data));
  } catch (e) { }
}

function loadGame() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem('eldoria_save'));
  } catch (e) {
    return false;
  }
  if (!data || data.v !== 1) return false;
  G.player = makePlayer();
  const p = G.player;
  p.level = data.level; p.xp = data.xp; p.gold = data.gold;
  p.inv = data.inv; p.equip = data.equip; p.killCounts = data.killCounts || {};
  G.quest = data.quest;
  G.flags = data.flags;
  recalcMax();
  p.hp = Math.min(data.hp, p.maxHp);
  p.mp = Math.min(data.mp, p.maxMp);
  loadMap(data.map, data.x, data.y);
  G.state = 'play';
  showMsg('Partida cargada');
  return true;
}

function newGame() {
  G.player = makePlayer();
  recalcMax();
  G.quest = { index: 0, active: false, side: 'none' };
  G.flags = { bossDead: false, herbs: [] };
  loadMap('village', MAPS.village.spawn.x, MAPS.village.spawn.y);
  G.state = 'play';
  showMsg('Bienvenido a Eldoria, héroe');
  Sfx.quest();
}

function spawnAmbient() {
  const kind = AMBIENT[G.map.id];
  if (!kind) return;
  const colors = kind.colors || [kind.color];
  const x = G.cam.x - 20 + Math.random() * (VIEW_W + 40);
  const y = kind.vy > 0 ? G.cam.y - 10 : G.cam.y + VIEW_H + 10;
  G.ambient.push({
    x, y,
    vx: kind.vx !== undefined ? kind.vx : Math.random() * 10 - 5,
    vy: kind.vy,
    t: Math.random() * 6,
    life: kind.life * (0.7 + Math.random() * 0.6),
    color: colors[(Math.random() * colors.length) | 0],
    sway: !!kind.sway
  });
}

function pushRing(x, y, color, maxR) {
  G.rings.push({ x, y, r: 5, maxR: maxR || 34, life: 0.45, maxLife: 0.45, color });
}

function loadMap(id, tx, ty) {
  const def = MAPS[id];
  G.map = def;
  G.enemies = [];
  G.particles = [];
  G.popups = [];
  G.pickups = [];
  G.ambient = [];
  G.rings = [];
  G.fade = 1;
  if (id === 'lair' && !G.flags.bossDead) {
    G.bossIntro = 3.2;
    Sfx.boss();
  } else {
    G.bossIntro = 0;
  }
  for (const s of def.spawns) {
    for (let i = 0; i < s.count; i++) {
      if (s.type === 'boss' && G.flags.bossDead) continue;
      const pos = randomWalkableIn(s.rect);
      if (!pos) continue;
      const e = makeEnemy(s.type, pos.x, pos.y);
      e.homeX = pos.x;
      e.homeY = pos.y;
      e.rect = s.rect;
      G.enemies.push(e);
    }
  }
  for (let i = 0; i < def.pickups.length; i++) {
    const defPk = def.pickups[i];
    if (defPk.kind === 'herb' && G.flags.herbs.indexOf(i) !== -1) continue;
    G.pickups.push({ kind: defPk.kind, x: defPk.x, y: defPk.y, idx: i, t: Math.random() * 6, got: false });
  }
  if (tx !== undefined) {
    G.player.x = tx;
    G.player.y = ty;
  }
  G.cam.x = Math.max(0, Math.min(G.map.w * 16 - VIEW_W, G.player.x - VIEW_W / 2));
  G.cam.y = Math.max(0, Math.min(G.map.h * 16 - VIEW_H, G.player.y - VIEW_H / 2));
  G.portalCd = 0.8;
  showMsg(def.name);
  saveGame();
}

function doAttack() {
  const p = G.player;
  p.atkCd = 0.38;
  p.attackT = 0.16;
  Sfx.slash();
  const dirV = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[p.dir];
  const fx = p.x + dirV[0] * 14;
  const fy = p.y + dirV[1] * 14;
  let hitAny = false;
  for (const e of G.enemies) {
    if (e.dead || e.dying) continue;
    const d = Math.hypot(e.x - fx, e.y - fy);
    if (d < 22 || Math.hypot(e.x - p.x, e.y - p.y) < 14) {
      damageEnemy(e, playerAtk() * (0.85 + Math.random() * 0.3), dirV);
      hitAny = true;
    }
  }
  if (hitAny) Sfx.hit();
}

function doSpin() {
  const p = G.player;
  p.mp -= 20;
  p.spinCd = 2.5;
  p.attackT = 0.2;
  Sfx.spin();
  spawnParticles(p.x, p.y - 4, 12, '#8ab8ff');
  pushRing(p.x, p.y - 4, '#8ab8ff', 38);
  for (const e of G.enemies) {
    if (e.dead || e.dying) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < 36) {
      const nx = d > 0 ? (e.x - p.x) / d : 0;
      const ny = d > 0 ? (e.y - p.y) / d : 1;
      damageEnemy(e, playerAtk() * 1.25 * (0.9 + Math.random() * 0.2), [nx, ny]);
    }
  }
}

function damageEnemy(e, raw, dirV) {
  const dmg = Math.max(1, Math.round(raw - e.d.def));
  e.hp -= dmg;
  e.flash = 0.15;
  e.kb.x = (dirV ? dirV[0] : 0) * 90;
  e.kb.y = (dirV ? dirV[1] : 0) * 90;
  G.hitStop = 0.045;
  G.popups.push(makePop(e.x + (Math.random() * 8 - 4), e.y - 16, String(dmg), '#ffd34d'));
  spawnParticles(e.x, e.y - 8, 5, '#ff8a5a');
  if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
  e.dying = true;
  e.deathT = 0.35;
  e.respawnT = 25;
  e.kb.x = 0;
  e.kb.y = 0;
  spawnParticles(e.x, e.y - 8, e.d.boss ? 30 : 14, e.d.boss ? '#d8d4c4' : '#9adf6a');
  const p = G.player;
  p.killCounts[e.type] = (p.killCounts[e.type] || 0) + 1;
  grantXp(e.d.xp);
  const total = e.d.gold[0] + ((Math.random() * (e.d.gold[1] - e.d.gold[0])) | 0);
  const nCoins = Math.min(4, Math.max(1, Math.round(total / 12)));
  for (let i = 0; i < nCoins; i++) {
    G.pickups.push({
      kind: 'coin', val: Math.max(1, Math.round(total / nCoins)),
      x: e.x + Math.random() * 18 - 9, y: e.y + Math.random() * 14 - 7,
      t: Math.random() * 6, got: false
    });
  }
  if (Math.random() < 0.1) {
    G.pickups.push({ kind: 'potion', x: e.x, y: e.y, t: 0, got: false });
  }
  if (G.map.id === 'cave' && Math.random() < 0.4) {
    G.pickups.push({ kind: 'shard', x: e.x + 6, y: e.y, t: 0, got: false });
  }
  if (e.d.boss) {
    for (const o of G.enemies) {
      if (o !== e && !o.dead && !o.dying) {
        o.hp = 0;
        killEnemy(o);
      }
    }
    G.flags.bossDead = true;
    G.victoryT = 2.2;
    Sfx.boss();
    saveGame();
  }
  const q = MAIN_QUESTS[G.quest.index];
  if (G.quest.active && q && q.type === 'kill' && q.target === e.type) {
    const prog = questProgress(q);
    if (prog >= q.need) {
      showMsg('¡Vuelve con el Anciano Maren!');
      Sfx.quest();
    } else {
      showMsg(e.d.name + ' eliminado: ' + prog + '/' + q.need);
    }
  }
}

function collectPickup(pk) {
  pk.got = true;
  if (pk.kind === 'herb') {
    addItem('herb', 1);
    G.flags.herbs.push(pk.idx);
    Sfx.pick();
    showMsg('Hierba curativa recogida');
  } else if (pk.kind === 'shard') {
    addItem('crystal_shard', 1);
    Sfx.pick();
    showMsg('Fragmento de cristal recogido');
  } else if (pk.kind === 'coin') {
    G.player.gold += pk.val || 5;
    Sfx.coin();
  } else if (pk.kind === 'potion') {
    addItem('potion_s', 1);
    Sfx.pick();
    showMsg('Poción Pequeña encontrada');
  }
}

function hurtPlayer(raw) {
  const p = G.player;
  if (!p || p.invuln > 0 || G.state !== 'play') return;
  const dmg = Math.max(1, Math.round(raw - playerDef() * 0.8));
  p.hp -= dmg;
  p.invuln = 0.8;
  G.shake = 0.35;
  Sfx.hurt();
  G.popups.push(makePop(p.x, p.y - 18, String(dmg), '#ff5a5a'));
  if (p.hp <= 0) {
    p.hp = 0;
    G.state = 'dead';
    Sfx.die();
  }
}

function respawn() {
  const p = G.player;
  p.hp = p.maxHp;
  p.mp = p.maxMp;
  p.gold = Math.floor(p.gold * 0.8);
  loadMap('village', MAPS.village.spawn.x, MAPS.village.spawn.y);
  G.state = 'play';
  showMsg('Despiertas en la aldea...');
  saveGame();
}

function openDialog(name, lines, onEnd) {
  G.state = 'dialog';
  G.ui.dlgName = name;
  G.ui.dlgLines = lines;
  G.ui.dlgEnd = onEnd || null;
}

function advanceDialog() {
  const end = G.ui.dlgEnd;
  G.state = 'play';
  G.ui.dlgEnd = null;
  if (end) end();
}

function tryInteract() {
  const p = G.player;
  let best = null;
  let bd = 30;
  for (const n of G.map.npcs) {
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bd) { bd = d; best = n; }
  }
  if (!best) return;
  Sfx.menu();
  if (best.id === 'shop') {
    G.state = 'shop';
    G.ui.shopSel = 0;
  } else if (best.id === 'elder') {
    elderDialog();
  } else if (best.id === 'lia') {
    liaDialog();
  } else {
    vilaDialog();
  }
}

function elderDialog() {
  const q = MAIN_QUESTS[G.quest.index];
  if (G.quest.active && q) {
    if (questProgress(q) >= q.need) {
      openDialog('Anciano Maren', [
        '¡Lo has logrado, héroe!',
        'La aldea entera te lo agradece. Toma tu recompensa.'
      ], () => {
        G.quest.active = false;
        if (q.gold) G.player.gold += q.gold;
        if (q.type === 'collect') removeItem(q.item, q.need);
        if (q.itemReward) addItem(q.itemReward, 1);
        if (q.type === 'kill' && q.item) addItem(q.item, 1);
        grantXp(q.xp || 0);
        G.quest.index++;
        Sfx.quest();
        showMsg('Misión completada: ' + q.name);
        saveGame();
      });
    } else {
      openDialog('Anciano Maren', [
        'La misión "' + q.name + '" sigue pendiente.',
        'Progreso: ' + questProgress(q) + ' / ' + q.need
      ]);
    }
  } else if (q) {
    const intros = [
      ['Viajero, nuestro bosque sufre una plaga de slimes.',
        'Elimina 5 slimes y la aldea te recompensará.'],
      ['Los goblins aprovechan el desorden para atacarnos...',
        'Acaba con 8 goblins del bosque.'],
      ['Necesito 3 fragmentos de cristal de la caverna del este.',
        'Los esqueletos que allí moran los guardan celosamente.'],
      ['Todo está listo, héroe. El Rey Esqueleto aguarda en la cripta.',
        'Entra por la caverna y acaba con él.',
        '¡Que la luz te acompañe!']
    ][G.quest.index];
    openDialog('Anciano Maren', intros, () => {
      G.quest.active = true;
      Sfx.quest();
      showMsg('Nueva misión: ' + q.name);
      saveGame();
    });
  } else {
    openDialog('Anciano Maren', [
      'Eldoria vuelve a respirar en paz.',
      'Gracias, héroe. Tu leyenda vivirá para siempre.'
    ]);
  }
}

function liaDialog() {
  if (G.quest.side === 'done') {
    openDialog('Lia', ['¡Gracias de nuevo por las hierbas!', 'Vuelve si necesitas pociones... bueno, ¡de la tienda de Bruno!']);
  } else if (G.quest.side === 'active') {
    if (countItem('herb') >= 2) {
      openDialog('Lia', [
        '¡Mis hierbas! Eres increíble, héroe.',
        'Toma estas pociones como prometí.'
      ], () => {
        removeItem('herb', 2);
        addItem('potion_s', 3);
        G.player.gold += SIDE_QUEST.gold;
        G.quest.side = 'done';
        Sfx.quest();
        showMsg('Misión completada: ' + SIDE_QUEST.name);
        saveGame();
      });
    } else {
      openDialog('Lia', ['¿Conseguiste las 2 hierbas del bosque?', 'Las hierbas crecen entre la hierba alta... ¡fíjate bien!']);
    }
  } else {
    openDialog('Lia', [
      '¡Ay, héroe! Se me acabaron las hierbas curativas.',
      '¿Me traes 2 hierbas del bosque? Te daré pociones.'
    ], () => {
      G.quest.side = 'active';
      showMsg('Nueva misión: ' + SIDE_QUEST.name);
      Sfx.quest();
    });
  }
}

function vilaDialog() {
  const lines = [
    ['Buen día, forastero.', 'Dicen que en la cripta del este duerme un rey muerto...'],
    ['Los murciélagos de la caverna dan mucho asco.', '¡Y muerden más fuerte de lo que parecen!'],
    ['Compré una espada de acero a Bruno.', 'Ahora solo me falta valor para usarla.']
  ][(G.time | 0) % 3];
  openDialog('Aldeano Tom', lines);
}

function shopBuy() {
  const id = SHOP_STOCK[G.ui.shopSel];
  const d = ITEMS[id];
  if (G.player.gold >= d.price) {
    G.player.gold -= d.price;
    addItem(id, 1);
    Sfx.buy();
    showMsg('Comprado: ' + d.name);
  } else {
    Sfx.err();
    showMsg('Oro insuficiente');
  }
}

function invUse() {
  const list = invList();
  if (G.ui.invSel >= list.length) G.ui.invSel = list.length - 1;
  const id = list[G.ui.invSel];
  if (!id) return;
  const d = ITEMS[id];
  const p = G.player;
  if (d.kind === 'consumable') {
    if (d.heal) p.hp = Math.min(p.maxHp, p.hp + d.heal);
    if (d.mana) p.mp = Math.min(p.maxMp, p.mp + d.mana);
    removeItem(id, 1);
    Sfx.potion();
    showMsg('Usado: ' + d.name);
  } else if (d.kind === 'weapon' || d.kind === 'armor' || d.kind === 'trinket') {
    const slot = d.kind;
    const old = p.equip[slot];
    p.equip[slot] = id;
    removeItem(id, 1);
    if (old) addItem(old, 1);
    recalcMax();
    Sfx.buy();
    showMsg('Equipado: ' + d.name);
  } else {
    Sfx.err();
  }
  const nl = invList().length;
  if (G.ui.invSel >= nl) G.ui.invSel = Math.max(0, nl - 1);
}

function updatePlay(dt) {
  const p = G.player;
  G.time += dt;
  G.msgT = Math.max(0, G.msgT - dt);

  const k = G.keys;
  let mx = 0, my = 0;
  if (k['KeyA'] || k['ArrowLeft']) mx -= 1;
  if (k['KeyD'] || k['ArrowRight']) mx += 1;
  if (k['KeyW'] || k['ArrowUp']) my -= 1;
  if (k['KeyS'] || k['ArrowDown']) my += 1;
  p.moving = !!(mx || my);
  if (mx && my) { mx *= 0.707; my *= 0.707; }
  const spd = 88;
  if (p.moving) {
    moveEntity(p, mx * spd * dt, my * spd * dt);
    for (const n of G.map.npcs) {
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d < 11 && d > 0) {
        moveEntity(p, (p.x - n.x) / d * 30 * dt, (p.y - n.y) / d * 30 * dt);
      }
    }
    p.animT += dt;
    if (Math.abs(mx) > Math.abs(my)) p.dir = mx > 0 ? 'right' : 'left';
    else if (my) p.dir = my > 0 ? 'down' : 'up';
  }
  p.frame = p.moving ? ((p.animT * 7) | 0) % 2 : 0;

  p.atkCd = Math.max(0, p.atkCd - dt);
  p.spinCd = Math.max(0, p.spinCd - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.attackT = Math.max(0, p.attackT - dt);
  p.mp = Math.min(p.maxMp, p.mp + 2.5 * dt);

  if (G.wantAttack) {
    G.wantAttack = false;
    if (p.atkCd <= 0) doAttack();
  }
  if (G.wantSpin) {
    G.wantSpin = false;
    if (p.spinCd <= 0 && p.mp >= 20) doSpin();
    else if (p.mp < 20) { showMsg('PM insuficientes'); Sfx.err(); }
  }

  for (const e of G.enemies) updateEnemy(e, dt);
  for (let i = 0; i < G.enemies.length; i++) {
    const a = G.enemies[i];
    if (a.dead || a.dying) continue;
    for (let j = i + 1; j < G.enemies.length; j++) {
      const b = G.enemies[j];
      if (b.dead || b.dying) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 10 && d > 0) {
        const push = 14 * dt;
        moveEntity(a, -dx / d * push, -dy / d * push);
        moveEntity(b, dx / d * push, dy / d * push);
      }
    }
  }

  for (const pk of G.pickups) {
    pk.t += dt;
    if (Math.hypot(pk.x - p.x, pk.y - p.y) < 14) collectPickup(pk);
  }
  G.pickups = G.pickups.filter(pk => !pk.got);

  G.portalCd = Math.max(0, G.portalCd - dt);
  if (G.portalCd <= 0) {
    for (const pt of G.map.portals) {
      if (p.x >= pt.x * 16 && p.x < (pt.x + pt.w) * 16 && p.y >= pt.y * 16 && p.y < (pt.y + pt.h) * 16) {
        Sfx.menu();
        loadMap(pt.to, pt.tx, pt.ty);
        break;
      }
    }
  }

  updateParticles(dt);
  updatePopups(dt);

  G.fade = Math.max(0, G.fade - dt * 1.6);
  if (G.bossIntro > 0) G.bossIntro -= dt;

  G.ambientT -= dt;
  if (G.ambientT <= 0) {
    G.ambientT = 0.22;
    if (G.ambient.length < 42) spawnAmbient();
  }
  for (const ap of G.ambient) {
    ap.t += dt;
    ap.x += ap.vx * dt + (ap.sway ? Math.sin(ap.t * 2.5) * 16 * dt : 0);
    ap.y += ap.vy * dt;
    ap.life -= dt;
  }
  G.ambient = G.ambient.filter(a => a.life > 0);

  for (const rg of G.rings) {
    rg.r += (rg.maxR / 0.45) * dt;
    rg.life -= dt;
  }
  G.rings = G.rings.filter(r => r.life > 0);

  for (const pt of G.map.portals) {
    if (Math.random() < dt * 7) {
      const pcx = (pt.x + pt.w / 2) * 16;
      const pcy = (pt.y + pt.h / 2) * 16;
      G.particles.push({
        x: pcx + Math.random() * 20 - 10,
        y: pcy + Math.random() * 16 - 8,
        vx: Math.random() * 8 - 4,
        vy: -16,
        life: 0.9,
        maxLife: 0.9,
        color: '#8ab8ff',
        size: 1
      });
    }
  }

  G.shake = Math.max(0, G.shake - dt * 2.5);
  G.saveT += dt;
  if (G.saveT > 15) { G.saveT = 0; saveGame(); }

  if (G.victoryT > 0) {
    G.victoryT -= dt;
    if (G.victoryT <= 0) G.state = 'victory';
  }

  const ctx = Math.max(0, Math.min(G.map.w * 16 - VIEW_W, p.x - VIEW_W / 2));
  const cty = Math.max(0, Math.min(G.map.h * 16 - VIEW_H, p.y - VIEW_H / 2));
  const cf = Math.min(1, dt * 8);
  G.cam.x += (ctx - G.cam.x) * cf;
  G.cam.y += (cty - G.cam.y) * cf;
}

function drawPlayer() {
  const p = G.player;
  if (p.invuln > 0 && ((G.time * 18) | 0) % 2 === 0) return;
  const set = SPR.hero[p.dir];
  const spr = set[p.frame] || set[0];
  let ox = 0, oy = 0;
  if (p.attackT > 0) {
    const dv = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[p.dir];
    ox = dv[0] * 3;
    oy = dv[1] * 3;
  } else if (p.frame === 1 && p.moving) {
    oy = -1;
  }
  gameCtx.drawImage(spr, Math.round(p.x + ox - spr.width / 2), Math.round(p.y + oy + 8 - spr.height));
}

function drawEnemy(e) {
  const frames = e.dir < 0 && SPR.framesF[e.d.spr] ? SPR.framesF[e.d.spr] : SPR.frames[e.d.spr];
  const spr0 = frames[0];
  gameCtx.fillStyle = 'rgba(0,0,0,0.25)';
  gameCtx.beginPath();
  gameCtx.ellipse(e.x, e.y + 6, 7, 3, 0, 0, Math.PI * 2);
  gameCtx.fill();
  if (e.dying) {
    const frac = Math.max(0, e.deathT / 0.35);
    const s = 0.5 + 0.5 * frac;
    gameCtx.globalAlpha = frac;
    gameCtx.drawImage(spr0, Math.round(e.x - spr0.width * s / 2), Math.round(e.y + 8 - spr0.height * s), spr0.width * s, spr0.height * s);
    gameCtx.globalAlpha = 1;
    return;
  }
  let spr = spr0;
  if (e.d.spr === 'bat') {
    spr = frames[((e.animT * 10) | 0) % 2];
  } else if (e.d.spr === 'boss') {
    spr = frames[((e.animT * 2) | 0) % 2];
  } else if (frames.length > 1) {
    spr = frames[e.moved ? ((e.animT * 7) | 0) % 2 : 0];
  }
  if (e.d.spr === 'slime') {
    const s = 1 + Math.sin(e.animT * 6) * 0.12;
    gameCtx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y + 6 - spr.height * s), spr.width, spr.height * s);
  } else if (e.d.spr === 'bat') {
    const bob = Math.sin(e.animT * 8) * 3;
    gameCtx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height - 4 + bob));
  } else if (e.d.spr === 'boss') {
    const bob = Math.sin(e.animT * 3) * 1.5;
    gameCtx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y + 8 - spr.height + bob));
  } else {
    gameCtx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y + 8 - spr.height));
  }
  if (e.flash > 0) {
    gameCtx.globalAlpha = 0.45;
    gameCtx.fillStyle = '#fff';
    gameCtx.fillRect(Math.round(e.x - spr.width / 2), Math.round(e.y + 8 - spr.height), spr.width, spr.height);
    gameCtx.globalAlpha = 1;
  }
  if (e.aggroT > 0 && !e.d.boss) {
    const blink = ((e.aggroT * 10) | 0) % 2 === 0;
    if (blink) {
      gameCtx.fillStyle = '#ff5a3a';
      gameCtx.fillRect(Math.round(e.x - 1), Math.round(e.y - spr.height - 6), 2, 5);
      gameCtx.fillRect(Math.round(e.x - 1), Math.round(e.y - spr.height + 1), 2, 2);
    }
  }
}

function drawNpc(n, bob) {
  bob = bob || 0;
  const spr = SPR.npcs[n.id];
  gameCtx.fillStyle = 'rgba(0,0,0,0.25)';
  gameCtx.beginPath();
  gameCtx.ellipse(n.x, n.y + 6, 6, 2.5, 0, 0, Math.PI * 2);
  gameCtx.fill();
  gameCtx.drawImage(spr, Math.round(n.x - spr.width / 2), Math.round(n.y + bob + 8 - spr.height));
  let mark = null;
  let color = '#ffd34d';
  if (n.id === 'elder' && G.quest.index < MAIN_QUESTS.length) {
    const q = MAIN_QUESTS[G.quest.index];
    mark = '!';
    if (G.quest.active && questProgress(q) >= q.need) color = '#6ae06a';
  }
  if (n.id === 'lia') {
    if (G.quest.side === 'none') { mark = '!'; }
    else if (G.quest.side === 'active' && countItem('herb') >= SIDE_QUEST.need) { mark = '!'; color = '#6ae06a'; }
  }
  if (mark) {
    const bob = Math.sin(G.time * 4) * 2;
    uctx.font = 'bold 18px "Lucida Console",monospace';
    uctx.textAlign = 'center';
    uctx.fillStyle = '#000';
    uctx.fillText(mark, (n.x - G.cam.x) * 3 + 1, (n.y - G.cam.y) * 3 - 40 + bob + 1);
    uctx.fillStyle = color;
    uctx.fillText(mark, (n.x - G.cam.x) * 3, (n.y - G.cam.y) * 3 - 40 + bob);
    uctx.textAlign = 'left';
  }
}

function drawSword() {
  const p = G.player;
  if (p.attackT <= 0) return;
  const prog = 1 - p.attackT / 0.16;
  const base = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.dir];
  gameCtx.save();
  gameCtx.translate(Math.round(p.x), Math.round(p.y - 2));
  gameCtx.rotate(base - 0.9 + prog * 1.8);
  gameCtx.drawImage(SPR.sword, 2, -13);
  gameCtx.restore();
}

function drawSlash() {
  const p = G.player;
  if (p.attackT <= 0) return;
  const prog = 1 - p.attackT / 0.16;
  const base = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.dir];
  gameCtx.save();
  gameCtx.translate(Math.round(p.x), Math.round(p.y - 4));
  gameCtx.rotate(base - 1.1 + prog * 1.9);
  gameCtx.strokeStyle = 'rgba(255,235,170,' + Math.max(0, 0.85 - prog * 0.75) + ')';
  gameCtx.lineWidth = 3;
  gameCtx.beginPath();
  gameCtx.arc(0, 0, 17, -0.55, 0.55);
  gameCtx.stroke();
  gameCtx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, 0.6 - prog * 0.55) + ')';
  gameCtx.lineWidth = 1.5;
  gameCtx.beginPath();
  gameCtx.arc(0, 0, 20, -0.4, 0.4);
  gameCtx.stroke();
  gameCtx.restore();
}

function render() {
  uctx.clearRect(0, 0, 960, 576);
  gameCtx.setTransform(1, 0, 0, 1, 0, 0);
  gameCtx.fillStyle = '#08070d';
  gameCtx.fillRect(0, 0, 960, 576);
  if (G.state === 'title') {
    drawTitle();
    return;
  }
  if (!G.map || !G.player) return;

  let shx = 0, shy = 0;
  if (G.shake > 0) {
    shx = (Math.random() * 8 - 4) * G.shake;
    shy = (Math.random() * 8 - 4) * G.shake;
  }
  gameCtx.setTransform(SCALE, 0, 0, SCALE, Math.round(-G.cam.x * SCALE + shx), Math.round(-G.cam.y * SCALE + shy));

  const x0 = Math.max(0, (G.cam.x / 16) | 0);
  const y0 = Math.max(0, (G.cam.y / 16) | 0);
  const x1 = Math.min(G.map.w - 1, ((G.cam.x + VIEW_W) / 16) + 1 | 0);
  const y1 = Math.min(G.map.h - 1, ((G.cam.y + VIEW_H) / 16) + 1 | 0);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      let tid = G.map.tiles[ty * G.map.w + tx];
      if (tid === TILE.WATER && ((G.time * 1.5) | 0) % 2 === 1) tid = TILE.WATER2;
      if (tid === TILE.FLOWER && ((tx * 7 + ty * 13 + ((G.time * 1.2) | 0)) % 5) === 0) tid = TILE.FLOWER2;
      gameCtx.drawImage(SPR.tiles[tid], tx * 16, ty * 16);
      if (tid === TILE.WATER || tid === TILE.WATER2) {
        gameCtx.fillStyle = 'rgba(191,232,255,0.5)';
        const up = ty > 0 ? G.map.tiles[(ty - 1) * G.map.w + tx] : tid;
        const dn = ty < G.map.h - 1 ? G.map.tiles[(ty + 1) * G.map.w + tx] : tid;
        const lf = tx > 0 ? G.map.tiles[ty * G.map.w + tx - 1] : tid;
        const rt = tx < G.map.w - 1 ? G.map.tiles[ty * G.map.w + tx + 1] : tid;
        if (up !== TILE.WATER && up !== TILE.WATER2) gameCtx.fillRect(tx * 16, ty * 16, 16, 1);
        if (dn !== TILE.WATER && dn !== TILE.WATER2) gameCtx.fillRect(tx * 16, ty * 16 + 15, 16, 1);
        if (lf !== TILE.WATER && lf !== TILE.WATER2) gameCtx.fillRect(tx * 16, ty * 16, 1, 16);
        if (rt !== TILE.WATER && rt !== TILE.WATER2) gameCtx.fillRect(tx * 16 + 15, ty * 16, 1, 16);
      }
    }
  }

  for (const ap of G.ambient) {
    gameCtx.globalAlpha = Math.max(0, Math.min(1, ap.life / 1.2)) * 0.85;
    gameCtx.fillStyle = ap.color;
    gameCtx.fillRect(Math.round(ap.x), Math.round(ap.y), 1, 1);
  }
  gameCtx.globalAlpha = 1;

  for (const pk of G.pickups) {
    const s = SPR.items[pk.kind];
    if (!s) continue;
    const glowColors = { coin: '#ffd34d', shard: '#59d7e8', herb: '#7ac74f', potion: '#ff8a8a' };
    gameCtx.globalAlpha = 0.16 + 0.1 * Math.sin(pk.t * 5);
    gameCtx.fillStyle = glowColors[pk.kind] || '#fff';
    gameCtx.beginPath();
    gameCtx.arc(pk.x, pk.y - 4, 7, 0, Math.PI * 2);
    gameCtx.fill();
    gameCtx.globalAlpha = 1;
    const bob = Math.sin(pk.t * 4) * 1.5;
    gameCtx.drawImage(s, Math.round(pk.x - s.width / 2), Math.round(pk.y - 6 - s.height + bob));
  }

  const list = [];
  for (const e of G.enemies) {
    if (!e.dead) list.push({ y: e.y, f: () => drawEnemy(e) });
  }
  for (const n of G.map.npcs) {
    const bob = Math.round(Math.sin(G.time * 2 + n.x * 0.13));
    list.push({ y: n.y, f: () => drawNpc(n, bob) });
  }
  list.push({ y: G.player.y, f: drawPlayer });
  list.sort((a, b) => a.y - b.y);
  for (const it of list) it.f();

  for (const pt of G.particles) {
    gameCtx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    gameCtx.fillStyle = pt.color;
    gameCtx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }
  gameCtx.globalAlpha = 1;

  for (const rg of G.rings) {
    gameCtx.globalAlpha = Math.max(0, rg.life / rg.maxLife);
    gameCtx.strokeStyle = rg.color;
    gameCtx.lineWidth = 2;
    gameCtx.beginPath();
    gameCtx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
    gameCtx.stroke();
  }
  gameCtx.globalAlpha = 1;

  drawSlash();
  drawSword();

  gameCtx.setTransform(1, 0, 0, 1, 0, 0);

  drawPopups();
  drawEnemyBars();
  drawDarkness();
  drawVignette();
  drawLowHp();
  drawHUD();
  drawMsg();
  drawBossIntro();
  drawFade();

  if (G.state === 'dialog') drawDialog();
  if (G.state === 'shop') drawShop();
  if (G.state === 'inventory') drawInventory();
  if (G.state === 'quests') drawQuests();
  if (G.state === 'dead') drawDead();
  if (G.state === 'victory') drawVictory();
}

function onKey(code) {
  if (G.state === 'title') {
    if (code === 'KeyN' || ((code === 'Enter' || code === 'Space') && !hasSave())) newGame();
    else if (code === 'KeyC' || ((code === 'Enter' || code === 'Space') && hasSave())) loadGame();
    return;
  }
  if (G.state === 'dead') { respawn(); return; }
  if (G.state === 'victory') { G.state = 'play'; return; }
  if (G.state === 'dialog') {
    if (code === 'KeyE' || code === 'Enter' || code === 'Space') advanceDialog();
    return;
  }
  if (G.state === 'shop') {
    if (code === 'ArrowUp' || code === 'KeyW') {
      G.ui.shopSel = (G.ui.shopSel + SHOP_STOCK.length - 1) % SHOP_STOCK.length;
      Sfx.menu();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      G.ui.shopSel = (G.ui.shopSel + 1) % SHOP_STOCK.length;
      Sfx.menu();
    } else if (code === 'Enter' || code === 'KeyE') {
      shopBuy();
    } else if (code === 'Escape' || code === 'KeyI') {
      G.state = 'play';
      Sfx.menu();
    }
    return;
  }
  if (G.state === 'inventory') {
    const list = invList();
    if (code === 'ArrowUp' || code === 'KeyW') {
      if (list.length) G.ui.invSel = (G.ui.invSel + list.length - 1) % list.length;
      Sfx.menu();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      if (list.length) G.ui.invSel = (G.ui.invSel + 1) % list.length;
      Sfx.menu();
    } else if (code === 'Enter' || code === 'KeyE') {
      invUse();
    } else if (code === 'Escape' || code === 'KeyI') {
      G.state = 'play';
      Sfx.menu();
    }
    return;
  }
  if (G.state === 'quests') {
    if (code === 'Escape' || code === 'KeyQ' || code === 'KeyI') G.state = 'play';
    return;
  }
  if (G.state === 'play') {
    if (code === 'KeyI') { G.state = 'inventory'; G.ui.invSel = 0; Sfx.menu(); }
    else if (code === 'KeyQ') { G.state = 'quests'; Sfx.menu(); }
    else if (code === 'KeyE' || code === 'Enter') tryInteract();
    else if (code === 'Space') G.wantAttack = true;
    else if (code === 'ShiftLeft' || code === 'ShiftRight') G.wantSpin = true;
    else if (code === 'KeyM') {
      const on = Sfx.toggleMusic();
      showMsg('Música: ' + (on ? 'activada' : 'desactivada'));
    }
  }
}

window.addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) !== -1) e.preventDefault();
  G.keys[e.code] = true;
  if (!e.repeat) onKey(e.code);
  Sfx.ensure();
});

window.addEventListener('keyup', e => {
  G.keys[e.code] = false;
});

function drawVignette() {
  const grd = uctx.createRadialGradient(480, 288, 240, 480, 288, 620);
  grd.addColorStop(0, 'rgba(0,0,0,0)');
  grd.addColorStop(1, 'rgba(2,0,10,0.3)');
  uctx.fillStyle = grd;
  uctx.fillRect(0, 0, 960, 576);
}

function drawLowHp() {
  const p = G.player;
  if (!p || p.hp <= 0 || p.hp / p.maxHp > 0.3) return;
  const a = 0.16 + 0.12 * Math.sin(G.time * 6);
  const grd = uctx.createRadialGradient(480, 288, 200, 480, 288, 560);
  grd.addColorStop(0, 'rgba(120,0,0,0)');
  grd.addColorStop(1, 'rgba(120,0,0,' + Math.max(0, a) + ')');
  uctx.fillStyle = grd;
  uctx.fillRect(0, 0, 960, 576);
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - G.last) / 1000 || 0);
  G.last = ts;
  if (G.state === 'play') {
    if (G.hitStop > 0) {
      G.hitStop -= dt;
      G.time += dt;
    } else {
      updatePlay(dt);
    }
  } else {
    G.time += dt;
  }
  render();
  requestAnimationFrame(frame);
}

buildSprites();
initMaps();
G.last = performance.now();
requestAnimationFrame(frame);
