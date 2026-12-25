/* ==========================================================================
   Upright phones: full-height screens and a large score bar, laid out 216
   units wide so type is nearly twice the size of the shrunken wide screens
   ========================================================================== */

const PW = 216, PK = W / PW, HUD_P = 45;
const MENU_STATES = new Set(['boot', 'title', 'select', 'perk', 'scores', 'howto', 'medals', 'options', 'pause', 'entry', 'intro', 'clear', 'ending', 'continue', 'gameover']);
/** Maps layout units to tap coordinates while a scaled layer is being drawn. */
let UI = null;

function portH() { return view.full / PK; }
function safeTop() { return view.st / PK; }
function safeBot() { return view.sb / PK; }
function uiLayer(g, s, ox, oy, fn) {
  const keep = UI; UI = { s, ox, oy };
  g.save(); g.translate(ox, oy); g.scale(s, s);
  fn();
  g.restore(); UI = keep;
}
/** Wide-screen overlays (FIGHT, medals) enlarged around the middle of the upright picture. */
function uiCrop(g, fn) { if (view.port) uiLayer(g, PK, (W / 2) * (1 - PK), (H / 2) * (1 - PK), fn); else fn(); }
/** The whole upright screen. Screens opened over a fight keep the hall visible behind them. */
function uiPort(g) {
  const st = game.state;
  if (st === 'pause' || (st === 'options' && game.optFrom === 'pause') || st === 'clear' || st === 'continue' || st === 'gameover') { drawWorld(g); drawHUD(g); }
  uiLayer(g, PK, 0, -view.dy - view.top, () => PORT[st](g));
}

function portBackdrop(g, dim) {
  const ph = portH(), s = ph / H;
  // the wide painting fills the height; the crop keeps the pagoda in view
  g.save(); g.beginPath(); g.rect(0, 0, PW, ph); g.clip();
  g.scale(s, s); g.translate(-(W - PW / s) + 14, 0);
  const keep = UI; UI = null; drawTitleBackdrop(g, 0.05); UI = keep;
  g.restore();
  g.fillStyle = lgrad(g, 0, 0, 0, ph, [[0, 'rgba(10,4,14,' + dim * 0.75 + ')'], [0.4, 'rgba(10,4,14,' + dim * 0.5 + ')'], [1, 'rgba(10,4,14,' + Math.min(0.96, dim * 1.2) + ')']]);
  g.fillRect(0, 0, PW, ph);
}
function wrapText(s, scale, max, o) {
  const out = []; let cur = '';
  for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && textWidth(t, scale, o) > max) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}
function para(g, s, x, y, max, col, o) {
  o = Object.assign({ scale: 1 }, o || {});
  for (const l of wrapText(s, o.scale, max, o)) { T(g, l, x, y, col, o); y += 10.4 * o.scale; }
  return y;
}
function portButton(g, x, y, w, h, label, sel, o) {
  o = o || {};
  g.fillStyle = sel ? lgrad(g, 0, y, 0, y + h, [[0, '#d8402e'], [0.5, '#a82420'], [1, '#6a1010']]) : lgrad(g, 0, y, 0, y + h, [[0, 'rgba(64,28,40,0.94)'], [1, 'rgba(26,10,18,0.95)']]);
  roundRectPath(g, x, y, w, h, 4); g.fill();
  g.strokeStyle = sel ? '#ffd27a' : 'rgba(216,176,74,0.55)'; g.lineWidth = sel ? 1 : 0.5; g.stroke();
  rrect(g, x + 2, y + 1, w - 4, 0.7, 0.3, sel ? 'rgba(255,240,200,0.5)' : 'rgba(255,240,200,0.14)');
  const s = o.scale || 1.3;
  T(g, label, x + w / 2, y + h / 2 - 4.1 * s, sel ? '#ffffff' : '#eadcd0', { align: 'center', scale: s, weight: 700, max: w - 8 });
  if (o.hit) hitArea(x, y, x + w, y + h, o.hit);
}
function portHead(g, s, back) {
  const y = safeTop() + 12;
  bigTitle(g, s, PW / 2, y, 2.4, { max: 146 });
  if (back) { T(g, '<', 14, y + 1, C.gold, { scale: 2, weight: 700, raw: true }); hitArea(0, y - 12, 38, y + 32, back); }
  return y + 32;
}
function portFoot(g, s) { T(g, s, PW / 2, portH() - safeBot() - 18, blink(1.4) ? C.ink : C.dim, { align: 'center', scale: 1.1, weight: 700 }); }
function portRow(g, i, y, name, val, step, lo, hi) {
  const sel = game.menu === i, h = step - 4;
  panel(g, 14, y, PW - 28, h, sel ? { r: 4, border: '#ffd27a', top: 'rgba(130,28,26,0.94)', bot: 'rgba(66,12,14,0.95)' } : { r: 4, border: 'rgba(216,176,74,0.45)' });
  T(g, name, 22, y + h / 2 - 4.8, sel ? '#ffffff' : '#eadcd0', { scale: 1.15, weight: 700 });
  const cy = y + h / 2, ac = sel ? C.gold : '#a8823a';
  poly(g, [94, cy, 100, cy - 5, 100, cy + 5], ac); poly(g, [PW - 20, cy, PW - 26, cy - 5, PW - 26, cy + 5], ac);
  if (typeof val === 'number') { const v = Math.round(val * 10); for (let k = 0; k < 10; k++) rrect(g, 107 + k * 7.8, cy - 5, 5.8, 10, 1, k < v ? C.gold : '#3a2630'); }
  else T(g, val, 145, cy - 4.8, sel ? C.gold : C.ink, { align: 'center', scale: 1.15, weight: 700, max: 82 });
  hitArea(14, y, 114, y + h, lo || { i, dir: -1 }); hitArea(114, y, PW - 14, y + h, hi || { i, dir: 1 });
}
function portLogo(g, y) {
  bigTitle(g, 'DRAGON', PW / 2, y, 5, { max: 180 });
  bigTitle(g, 'PAGODA', PW / 2, y + 40, 5, { max: 180 });
  g.fillStyle = lgrad(g, 20, 0, 196, 0, [[0, 'rgba(217,164,58,0)'], [0.5, '#ffe08a'], [1, 'rgba(217,164,58,0)']]); g.fillRect(20, y + 85, 176, 1.1);
}
function portFighter(g, kind, x, y, s, anim, fr) {
  drawGlow(g, x, y - 20 * s, 26 * s, '#ff8a4a', 0.4);
  g.save(); g.translate(x, y); g.scale(s, s);
  g.globalAlpha = 0.6; g.drawImage(shadowSprite(), -14, -2.4, 28, 5); g.globalAlpha = 1;
  drawSprite(g, kind, anim || 'idle', fr === undefined ? (game.t * 1.1) % 2 : fr, 1, 0, 0);
  g.restore();
}

const PORT = {
  boot(g) {
    portBackdrop(g, 0.5);
    const ph = portH(), y = safeTop() + 34;
    portLogo(g, y); drawSeal(g, PW / 2 - 15, y + 96, 30);
    portFighter(g, 'tao', PW / 2, ph * 0.78, Math.min(3.6, (ph * 0.78 - y - 136) / 46), 'idle');
    if (blink(1.6)) T(g, 'TAP TO START', PW / 2, ph * 0.78 + 18, C.gold, { align: 'center', scale: 2.2, weight: 700 });
    T(g, 'SOUND ON FOR THE FULL EXPERIENCE', PW / 2, ph - safeBot() - 22, C.dim, { align: 'center', scale: 0.95 });
  },
  title(g) {
    portBackdrop(g, 0.5);
    const ph = portH(), y = safeTop() + 22, bh = 27, y0 = ph - safeBot() - 24 - (bh + 5) * 3 - 6;
    portLogo(g, y);
    T(g, 'FIVE FLOORS. FIVE GUARDIANS. ONE MASTER.', PW / 2, y + 91, C.cyan, { align: 'center', weight: 600, max: 190 });
    const s = Math.min(3.8, (y0 - y - 112) / 46);
    if (s > 0.9) portFighter(g, settings.fighter in HERO_STATS ? settings.fighter : 'tao', PW / 2, y0 - 8, s, 'idle');
    portButton(g, 18, y0, 180, bh + 5, TITLE_ITEMS[0], game.menu === 0, { hit: { i: 0 }, scale: 1.8 });
    for (let i = 1; i < 5; i++) portButton(g, 18 + ((i - 1) % 2) * 92, y0 + bh + 10 + Math.floor((i - 1) / 2) * (bh + 5), 88, bh, TITLE_ITEMS[i], game.menu === i, { hit: { i }, scale: 1.25 });
    const yf = ph - safeBot() - 15;
    T(g, 'MEDALS ' + medalCount() + ' / ' + MEDALS.length, 18, yf, C.gold, { weight: 700, scale: 0.95 });
    T(g, 'TOP ' + pad7(game.scores[0].s), PW - 18, yf, C.gold, { align: 'right', weight: 700, scale: 0.95 });
  },
  select(g) {
    portBackdrop(g, 0.78);
    const ph = portH(), y0 = portHead(g, 'YOUR FIGHTER', { back: true }), f = HERO_STATS[settings.fighter] ? settings.fighter : 'tao', S = HERO_STATS[f];
    const yb = ph - safeBot() - 46, rowH = 32, yr = yb - 22 - rowH * 3, tabs = 58, room = yr - y0 - tabs - 10;
    panel(g, 14, y0, PW - 28, room, { r: 5, border: game.menu === 0 ? '#ffd27a' : undefined });
    const s = Math.min(3.6, (room - 42) / 46), ph2 = (game.t * 1.1) % 2;
    portFighter(g, f, 78, y0 + room - 12, s, ph2 < 1 ? 'punch' : 'kick', Math.min(2, (ph2 % 1) * 5));
    bigTitle(g, S.name, PW - 24, y0 + 9, 2.6, { align: 'right' });
    T(g, S.blurb[0], PW - 24, y0 + 36, C.gold, { align: 'right', weight: 700, scale: 1.15 });
    // three plain bars say how the fighters differ
    [['FISTS', S.punch / 2], ['KICKS', S.kick / 2], ['SPEED', (S.speed - 60) / 42], ['GUARD', S.armor ? 1 : 0.5]].forEach((r, i) => {
      const y = y0 + 54 + i * 13; if (y > y0 + room - 14) return;
      T(g, r[0], 132, y, '#eadcd0', { scale: 0.95, weight: 700 });
      rrect(g, 158, y + 1.6, 34, 5, 2.5, 'rgba(255,255,255,0.12)'); rrect(g, 158, y + 1.6, Math.max(6, 34 * clamp(r[1], 0.12, 1)), 5, 2.5, C.gold);
    });
    FIGHTERS.forEach((k, i) => {
      const x = 14 + i * 64, y = y0 + room + 5, sel = k === f;
      panel(g, x, y, 60, tabs - 8, sel ? { r: 4, border: '#ffd27a', lw: 1.2, top: 'rgba(130,28,26,0.94)', bot: 'rgba(66,12,14,0.95)' } : { r: 4, border: 'rgba(216,176,74,0.45)' });
      drawPortrait(g, k, x + 30, y + 19, 23, 1);
      T(g, HERO_STATS[k].name, x + 30, y + 37, sel ? '#ffffff' : '#cbb8b8', { align: 'center', weight: 700, scale: 1.1 });
      hitArea(x, y, x + 60, y + tabs - 6, { fighter: k });
    });
    const n = LEVELS.length, li = Math.max(0, LEVELS.indexOf(settings.level)), on = !!settings.invincible, sf = startFloorPick();
    portRow(g, 1, yr, 'LEVEL', DIFFS[LEVELS[li]].name, rowH, { level: LEVELS[(li + n - 1) % n] }, { level: LEVELS[(li + 1) % n] });
    portRow(g, 2, yr + rowH, 'INVINCIBLE', on ? 'ON' : 'OFF', rowH, { inv: true }, { inv: true });
    portRow(g, 3, yr + rowH * 2, 'FLOOR', (sf + 1) + ' ' + FLOORS[sf].name, rowH, { floor: -1 }, { floor: 1 });
    T(g, game.menu === 3 && !PROG.reached ? 'REACH A FLOOR TO START FROM IT NEXT TIME.' : on ? 'NO DAMAGE AND NO TIMER. SCORES ARE OFF.' : DIFFS[LEVELS[li]].blurb, PW / 2, yb - 16, C.cyan, { align: 'center', scale: 1, max: PW - 24 });
    portButton(g, 18, yb, 180, 34, 'BEGIN', true, { hit: { go: true }, scale: 2 });
  },
  perk(g) {
    portBackdrop(g, 0.84);
    const O = game.perkOffer; if (!O) return;
    const ph = portH(); let y = safeTop() + 14;
    bigTitle(g, 'CHOOSE AN', PW / 2, y, 2.6); bigTitle(g, 'UPGRADE', PW / 2, y + 22, 2.6);
    T(g, 'FLOOR ' + (O.stage + 1) + '  ' + FLOORS[O.stage].name, PW / 2, y + 48, C.cyan, { align: 'center', scale: 1.15, weight: 700 });
    y += 66;
    const h = Math.min(86, (ph - safeBot() - 48 - y) / 3 - 8);
    O.cards.forEach((p, i) => {
      const sel = game.menu === i, yy = y + i * (h + 8);
      if (sel) drawGlow(g, PW / 2, yy + h / 2, 120, p.col, 0.25);
      panel(g, 14, yy, PW - 28, h, sel ? { border: p.col, lw: 1.3, r: 6 } : { r: 6 });
      g.save(); g.translate(46, yy + h / 2); g.scale(1.55, 1.55); drawPerkIcon(g, p.id, 0, 0, p.col); g.restore();
      T(g, p.name, 76, yy + h / 2 - 22, '#ffffff', { weight: 700, scale: 1.55, max: 116 });
      rect(g, 76, yy + h / 2 - 6, 112, 0.7, p.col);
      T(g, p.desc[0], 76, yy + h / 2 - 1, '#eadcd0', { scale: 1.12, max: 118 }); T(g, p.desc[1], 76, yy + h / 2 + 10.5, '#eadcd0', { scale: 1.12, max: 118 });
      hitArea(14, yy, PW - 14, yy + h, { i });
    });
    const own = PERKS.filter((p) => game.perks[p.id]);
    if (own.length) T(g, 'ACTIVE: ' + own.map((p) => p.name).join(', '), PW / 2, ph - safeBot() - 34, C.gold, { align: 'center', scale: 0.95, weight: 700, max: PW - 20 });
    portFoot(g, 'TAP A CARD');
  },
  scores(g) {
    portBackdrop(g, 0.8);
    const y0 = portHead(g, 'TOP MASTERS');
    panel(g, 12, y0 + 6, PW - 24, 196, { r: 5 });
    game.scores.forEach((e, i) => {
      const y = y0 + 18 + i * 37, c = ['#ffd27a', '#eef2f6', '#e8a878', C.cyan, C.cyan][i];
      drawMedalIcon(g, 30, y + 9, 1.35, i < 3);
      T(g, e.n, 48, y, c, { scale: 1.9, weight: 700 }); T(g, pad7(e.s), PW - 24, y, c, { scale: 1.9, weight: 700, align: 'right' });
      T(g, e.st >= 6 ? 'FREED THE PAGODA' : 'REACHED FLOOR ' + e.st, 48, y + 18, C.dim, { scale: 0.98 });
    });
    portFoot(g, game.attract ? 'THE PAGODA AWAITS. TAP TO START.' : 'TAP TO RETURN');
  },
  howto(g) {
    portBackdrop(g, 0.86);
    const p = game.page || 0, ph = portH(), y0 = portHead(g, 'HOW TO PLAY', { back: true }), yb = ph - safeBot() - 40;
    panel(g, 10, y0, PW - 20, yb - y0 - 8, { r: 5 });
    const X = 20, MX = PW - 40, k = clamp((yb - y0) / 270, 0.8, 1.3); let y = y0 + 9;
    const cap = (s) => { T(g, s, X, y, C.cyan, { scale: 1.35, weight: 700 }); y += 18; };
    const item = (name, text, col) => { T(g, name, X, y, col || C.gold, { scale: 1.08 * k, weight: 700 }); y = para(g, text, X, y + 10.5 * k, MX, C.ink, { scale: 1.02 * k }) + 5 * k; };
    if (p === 0) {
      cap('CONTROLS');
      item('PUNCH AND KICK', 'LAND TWO HITS, THEN A THIRD FOR A FINISHER THAT LAUNCHES.', '#ff7a68');
      item('JUMP', 'TAP TO HOP, HOLD TO JUMP HIGH. TAP AGAIN IN THE AIR TO FLIP.', '#6ae0b0');
      item('DASH', 'DODGES EVERY HIT. ALSO: TAP THE PAD TWICE.', '#cbb6ff');
      item('CHI', 'WHEN THE METER IS FULL IT FREES THE DRAGON WAVE. BEFORE THAT IT THROWS A SHURIKEN.');
      item('PAD DOWN', 'CROUCH UNDER HIGH ATTACKS. DOWN + KICK SWEEPS.', C.cyan);
    } else if (p === 1) {
      cap('GUARDIANS');
      item('BALANCE', 'THE GOLD LINE UNDER THEIR HEALTH FILLS WITH EVERY HIT, EVEN ON THEIR GUARD. FILL IT TO STAGGER THEM.');
      item('STAGGERED', 'THEY CANNOT MOVE, AND TAKE HALF AS MUCH DAMAGE AGAIN.');
      item('RETURN FIRE', 'STRIKE A THROWN ORB, OR KICK A JAR INTO THEM, FOR A BIG LOSS OF BALANCE.');
      item('SIGNATURE ARTS', 'BELOW HALF HEALTH EACH GUARDIAN GAINS A NEW ATTACK. WATCH THE MARKS ON THE FLOOR.');
      item('THE GLINT', 'A WHITE GLINT MEANS AN ATTACK IS COMING.');
    } else if (p === 2) {
      cap('ARTS AND WEAPONS');
      item('SHADOW STRIKE', 'ATTACK RIGHT AFTER A DASH FOR A SURE CRITICAL.');
      item('JARS', 'PUNCH ONE FOR TREASURE. KICK ONE TO BOWL ENEMIES OVER.');
      item('DEFLECT', 'STRIKE A THROWN DAGGER TO SEND IT BACK.');
      item('WEAPONS', 'NUNCHAKU AND STAFF POWER UP PUNCHES UNTIL THEY BREAK.');
      item('WALLS', 'HOLD TOWARD A WALL TO SLIDE, THEN JUMP TO KICK OFF.');
    } else {
      cap('SURVIVAL');
      item('GRABBED', 'TAP LEFT AND RIGHT QUICKLY TO BREAK FREE.');
      item('DAGGERS', 'CROUCH UNDER A HIGH ONE, JUMP A LOW ONE.');
      item('SHIELD MONKS', 'THEY BLOCK HIGH. SWEEP THEM, OR ROLL A JAR.');
      item('TIMER', 'EACH FLOOR HAS A TIME LIMIT.');
      item('EXTRA LIFE', 'AT 50000 POINTS, THEN EVERY 100000.');
      item('THE GOAL', 'CLIMB FIVE FLOORS AND FREE GRANDMASTER HU.', C.green);
    }
    for (let i = 0; i < HOWTO_PAGES; i++) disc(g, PW / 2 - 40 + i * 10, yb + 14, i === p ? 2.6 : 1.7, i === p ? C.gold : '#6a4a50');
    portButton(g, 122, yb, 80, 28, p < HOWTO_PAGES - 1 ? 'NEXT' : 'DONE', true, { hit: { next: true }, scale: 1.4 });
  },
  medals(g) {
    portBackdrop(g, 0.86);
    const ph = portH(), y0 = portHead(g, 'MEDALS');
    T(g, medalCount() + ' / ' + MEDALS.length, PW - 14, safeTop() + 18, C.gold, { align: 'right', weight: 700, scale: 1.1 });
    const rh = Math.min(28, (ph - safeBot() - 34 - y0) / MEDALS.length), a = Math.min(1.25, rh * 0.052);
    panel(g, 8, y0 - 2, PW - 16, rh * MEDALS.length + 5, { r: 5 });
    MEDALS.forEach((m, i) => {
      const y = y0 + 1 + i * rh, got = !!PROG.ach[m.id];
      drawMedalIcon(g, 20, y + rh * 0.45, a, got);
      T(g, m.name, 34, y + rh * 0.06, got ? C.gold : '#b8a4ac', { scale: a, weight: 700 });
      T(g, m.desc, 34, y + rh * 0.5, got ? '#eadcd0' : '#8a7680', { scale: a * 0.85 });
    });
    portFoot(g, 'TAP TO RETURN');
  },
  options(g) {
    if (game.optFrom === 'pause') rect(g, 0, 0, PW, portH(), 'rgba(10,4,10,0.8)'); else portBackdrop(g, 0.8);
    const y0 = portHead(g, 'OPTIONS') + 12;
    OPTION_ITEMS.forEach((it, i) => {
      const y = y0 + i * 36;
      if (it === 'BACK') { portButton(g, 18, y + 8, 180, 30, 'BACK', game.menu === i, { hit: { i }, scale: 1.6 }); return; }
      const val = it === 'MUSIC' ? settings.music : it === 'EFFECTS' ? settings.sfx : it === 'GLOW FX' ? (settings.fx ? 'ON' : 'OFF') : it === 'SCREEN SHAKE' ? (settings.shake ? 'ON' : 'OFF') : it === '3D VIEW' ? (settings.v3d ? 'ON' : 'OFF') : (settings.touch || 'auto');
      portRow(g, i, y, it, val, 36);
    });
  },
  pause(g) {
    const ph = portH(), y0 = ph * 0.2;
    rect(g, 0, 0, PW, ph, 'rgba(10,4,10,0.74)');
    bigTitle(g, 'PAUSED', PW / 2, y0, 3.8, { max: 180 });
    T(g, 'FLOOR ' + (game.floorIdx + 1) + '  ' + game.F.name, PW / 2, y0 + 42, C.cyan, { align: 'center', weight: 700, scale: 1.2 });
    T(g, 'LEVEL: ' + game.diff.name, PW / 2, y0 + 55, C.dim, { align: 'center', weight: 700 });
    PAUSE_ITEMS.forEach((it, i) => portButton(g, 24, y0 + 76 + i * 38, 168, 32, it, game.menu === i, { hit: { i }, scale: 1.5 }));
  },
  entry(g) {
    const E = game.entry;
    if (E.done) { PORT.scores(g); return; }
    portBackdrop(g, 0.8);
    const y0 = safeTop() + 40;
    bigTitle(g, 'NEW HIGH SCORE!', PW / 2, y0, 3, { max: 190 });
    T(g, pad7(game.score), PW / 2, y0 + 32, C.ink, { align: 'center', scale: 2.2, weight: 700 });
    T(g, 'ENTER YOUR INITIALS', PW / 2, y0 + 64, C.cyan, { align: 'center', scale: 1.2, weight: 700 });
    for (let i = 0; i < 3; i++) {
      const x = 24 + i * 58, y = y0 + 122, sel = E.pos === i, ch = ENTRY_CHARS[E.chars[i]];
      panel(g, x, y, 52, 58, sel ? { border: '#ffd27a', top: 'rgba(120,26,24,0.9)', bot: 'rgba(50,10,12,0.9)', r: 5 } : { r: 5 });
      T(g, ch === ' ' ? '_' : ch, x + 26, y + 6, C.ink, { align: 'center', scale: 5.4, weight: 700 });
      const c = sel ? C.gold : '#a8823a';
      poly(g, [x + 26, y - 26, x + 38, y - 12, x + 14, y - 12], c); poly(g, [x + 26, y + 84, x + 38, y + 70, x + 14, y + 70], c);
      hitArea(x - 3, y - 38, x + 55, y - 1, { up: i }); hitArea(x - 3, y + 59, x + 55, y + 98, { down: i }); hitArea(x, y, x + 52, y + 58, { slot: i });
    }
    portButton(g, 44, y0 + 236, 128, 34, 'OK', true, { hit: { ok: true }, scale: 2 });
    T(g, 'TIME ' + Math.max(0, Math.ceil(E.t)), PW / 2, y0 + 280, C.dim, { align: 'center', scale: 1.1 });
  },
  intro(g) {
    portBackdrop(g, 0.82);
    const F = game.F, ph = portH(), t = game.stateT, y = safeTop() + 18, X = PW / 2;
    T(g, 'FLOOR ' + (game.floorIdx + 1), X, y, '#ff6a5a', { align: 'center', weight: 700, scale: 2 });
    bigTitle(g, F.name, X, y + 22, 3, { max: 196 });
    const s = Math.min(1.45, (ph - safeBot() - y - 190) / 150);
    g.save(); g.translate(X, y + 78); g.scale(s, s); drawPagodaMap(g, 8, 24, game.floorIdx); g.restore();
    const yb = ph - safeBot() - 112;
    para(g, F.brief.join(' '), X, yb, 186, C.cyan, { align: 'center', scale: 1.2, weight: 600 });
    T(g, 'GUARDIAN', X, yb + 40, C.dim, { align: 'center', scale: 1 });
    T(g, BOSS_DEFS[F.boss].name, X, yb + 51, C.gold, { align: 'center', weight: 700, scale: 1.7 });
    if (t > 1 && blink(2)) T(g, 'TAP TO FIGHT', X, yb + 80, C.ink, { align: 'center', weight: 700, scale: 1.5 });
  },
  clear(g) {
    const ph = portH(), y0 = ph * 0.16;
    rect(g, 0, 0, PW, ph, 'rgba(10,4,10,' + Math.min(0.84, game.stateT * 2) + ')');
    bigTitle(g, 'FLOOR ' + (game.floorIdx + 1) + ' CLEAR', PW / 2, y0, 3.2, { max: 190 });
    T(g, game.F.name, PW / 2, y0 + 34, C.cyan, { align: 'center', weight: 700, scale: 1.2 });
    panel(g, 12, y0 + 54, PW - 24, 140, { r: 5 });
    game.tally.forEach((row, i) => {
      if (i > game.tallyIdx) return;
      const y = y0 + 65 + i * 25;
      T(g, row.label, 22, y, '#eadcd0', { weight: 600, scale: 1.2 });
      T(g, row.val, 142, y, C.ink, { align: 'right', weight: 700, scale: 1.2 });
      if (row.pts) T(g, '+' + row.pts, PW - 22, y, C.green, { align: 'right', weight: 700, scale: 1.2 });
    });
    T(g, pad7(game.score), PW / 2, y0 + 206, C.ink, { align: 'center', weight: 700, scale: 2.4 });
    if (game.tallyDone && blink(2)) T(g, 'TAP TO GO ON', PW / 2, y0 + 242, C.gold, { align: 'center', weight: 700, scale: 1.5 });
  },
  continue(g) {
    const ph = portH(), y = ph * 0.25, n = Math.max(0, Math.ceil(game.contT) - 1);
    rect(g, 0, 0, PW, ph, 'rgba(10,4,10,0.78)');
    bigTitle(g, 'CONTINUE?', PW / 2, y, 4, { max: 188 });
    bigTitle(g, String(n), PW / 2, y + 46, 9, { fill: n <= 3 ? '#ff6a5a' : undefined });
    portButton(g, 28, y + 142, 160, 38, 'FIGHT ON', true, { hit: { cont: true }, scale: 1.8 });
    T(g, 'YOUR SCORE STAYS. CONTINUES: ' + game.continues, PW / 2, y + 192, '#eadcd0', { align: 'center', scale: 1.05 });
    hitArea(0, 0, PW, ph, { cont: true });
  },
  gameover(g) {
    const ph = portH(), y = ph * 0.32;
    rect(g, 0, 0, PW, ph, 'rgba(10,4,10,' + Math.min(0.82, game.stateT) + ')');
    bigTitle(g, 'GAME', PW / 2, y, 5.4, { fill: '#ff8a7a' }); bigTitle(g, 'OVER', PW / 2, y + 46, 5.4, { fill: '#e8503e' });
    T(g, pad7(game.score), PW / 2, y + 104, C.ink, { align: 'center', weight: 700, scale: 2.2 });
  },
  ending(g) {
    const ph = portH(), s = Math.min(1.5, ph / H), y1 = ph - H * s;
    g.fillStyle = lgrad(g, 0, 0, 0, ph, [[0, '#0e0e2c'], [Math.min(0.9, Math.max(0.05, y1 / ph)), '#2a2a6a'], [1, '#2a2a6a']]); g.fillRect(0, 0, PW, ph);
    g.save(); g.beginPath(); g.rect(0, y1, PW, H * s); g.clip(); g.translate(PW / 2 - 175 * s, y1); g.scale(s, s); drawEndingArt(g); g.restore();
    const top = safeTop() + 14, bot = Math.max(top + 120, y1 + H * s * 0.4), yy = bot + 10 - game.endScroll * 1.5;
    const vis = (y) => y > top && y < bot;
    ENDING_LINES.forEach(([str, c], i) => {
      const y = yy + i * 18; if (!vis(y) || !str) return;
      if (i === 0 || str === 'DRAGON PAGODA') bigTitle(g, str, PW / 2, y - 2, 2, { max: 190 }); else T(g, str, PW / 2, y, c, { align: 'center', weight: 700, scale: 1.4, raw: true, max: 200 });
    });
    const yS = Math.max(top + 60, yy + ENDING_LINES.length * 18 + 20);
    if (vis(yS)) T(g, 'FINAL SCORE  ' + pad7(game.score), PW / 2, yS, C.gold, { align: 'center', weight: 700, scale: 1.7, max: 200 });
    if (yS <= top + 60 && blink(2)) T(g, 'TAP TO CONTINUE', PW / 2, yS + 30, C.ink, { align: 'center', weight: 700, scale: 1.4 });
  }
};

/* ---- score bar over the top of the picture ------------------------------------------ */
function drawHudPort(g) {
  uiLayer(g, PK, 0, HUD_H * view.zoom - HUD_P * PK, () => {
    const h = game.hero, hp = h ? Math.max(0, h.hp) : 0, f = hp / MAX_HP, chi = h ? h.chi : 0, full = chi >= MAX_CHI;
    g.fillStyle = lgrad(g, 0, 0, 0, HUD_P, [[0, '#2a1018'], [1, '#12060c']]); g.fillRect(0, 0, PW, HUD_P);
    g.fillStyle = lgrad(g, 0, 0, PW, 0, [[0, '#6a4410'], [0.5, '#ffe08a'], [1, '#6a4410']]); g.fillRect(0, HUD_P - 1, PW, 1);
    disc(g, 17, 16, 12.6, game.invincible ? '#9a7aff' : '#c9902a'); disc(g, 17, 16, 11.6, '#4a1216');
    g.save(); g.beginPath(); g.arc(17, 16, 11.6, 0, TAU); g.clip(); drawPortrait(g, game.fighter, 17, 17, 18, 1); g.restore();
    rrect(g, 21, 21, 13, 9.4, 2, '#12060c'); T(g, 'x' + game.lives, 27.5, 21.6, C.ink, { align: 'center', scale: 0.95, weight: 700, raw: true });
    game.hpGhost = game.hpGhost === undefined ? hp : Math.max(hp, approach(game.hpGhost, hp, 10 / 60));
    rrect(g, 36, 4, 86, 11, 3, '#08040a');
    if (game.hpGhost > hp) rrect(g, 37, 5, 84 * (game.hpGhost / MAX_HP), 9, 2.4, 'rgba(255,255,255,0.55)');
    if (hp > 0) { const c = hpColor(f); roundRectPath(g, 37, 5, Math.max(4, 84 * f), 9, 2.4); g.fillStyle = lgrad(g, 0, 5, 0, 14, [[0, c[0]], [1, c[1]]]); g.fill(); }
    if (f <= 0.25 && blink(5)) { roundRectPath(g, 36, 4, 86, 11, 3); g.strokeStyle = '#ff6a5a'; g.lineWidth = 1; g.stroke(); }
    T(g, 'CHI', 37, 18.6, full ? C.jade : C.gold, { scale: 0.98, weight: 700 });
    rrect(g, 51, 19.4, 71, 7, 2.4, '#08040a');
    if (chi > 0) rrect(g, 51.8, 20.2, Math.max(2, 69.4 * (chi / MAX_CHI)), 5.4, 2, full ? (blink(5) ? '#eafff6' : '#5ef0c0') : '#e8b23a');
    const tl = Math.ceil(game.timeLeft || 0), hurry = tl < 20;
    rrect(g, 126, 4, 25, 23, 3, hurry && blink(4) ? '#e8392a' : '#8a1a18');
    T(g, 'TIME', 138.5, 5.4, '#ffd8c0', { align: 'center', scale: 0.7, shadow: null, weight: 700 }); T(g, String(tl), 138.5, 12.4, '#ffffff', { align: 'center', scale: 1.5, weight: 700 });
    T(g, pad7(game.score), PW - 5, 3, '#ffffff', { align: 'right', scale: 1.65, weight: 700 });
    T(g, 'HI ' + pad7(game.hi), PW - 5, 18.4, C.gold, { align: 'right', scale: 0.95, weight: 700 });
    const b = game.boss;
    if (b && game.bossSeq && !(b.dead && b.deathT > 1.6)) {
      T(g, b.name, 6, 33.2, C.gold, { scale: 1, weight: 700, max: 58 });
      const p = clamp(b.hp / b.max, 0, 1);
      rrect(g, 68, 33, 142, 6, 2.4, '#08040a'); if (p > 0) rrect(g, 68.8, 33.8, Math.max(2, 140.4 * p), 4.4, 2, p < 0.3 ? '#ff5a3a' : '#e8503e');
      rect(g, 139, 33, 0.7, 6, 'rgba(255,220,160,0.7)');
      balanceBar(g, b, 68, 40.4, 142, 2.2);
      return;
    }
    const chain = game.chainN >= 2 && game.time - game.chainT < 1.5;
    T(g, chain ? 'CHAIN X' + game.chainN : (game.floorIdx + 1) + '  ' + game.F.name, 6, 33, chain ? C.gold : C.cyan, { scale: 1.05, weight: 700, max: 112 });
    const s = game.style || 0, r = styleRank(), col = RANK_COL[r], k = 1 + (game.rankPop || 0);
    T(g, 'STYLE', 126, 33.4, C.dim, { scale: 0.92, weight: 700 });
    rrect(g, 147, 35.4, 34, 4.4, 2.2, 'rgba(255,255,255,0.14)'); const sf = r >= 4 ? 1 : clamp((s - r * 20) / 20, 0, 1); if (sf > 0.06) rrect(g, 147, 35.4, 34 * sf, 4.4, 2.2, col);
    g.save(); g.translate(190, 37.4); g.scale(k, k); T(g, RANKS[r], 0, -6.6, col, { align: 'center', scale: 1.5, weight: 700 }); g.restore();
    T(g, 'x' + RANK_MULT[r], 211, 33.4, col, { align: 'right', scale: 0.98, weight: 700, raw: true });
  });
  // weapon and shuriken readout, bottom left of the picture
  uiLayer(g, PK, 0, H * view.zoom - H * PK, () => drawArmsHud(g));
  if (game.state === 'play') drawOffscreenMarks(g);
}

/** Arrows at the picture's edge for fighters just outside the upright view. */
function drawOffscreenMarks(g) {
  const L = seenL(), R = seenR(), z = view.zoom;
  const mark = (wx, wy, col) => {
    const left = wx < L; if (!left && wx <= R) return;
    const far = left ? L - wx : wx - R; if (far > 120) return;
    const y = (wy - view.py) * z, x = left ? 5 : W - 5, d = left ? 1 : -1;
    g.globalAlpha = 0.95 - far / 200;
    poly(g, [x - d * 1.5, y, x + d * 13, y - 10, x + d * 13, y + 10], INK); poly(g, [x + d, y, x + d * 11.5, y - 7.4, x + d * 11.5, y + 7.4], col);
    g.globalAlpha = 1;
  };
  for (const e of game.foes) if (foeAlive(e)) mark(e.x, e.y - 22, '#ff5a4a');
  for (const s of game.shots) if (s.foe && !s.gone) mark(s.x, s.y - 4, '#ffd27a');
}
