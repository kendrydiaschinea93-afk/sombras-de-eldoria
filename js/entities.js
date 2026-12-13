'use strict';

const ENEMY_TYPES = {
  slime: { name: 'Slime', hp: 22, dmg: 6, def: 0, spd: 26, xp: 14, gold: [4, 9], aggro: 85, spr: 'slime' },
  goblin: { name: 'Goblin', hp: 38, dmg: 10, def: 1, spd: 46, xp: 24, gold: [8, 16], aggro: 115, spr: 'goblin' },
  bat: { name: 'Murciélago', hp: 26, dmg: 9, def: 0, spd: 72, xp: 22, gold: [6, 12], aggro: 125, spr: 'bat' },
  skel: { name: 'Esqueleto', hp: 60, dmg: 14, def: 2, spd: 38, xp: 40, gold: [12, 22], aggro: 135, spr: 'skel' },
  boss: { name: 'Rey Esqueleto', hp: 420, dmg: 24, def: 4, spd: 34, xp: 400, gold: [400, 400], aggro: 600, spr: 'boss', boss: true }
};

function makeEnemy(type, x, y) {
  const d = ENEMY_TYPES[type];
  return {
    type, d, x, y,
    hp: d.hp, maxHp: d.hp,
    dir: 1, state: 'wander',
    t: Math.random() * 2, wx: 0, wy: 0,
    cd: 0, flash: 0,
    kb: { x: 0, y: 0 },
    dead: false, dying: false, deathT: 0,
    respawnT: 0,
    telegraph: 0, chargeT: 0, attackT: d.boss ? 3 : 0,
    moved: false,
    enraged: false,
    animT: Math.random() * 2,
    rect: null
  };
}

function solidAt(px, py) {
  const m = G.map;
  if (!m) return true;
  if (px < 0 || py < 0) return true;
  const tx = (px / 16) | 0;
  const ty = (py / 16) | 0;
  if (tx >= m.w || ty >= m.h) return true;
  return SOLID_TILES.has(m.tiles[ty * m.w + tx]);
}

function boxFree(x, y, hw, ht) {
  return !solidAt(x - hw, y - ht) && !solidAt(x + hw, y - ht) &&
    !solidAt(x - hw, y + 1) && !solidAt(x + hw, y + 1);
}

function moveEntity(e, dx, dy, hw, ht) {
  hw = hw === undefined ? 5 : hw;
  ht = ht === undefined ? 8 : ht;
  if (dx !== 0 && boxFree(e.x + dx, e.y, hw, ht)) e.x += dx;
  if (dy !== 0 && boxFree(e.x, e.y + dy, hw, ht)) e.y += dy;
}

function randomWalkableIn(rect) {
  for (let i = 0; i < 40; i++) {
    const tx = rect[0] + ((Math.random() * rect[2]) | 0);
    const ty = rect[1] + ((Math.random() * rect[3]) | 0);
    const x = tx * 16 + 8;
    const y = ty * 16 + 8;
    if (boxFree(x, y, 5, 8) && !solidAt(x, y)) return { x, y };
  }
  return null;
}

function updateEnemy(e, dt) {
  if (e.dying) {
    e.deathT -= dt;
    if (e.deathT <= 0) e.dead = true;
    return;
  }
  if (e.dead) {
    e.respawnT -= dt;
    if (e.respawnT <= 0 && !e.d.boss && G.map) tryRespawn(e);
    return;
  }
  const p = G.player;
  e.animT += dt;
  e.flash = Math.max(0, e.flash - dt);
  e.cd = Math.max(0, e.cd - dt);
  e.moved = false;
  e.aggroT = Math.max(0, (e.aggroT || 0) - dt);

  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);
  let spd = e.d.spd * (e.enraged ? 1.15 : 1);

  if (e.d.boss && !e.enraged && e.hp < e.maxHp * 0.5) {
    e.enraged = true;
    spawnBossMinions(e);
    G.popups.push(makePop(e.x, e.y - 24, '¡EL REY SE ENFURECE!', '#ff5a5a'));
    Sfx.boss();
  }

  if (Math.abs(e.kb.x) > 1 || Math.abs(e.kb.y) > 1) {
    moveEntity(e, e.kb.x * dt, e.kb.y * dt);
    const f = Math.pow(0.002, dt);
    e.kb.x *= f;
    e.kb.y *= f;
  }

  if (e.d.boss) {
    updateBossAI(e, dt, dist, dx, dy, spd);
  } else if (dist < e.d.aggro && dist > 0.1) {
    if (e.state !== 'chase' && !e.d.boss) e.aggroT = 0.8;
    e.state = 'chase';
    moveEntity(e, (dx / dist) * spd * dt, (dy / dist) * spd * dt);
    e.moved = true;
    if (Math.abs(dx) > 1) e.dir = dx > 0 ? 1 : -1;
    if (dist < 15 && e.cd <= 0) {
      hurtPlayer(Math.round(e.d.dmg * (e.enraged ? 1.2 : 1)));
      e.cd = 1.1;
    }
  } else {
    e.state = 'wander';
    e.t -= dt;
    if (e.t <= 0) {
      e.t = 1 + Math.random() * 2;
      e.wx = Math.random() * 2 - 1;
      e.wy = Math.random() * 2 - 1;
    }
    if (e.wx || e.wy) {
      moveEntity(e, e.wx * spd * 0.4 * dt, e.wy * spd * 0.4 * dt);
      e.moved = true;
      if (Math.abs(e.wx) > 0.2) e.dir = e.wx > 0 ? 1 : -1;
    }
    const hx = e.homeX !== undefined ? e.homeX - e.x : 0;
    const hy = e.homeY !== undefined ? e.homeY - e.y : 0;
    const hd = Math.hypot(hx, hy);
    if (hd > 90 && dist > e.d.aggro) {
      moveEntity(e, (hx / hd) * spd * 0.5 * dt, (hy / hd) * spd * 0.5 * dt);
    }
  }
}

function updateBossAI(e, dt, dist, dx, dy, spd) {
  if (e.telegraph > 0) {
    e.telegraph -= dt;
    e.flash = 0.1;
    if (e.telegraph <= 0) e.chargeT = 0.8;
    return;
  }
  if (e.chargeT > 0) {
    e.chargeT -= dt;
    if (dist > 1) {
      moveEntity(e, (dx / dist) * spd * 3 * dt, (dy / dist) * spd * 3 * dt, 7, 8);
      e.moved = true;
    }
    if (dist < 20 && e.cd <= 0) {
      hurtPlayer(Math.round(e.d.dmg * 1.3));
      e.cd = 1.0;
    }
    return;
  }
  e.attackT -= dt;
  if (e.attackT <= 0 && dist > 70) {
    e.telegraph = 0.5;
    e.attackT = 5 + Math.random() * 2;
    return;
  }
  if (dist > 0.1) {
    moveEntity(e, (dx / dist) * spd * dt, (dy / dist) * spd * dt);
    e.moved = true;
    if (Math.abs(dx) > 1) e.dir = dx > 0 ? 1 : -1;
  }
  if (dist < 22 && e.cd <= 0) {
    hurtPlayer(e.d.dmg);
    e.cd = 1.2;
  }
}

function tryRespawn(e) {
  if (!e.rect) return;
  const p = G.player;
  const pos = randomWalkableIn(e.rect);
  if (!pos) return;
  if (Math.hypot(pos.x - p.x, pos.y - p.y) < 100) {
    e.respawnT = 3;
    return;
  }
  e.dead = false;
  e.dying = false;
  e.moved = false;
  e.x = pos.x;
  e.y = pos.y;
  e.hp = e.maxHp;
  e.kb.x = 0;
  e.kb.y = 0;
  e.enraged = false;
  e.chargeT = 0;
  e.telegraph = 0;
}

function spawnBossMinions(boss) {
  for (let i = 0; i < 2; i++) {
    const pos = randomWalkableIn([10, 4, 6, 10]);
    if (!pos) continue;
    const m = makeEnemy('skel', pos.x, pos.y);
    m.homeX = pos.x;
    m.homeY = pos.y;
    m.rect = [10, 4, 6, 10];
    G.enemies.push(m);
    spawnParticles(pos.x, pos.y - 8, 10, '#d8d4c4');
  }
}
