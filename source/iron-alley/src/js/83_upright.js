/* ==========================================================================
   Upright phones: the street runs the full height of the screen, with steel
   plate menus and a large dashboard laid out 216 units wide. Also the light
   that pools on each district's floor, in every orientation.
   ========================================================================== */

const PW = 216, PK = W / PW;
let UI = null;                       // maps layout units to tap coordinates while a scaled layer is drawn
function portH() { return viewH() / PK; }
function safeTop() { return view.st / PK; }
function safeBot() { return view.sb / PK; }
function uiLayer(g, s, ox, oy, fn) {
  const keep = UI; UI = { s, ox, oy };
  g.save(); g.translate(ox, oy); g.scale(s, s); fn(); g.restore(); UI = keep;
}

/* ---- light on the floor --------------------------------------------------------------------- */
const MOOD = {
  market: { cols: ['#ff4a9a', '#3af0e0'], step: 120, y: 178, r: 62, a: 0.2 },
  yard: { cols: ['#ffd08a'], step: 210, y: 176, r: 84, a: 0.17, cone: true },
  foundry: { cols: ['#ff7a1a'], step: 160, off: 72, y: 160, r: 82, a: 0.26, flick: true },
  tower: { cols: ['#5ac8ff', '#5af0c0'], step: 170, y: 184, r: 66, a: 0.14 }
};
function drawMood(g, id, cam, w) {
  const M = MOOD[id]; if (!M || !settings.fx) return;
  for (let i = Math.floor((cam - 120) / M.step); i * M.step < cam + w + 120; i++) {
    const x = i * M.step + (M.off || 40), c = M.cols[Math.abs(i) % M.cols.length], a = M.a * (M.flick ? 0.8 + 0.2 * Math.sin(game.t * 9 + i) : 1);
    if (M.cone) { g.globalAlpha = 0.07; poly(g, [x - 5, -4, x + 5, -4, x + 62, M.y, x - 62, M.y], c); g.globalAlpha = 1; drawGlow(g, x, 0, 16, c, 0.8); }
    g.save(); g.translate(x, M.y); g.scale(1, 0.36); drawGlow(g, 0, 0, M.r, c, a * 2); g.restore();
  }
}
/** Above and below the drawn street, mirror its edges: taller buildings over it, wet ground under it. */
let FLOOR = null;
function keepFloor(g, v) {
  const s = view.scale, w = Math.round(W * s), h = Math.round(40 * v.zf * s), bot = Math.round(view.oy + (v.y + H * v.zf) * s) - 1;
  if (!FLOOR || FLOOR.width !== w || FLOOR.height !== h) FLOOR = makeCanvas(w, h);
  FLOOR.getContext('2d').drawImage(g.canvas, Math.round(view.ox), bot - h, w, h, 0, 0, w, h);
}
function extendStreet(g, v) {
  const cv = g.canvas, s = view.scale, x = Math.round(view.ox), w = Math.round(W * s), top = Math.round(view.oy + v.y * s), bot = Math.round(view.oy + (v.y + H * v.zf) * s) - 1, vh = viewH();
  const up = top - Math.round(view.oy), dn = Math.round(view.oy + vh * s) - bot;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (dn > 0) for (let y = 0, h = Math.min(dn, Math.round(40 * v.zf * s)), n = 0; y < dn && n < 8; y += h, n++) { g.save(); g.translate(0, bot + y); if (n % 2 === 0) { g.scale(1, -1); g.translate(0, -h); } if (FLOOR) g.drawImage(FLOOR, x, 0, w, h + 1); g.restore(); }
  if (up > 0) { const h = Math.min(up, Math.round(60 * v.zf * s)); g.save(); g.translate(0, top); g.scale(1, -1); g.drawImage(cv, x, top, w, h, x, 0, w, h); g.restore(); }
  g.restore();
  g.fillStyle = lgrad(g, 0, 0, 0, v.y + 30, [[0, 'rgba(6,4,14,0.96)'], [0.7, 'rgba(6,4,14,0.7)'], [1, 'rgba(6,4,14,0)']]); g.fillRect(0, 0, W, v.y + 30);
  const y0 = v.y + H * v.zf - 26; g.fillStyle = lgrad(g, 0, y0, 0, vh, [[0, 'rgba(6,4,14,0)'], [0.3, 'rgba(6,4,14,0.55)'], [1, 'rgba(6,4,14,0.92)']]); g.fillRect(0, y0, W, vh - y0);
}

/* ---- steel plate parts ------------------------------------------------------------------------- */
function portDim(g, a) { rect(g, 0, 0, PW, portH(), 'rgba(6,4,14,' + a + ')'); }
function plate(g, x, y, w, h, o) {
  o = o || {};
  roundRectPath(g, x, y, w, h, o.r || 4); g.fillStyle = lgrad(g, 0, y, 0, y + h, o.fill || [[0, '#3c404c'], [0.5, '#262932'], [1, '#17181e']]); g.fill();
  g.strokeStyle = o.edge || '#6a707e'; g.lineWidth = o.lw || 0.8; g.stroke();
  rect(g, x + 4, y + 1.2, w - 8, 0.8, 'rgba(255,255,255,0.16)');
  if (h > 24) for (const bx of [x + 5, x + w - 5]) for (const by of [y + 5, y + h - 5]) disc(g, bx, by, 1.2, '#8a909e');
}
const HOT = [[0, '#ff6a4a'], [1, '#a81a1e']], GOLD = [[0, '#ffb63a'], [1, '#b8540a']];
function portBtn(g, x, y, w, h, label, on, o) {
  o = o || {};
  plate(g, x, y, w, h, on ? { fill: o.go ? GOLD : HOT, edge: '#ffe08a', lw: 1.2 } : {});
  const s = o.scale || 1.4;
  T(g, label, x + w / 2, y + h / 2 - 4.3 * s, on ? '#ffffff' : '#d8dce8', { align: 'center', scale: s, weight: 700, display: o.display, max: w - 16 });
  if (o.hit) hitArea(x, y - 1, x + w, y + h + 1, o.hit);
}
function portHead(g, s, back) {
  const y = safeTop() + 12;
  bigTitle(g, s, PW / 2, y, 2, { max: 148 }); rect(g, PW / 2 - 28, y + 21, 56, 1.6, C.red);
  if (back) { plate(g, 8, y - 3, 26, 24); T(g, '<', 21, y, C.gold, { scale: 2, weight: 700, align: 'center' }); hitArea(0, y - 12, 44, y + 30, back); }
  return y + 32;
}
function portFoot(g, s) { T(g, s, PW / 2, portH() - safeBot() - 22, blink(1.4) ? '#ffffff' : C.dim, { align: 'center', scale: 1.2, weight: 700 }); }
function portPara(g, s, x, y, w, col, sc, o) { for (const l of wrapText(s, w, sc)) { T(g, l, x, y, col, Object.assign({ scale: sc }, o || {})); y += 9.6 * sc; } return y; }
function heroScores(g, y) {
  for (const h of game.heroes) { if (!h.active && h.score <= 0) continue; T(g, h.name, 20, y, h.slot ? C.cyan : C.red, { weight: 700, scale: 1.7 }); T(g, String(Math.floor(h.score)), PW - 20, y, C.gold, { align: 'right', weight: 700, scale: 1.7 }); y += 20; }
  return y;
}

const PORT = {
  boot(g) {
    const ph = portH();
    g.fillStyle = lgrad(g, 0, 0, 0, ph, [[0, '#0a0614'], [0.55, '#3a0e2a'], [0.72, '#8a2a1a'], [0.73, '#16101a'], [1, '#08060c']]); g.fillRect(0, 0, PW, ph);
    const r = seeded(5), gy = ph * 0.72;
    for (let x = -4; x < PW;) { const w = 18 + r() * 24, h = ph * (0.12 + r() * 0.24); rect(g, x, gy - h, w, h, '#150a1c'); for (let yy = gy - h + 7; yy < gy - 8; yy += 10) for (let xx = x + 4; xx < x + w - 5; xx += 7) if (r() < 0.35) rect(g, xx, yy, 3, 4.4, r() < 0.5 ? '#ffd27a' : '#ff7ab0'); x += w + 1; }
    g.save(); g.translate(PW / 2, gy + 26); g.scale(1, 0.25); drawGlow(g, 0, 0, 110, '#ff5a3a', 0.8); g.restore();
    [['suki', 46, 1], ['duke', 170, -1], ['kade', 108, 1]].forEach(([k, x, f], i) => { g.save(); g.translate(x, gy + 22 + i * 6); g.scale(1.3, 1.3); drawSprite(g, k, 'idle', game.t * 3.5 + i, f, 0, 0, null, 1); g.restore(); });
    drawLogo(g, PW / 2, safeTop() + 42, 1);
    if (blink(1.6)) T(g, 'TAP TO START', PW / 2, ph * 0.84, C.gold, { align: 'center', scale: 2.3, weight: 700 });
    T(g, 'SOUND ON FOR THE FULL EXPERIENCE', PW / 2, ph - safeBot() - 24, '#f0d8e8', { align: 'center' });
  },
  title(g) {
    portDim(g, 0.36);
    const ph = portH(), y0 = ph - safeBot() - 172;
    drawLogo(g, PW / 2, safeTop() + 28, 1.02);
    portBtn(g, 12, y0, 192, 40, '1 PLAYER', game.menu === 0, { hit: { i: 0 }, scale: 2, display: true });
    for (let i = 1; i < 6; i++) { const wide = i === 5; portBtn(g, 12 + (wide ? 0 : ((i - 1) % 2) * 98), y0 + 46 + Math.floor((i - 1) / 2) * 34, wide ? 192 : 94, 30, TITLE_ITEMS[i], game.menu === i, { hit: { i }, scale: 1.35 }); }
    const yf = ph - safeBot() - 20;
    T(g, 'TOP ' + String(Math.floor(game.scores[0].s)).padStart(7, '0') + '  ' + game.scores[0].n, 14, yf, C.gold, { weight: 700, scale: 1.05 });
    T(g, 'MEDALS ' + medalCount() + ' / ' + MEDALS.length, PW - 14, yf, C.gold, { align: 'right', weight: 700, scale: 1.05 });
  },
  select(g) {
    portDim(g, 0.8);
    const two = game.players > 1, ph = portH(), y0 = portHead(g, two ? 'FIGHTERS' : 'YOUR FIGHTER', { back: true }), by = ph - safeBot() - 54, ly = by - 86, rh = (ly - y0 - 8) / 3, k = clamp(rh / 98, 0.62, 1.15);
    HERO_ORDER.forEach((id, i) => {
      const H0 = HEROES[id], y = y0 + i * rh, h = rh - 5, p1 = settings.p1 === id, p2 = two && settings.p2 === id, on = p1 || p2;
      plate(g, 10, y, 196, h, on ? { fill: [[0, '#5a1a2a'], [1, '#22101c']], edge: p1 ? '#ff5a4a' : '#5af0ff', lw: 1.6 } : { fill: [[0, '#24262e'], [1, '#121318']] });
      g.save(); g.beginPath(); g.rect(11, y + 1, 72, h - 2); g.clip(); g.translate(46, y + h - 6); g.scale(1, 0.3); if (on) drawGlow(g, 0, 0, 40, p1 ? '#ff4a3a' : '#5af0ff', 0.7); g.restore();
      g.save(); g.translate(44, y + h - 7); g.scale(k * 1.12, k * 1.12); drawSprite(g, H0.kind, 'idle', game.t * 3.5, 1, 0, 0, null, on ? 1 : 0.6); g.restore();
      T(g, H0.name, 88, y + 6, '#ffffff', { scale: 1.9, display: true });
      if (p1) T(g, 'P1', 198, y + 8, '#ff8a7a', { align: 'right', weight: 700, scale: 1.4 }); if (p2) T(g, 'P2', p1 ? 178 : 198, y + 8, C.cyan, { align: 'right', weight: 700, scale: 1.4 });
      ['POWER', 'SPEED', 'JUMP'].forEach((lb, q) => { const yy = y + 25 + q * 10.5; T(g, lb, 88, yy, '#d8dce8', { scale: 0.98, weight: 700 }); for (let n = 0; n < 6; n++) rect(g, 120 + n * 13, yy + 1.6, 11, 5.4, n < H0.stats[q] ? (on ? C.gold : '#9a8a5a') : 'rgba(255,255,255,0.12)'); });
      if (h > 74) portPara(g, H0.blurb, 88, y + 59, 112, C.cyan, 0.98, { weight: 700 });
      if (two) { hitArea(10, y, 108, y + h, { p: 'p1', hero: id }); hitArea(108, y, 206, y + h, { p: 'p2', hero: id }); } else hitArea(10, y, 206, y + h, { p: 'p1', hero: id });
    });
    LEVELS.forEach((lv, i) => portBtn(g, 10 + i * 49.4, ly + 4, 47.6, 28, DIFFS[lv].name, settings.level === lv, { hit: { level: lv }, scale: 1.2 }));
    T(g, two ? 'TAP LEFT HALF FOR P1, RIGHT HALF FOR P2' : (DIFFS[settings.level] || DIFFS.normal).blurb, PW / 2, ly + 40, '#d8dce8', { align: 'center', max: 196 });
    portBtn(g, 10, by - 26, 196, 44, 'FIGHT!', true, { go: true, hit: { go: true }, scale: 2.3, display: true });
  },
  howto(g) {
    portDim(g, 0.86);
    const pg = game.page, ph = portH(), y0 = portHead(g, ['THE BASICS', 'FIGHT DIRTY', 'THE STREETS'][pg] || '', { back: true }), yb = ph - safeBot() - 48;
    plate(g, 8, y0, PW - 16, yb - y0 - 8, { fill: [[0, '#22242c'], [1, '#121318']] });
    const k = clamp((yb - y0) / 300, 0.8, 1.18) * [1.22, 1.08, 1.12][pg]; let y = y0 + 12;
    const item = (n, s, col) => { rect(g, 16, y, 3, 10 * k, col || C.gold); T(g, n, 24, y, col || C.gold, { weight: 700, scale: 1.2 * k }); y = portPara(g, s, 24, y + 12 * k, PW - 48, '#ece8f6', 1.05 * k) + 7 * k; };
    if (pg === 0) {
      item('PUNCH', 'TWO JABS, THEN A HOOK THAT DOUBLES THEM OVER.', '#ff7a6a'); item('KICK', 'A SIDE KICK. KICK AGAIN FOR A ROUNDHOUSE.');
      item('JUMP', 'ATTACK IN THE AIR FOR A FLYING KICK.', '#b8a4ff'); item('SPIN', 'HITS BOTH SIDES, THEN RECHARGES. WHEN IT TURNS TO FURY, IT FLOORS THE WHOLE GANG.', C.cyan);
      item('RUN AND TACKLE', 'TAP LEFT OR RIGHT TWICE AND HOLD TO RUN. ATTACK TO TACKLE.', C.green);
    } else if (pg === 1) {
      item('HEAD GRAB', 'WALK INTO AN ENEMY WHO IS DOUBLED OVER, OR PUNCH HIM. THEN PUNCH FOR KNEES, KICK TO THROW HIM OVERHEAD, JUMP TO THROW HIM FORWARD INTO HIS FRIENDS.');
      item('BACK ELBOW', 'ATTACK TOWARD YOUR BACK. YOUR HARDEST HIT.', '#ff7a6a'); item('RIOT SHIELDS', 'BREAK THEM WITH KICKS, OR HIT FROM BEHIND.', '#9ad0ff'); item('ARM PINS', 'GRABBED FROM BEHIND? MASH ANY BUTTON.', C.cyan);
    } else {
      item('READ THE GLINT', 'A WHITE FLASH MEANS A QUICK HIT. A RED ONE WILL FLOOR YOU.', '#ff7a6a'); item('BOSSES', 'EACH HAS A SIGNATURE ATTACK. GET OFF THE MARKS, THEN HIT OR GRAB HIM WHILE HE IS WINDED.');
      item('WEAPONS AND DRUMS', 'PUNCH TO PICK UP. CRATES HIDE FOOD.', '#ffffff'); item('PITS', 'THROW THE GANG IN. DO NOT FALL IN.', C.green); item('LIVES', 'THREE EACH. WHEN THEY RUN OUT, PUNCH TO CONTINUE.', C.cyan);
    }
    for (let i = 0; i < HOWTO_PAGES; i++) rect(g, 20 + i * 16, yb + 13, 11, 4, i === pg ? C.gold : 'rgba(255,255,255,0.25)');
    portBtn(g, 108, yb, 98, 32, pg < HOWTO_PAGES - 1 ? 'NEXT' : 'DONE', true, { hit: { next: true }, scale: 1.6 });
  },
  scores(g) {
    portDim(g, 0.84);
    const y0 = portHead(g, 'LEGENDS') + 2, cols = ['#ffd27a', '#eef2f6', '#ffb080', C.cyan, C.cyan];
    game.scores.forEach((e, i) => {
      const y = y0 + i * 42, hl = game.entry && game.entry.done && game.entry.rank === i;
      plate(g, 8, y, PW - 16, 37, hl ? { fill: HOT, edge: '#ffe08a' } : { fill: [[0, '#24262e'], [1, '#121318']] });
      T(g, String(i + 1), 22, y + 9, cols[i], { scale: 2.2, display: true, align: 'center' }); T(g, e.n, 38, y + 7, '#ffffff', { scale: 1.8, weight: 700 });
      T(g, e.st >= 5 ? 'WHOLE CITY' : 'DISTRICT ' + e.st, 38, y + 24, C.dim, { scale: 0.96 }); T(g, String(Math.floor(e.s)).padStart(7, '0'), PW - 16, y + 9, cols[i], { align: 'right', scale: 2, weight: 700 });
    });
    portFoot(g, game.attract ? 'TAP TO START' : 'TAP TO GO BACK');
  },
  medals(g) {
    portDim(g, 0.86);
    const y0 = portHead(g, 'MEDALS'), rh = Math.min(28, (portH() - safeBot() - 34 - y0) / MEDALS.length), k = Math.min(1.25, rh * 0.05);
    T(g, medalCount() + ' / ' + MEDALS.length, PW - 10, safeTop() + 16, C.gold, { align: 'right', weight: 700, scale: 1.1 });
    MEDALS.forEach((m, i) => {
      const y = y0 + i * rh, got = !!PROG.ach[m.id];
      rrect(g, 8, y, PW - 16, rh - 2, 3, got ? 'rgba(70,40,20,0.92)' : 'rgba(26,28,36,0.9)');
      disc(g, 21, y + rh / 2 - 1, rh * 0.33, got ? '#e89a10' : '#3a3c48'); disc(g, 21, y + rh / 2 - 1, rh * 0.25, got ? '#ffd24a' : '#4c4f5c');
      T(g, m.name, 35, y + rh * 0.07, got ? C.gold : '#d4d8e4', { weight: 700, scale: k }); T(g, m.how, 35, y + rh * 0.49, got ? '#f0e8d8' : '#9aa0b0', { scale: k * 0.86, max: PW - 48 });
    });
    portFoot(g, 'TAP TO GO BACK');
  },
  options(g) {
    portDim(g, 0.84);
    const y0 = portHead(g, 'OPTIONS') + 6;
    OPTION_ITEMS.forEach((it, i) => {
      const y = y0 + i * 36, sel = game.menu === i;
      if (it === 'BACK') { portBtn(g, 8, y + 6, 200, 34, 'BACK', sel, { hit: { i }, scale: 1.6 }); return; }
      plate(g, 8, y, PW - 16, 32, sel ? { fill: [[0, '#8a2430'], [1, '#4a1018']], edge: '#ffe08a' } : { fill: [[0, '#24262e'], [1, '#121318']] });
      T(g, it, 17, y + 10.6, sel ? '#ffffff' : '#d8dce8', { weight: 700, scale: 1.2, max: 78 });
      poly(g, [99, y + 16, 107, y + 9, 107, y + 23], C.gold); poly(g, [PW - 16, y + 16, PW - 24, y + 9, PW - 24, y + 23], C.gold);
      const v = it === 'MUSIC' ? settings.music : it === 'EFFECTS' ? settings.sfx : null;
      if (v !== null) for (let k = 0; k < 10; k++) rect(g, 113 + k * 7.6, y + 10, 5.4, 12, k < Math.round(v * 10) ? C.gold : 'rgba(255,255,255,0.14)');
      else T(g, it === 'GLOW FX' ? (settings.fx ? 'ON' : 'OFF') : it === 'SCREEN SHAKE' ? (settings.shake ? 'ON' : 'OFF') : it === 'FRIENDLY FIRE' ? (settings.friendly ? 'ON' : 'OFF') : settings.touch || 'auto', 150, y + 10.6, C.gold, { align: 'center', weight: 700, scale: 1.2 });
      hitArea(8, y, 118, y + 32, { i, dir: -1 }); hitArea(118, y, PW - 8, y + 32, { i, dir: 1 });
    });
  },
  intro(g) {
    const gm = game, S = gm.stageDef, t = gm.stateT, out = t > 2.6 ? clamp((t - 2.6) / 0.4, 0, 1) : 0, y = portH() * 0.2, sl = (1 - Math.min(1, t / 0.35)) * 150;
    portDim(g, 0.55 * (1 - out)); g.globalAlpha = Math.min(1, t / 0.3) * (1 - out);
    rect(g, -sl, y, PW, 92, 'rgba(10,8,16,0.92)'); rect(g, -sl, y, PW, 2.4, C.red); rect(g, sl, y + 90, PW, 2.4, C.gold);
    T(g, 'DISTRICT ' + (gm.stage + 1) + ' OF ' + STAGES.length, PW / 2 + sl, y + 11, C.gold, { align: 'center', weight: 700, scale: 1.4 });
    bigTitle(g, S.name, PW / 2 - sl, y + 30, 3.4, { max: 198 });
    T(g, S.sub, PW / 2 + sl, y + 68, C.cyan, { align: 'center', weight: 700, scale: 1.35, max: 200 });
    portPara(g, S.intro, PW / 2, y + 104, 184, '#ffffff', 1.3, { align: 'center', weight: 700 });
    g.globalAlpha = 1;
  },
  pause(g) {
    portDim(g, 0.74);
    const y0 = portH() * 0.27;
    bigTitle(g, 'PAUSED', PW / 2, y0, 3.4, { max: 180 });
    T(g, 'DISTRICT ' + (game.stage + 1) + '  ' + game.stageDef.name, PW / 2, y0 + 36, C.gold, { align: 'center', weight: 700, scale: 1.3 });
    PAUSE_ITEMS.forEach((it, i) => portBtn(g, 18, y0 + 60 + i * 44, 180, 38, it, game.menu === i, { hit: { i }, scale: 1.7 }));
    T(g, 'QUITTING ENDS THE RUN WITHOUT SAVING', PW / 2, y0 + 200, '#c8ccd8', { align: 'center', max: 196 });
  },
  clear(g) {
    const gm = game, y0 = portH() * 0.2;
    portDim(g, 0.5 * Math.min(1, gm.stateT)); g.globalAlpha = Math.min(1, gm.stateT / 0.4);
    bigTitle(g, 'DISTRICT', PW / 2, y0, 3.2, { fill: C.gold }); bigTitle(g, 'CLEAR', PW / 2, y0 + 28, 4.2, { fill: '#ffffff' });
    const n = gm.heroes.filter((h) => h.active).length; let y = y0 + 84;
    plate(g, 8, y - 8, PW - 16, 74 + n * 36);
    for (const h of gm.heroes) { if (!h.active) continue; T(g, h.name, 20, y + 2, h.slot ? C.cyan : '#ff7a6a', { weight: 700, scale: 1.7 }); T(g, String(Math.floor(h.score)), PW - 20, y + 2, C.gold, { align: 'right', weight: 700, scale: 1.7 }); T(g, 'HEALTH BONUS +' + Math.round(h.hp * 50 * gm.diff.score), 20, y + 20, '#ffffff', { weight: 700, scale: 1.1 }); y += 36; }
    [['KNOCKOUTS', gm.stats.kos], ['THROWS', gm.stats.throws], ['BEST COMBO', gm.stats.bestCombo]].forEach((r, i) => { T(g, r[0], 42 + i * 66, y + 12, C.dim, { align: 'center', weight: 700 }); T(g, String(r[1]), 42 + i * 66, y + 24, '#ffffff', { align: 'center', weight: 700, scale: 2 }); });
    if (gm.stateT > 1.5) { T(g, gm.stage + 1 < STAGES.length ? 'NEXT: ' + STAGES[gm.stage + 1].name : 'THE STREETS ARE QUIET', PW / 2, y + 78, C.cyan, { align: 'center', weight: 700, scale: 1.35 }); if (blink(2)) T(g, 'TAP TO GO ON', PW / 2, y + 96, '#ffffff', { align: 'center', weight: 700, scale: 1.6 }); }
    g.globalAlpha = 1;
  },
  gameover(g) {
    const gm = game, y = portH() * 0.2;
    portDim(g, 0.8); bigTitle(g, 'GAME', PW / 2, y, 5, { fill: C.red }); bigTitle(g, 'OVER', PW / 2, y + 42, 5, { fill: C.red });
    T(g, 'YOU REACHED ' + gm.stageDef.name, PW / 2, y + 94, '#ffffff', { align: 'center', weight: 700, scale: 1.3 });
    plate(g, 8, y + 112, PW - 16, 92); heroScores(g, y + 122);
    T(g, 'KNOCKOUTS ' + gm.stats.kos + '   THROWS ' + gm.stats.throws + '   BEST COMBO ' + gm.stats.bestCombo, PW / 2, y + 184, '#c8ccd8', { align: 'center', weight: 700, max: 188 });
    if (gm.stateT > 1.5) portFoot(g, 'TAP TO GO ON');
  },
  ending(g) {
    const gm = game, t = gm.stateT; let y = safeTop() + 40;
    portDim(g, Math.min(0.78, t * 0.5)); bigTitle(g, 'THE CITY', PW / 2, y, 3.6, { fill: C.gold }); bigTitle(g, 'IS YOURS', PW / 2, y + 32, 3.6, { fill: C.gold }); y += 78;
    ['THE WARDEN IS DOWN AND THE VIPERS ARE SCATTERED.', 'THE MARKET LIGHTS COME BACK ON, ONE STALL AT A TIME.', 'IRON ALLEY BELONGS TO ITS PEOPLE AGAIN.'].forEach((ln, i) => { if (t > 0.8 + i * 1.2) portPara(g, ln, PW / 2, y + i * 34, 186, '#ffffff', 1.25, { align: 'center', weight: 700 }); });
    if (t > 4) { plate(g, 8, y + 112, PW - 16, 76); heroScores(g, y + 122); T(g, gm.diff.name + '   CONTINUES ' + gm.stats.continues + '   BEST COMBO ' + gm.stats.bestCombo, PW / 2, y + 170, C.cyan, { align: 'center', weight: 700, max: 188 }); portFoot(g, 'TAP TO GO ON'); }
  },
  entry(g) {
    const e = game.entry, y = portH() * 0.13;
    portDim(g, 0.84); bigTitle(g, 'NEW RECORD', PW / 2, y, 3, { fill: C.gold, max: 196 });
    T(g, e.hero.name + '  ' + Math.floor(e.hero.score), PW / 2, y + 34, '#ffffff', { align: 'center', scale: 2.2, weight: 700, max: 196 }); T(g, 'ENTER YOUR INITIALS', PW / 2, y + 66, C.cyan, { align: 'center', weight: 700, scale: 1.3 });
    for (let i = 0; i < 3; i++) {
      const x = 46 + i * 62, on = e.i === i, c = on ? C.gold : '#8a7a5a', yy = y + 120;
      plate(g, x - 26, yy, 52, 60, on ? { edge: '#ffe08a', lw: 1.6 } : {}); bigTitle(g, e.name[i] === ' ' ? '_' : e.name[i], x, yy + 11, 4.4, { fill: on ? '#ffffff' : '#c8c4d8' });
      poly(g, [x - 13, yy - 11, x + 13, yy - 11, x, yy - 26], c); poly(g, [x - 13, yy + 71, x + 13, yy + 71, x, yy + 86], c);
      hitArea(x - 30, yy - 38, x + 30, yy + 28, { slot: i, dl: 1 }); hitArea(x - 30, yy + 32, x + 30, yy + 98, { slot: i, dl: -1 });
    }
    portBtn(g, 38, y + 228, 140, 38, 'OK', true, { go: true, hit: { ok: true }, scale: 2, display: true });
  }
};

/* ---- the dashboard over the street --------------------------------------------------------------- */
function portHero(g, h, y, small) {
  const col = h.slot ? C.cyan : '#ff4a5a', r = small ? 9 : 17, bx = small ? 26 : 42, bw = PW - bx - 8, hh = small ? 6 : 10;
  disc(g, 6 + r, y + r, r, 'rgba(10,8,18,0.95)'); g.save(); g.beginPath(); g.arc(6 + r, y + r, r - 0.8, 0, TAU); g.clip(); drawPortrait(g, h.kind, 6 + r, y + r * 0.78, r * 2, 1); g.restore(); ring(g, 6 + r, y + r, r, 1.4, col);
  h.hpShow = h.hpShow === undefined ? h.hp : approach(h.hpShow, h.hp, 0.5);
  if (!small) {
    const w = T(g, h.name, bx, y - 1, '#ffffff', { weight: 700, scale: 1.45 }); T(g, 'X' + Math.max(0, h.lives), bx + w + 6, y + 0.6, C.gold, { weight: 700, scale: 1.25 });
    T(g, String(Math.floor(h.score)).padStart(7, '0'), PW - 8, y - 1, C.gold, { align: 'right', weight: 700, scale: 1.45 });
  }
  const yb = small ? y + 2 : y + 13, low = h.hp / h.maxHp < 0.3;
  rrect(g, bx - 1, yb - 1, bw + 2, hh + 2, 2, 'rgba(0,0,0,0.75)'); rect(g, bx, yb, bw * clamp(h.hpShow / h.maxHp, 0, 1), hh, 'rgba(255,255,255,0.8)');
  if (h.hp > 0) { rect(g, bx, yb, bw * h.hp / h.maxHp, hh, lgrad(g, 0, yb, 0, yb + hh, low && blink(4) ? [[0, '#ffb0a0'], [1, '#ff3a3a']] : h.slot ? [[0, '#a8f6ff'], [1, '#1a9ab8']] : [[0, '#ff8a7a'], [1, '#d01a3a']])); }
  const ym = yb + hh + 3, full = h.meter >= 100;
  rrect(g, bx - 1, ym - 1, bw + 2, (small ? 3 : 6) + 2, 1.6, 'rgba(0,0,0,0.75)'); if (h.meter > 1) rect(g, bx, ym, bw * Math.min(1, h.meter / 100), small ? 3 : 6, full ? (blink(3) ? '#ff5a1a' : '#e03a0a') : lgrad(g, bx, 0, bx + bw, 0, [[0, '#7a3ad8'], [1, '#ff5ab0']]));
  if (!small) {
    if (full) T(g, 'FURY READY', bx + bw / 2, ym - 2.4, '#ffffff', { align: 'center', weight: 700, scale: 1.15 });
    if (h.weapon) T(g, ITEM_DEF[h.weapon].label + (h.weapon === 'drum' ? '' : '  ' + h.wUses), 8, y + 38, C.cyan, { weight: 700, scale: 1.2 });
  }
}
function drawHudPort(g) {
  const gm = game;
  if (gm.state === 'clear' || gm.state === 'gameover' || gm.state === 'ending' || gm.state === 'entry') return;
  uiLayer(g, PK, 0, 0, () => {
    const t0 = safeTop() + 6, a = gm.heroes[0], b = gm.heroes[1];
    if (a.active) portHero(g, a, t0, false);
    if (b.active) portHero(g, b, t0 + 37, true);
    const f = gm.boss && !gm.boss.dead ? gm.boss : gm.focusT > 0 && gm.focus && !gm.focus.dead ? gm.focus : null, yF = t0 + (b.active ? 59 : 42);
    if (f && gm.state !== 'clear') {
      const bw = f.boss ? 176 : 104, x = f.boss ? PW - 8 - bw : PW - 8 - bw, hh = f.boss ? 7 : 4;
      T(g, f.name, PW - 8, yF - 3, f.boss ? '#ff7a6a' : '#ffffff', { align: 'right', weight: 700, scale: f.boss ? 1.4 : 1.1 });
      rrect(g, x - 1, yF + 9, bw + 2, hh + 2, 1.6, 'rgba(0,0,0,0.75)'); const w = bw * clamp(f.hp / f.maxHp, 0, 1); rect(g, x + bw - w, yF + 10, w, hh, f.boss ? lgrad(g, x, 0, x + bw, 0, [[0, '#ff3a3a'], [1, '#ffb03a']]) : C.gold);
      if (f.shield > 0) for (let i = 0; i < f.shield; i++) rect(g, PW - 13 - i * 7, yF + 16, 5, 3, '#9ad0ff');
    }
    if (gm.state === 'play') {
      if (a.state === 'pinned' && blink(6)) T(g, 'BREAK FREE! MASH ANY BUTTON', PW / 2, SV.y / PK + 22, '#ff8a7a', { align: 'center', weight: 700, scale: 1.5, max: 200 });
      if (a.active && a.state === 'dead') { rect(g, 0, SV.y / PK + 30, PW, 62, 'rgba(6,4,14,0.8)'); T(g, 'CONTINUE?  ' + Math.max(0, Math.ceil(a.contT)), PW / 2, SV.y / PK + 38, C.red, { align: 'center', weight: 700, scale: 2.6 }); T(g, 'PRESS PUNCH', PW / 2, SV.y / PK + 68, '#ffffff', { align: 'center', weight: 700, scale: 1.7 }); }
    }
    const q = gm.banner;
    if (q) {
      const al = q.t < 0.2 ? q.t / 0.2 : q.t > 1.8 ? Math.max(0, 1 - (q.t - 1.8) / 0.5) : 1, y = SV.y / PK + 30, col = q.boss ? C.red : C.gold;
      g.globalAlpha = al; rect(g, 0, y - 4, PW, 46, 'rgba(6,4,14,0.72)'); rect(g, 0, y - 4, PW, 1.6, col); rect(g, 0, y + 41, PW, 1.6, col);
      bigTitle(g, q.s, PW / 2 + (1 - al) * 30, y + 2, 2.6, { fill: col, max: 200 }); T(g, q.sub, PW / 2, y + 27, '#ffffff', { align: 'center', scale: 1.15, weight: 700, max: 200 }); g.globalAlpha = 1;
    }
  });
}
