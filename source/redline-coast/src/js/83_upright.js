/* ==========================================================================
   Upright phones: full-height menus and a large dashboard, laid out 216 units
   wide so type is nearly twice the size of the shrunken wide screens
   ========================================================================== */

const PW = 216, PK = W / PW;
/** Maps layout units to tap coordinates while a scaled layer is being drawn. */
let UI = null;
function portH() { return viewH() / PK; }
function safeTop() { return view.st / PK; }
function safeBot() { return view.sb / PK; }
function uiLayer(g, s, ox, oy, fn) {
  const keep = UI; UI = { s, ox, oy };
  g.save(); g.translate(ox, oy); g.scale(s, s);
  fn();
  g.restore(); UI = keep;
}
function portDim(g, a) {
  const ph = portH();
  g.fillStyle = lgrad(g, 0, 0, 0, ph, [[0, 'rgba(8,4,20,' + a + ')'], [0.45, 'rgba(8,4,20,' + a * 0.8 + ')'], [1, 'rgba(8,4,20,' + Math.min(0.96, a * 1.1) + ')']]); g.fillRect(0, 0, PW, ph);
}
function portBtn(g, x, y, w, h, label, on, o) {
  o = o || {};
  const k = 5;
  slab(g, x + k, y, w - k * 2, h, on ? lgrad(g, 0, y, 0, y + h, o.go ? [[0, '#3fe084'], [1, '#12743c']] : [[0, '#ff4a66'], [1, '#a8143a']]) : 'rgba(22,14,44,0.88)', k);
  g.strokeStyle = on ? (o.go ? '#d8ffe4' : '#ffd27a') : 'rgba(255,255,255,0.22)'; g.lineWidth = on ? 1 : 0.5; g.stroke();
  const s = o.scale || 1.4;
  T(g, label, x + w / 2, y + h / 2 - 4.2 * s, on ? '#ffffff' : '#dcd8ec', { align: 'center', scale: s, weight: 700, max: w - 20 });
  if (o.hit) hitArea(x, y - 1, x + w, y + h + 1, o.hit);
}
function portHead(g, s, back) {
  const y = safeTop() + 14;
  bigTitle(g, s, PW / 2, y, 2.5, { max: 150 });
  rect(g, PW / 2 - 30, y + 24, 60, 1.4, C.red);
  if (back) { T(g, '<', 14, y, C.gold, { scale: 2.2, weight: 700 }); hitArea(0, y - 14, 40, y + 30, back); }
  return y + 34;
}
function portFoot(g, s) { T(g, s, PW / 2, portH() - safeBot() - 20, blink(1.4) ? '#ffffff' : C.dim, { align: 'center', scale: 1.15, weight: 700 }); }
function portPara(g, s, x, y, w, col, sc, o) { for (const l of wrapText(s, w, sc)) { T(g, l, x, y, col, Object.assign({ scale: sc }, o || {})); y += 10 * sc; } return y; }
function portCar(g, id, x, y, s, lean) {
  const car = CARS[id], c = carArt(car.style, car.col, lean, '', car.stripe);
  g.save(); g.translate(x, y); g.scale(1, 0.3); drawGlow(g, 0, 0, 62 * s, '#ff3d8a', 0.55); g.restore();
  g.drawImage(shadowSprite(), x - 44 * s, y - 7 * s, 88 * s, 14 * s);
  g.drawImage(c, x - (c.uw * s) / 2, y - c.uh * s + 14 * s, c.uw * s, c.uh * s);
}
function portStat(g, x, y, label, v, w) {
  T(g, label, x, y, '#dcd8ec', { scale: 1, weight: 700 });
  const n = 10, bw = (w - 34) / n;
  for (let k = 0; k < n; k++) slab(g, x + 34 + k * bw, y + 1.4, bw - 1.8, 6, k < v ? (k > 7 ? C.red : C.gold) : 'rgba(255,255,255,0.13)', 1.4);
}

const PORT = {
  boot(g) {
    const ph = portH();
    g.fillStyle = lgrad(g, 0, 0, 0, ph, [[0, '#12062a'], [0.45, '#5a1456'], [0.62, '#ff6a3a'], [0.63, '#2a1034'], [1, '#0a0618']]); g.fillRect(0, 0, PW, ph);
    const sun = ph * 0.52;
    drawGlow(g, PW / 2, sun, 120, '#ff9a4a', 0.9); disc(g, PW / 2, sun, 44, '#ffd27a');
    for (let i = 0; i < 6; i++) rect(g, PW / 2 - 46, sun + 4 + i * 7, 92, 1 + i * 0.7, '#d8482e');
    g.fillStyle = '#2a1034'; g.fillRect(0, ph * 0.63, PW, ph);
    poly(g, [PW / 2 - 4, ph * 0.63, PW / 2 + 4, ph * 0.63, PW + 60, ph, -60, ph], '#3a3048');
    for (let i = 0; i < 6; i++) { const t = ((i + game.t * 1.6) % 6) / 6, y = ph * 0.63 + ph * 0.37 * t * t, w = 0.6 + 7 * t * t; rect(g, PW / 2 - w / 2, y, w, 1 + 18 * t * t, '#ffe9c0'); }
    g.save(); drawLogo(g, PW / 2 + 5, safeTop() + 48, 0.86); g.restore();
    portCar(g, 'gt', PW / 2, ph * 0.84, 1.15, 0);
    if (blink(1.6)) T(g, 'TAP TO START', PW / 2, ph * 0.3, C.gold, { align: 'center', scale: 2.3, weight: 700 });
    T(g, 'SOUND ON FOR THE FULL EXPERIENCE', PW / 2, ph - safeBot() - 24, '#f0d8e8', { align: 'center', scale: 0.98 });
  },
  title(g) {
    portDim(g, 0.42);
    const ph = portH(), y0 = ph - safeBot() - 152;
    drawLogo(g, PW / 2 + 5, safeTop() + 30, 0.86);
    T(g, 'FIVE STAGES. FIVE RIVALS. ONE ROAD.', PW / 2, safeTop() + 104, '#ffffff', { align: 'center', weight: 700, max: 196 });
    portBtn(g, 14, y0, 188, 38, 'START', game.menu === 0, { hit: { i: 0 }, scale: 2 });
    for (let i = 1; i < 5; i++) portBtn(g, 14 + ((i - 1) % 2) * 95, y0 + 45 + Math.floor((i - 1) / 2) * 35, 93, 30, TITLE_ITEMS[i], game.menu === i, { hit: { i }, scale: 1.3 });
    const yf = ph - safeBot() - 26;
    T(g, 'TOP ' + String(Math.floor(game.scores[0].s)).padStart(7, '0') + '  ' + game.scores[0].n, 18, yf, C.gold, { weight: 700, scale: 1.05 });
    T(g, 'MEDALS ' + medalCount() + ' / ' + MEDALS.length, PW - 18, yf, C.gold, { align: 'right', weight: 700, scale: 1.05 });
  },
  garage(g) {
    portDim(g, 0.8);
    const ph = portH(), y0 = portHead(g, 'YOUR CAR', { back: true }), id = settings.car, car = CARS[id], idx = CAR_ORDER.indexOf(id), many = PROG.reached > 0;
    const by = ph - safeBot() - 56, ly = by - 24 - (many ? 116 : 78), room = ly - y0 - 10, cy = y0 + 28 + (room - 92) * 0.62;
    panel(g, 14, y0, PW - 28, room, { border: '#ff3d5a', lw: 1, fill: 'rgba(26,10,38,0.9)' });
    bigTitle(g, CAR_STYLES[car.style].name, PW / 2, y0 + 8, 2.2, { max: 170 });
    portCar(g, id, PW / 2, cy + 18, clamp((room - 88) / 58, 0.75, 1.5), Math.round(Math.sin(game.t * 1.4) * 4) / 2);
    const ys = y0 + room - 58;
    portStat(g, 34, ys, 'SPEED', Math.round((car.top - 0.9) * 50), 148); portStat(g, 34, ys + 12, 'ACCEL', Math.round((car.acc - 0.8) * 24), 148); portStat(g, 34, ys + 24, 'GRIP', Math.round((car.grip - 0.75) * 21), 148);
    T(g, car.blurb, PW / 2, ys + 41, C.cyan, { align: 'center', weight: 700, scale: 1.1 });
    for (const dir of [-1, 1]) { const ax = PW / 2 + dir * 84; disc(g, ax, cy, 12, '#ff3d5a'); T(g, dir < 0 ? '<' : '>', ax, cy - 8.4, '#ffffff', { align: 'center', weight: 700, scale: 2 }); hitArea(ax - 20, cy - 26, ax + 20, cy + 26, { car: CAR_ORDER[(idx + dir + 3) % 3] }); }
    LEVELS.forEach((lv, i) => portBtn(g, 14 + (i % 2) * 95, ly + Math.floor(i / 2) * 32, 93, 27, DIFFS[lv].name, settings.level === lv, { hit: { level: lv }, scale: 1.35 }));
    T(g, (DIFFS[settings.level] || DIFFS.sport).blurb, PW / 2, ly + 67, '#dcd8ec', { align: 'center', max: PW - 22 });
    if (many) {
      const n = Math.min(PROG.reached, STAGES.length - 1) + 1, sf = startFrom(), bw = 188 / STAGES.length;
      for (let i = 0; i < STAGES.length; i++) portBtn(g, 14 + i * bw, ly + 82, bw, 24, i < n ? String(i + 1) : '?', sf === i, i < n ? { hit: { stage: i } } : {});
      T(g, 'START AT ' + STAGES[sf].name, PW / 2, ly + 110, C.gold, { align: 'center', weight: 700, scale: 1.05 });
    }
    portBtn(g, 14, by, 188, 40, 'START ENGINE', true, { go: true, hit: { go: true }, scale: 1.9 });
  },
  howto(g) {
    portDim(g, 0.86);
    const pg = game.page, ph = portH(), y0 = portHead(g, ['CONTROLS', 'DRIVE LIKE A PRO', 'THE RULES'][pg] || '', { back: true }), yb = ph - safeBot() - 46;
    panel(g, 10, y0, PW - 20, yb - y0 - 8);
    const k = clamp((yb - y0) / 290, 0.82, 1.2); let y = y0 + 12;
    const item = (n, s, col) => { slab(g, 18, y + 0.5, 3, 9 * k, col || C.gold, 1.2); T(g, n, 27, y, col || C.gold, { weight: 700, scale: 1.2 * k }); y = portPara(g, s, 27, y + 12.4 * k, PW - 52, '#ece8f6', 1.06 * k) + 8 * k; };
    if (pg === 0) {
      item('STEER', 'SLIDE YOUR THUMB ALONG THE BAR. A LITTLE FOR A LANE CHANGE, ALL THE WAY FOR A BEND.', '#ffffff');
      item('GAS', 'THE CAR ACCELERATES BY ITSELF.', C.green);
      item('BRAKE AND DRIFT', 'HOLD TO SLOW DOWN. TAP IT IN A TURN TO START A DRIFT.', C.red);
      item('NITRO', 'HOLD TO BURN THE BLUE TANK FOR A HUGE BURST OF SPEED.', C.cyan);
      item('ROCKET START', 'HIT NITRO JUST AS THE LIGHTS SAY GO.');
    } else if (pg === 1) {
      item('DRIFT STAGES', 'KEEP SLIDING AND THE SPARKS TURN BLUE, ORANGE, THEN PINK. STRAIGHTEN UP TO CASH IT IN. PINK LASTS LONGEST.', '#ff5ad0');
      item('NEAR MISS', 'SHAVE PAST TRAFFIC TO GROW YOUR CHAIN AND FILL THE NITRO.');
      item('SLIPSTREAM', 'TUCK IN BEHIND A CAR, THEN PULL OUT AND PASS.', '#ffffff');
      item('BARRIERS', 'THEY SCRAPE OFF SPEED BUT KEEP YOU ON THE ROAD.', C.green);
    } else {
      item('BEAT THE CLOCK', 'REACH EACH CHECKPOINT BEFORE TIME RUNS OUT. SPARE TIME IS SCORE.');
      item('WIN THE RACE', 'YOU START 8TH. PASS THE PACK AND THE NAMED RIVAL.', C.red);
      item('PICK UPS', 'BLUE CANS FILL NITRO, CLOCKS ADD 3 SECONDS, COINS ARE SCORE.', C.cyan);
      item('HAZARDS', 'CONES, BARRIERS, BOULDERS, OIL, ICE AND PUDDLES.', '#c08aff');
      item('POLICE', 'OUTRUN THEM OR DODGE THE RAM.', '#8ab4ff');
    }
    for (let i = 0; i < HOWTO_PAGES; i++) slab(g, 24 + i * 16, yb + 13, 11, 4, i === pg ? C.gold : 'rgba(255,255,255,0.25)', 1);
    portBtn(g, 108, yb, 94, 30, pg < HOWTO_PAGES - 1 ? 'NEXT' : 'DONE', true, { hit: { next: true }, scale: 1.5 });
  },
  scores(g) {
    portDim(g, 0.82);
    const y0 = portHead(g, 'BEST DRIVERS') + 4, cols = ['#ffd27a', '#eef2f6', '#ffb080', C.cyan, C.cyan];
    panel(g, 10, y0, PW - 20, 206);
    game.scores.forEach((e, i) => {
      const y = y0 + 14 + i * 38, hl = game.entry && game.entry.done && game.entry.rank === i;
      if (hl) slab(g, 14, y - 6, PW - 28, 32, 'rgba(255,61,90,0.45)', 3);
      T(g, PLACE[i], 20, y, cols[i], { scale: 1.9, display: true }); T(g, e.n, 62, y, '#ffffff', { scale: 1.9, weight: 700 });
      T(g, String(Math.floor(e.s)).padStart(7, '0'), PW - 20, y, cols[i], { align: 'right', scale: 1.9, weight: 700 });
      T(g, e.st >= 5 ? 'ALL FIVE STAGES' : 'STAGE ' + e.st, 62, y + 17, C.dim, { scale: 0.95 });
    });
    portFoot(g, game.attract ? 'TAP TO START' : 'TAP TO GO BACK');
  },
  medals(g) {
    portDim(g, 0.86);
    const y0 = portHead(g, 'MEDALS'), rh = Math.min(28, (portH() - safeBot() - 34 - y0) / MEDALS.length), k = Math.min(1.25, rh * 0.05);
    T(g, medalCount() + ' / ' + MEDALS.length, PW - 12, safeTop() + 18, C.gold, { align: 'right', weight: 700, scale: 1.15 });
    MEDALS.forEach((m, i) => {
      const y = y0 + i * rh, got = !!PROG.ach[m.id];
      rrect(g, 10, y, PW - 20, rh - 2, 3, got ? 'rgba(70,40,20,0.92)' : 'rgba(14,8,30,0.82)');
      disc(g, 22, y + rh / 2 - 1, rh * 0.33, got ? '#e89a10' : '#3a3648'); disc(g, 22, y + rh / 2 - 1, rh * 0.25, got ? '#ffd24a' : '#4a4660');
      T(g, m.name, 36, y + rh * 0.07, got ? C.gold : '#d0cce0', { weight: 700, scale: k }); T(g, m.how, 36, y + rh * 0.49, got ? '#f0e8d8' : '#9a96b0', { scale: k * 0.86, max: PW - 52 });
    });
    portFoot(g, 'TAP TO GO BACK');
  },
  options(g) {
    portDim(g, 0.82);
    const y0 = portHead(g, 'OPTIONS') + 8;
    OPTION_ITEMS.forEach((it, i) => {
      const y = y0 + i * 35, sel = game.menu === i;
      if (it === 'BACK') { portBtn(g, 14, y + 6, 188, 32, 'BACK', sel, { hit: { i }, scale: 1.6 }); return; }
      slab(g, 15, y, PW - 30, 30, sel ? 'rgba(168,20,58,0.9)' : 'rgba(22,14,44,0.88)', 3);
      T(g, it, 22, y + 9.8, sel ? '#ffffff' : '#dcd8ec', { weight: 700, scale: 1.2 });
      const c = sel ? C.gold : '#b89a5a';
      poly(g, [100, y + 15, 107, y + 9, 107, y + 21], c); poly(g, [PW - 20, y + 15, PW - 27, y + 9, PW - 27, y + 21], c);
      const v = it === 'MUSIC' ? settings.music : it === 'EFFECTS' ? settings.sfx : null;
      if (v !== null) for (let k = 0; k < 10; k++) slab(g, 113 + k * 7.2, y + 9, 4.8, 12, k < Math.round(v * 10) ? C.gold : 'rgba(255,255,255,0.14)', 1.2);
      else T(g, it === 'GLOW FX' ? (settings.fx ? 'ON' : 'OFF') : it === 'SCREEN SHAKE' ? (settings.shake ? 'ON' : 'OFF') : it === 'AUTO GAS' ? settings.autoGas || 'auto' : settings.touch || 'auto', 148, y + 9.8, C.gold, { align: 'center', weight: 700, scale: 1.2 });
      hitArea(12, y, 118, y + 30, { i, dir: -1 }); hitArea(118, y, PW - 12, y + 30, { i, dir: 1 });
    });
  },
  intro(g) {
    const gm = game, st = gm.T.st, t = gm.stateT, ph = portH(), out = t > 2.2 ? clamp((t - 2.2) / 0.4, 0, 1) : 0, y = ph * 0.22, sl = (1 - Math.min(1, t / 0.35)) * 160;
    portDim(g, 0.5 * (1 - out));
    g.globalAlpha = Math.min(1, t / 0.3) * (1 - out);
    slab(g, -20 - sl, y, PW + 40, 96, 'rgba(10,6,22,0.9)', 14); slab(g, -20 - sl, y, PW + 40, 2.4, C.red, 0.5); slab(g, -34 - sl, y + 94, PW + 40, 2.4, C.gold, 0.5);
    T(g, 'STAGE ' + (gm.stage + 1) + ' OF ' + STAGES.length, PW / 2 + sl, y + 12, C.gold, { align: 'center', weight: 700, scale: 1.5 });
    bigTitle(g, st.name, PW / 2 - sl, y + 30, 4, { max: 196 });
    T(g, st.sub, PW / 2 + sl, y + 70, C.cyan, { align: 'center', weight: 700, scale: 1.4 });
    T(g, 'RIVAL: ' + st.rival.name, PW / 2, y + 108, '#ff8a8a', { align: 'center', weight: 700, scale: 1.5 });
    T(g, 'LEVEL: ' + gm.diff.name, PW / 2, y + 126, '#ffffff', { align: 'center', weight: 700, scale: 1.2 });
    g.globalAlpha = 1;
  },
  pause(g) {
    portDim(g, 0.72);
    const y0 = portH() * 0.27;
    bigTitle(g, 'PAUSED', PW / 2, y0, 4.2, { max: 180 });
    T(g, 'STAGE ' + (game.stage + 1) + '  ' + game.T.st.name, PW / 2, y0 + 42, C.gold, { align: 'center', weight: 700, scale: 1.3 });
    PAUSE_ITEMS.forEach((it, i) => portBtn(g, 20, y0 + 64 + i * 39, 176, 34, it, game.menu === i, { hit: { i }, scale: 1.6 }));
    T(g, 'A RESTART RESETS THIS STAGE\'S SCORE', PW / 2, y0 + 228, '#c8c0d8', { align: 'center', scale: 1 });
  },
  clear(g) {
    const gm = game, t = gm.tally, st = gm.T.st, ph = portH(); if (!t) return;
    portDim(g, 0.5 * Math.min(1, gm.stateT));
    const cols = ['#ff3d5a', '#ffd27a', '#7fe9ff', '#7dffa0', '#ffffff'];
    for (let i = 0; i < 60; i++) { const q = (gm.stateT * (0.2 + (i % 9) * 0.03) + i * 0.173) % 1.3; if (gm.stateT < q * 2.2) continue; g.save(); g.translate((i * 67.7) % PW + Math.sin(gm.stateT * 3 + i) * 6, q * ph); g.rotate(gm.stateT * (3 + (i % 5)) + i); rect(g, -2, -1, 4, 2, cols[i % 5]); g.restore(); }
    g.globalAlpha = Math.min(1, gm.stateT / 0.4);
    const y0 = ph * 0.2;
    bigTitle(g, 'STAGE CLEAR', PW / 2, y0, 4, { fill: C.gold, max: 196 });
    bigTitle(g, PLACE[gm.place - 1] + ' PLACE', PW / 2, y0 + 38, 2.8, { fill: gm.place === 1 ? '#ffffff' : C.cyan });
    panel(g, 10, y0 + 70, PW - 20, 124);
    [['TIME LEFT ' + t.time.toFixed(1), t.timeBonus, '#ffffff'], [gm.rivalBeat ? 'BEAT ' + st.rival.name : 'RACE BONUS', t.rivalBonus, gm.place <= 3 ? C.green : '#ffffff'],
      [gm.stageCrash === 0 ? 'CLEAN RUN' : gm.stageCrash + (gm.stageCrash === 1 ? ' CRASH' : ' CRASHES'), t.cleanBonus, gm.stageCrash === 0 ? C.green : C.dim], ['STAGE TIME ' + t.stageT.toFixed(1), null, C.dim]].forEach((r, i) => {
      if (t.t < 0.5 + i * 0.5) return;
      const y = y0 + 82 + i * 20;
      T(g, r[0], 20, y, r[2], { weight: 700, scale: 1.3 }); if (r[1] !== null) T(g, '+' + Math.round(r[1] * gm.diff.score), PW - 20, y, r[1] ? C.gold : C.dim, { align: 'right', weight: 700, scale: 1.3 });
    });
    if (t.t > 2.6) { rect(g, 20, y0 + 164, PW - 40, 0.8, 'rgba(255,255,255,0.3)'); T(g, 'SCORE', 20, y0 + 171, '#ffffff', { weight: 700, scale: 1.7 }); T(g, String(Math.floor(gm.score)), PW - 20, y0 + 171, C.gold, { align: 'right', weight: 700, scale: 1.7 }); }
    if (t.t > 3.4 && blink(2)) { T(g, gm.stage + 1 < STAGES.length ? 'NEXT: ' + STAGES[gm.stage + 1].name : 'THE ROAD ENDS HERE', PW / 2, y0 + 208, C.cyan, { align: 'center', weight: 700, scale: 1.4 }); T(g, 'TAP TO GO ON', PW / 2, y0 + 226, '#ffffff', { align: 'center', weight: 700, scale: 1.6 }); }
    g.globalAlpha = 1;
  },
  continue(g) {
    const gm = game, y = portH() * 0.22;
    portDim(g, 0.76);
    bigTitle(g, 'OUT OF TIME', PW / 2, y, 4, { fill: C.red, max: 196 });
    bigTitle(g, String(Math.max(0, Math.ceil(gm.contT))), PW / 2, y + 44, 9, { fill: C.gold });
    T(g, 'CREDITS  ' + gm.credits, PW / 2, y + 128, C.cyan, { align: 'center', weight: 700, scale: 1.4 });
    portBtn(g, 14, y + 152, 188, 42, 'CONTINUE', true, { go: true, hit: { go: true }, scale: 2 });
    portBtn(g, 44, y + 204, 128, 30, 'GIVE UP', false, { hit: { no: true }, scale: 1.4 });
  },
  gameover(g) {
    const gm = game, y = portH() * 0.2;
    portDim(g, 0.8);
    bigTitle(g, 'GAME OVER', PW / 2, y, 4.4, { fill: C.red, max: 196 });
    T(g, 'STAGE ' + (gm.stage + 1) + ', ' + gm.T.st.name, PW / 2, y + 44, '#ffffff', { align: 'center', weight: 700, scale: 1.4 });
    PORT.stats(g, y + 66);
    if (gm.stateT > 1.2) portFoot(g, 'TAP TO GO ON');
  },
  stats(g, y) {
    const s = game.stats;
    panel(g, 10, y, PW - 20, 148);
    T(g, 'SCORE', 20, y + 11, '#ffffff', { weight: 700, scale: 1.7 }); T(g, String(Math.floor(game.score)), PW - 20, y + 11, C.gold, { align: 'right', weight: 700, scale: 1.7 });
    [['TOP SPEED', kmh(s.top) + ' KM/H'], ['OVERTAKES', s.passes], ['NEAR MISSES', s.near], ['BEST CHAIN', 'X' + s.bestChain], ['STAGE WINS', s.rivals + ' / ' + STAGES.length], ['DRIFT BOOSTS', s.drifts], ['COINS', s.coins], ['CRASHES', s.crashes + s.hits]].forEach((r, i) => {
      const x = 20 + (i % 2) * 94, yy = y + 36 + Math.floor(i / 2) * 27; T(g, r[0], x, yy, C.dim, { scale: 0.98, weight: 700 }); T(g, String(r[1]), x, yy + 9.4, '#ffffff', { weight: 700, scale: 1.4 });
    });
  },
  ending(g) {
    const t = game.stateT, y = safeTop() + 30, gr = gradeOf();
    portDim(g, Math.min(0.76, t * 0.5));
    bigTitle(g, 'COAST TO COAST', PW / 2, y, 4, { fill: C.gold, max: 196 });
    T(g, 'FIVE STAGES, FIVE RIVALS, ONE ROAD.', PW / 2, y + 38, '#ffffff', { align: 'center', weight: 700, max: 196 });
    if (t > 1.2) bigTitle(g, gr, PW / 2, y + 54, 8 + Math.max(0, 1.6 - t) * 6, { fill: gr === 'S' ? C.gold : gr === 'A' ? C.green : '#ffffff' });
    PORT.stats(g, y + 128);
    T(g, 'TIME ' + game.stats.time.toFixed(1) + '   ' + game.diff.name + '   CONTINUES ' + game.stats.continues, PW / 2, y + 284, C.cyan, { align: 'center', weight: 700, scale: 1.1, max: 200 });
    if (t > 2) portFoot(g, 'TAP TO GO ON');
  },
  entry(g) {
    const e = game.entry, y = portH() * 0.16;
    portDim(g, 0.82);
    bigTitle(g, 'NEW HIGH SCORE', PW / 2, y, 3.6, { fill: C.gold, max: 196 });
    T(g, String(Math.floor(game.score)), PW / 2, y + 36, '#ffffff', { align: 'center', scale: 2.4, weight: 700 });
    T(g, 'ENTER YOUR INITIALS', PW / 2, y + 68, C.cyan, { align: 'center', weight: 700, scale: 1.3 });
    for (let i = 0; i < 3; i++) {
      const x = 46 + i * 62, on = e.i === i, c = on ? C.gold : '#8a7a5a', yy = y + 122;
      panel(g, x - 26, yy, 52, 60, { border: on ? '#ffe08a' : 'rgba(150,140,180,0.6)', lw: on ? 1.4 : 0.6 });
      bigTitle(g, e.name[i] === ' ' ? '_' : e.name[i], x, yy + 10, 5, { fill: on ? '#ffffff' : '#c8c4d8' });
      poly(g, [x - 13, yy - 11, x + 13, yy - 11, x, yy - 26], c); poly(g, [x - 13, yy + 71, x + 13, yy + 71, x, yy + 86], c);
      hitArea(x - 30, yy - 38, x + 30, yy + 28, { slot: i, dl: 1 }); hitArea(x - 30, yy + 32, x + 30, yy + 98, { slot: i, dl: -1 });
    }
    portBtn(g, 40, y + 230, 136, 36, 'OK', true, { go: true, hit: { ok: true }, scale: 2 });
  }
};

/* ---- the dashboard over the race -------------------------------------------------------- */
function drawHudPort(g) {
  const gm = game, p = gm.p, T2 = gm.T, HP = 76;
  uiLayer(g, PK, 0, 0, () => {
    const t0 = safeTop();
    g.fillStyle = lgrad(g, 0, 0, 0, t0 + HP + 16, [[0, 'rgba(8,4,20,0.92)'], [0.8, 'rgba(8,4,20,0.6)'], [1, 'rgba(8,4,20,0)']]); g.fillRect(0, 0, PW, t0 + HP + 16);
    g.save(); g.translate(0, t0);
    const pf = gm.placeFlash || 0, pl = PLACE[gm.place - 1], ps = 3 + pf * 0.5, st = { display: true, stroke: 'rgba(0,0,0,0.6)', strokeW: 2.4 };
    const pw = T(g, pl, 7, 5, gm.place === 1 ? C.gold : pf > 0 ? C.green : '#ffffff', Object.assign({ scale: ps }, st));
    T(g, '/ 8', 9 + pw, 18, C.dim, { scale: 1.15, weight: 700 });
    T(g, String(Math.floor(gm.score)).padStart(7, '0'), 7, 34, '#ffffff', { scale: 1.45, weight: 700 });
    T(g, (gm.stage + 1) + '  ' + T2.st.name, 7, 48.5, C.gold, { scale: 1.02, weight: 700 });
    const low = gm.time <= 10 && !gm.finished, tc = gm.timeFlash > 0 ? C.green : low ? (blink(4) ? C.red : '#ffffff') : C.gold;
    T(g, low && !gm.timeUp ? 'HURRY!' : 'TIME', PW / 2, 4, low ? C.red : C.dim, { align: 'center', scale: 1.05, weight: 700 });
    T(g, String(Math.ceil(gm.time)).padStart(2, '0'), PW / 2, 12, tc, Object.assign({ align: 'center', scale: 4.3 + (gm.timeFlash > 0 ? 0.5 * gm.timeFlash : 0) + (low ? 0.3 * Math.abs(Math.sin(gm.t * 6)) : 0) }, st));
    T(g, String(kmh(p.speed)), PW - 7, 5, p.nitroOn ? C.cyan : '#ffffff', Object.assign({ align: 'right', scale: 3 }, st));
    T(g, 'KM/H', PW - 7, 30, C.dim, { align: 'right', scale: 0.98, weight: 700 });
    const nx = PW - 58, nw = 51, full = p.nitro > 0.98;
    slab(g, nx, 41, nw, 7, 'rgba(0,0,0,0.7)', 2);
    if (p.nitro > 0.02) slab(g, nx + 1, 42, Math.max(2, (nw - 2) * p.nitro), 5, lgrad(g, nx, 0, nx + nw, 0, [[0, '#2a7af0'], [1, full && blink(5) ? '#ffffff' : '#9ff0ff']]), 1.6);
    T(g, 'NITRO', nx - 4, 40, p.nitro > 0.1 ? C.cyan : C.dim, { align: 'right', scale: 0.95, weight: 700 });
    if (gm.rival && !gm.finished && gm.count <= 0) { const m = Math.round((gm.rival.z - gm.pos - PLAYER_Z) / 40); T(g, gm.rival.name + (m > 0 ? '  +' : '  ') + m + ' M', PW - 7, 50.5, m > 0 ? '#ff8a8a' : C.green, { align: 'right', scale: 1.02, weight: 700 }); }
    // progress: checkpoint, rival and you
    const bx = 10, bw = PW - 20, by = 68, span = (T2.goal - T2.start) * SEG, at = (z) => bx + clamp((z - T2.start * SEG) / span, 0, 1) * bw, me = at(gm.pos + PLAYER_Z);
    rrect(g, bx - 2, by - 2.4, bw + 4, 4.8, 2.4, 'rgba(0,0,0,0.7)'); rrect(g, bx, by - 1.4, Math.max(2.8, me - bx), 2.8, 1.4, C.cyan);
    rect(g, at(T2.check * SEG) - 0.8, by - 4, 1.6, 8, gm.checked ? C.green : C.gold); rect(g, bx + bw - 1, by - 4.4, 2, 8.8, '#ffffff');
    if (gm.rival) poly(g, [at(gm.rival.z) - 3.4, by - 8, at(gm.rival.z) + 3.4, by - 8, at(gm.rival.z), by - 2.4], '#ff5a5a');
    disc(g, me, by, 3.2, '#ffffff');
    if (gm.chain > 0) { T(g, 'CHAIN X' + mult(), 7, 76, C.gold, { scale: 1.5 + Math.min(0.5, gm.chain * 0.05), weight: 700 }); rrect(g, 7, 93, 52, 2.4, 1.2, 'rgba(0,0,0,0.6)'); rrect(g, 7, 93, 52 * clamp(gm.chainT / 5, 0, 1), 2.4, 1.2, C.gold); }
    g.restore();
  });
}
