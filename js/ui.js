'use strict';

function txt(s, x, y, size, color, align, weight) {
  uctx.font = (weight || 'bold') + ' ' + size + 'px "Lucida Console","Courier New",monospace';
  uctx.fillStyle = color || '#fff';
  uctx.textAlign = align || 'left';
  uctx.textBaseline = 'top';
  uctx.fillText(s, x, y);
}

function panel(x, y, w, h) {
  uctx.fillStyle = 'rgba(10,8,18,0.93)';
  uctx.fillRect(x, y, w, h);
  uctx.strokeStyle = '#8a6d3b';
  uctx.lineWidth = 2;
  uctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  uctx.strokeStyle = 'rgba(255,220,140,0.15)';
  uctx.lineWidth = 1;
  uctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
}

function bar(x, y, w, h, frac, fg, bg) {
  uctx.fillStyle = bg;
  uctx.fillRect(x, y, w, h);
  uctx.fillStyle = fg;
  uctx.fillRect(x, y, Math.max(0, w * Math.min(1, frac)), h);
  uctx.strokeStyle = 'rgba(0,0,0,0.6)';
  uctx.lineWidth = 1;
  uctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

const MM_COLORS = [
  '#4f9143', '#5a9d4a', '#6fae4a', '#2f6b34', '#2b6cb0', '#c9a86a',
  '#8f8a99', '#a04040', '#7a4a26', '#a3743f', '#57504a', '#332f2b',
  '#59d7e8', '#3a3230', '#221d1c', '#cfcabb', '#2b6cb0', '#6fae4a'
];

function drawHUD() {
  const p = G.player;
  if (!p) return;
  panel(8, 8, 272, 94);
  uctx.fillStyle = '#141024';
  uctx.fillRect(16, 16, 50, 62);
  uctx.strokeStyle = '#8a6d3b';
  uctx.lineWidth = 1;
  uctx.strokeRect(16.5, 16.5, 49, 61);
  uctx.imageSmoothingEnabled = false;
  const heroSquashed = SPR.hero.down[0];
  uctx.drawImage(heroSquashed, 24, 19, 34, 40);
  txt('Nv ' + p.level, 41, 64, 12, '#ffd34d', 'center');

  const bx = 78;
  txt('PV', bx, 16, 11, '#ff8a8a');
  bar(bx + 26, 18, 132, 10, p.hp / p.maxHp, '#e04545', '#3a1414');
  txt(p.hp + '/' + p.maxHp, bx + 162, 16, 10, '#fff');
  txt('PM', bx, 34, 11, '#8ab8ff');
  bar(bx + 26, 36, 132, 8, p.mp / p.maxMp, '#4a7de0', '#141c3a');
  txt(p.mp + '/' + p.maxMp, bx + 162, 34, 10, '#fff');
  bar(bx, 52, 182, 4, p.xp / xpNeed(p.level), '#ffd34d', '#3a3414');
  uctx.fillStyle = '#e8c33a';
  uctx.beginPath();
  uctx.arc(bx + 6, 74, 4, 0, Math.PI * 2);
  uctx.fill();
  txt(p.gold + ' oro', bx + 16, 68, 12, '#ffd34d');

  drawMinimap();

  const q = MAIN_QUESTS[G.quest.index];
  let hint = '';
  if (G.quest.active && q) {
    const prog = questProgress(q);
    hint = q.name + ' — ' + Math.min(prog, q.need) + '/' + q.need;
    if (prog >= q.need) hint = q.name + ' — ¡Vuelve con el Anciano Maren!';
  } else if (q) {
    hint = 'Habla con el Anciano Maren (aldea)';
  } else {
    hint = 'Eldoria está a salvo. ¡Explora y mejora tu equipo!';
  }
  uctx.fillStyle = 'rgba(10,8,18,0.8)';
  uctx.fillRect(8, 576 - 30, 8 + hint.length * 8, 24);
  txt(hint, 16, 576 - 26, 12, '#cfc8ff');

  if (G.map.dark) {
    txt('Lugar oscuro: lleva pociones...', 952, 120, 11, '#8a80b8', 'right');
  }
}

function drawMinimap() {
  const m = G.map;
  if (!m) return;
  panel(960 - 138, 8, 130, 106);
  const mw = 120, mh = 88;
  const mx = 960 - 134, my = 16;
  const sx = mw / m.w, sy = mh / m.h;
  for (let ty = 0; ty < m.h; ty++) {
    for (let tx = 0; tx < m.w; tx++) {
      uctx.fillStyle = MM_COLORS[m.tiles[ty * m.w + tx]] || '#000';
      uctx.fillRect(mx + tx * sx, my + ty * sy, Math.max(1, sx), Math.max(1, sy));
    }
  }
  for (const n of m.npcs) {
    uctx.fillStyle = '#5ad7e8';
    uctx.fillRect(mx + (n.x / 16) * sx - 1, my + (n.y / 16) * sy - 1, 3, 3);
  }
  for (const pt of m.portals) {
    uctx.fillStyle = '#ffd34d';
    uctx.fillRect(mx + (pt.x + pt.w / 2) * sx - 1, my + (pt.y + pt.h / 2) * sy - 1, 3, 3);
  }
  uctx.fillStyle = '#fff';
  uctx.fillRect(mx + (G.player.x / 16) * sx - 2, my + (G.player.y / 16) * sy - 2, 4, 4);
}

function drawMsg() {
  if (G.msgT <= 0) return;
  uctx.globalAlpha = Math.min(1, G.msgT);
  txt(G.msg, 480, 110, 17, '#fff', 'center');
  uctx.globalAlpha = 1;
}

function drawDialog() {
  panel(80, 432, 800, 124);
  txt(G.ui.dlgName, 104, 446, 15, '#ffd34d');
  let y = 474;
  for (const line of G.ui.dlgLines) {
    txt(line, 104, y, 13, '#f0ecff');
    y += 22;
  }
  if (((G.time * 2) | 0) % 2 === 0) txt('E ▸', 856, 530, 13, '#ffd34d');
}

function drawShop() {
  const p = G.player;
  panel(280, 46, 400, 478);
  txt('TIENDA DE BRUNO', 480, 62, 20, '#ffd34d', 'center');
  txt('Oro: ' + p.gold, 480, 92, 14, '#ffd34d', 'center');
  const start = Math.max(0, G.ui.shopSel - 8);
  for (let i = start; i < Math.min(SHOP_STOCK.length, start + 9); i++) {
    const id = SHOP_STOCK[i];
    const d = ITEMS[id];
    const y = 122 + (i - start) * 34;
    if (i === G.ui.shopSel) {
      uctx.fillStyle = 'rgba(255,211,77,0.15)';
      uctx.fillRect(292, y - 4, 376, 30);
      txt('▸', 296, y, 14, '#ffd34d');
    }
    const owned = (p.inv[id] || 0) > 0 ? ' x' + p.inv[id] : '';
    txt(d.name + owned, 318, y, 14, i === G.ui.shopSel ? '#fff' : '#b8b0d8');
    txt(d.price + 'g', 664, y, 13, p.gold >= d.price ? '#8ae08a' : '#e06a6a', 'right');
  }
  const sel = ITEMS[SHOP_STOCK[G.ui.shopSel]];
  uctx.strokeStyle = 'rgba(255,220,140,0.3)';
  uctx.strokeRect(292, 440, 376, 40);
  txt(sel.desc, 300, 448, 12, '#cfc8ff');
  txt('E/Enter: comprar · Esc: salir', 300, 464, 11, '#8a80b8');
}

function drawInventory() {
  const p = G.player;
  panel(220, 30, 520, 512);
  txt('INVENTARIO', 480, 44, 20, '#ffd34d', 'center');
  txt('ATK ' + playerAtk() + '   DEF ' + playerDef() + '   PV ' + p.hp + '/' + p.maxHp, 480, 74, 13, '#cfc8ff', 'center');
  txt('Arma: ' + ITEMS[p.equip.weapon].name, 240, 102, 12, '#9adf6a');
  txt('Armadura: ' + ITEMS[p.equip.armor].name, 240, 120, 12, '#9adf6a');
  txt('Reliquia: ' + (p.equip.trinket ? ITEMS[p.equip.trinket].name : '—'), 240, 138, 12, '#9adf6a');

  const list = invList();
  if (list.length === 0) {
    txt('La mochila está vacía...', 480, 200, 13, '#8a80b8', 'center');
  } else {
    const start = Math.max(0, Math.min(G.ui.invSel - 8, list.length - 9));
    for (let i = start; i < Math.min(list.length, start + 9); i++) {
      const id = list[i];
      const d = ITEMS[id];
      const y = 168 + (i - start) * 28;
      if (i === G.ui.invSel) {
        uctx.fillStyle = 'rgba(255,211,77,0.15)';
        uctx.fillRect(232, y - 3, 496, 26);
        txt('▸', 238, y, 13, '#ffd34d');
      }
      txt(d.name + (d.kind === 'consumable' || d.kind === 'quest' ? ' x' + p.inv[id] : ''), 262, y, 13, i === G.ui.invSel ? '#fff' : '#b8b0d8');
      const kindName = { weapon: 'arma', armor: 'armadura', trinket: 'reliquia', consumable: 'uso', quest: 'misión' }[d.kind] || '';
      txt(kindName, 700, y, 11, '#8a80b8', 'right');
    }
    const selId = list[Math.min(G.ui.invSel, list.length - 1)];
    if (selId) {
      const d = ITEMS[selId];
      uctx.strokeStyle = 'rgba(255,220,140,0.3)';
      uctx.strokeRect(232, 432, 496, 60);
      txt(d.desc, 244, 442, 12, '#cfc8ff');
      const act = d.kind === 'consumable' ? 'Enter: usar' : (d.kind === 'quest' ? '' : 'Enter: equipar');
      txt(act + '    ·    I/Esc: cerrar', 244, 464, 11, '#8a80b8');
    }
  }
}

function drawQuests() {
  panel(260, 50, 440, 470);
  txt('MISIONES', 480, 64, 20, '#ffd34d', 'center');
  let y = 100;
  for (let i = 0; i < MAIN_QUESTS.length; i++) {
    const q = MAIN_QUESTS[i];
    if (i < G.quest.index) {
      txt('✓ ' + q.name, 280, y, 13, '#6ac06a');
      txt('Completada', 680, y, 11, '#6ac06a', 'right');
    } else if (i === G.quest.index && G.quest.active) {
      const prog = Math.min(questProgress(q), q.need);
      txt('» ' + q.name, 280, y, 13, '#ffd34d');
      txt(prog + '/' + q.need, 680, y, 11, '#ffd34d', 'right');
      y += 20;
      txt(q.desc, 296, y, 11, '#cfc8ff');
    } else if (i === G.quest.index) {
      txt('! ' + q.name, 280, y, 13, '#e8a03a');
      txt('Nueva', 680, y, 11, '#e8a03a', 'right');
      y += 20;
      txt(q.desc, 296, y, 11, '#cfc8ff');
    } else {
      txt('· ' + q.name, 280, y, 13, '#6a6288');
      txt('Bloqueada', 680, y, 11, '#6a6288', 'right');
    }
    y += 40;
  }
  y += 4;
  txt('— Misión secundaria —', 280, y, 12, '#9a8fd0');
  y += 22;
  const s = SIDE_QUEST;
  if (G.quest.side === 'done') {
    txt('✓ ' + s.name, 280, y, 12, '#6ac06a');
  } else if (G.quest.side === 'active') {
    txt('» ' + s.name + ' (' + Math.min(countItem('herb'), s.need) + '/' + s.need + ')', 280, y, 12, '#ffd34d');
    y += 20;
    txt(s.desc, 296, y, 11, '#cfc8ff');
  } else {
    txt('? Habla con Lia en la aldea', 280, y, 12, '#8a80b8');
  }
  txt('Q/Esc: cerrar', 480, 496, 11, '#8a80b8', 'center');
}

let TITLE_STARS = null;

function drawTitle() {
  if (!TITLE_STARS) {
    const rng = mulberry32(7);
    TITLE_STARS = [];
    for (let i = 0; i < 90; i++) {
      TITLE_STARS.push({ x: rng() * 960, y: rng() * 380, p: rng() * 6.28, s: rng() < 0.2 ? 2 : 1 });
    }
  }
  uctx.fillStyle = '#0a0812';
  uctx.fillRect(0, 0, 960, 576);
  for (const st of TITLE_STARS) {
    uctx.globalAlpha = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(G.time * 2 + st.p));
    uctx.fillStyle = '#cfc8ff';
    uctx.fillRect(st.x, st.y, st.s, st.s);
  }
  uctx.globalAlpha = 1;

  const mg = uctx.createRadialGradient(820, 90, 10, 820, 90, 90);
  mg.addColorStop(0, 'rgba(230,225,255,0.45)');
  mg.addColorStop(1, 'rgba(230,225,255,0)');
  uctx.fillStyle = mg;
  uctx.fillRect(720, 0, 200, 190);
  uctx.fillStyle = '#e8e4f5';
  uctx.beginPath();
  uctx.arc(820, 90, 26, 0, Math.PI * 2);
  uctx.fill();
  uctx.fillStyle = '#c9c4e0';
  uctx.beginPath();
  uctx.arc(812, 84, 5, 0, Math.PI * 2);
  uctx.fill();
  uctx.beginPath();
  uctx.arc(828, 98, 4, 0, Math.PI * 2);
  uctx.fill();

  uctx.fillStyle = '#12101f';
  uctx.beginPath();
  uctx.moveTo(0, 490);
  for (let x = 0; x <= 960; x += 8) {
    uctx.lineTo(x, 472 - 38 * Math.sin(x * 0.006 + 2) - 18 * Math.sin(x * 0.013));
  }
  uctx.lineTo(960, 576);
  uctx.lineTo(0, 576);
  uctx.closePath();
  uctx.fill();
  uctx.fillStyle = '#0b0915';
  uctx.beginPath();
  uctx.moveTo(0, 525);
  for (let x = 0; x <= 960; x += 8) {
    uctx.lineTo(x, 518 - 24 * Math.sin(x * 0.009 + 5));
  }
  uctx.lineTo(960, 576);
  uctx.lineTo(0, 576);
  uctx.closePath();
  uctx.fill();

  for (let i = 0; i < 14; i++) {
    const ex = ((i * 71) % 960) + Math.sin(G.time + i) * 26;
    const cyc = (G.time * 22 + i * 61) % 420;
    uctx.globalAlpha = 0.55 * (1 - cyc / 420);
    uctx.fillStyle = i % 2 ? '#ffb84a' : '#ff7a4a';
    uctx.fillRect(ex, 560 - cyc, 2, 2);
  }
  uctx.globalAlpha = 1;

  const walkX = ((G.time * 55) % 1150) - 80;
  const fr = ((G.time * 7) | 0) % 2;
  const hop = Math.abs(Math.sin(G.time * 7)) * 5;
  uctx.imageSmoothingEnabled = false;
  uctx.drawImage(SPR.frames.slime[0], walkX - 52, 448 - hop, 36, 27);
  uctx.drawImage(SPR.hero.right[fr], walkX, 432, 48, 48);

  uctx.fillStyle = 'rgba(0,0,0,0.55)';
  uctx.fillRect(180, 60, 600, 62);
  txt('SOMBRAS DE ELDORIA', 480, 70, 42, '#ffd34d', 'center');
  txt('~ Un RPG de acción en pixel art ~', 480, 116, 15, '#9a8fd0', 'center');

  const opts = [];
  if (hasSave()) opts.push(['C — Continuar partida', '#9adf6a']);
  opts.push(['N — Nueva partida', '#fff']);
  let y = 330;
  for (const [o, c] of opts) {
    txt(o, 480, y, 17, c, 'center');
    y += 30;
  }
  if (((G.time * 2) | 0) % 2 === 0) txt('Pulsa N, C o Enter para comenzar', 480, 404, 13, '#8a80b8', 'center');

  txt('WASD/Flechas: mover · Espacio: atacar · Mayús: golpe giratorio', 480, 468, 12, '#6f6690', 'center');
  txt('E: interactuar · I: inventario · Q: misiones · M: música', 480, 490, 12, '#6f6690', 'center');
  txt('Elimina enemigos, cumple misiones del Anciano Maren y derrota al Rey Esqueleto.', 480, 530, 12, '#55507a', 'center');
}

function drawBossIntro() {
  if (!(G.bossIntro > 0)) return;
  const total = 3.2;
  const t = G.bossIntro;
  const a = Math.max(0, Math.min(1, (total - t) / 0.4, t / 0.6));
  uctx.fillStyle = 'rgba(0,0,0,' + 0.78 * a + ')';
  uctx.fillRect(0, 0, 960, 72);
  uctx.fillRect(0, 504, 960, 72);
  uctx.globalAlpha = a;
  txt('— REY ESQUELETO —', 480, 236, 34, '#ff5a5a', 'center');
  txt('El mal antiguo despierta en su cripta...', 480, 288, 15, '#e0d0d0', 'center');
  uctx.globalAlpha = 1;
}

function drawFade() {
  if (!(G.fade > 0)) return;
  uctx.fillStyle = 'rgba(4,3,10,' + Math.min(1, G.fade) + ')';
  uctx.fillRect(0, 0, 960, 576);
}

function drawDead() {
  uctx.fillStyle = 'rgba(40,0,0,0.6)';
  uctx.fillRect(0, 0, 960, 576);
  txt('HAS CAÍDO...', 480, 230, 48, '#ff5a5a', 'center');
  txt('Las sombras de Eldoria reclaman parte de tu oro.', 480, 305, 16, '#e0d0d0', 'center');
  if (((G.time * 2) | 0) % 2 === 0) txt('Pulsa cualquier tecla para despertar en la aldea', 480, 360, 14, '#fff', 'center');
}

function drawVictory() {
  uctx.fillStyle = 'rgba(20,10,40,0.72)';
  uctx.fillRect(0, 0, 960, 576);
  const p = G.player;
  txt('¡VICTORIA!', 480, 170, 56, '#ffd34d', 'center');
  txt('El Rey Esqueleto ha caído y Eldoria vuelve a respirar en paz.', 480, 260, 16, '#f0ecff', 'center');
  txt('Nivel ' + p.level + '  ·  ' + p.gold + ' oro  ·  ' + (p.killCounts.slime || 0) + ' slimes  ·  ' +
    (p.killCounts.goblin || 0) + ' goblins  ·  ' + (p.killCounts.skel || 0) + ' esqueletos', 480, 300, 13, '#cfc8ff', 'center');
  txt('Puedes seguir explorando, mejorando tu equipo y cazando enemigos.', 480, 336, 13, '#9a8fd0', 'center');
  if (((G.time * 2) | 0) % 2 === 0) txt('Pulsa cualquier tecla para continuar', 480, 396, 14, '#fff', 'center');
}

function drawDarkness() {
  if (!G.map || !G.map.dark || !G.player) return;
  const px = (G.player.x - G.cam.x) * 3;
  const py = (G.player.y - G.cam.y) * 3;
  const grd = uctx.createRadialGradient(px, py, 60, px, py, 200);
  grd.addColorStop(0, 'rgba(0,0,0,0)');
  grd.addColorStop(1, 'rgba(4,2,12,0.92)');
  uctx.fillStyle = grd;
  uctx.fillRect(0, 0, 960, 576);
}

function drawEnemyBars() {
  if (!G.map) return;
  for (const e of G.enemies) {
    if (e.dead || e.hp >= e.maxHp) continue;
    const sx = (e.x - G.cam.x) * 3;
    const sy = (e.y - G.cam.y) * 3 - (e.d.boss ? 54 : 40);
    if (sx < -40 || sx > 1000 || sy < -20 || sy > 600) continue;
    const w = e.d.boss ? 60 : 30;
    bar(sx - w / 2, sy, w, 4, e.hp / e.maxHp, '#e04545', '#26101a');
    if (e.d.boss) txt(e.d.name, sx, sy - 16, 12, '#ff8a8a', 'center');
  }
}

function drawPopups() {
  for (const p of G.popups) {
    uctx.globalAlpha = Math.min(1, p.life * 2);
    const sx = (p.x - G.cam.x) * 3;
    const sy = (p.y - G.cam.y) * 3;
    uctx.font = 'bold 15px "Lucida Console",monospace';
    uctx.textAlign = 'center';
    uctx.fillStyle = '#000';
    uctx.fillText(p.txt, sx + 1, sy + 1);
    uctx.fillStyle = p.color;
    uctx.fillText(p.txt, sx, sy);
    uctx.globalAlpha = 1;
  }
  uctx.textAlign = 'left';
}
