/* ==========================================================================
   Upright phones: a full-height menu system and a large score bar. These
   screens are laid out 216 units wide, so type is nearly twice the size it
   would be if the wide screens were simply shrunk to fit.
   ========================================================================== */

const PW = 216, PK = W / PW;
const MENU_STATES = new Set(['boot', 'title', 'setup', 'perk', 'scores', 'howto', 'medals', 'options', 'pause', 'entry']);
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
/** The whole upright screen, 216 units wide. */
function uiFull(g, fn) { uiLayer(g, PK, 0, -view.dy - view.top, fn); }
/** Wide-screen overlays (READY, CONTINUE) enlarged around the middle of the upright picture. */
function uiCrop(g, fn) { if (view.port) uiLayer(g, PK, (W / 2) * (1 - PK), (H / 2) * (1 - PK), fn); else fn(); }

function portBackdrop(g, dim) {
  const ph = portH(), s = ph / H;
  g.save(); g.beginPath(); g.rect(0, 0, PW, ph); g.clip();
  g.scale(s, s);
  const st = game.st, L = stageArt(st), cam = (game.t * 9) % (st.len - W - 240) + 100;
  drawBackdrop(g, L, st, cam, 1); drawLevel(g, L, st, cam); drawLights(g, L, cam); drawGrade(g, st);
  g.restore();
  g.fillStyle = lgrad(g, 0, 0, 0, ph, [[0, 'rgba(6,8,18,' + dim * 0.8 + ')'], [0.45, 'rgba(6,8,18,' + dim * 0.72 + ')'], [1, 'rgba(6,8,18,' + Math.min(0.97, dim * 1.15) + ')']]);
  g.fillRect(0, 0, PW, ph);
}
function wrapText(s, scale, max, o) {
  const out = []; let cur = '';
  for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && textWidth(t, scale, o) > max) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}
/** Wrapped paragraph; returns the y below it. */
function para(g, s, x, y, max, col, o) {
  o = Object.assign({ scale: 1 }, o || {});
  for (const l of wrapText(s, o.scale, max, o)) { T(g, l, x, y, col, o); y += 10.4 * o.scale; }
  return y;
}
function portButton(g, x, y, w, h, label, sel, o) {
  o = o || {};
  g.fillStyle = sel ? lgrad(g, 0, y, 0, y + h, [[0, '#f4604a'], [0.5, '#c42a20'], [1, '#841512']]) : lgrad(g, 0, y, 0, y + h, [[0, 'rgba(38,48,74,0.92)'], [1, 'rgba(16,21,36,0.94)']]);
  roundRectPath(g, x, y, w, h, 4); g.fill();
  g.strokeStyle = sel ? '#ffd27a' : 'rgba(143,164,200,0.5)'; g.lineWidth = sel ? 0.9 : 0.5; g.stroke();
  rrect(g, x + 2, y + 1, w - 4, 0.7, 0.3, sel ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.14)');
  const s = o.scale || 1.3;
  T(g, label, x + w / 2, y + h / 2 - 4.1 * s, sel ? '#ffffff' : '#d5deeb', { align: 'center', scale: s, weight: 700, display: o.display });
  if (o.hit) hitArea(x, y, x + w, y + h, o.hit);
}
function portHead(g, s, back) {
  const y = safeTop() + 12;
  bigTitle(g, s, PW / 2, y, 2.5, { max: 150 });
  if (back) { T(g, '<', 14, y + 3, C.steel, { scale: 2, weight: 700, raw: true }); hitArea(0, y - 12, 38, y + 32, back); }
  return y + 32;
}
function portFoot(g, s) { T(g, s, PW / 2, portH() - safeBot() - 18, blink(1.4) ? C.ink : C.dim, { align: 'center', scale: 1.1, weight: 700 }); }

function portLogo(g, y) {
  bigTitle(g, 'DAGGER', PW / 2, y, 6, { stroke: '#7a1014', max: 178 });
  bigTitle(g, 'RAID', PW / 2, y + 44, 6, { stroke: '#7a1014', max: 178 });
  const x0 = 26, x1 = 190, yb = y + 94;
  poly(g, [x0, yb, x1 - 8, yb, x1, yb + 1.9, x1 - 8, yb + 3.5, x0, yb + 3.5], '#c9d6e6'); rect(g, x0, yb, x1 - x0 - 8, 1.1, '#ffffff');
  rrect(g, x0 - 12, yb - 0.6, 10, 4.7, 1.4, '#3a2416'); rrect(g, x0 - 2.4, yb - 2.4, 3, 8.4, 1, '#c9a463');
}
function portHero(g, x, y, s, anim) {
  drawGlow(g, x, y - 16 * s, 24 * s, '#ffb070', 0.5);
  g.save(); g.translate(x, y); g.scale(s, s);
  ellipse(g, 0, 0.4, 11, 2, 0, 'rgba(0,0,0,0.5)');
  const keep = CHARS.hero.pal, of = HERO_OUTFITS[settings.outfit];
  if (of && MENU_STATES.has(game.state)) CHARS.hero.pal = of.pal;
  drawSprite(g, 'hero', anim || 'idle', anim === 'guard' ? 0 : game.t * 1.7, 1, 0, 0);
  CHARS.hero.pal = keep;
  g.restore();
}

const PORT = {
  boot(g) {
    portBackdrop(g, 0.62);
    const ph = portH(), y = safeTop() + 30;
    portLogo(g, y);
    portHero(g, PW / 2, ph * 0.76, Math.min(5.4, (ph * 0.76 - y - 104) / 35), 'guard');
    if (blink(1.6)) T(g, 'TAP TO START', PW / 2, ph * 0.76 + 20, C.gold, { align: 'center', scale: 2.2, weight: 700 });
    T(g, 'SOUND ON FOR THE FULL EXPERIENCE', PW / 2, ph - safeBot() - 22, C.steel, { align: 'center', scale: 0.95 });
  },
  title(g) {
    portBackdrop(g, 0.66);
    const ph = portH(), y = safeTop() + 20, bh = 25, gap = 5, n = TITLE_ITEMS.length;
    const y0 = ph - safeBot() - 22 - (bh + gap) * (n - 2);
    const room = y0 - y - 104;
    if (room > 60) portHero(g, PW / 2, y0 - 6, Math.min(5.2, room / 36), 'idle');
    portLogo(g, y);
    // the first and last rows take the full width, the four in between pair up
    portButton(g, 18, y0, 180, bh + 5, TITLE_ITEMS[0], game.menu === 0, { hit: { i: 0 }, scale: 1.7 });
    for (let i = 1; i < 5; i++) {
      const c = (i - 1) % 2, r = Math.floor((i - 1) / 2);
      portButton(g, 18 + c * 92, y0 + bh + 10 + r * (bh + gap), 88, bh, TITLE_ITEMS[i], game.menu === i, { hit: { i }, scale: 1.2 });
    }
    portButton(g, 18, y0 + bh + 10 + 2 * (bh + gap), 180, bh - 3, TITLE_ITEMS[5], game.menu === 5, { hit: { i: 5 }, scale: 1.1 });
    const yf = ph - safeBot() - 12;
    T(g, 'MEDALS ' + medalCount() + ' / ' + MEDALS.length, 18, yf, C.gold, { weight: 700, scale: 0.95 });
    T(g, 'TOP ' + pad7(game.scores[0].s), PW - 18, yf, C.gold, { align: 'right', weight: 700, scale: 0.95 });
  },
  setup(g) {
    portBackdrop(g, 0.84);
    const ph = portH(), y0 = portHead(g, 'MISSION SETUP', { back: true });
    const of = HERO_OUTFITS[settings.outfit] || HERO_OUTFITS.commando, open = outfitOpen(settings.outfit);
    const rowH = 30, yb = ph - safeBot() - 46, yr = yb - 24 - rowH * 4, room = yr - y0 - 8;
    panel(g, 14, y0, PW - 28, room, { r: 5 });
    const keep = CHARS.hero.pal; CHARS.hero.pal = of.pal;
    const s = Math.min(4.6, (room - 26) / 34);
    if (open) portHero(g, PW / 2, y0 + room - 18, s);
    else { g.save(); g.translate(PW / 2, y0 + room - 18); g.scale(s, s); renderFighter(g, 'hero', poseAt('hero', 'idle', 0), 0, 0, 1, 'idle', 0, '#0a0e18'); g.restore(); }
    CHARS.hero.pal = keep;
    T(g, open ? of.name + '  /  ' + of.note : 'LOCKED: ' + of.note, PW / 2, y0 + room - 12, open ? C.gold : C.red, { align: 'center', weight: 700, scale: 0.95 });
    const D = DIFFS[settings.level] || DIFFS.soldier, nStage = Math.min(PROG.reached, STAGES.length - 1) + 1, si = clamp(settings.stage | 0, 0, nStage - 1);
    const vals = [D.name, (si + 1) + ' ' + STAGES[si].name, of.name, settings.invincible ? 'ON' : 'OFF'];
    for (let i = 0; i < 4; i++) portRow(g, i, yr + i * rowH, SETUP_ITEMS[i], vals[i], rowH);
    const tip = game.menu === 1 ? (nStage > 1 ? 'START FROM ANY STAGE YOU HAVE REACHED.' : 'REACH A STAGE TO START FROM IT NEXT TIME.') : game.menu === 3 ? (settings.invincible ? 'NOTHING HURTS YOU. SCORES AND MEDALS ARE OFF.' : 'TURN ON TO PLAY WITHOUT TAKING DAMAGE.') : D.blurb;
    T(g, tip, PW / 2, yb - 17, C.cyan, { align: 'center', scale: 0.95, max: PW - 24 });
    portButton(g, 18, yb, 180, 32, 'DEPLOY', game.menu === 4, { hit: { i: 4 }, scale: 2, display: true });
  },
  perk(g) {
    portBackdrop(g, 0.86);
    const O = game.perkOffer; if (!O) return;
    const ph = portH(); let y = safeTop() + 14;
    bigTitle(g, 'CHOOSE AN', PW / 2, y, 2.6); bigTitle(g, 'UPGRADE', PW / 2, y + 22, 2.6);
    T(g, 'STAGE ' + (O.stage + 1) + '  ' + STAGES[O.stage].name, PW / 2, y + 48, C.cyan, { align: 'center', scale: 1.1, weight: 700 });
    y += 66;
    const h = Math.min(86, (ph - safeBot() - 48 - y) / 3 - 8);
    O.cards.forEach((p, i) => {
      const sel = game.menu === i, yy = y + i * (h + 8);
      if (sel) drawGlow(g, PW / 2, yy + h / 2, 120, p.col, 0.25);
      panel(g, 14, yy, PW - 28, h, sel ? { border: p.col, lw: 1.3, top: 'rgba(34,40,62,0.96)', bot: 'rgba(12,14,26,0.96)', r: 6 } : { r: 6 });
      g.save(); g.translate(46, yy + h / 2); g.scale(1.55, 1.55); drawPerkIcon(g, p.id, 0, 0, p.col); g.restore();
      T(g, p.name, 76, yy + h / 2 - 22, '#ffffff', { weight: 700, scale: 1.55 });
      rect(g, 76, yy + h / 2 - 6, 112, 0.7, p.col);
      T(g, p.desc[0], 76, yy + h / 2 - 1, C.steel, { scale: 1.1 }); T(g, p.desc[1], 76, yy + h / 2 + 10.5, C.steel, { scale: 1.1 });
      hitArea(14, yy, PW - 14, yy + h, { i });
    });
    const own = PERKS.filter((p) => game.perks[p.id]);
    if (own.length) T(g, 'ACTIVE: ' + own.map((p) => p.name).join(', '), PW / 2, ph - safeBot() - 34, C.gold, { align: 'center', scale: 0.95, weight: 700, max: PW - 20 });
    portFoot(g, 'TAP A CARD');
  },
  scores(g) {
    portBackdrop(g, 0.84);
    const y0 = portHead(g, 'TOP COMMANDOS');
    panel(g, 12, y0 + 6, PW - 24, 196, { r: 5 });
    game.scores.forEach((e, i) => {
      const y = y0 + 18 + i * 37, c = ['#ffd27a', '#e8edf2', '#e0a070', C.cyan, C.cyan][i];
      drawMedalIcon(g, 30, y + 9, 1.35, i < 3);
      T(g, e.n, 48, y, c, { scale: 1.9, weight: 700 }); T(g, pad7(e.s), PW - 24, y, c, { scale: 1.9, weight: 700, align: 'right' });
      T(g, e.st === 4 ? 'FINISHED THE MISSION' : 'REACHED STAGE ' + e.st, 48, y + 18, C.dim, { scale: 0.95 });
    });
    portFoot(g, game.attract ? 'INSERT COURAGE. TAP TO START.' : 'TAP TO RETURN');
  },
  howto(g) {
    portBackdrop(g, 0.88);
    const p = game.page || 0, ph = portH(), y0 = portHead(g, 'HOW TO PLAY', { back: true });
    const yb = ph - safeBot() - 40;
    panel(g, 10, y0, PW - 20, yb - y0 - 8, { r: 5 });
    const X = 20, MX = PW - 40; let y = y0 + 9;
    const cap = (s) => { T(g, s, X, y, C.cyan, { scale: 1.35, weight: 700 }); y += 18; };
    const tight = clamp((yb - y0) / 330, 0.78, 1);
    const item = (name, text, col) => { T(g, name, X, y, col || C.gold, { scale: 1.08 * tight, weight: 700 }); y = para(g, text, X, y + 10.5 * tight, MX, C.ink, { scale: 1.02 * tight }) + 5 * tight; };
    if (p === 0) {
      cap('CONTROLS');
      item('KNIFE', 'TAP THREE TIMES FOR STAB, SLASH AND THRUST.', '#ff7a68');
      item('JUMP', 'TAP TO HOP, HOLD TO LEAP. TAP AGAIN IN THE AIR FOR A DOUBLE JUMP.', '#ffd05a');
      item('GUARD', 'HOLD TO BLOCK ATTACKS FROM THE FRONT.', '#7fe6a0');
      item('DASH', 'ROLL STRAIGHT THROUGH BULLETS AND BLADES.', '#b8a4ff');
      item('SPECIAL', 'FIRES THE WEAPON YOU PICKED UP.', '#6ad8f0');
      item('PAD', 'UP CLIMBS LADDERS. DOWN CROUCHES. DOWN + JUMP DROPS THROUGH A WALKWAY.', C.steel);
    } else if (p === 1) {
      cap('GUARD AND COUNTER');
      item('PERFECT GUARD', 'RAISE YOUR GUARD JUST AS THE HIT LANDS. SHOTS FLY BACK AND BLADES STAGGER THE ENEMY.');
      item('COUNTER', 'STRIKE AFTER A PERFECT GUARD OR A DODGE FOR A SURE CRITICAL.');
      item('GUARD PLATES', 'EACH BLOCK COSTS ONE OF THREE. RUN OUT AND YOU ARE LEFT OPEN. FLAMES BURN STRAIGHT THROUGH.');
      item('PARRY', 'CUT A BULLET OR SHURIKEN OUT OF THE AIR.');
      item('BACKSTAB', 'HIT FROM BEHIND FOR A SURE CRITICAL.');
    } else if (p === 2) {
      cap('NINJA ARTS');
      item('DIVE STAB', 'DOWN + KNIFE IN THE AIR. YOU BOUNCE OFF THE TARGET.');
      item('AIR DASH', 'DASH IN MID AIR TO CROSS A GAP.');
      item('WALL KICK', 'JUMP WHILE PRESSED AGAINST THE EDGE OF THE FIELD.');
      item('WATCH THE GLINT', 'WHITE WARNS OF A BLADE, RED OF A SHOT. A RED LASER MEANS A SNIPER.');
      item('ENEMY NINJAS', 'THEY VANISH IN SMOKE AND STRIKE FROM BEHIND.');
    } else {
      cap('WEAPONS AND SURVIVAL');
      const rows = [['tri', 'TRI-KNIFE', 'A FAN OF THREE BLADES'], ['star', 'SHURIKEN', 'FAST, PIERCES'], ['gren', 'GRENADE', 'ARCING BLAST'], ['rocket', 'ROCKET', 'BEST AGAINST BOSSES'], ['flame', 'FLAMETHROWER', 'HOLD SPECIAL TO SPRAY'], ['katana', 'KATANA', 'LONG REACH, RETURNS SHOTS']];
      for (const r of rows) { g.save(); g.translate(X + 8, y + 9); PICK_DRAW[r[0]](g); g.restore(); T(g, r[1], X + 24, y, C.ink, { weight: 700, scale: 1.1 * tight }); T(g, r[2], X + 24, y + 10 * tight, C.dim, { scale: tight }); y += 25 * tight; }
      y += 3;
      item('CAPTIVES', 'CUT THE CAGE OPEN. FREED SOLDIERS JOIN YOUR TEAM.');
      item('EXTRA LIFE', 'AT 30000 POINTS, THEN EVERY 70000.');
    }
    for (let i = 0; i < HOWTO_PAGES; i++) disc(g, PW / 2 - 40 + i * 10, yb + 14, i === p ? 2.6 : 1.7, i === p ? C.gold : '#4a5a7a');
    portButton(g, 122, yb, 80, 28, p < HOWTO_PAGES - 1 ? 'NEXT' : 'DONE', true, { hit: { next: true }, scale: 1.4 });
  },
  medals(g) {
    portBackdrop(g, 0.88);
    const ph = portH(), y0 = portHead(g, 'MEDALS');
    T(g, medalCount() + ' / ' + MEDALS.length, PW - 14, safeTop() + 18, C.gold, { align: 'right', weight: 700, scale: 1.1 });
    const yb = ph - safeBot() - 28, rh = Math.min(20, (yb - y0 - 6) / MEDALS.length);
    panel(g, 8, y0 - 2, PW - 16, rh * MEDALS.length + 5, { r: 5 });
    MEDALS.forEach((m, i) => {
      const y = y0 + 1 + i * rh, got = !!PROG.ach[m.id];
      drawMedalIcon(g, 19, y + rh * 0.45, rh * 0.05, got);
      T(g, m.name, 31, y + rh * 0.02, got ? C.gold : '#a3afc4', { scale: rh * 0.056, weight: 700 });
      T(g, m.desc, 31, y + rh * 0.48, got ? C.steel : '#75829a', { scale: rh * 0.046 });
    });
    portFoot(g, 'TAP TO RETURN');
  },
  options(g) {
    if (game.optFrom === 'pause') rect(g, 0, 0, PW, portH(), 'rgba(4,6,14,0.78)'); else portBackdrop(g, 0.84);
    const y0 = portHead(g, 'OPTIONS') + 14;
    OPTION_ITEMS.forEach((it, i) => {
      const y = y0 + i * 36;
      if (it === 'BACK') { portButton(g, 18, y + 8, 180, 30, 'BACK', game.menu === i, { hit: { i }, scale: 1.6 }); return; }
      const val = it === 'MUSIC' ? settings.music : it === 'EFFECTS' ? settings.sfx : it === 'GLOW FX' ? (settings.fx ? 'ON' : 'OFF') : it === 'SCREEN SHAKE' ? (settings.shake ? 'ON' : 'OFF') : (settings.touch || 'auto');
      portRow(g, i, y, it, val, 36);
    });
  },
  pause(g) {
    const ph = portH();
    rect(g, 0, 0, PW, ph, 'rgba(4,6,14,0.72)');
    const y0 = ph * 0.2;
    bigTitle(g, 'PAUSED', PW / 2, y0, 4, { max: 180 });
    T(g, 'STAGE ' + (game.stageIdx + 1) + '  ' + game.st.name, PW / 2, y0 + 42, C.cyan, { align: 'center', weight: 700, scale: 1.15 });
    T(g, 'LEVEL: ' + game.diff.name, PW / 2, y0 + 54, C.dim, { align: 'center', weight: 700 });
    PAUSE_ITEMS.forEach((it, i) => portButton(g, 24, y0 + 76 + i * 38, 168, 32, it, game.menu === i, { hit: { i }, scale: 1.5 }));
    para(g, 'RESTART RETURNS YOUR SCORE TO WHERE THE STAGE BEGAN.', PW / 2, y0 + 234, 170, C.dim, { align: 'center', scale: 0.95 });
  },
  entry(g) {
    const E = game.entry;
    if (E.done) { PORT.scores(g); return; }
    portBackdrop(g, 0.84);
    const y0 = safeTop() + 40;
    bigTitle(g, 'NEW HIGH SCORE!', PW / 2, y0, 3, { max: 190, fill: blink(4) ? '#ffd27a' : '#ffffff' });
    T(g, pad7(game.score), PW / 2, y0 + 32, C.ink, { align: 'center', scale: 2.2, weight: 700 });
    T(g, 'ENTER YOUR INITIALS', PW / 2, y0 + 64, C.cyan, { align: 'center', scale: 1.2, weight: 700 });
    for (let i = 0; i < 3; i++) {
      const x = 24 + i * 58, y = y0 + 122, sel = E.pos === i, ch = ENTRY_CHARS[E.chars[i]];
      panel(g, x, y, 52, 58, sel ? { border: '#ffd27a', top: 'rgba(120,26,24,0.9)', bot: 'rgba(50,10,12,0.9)', r: 5 } : { r: 5 });
      T(g, ch === ' ' ? '_' : ch, x + 26, y + 6, C.ink, { align: 'center', scale: 5.4, weight: 700 });
      tri(g, x + 26, y - 24, 20, 13, sel ? C.gold : '#6a7a9a');
      g.save(); g.translate(x + 26, y + 80); g.scale(1, -1); tri(g, 0, -3, 20, 13, sel ? C.gold : '#6a7a9a'); g.restore();
      hitArea(x - 3, y - 38, x + 55, y - 1, { up: i }); hitArea(x - 3, y + 59, x + 55, y + 98, { down: i }); hitArea(x, y, x + 52, y + 58, { slot: i });
    }
    portButton(g, 44, y0 + 236, 128, 34, 'OK', true, { hit: { ok: true }, scale: 2 });
    T(g, 'TIME ' + Math.max(0, Math.ceil(E.t)), PW / 2, y0 + 280, C.dim, { align: 'center', scale: 1.1 });
  }
};

/** A setting: name on the left, value between two large arrows. */
function portRow(g, i, y, name, val, step) {
  const sel = game.menu === i, h = step - 4;
  panel(g, 14, y, PW - 28, h, sel ? { r: 4, border: '#ffd27a', top: 'rgba(120,30,26,0.9)', bot: 'rgba(66,14,14,0.92)' } : { r: 4 });
  T(g, name, 22, y + h / 2 - 4.8, sel ? '#ffffff' : C.steel, { scale: 1.15, weight: 700 });
  const cy = y + h / 2;
  poly(g, [94, cy, 100, cy - 5, 100, cy + 5], sel ? C.gold : '#8fa4c8'); poly(g, [PW - 20, cy, PW - 26, cy - 5, PW - 26, cy + 5], sel ? C.gold : '#8fa4c8');
  if (typeof val === 'number') { const v = Math.round(val * 10); for (let k = 0; k < 10; k++) rrect(g, 107 + k * 7.8, cy - 5, 5.8, 10, 1, k < v ? C.gold : '#2a3048'); }
  else T(g, val, 145, cy - 4.8, sel ? C.gold : C.ink, { align: 'center', scale: 1.15, weight: 700, max: 82 });
  hitArea(80, y, 114, y + h, { i, dir: -1 }); hitArea(114, y, PW - 14, y + h, { i, dir: 1 }); hitArea(14, y, 80, y + h, { i, dir: 1 });
}

/* ---- score bar above the picture ---------------------------------------------------- */
const HUD_P = 45;   // height in 216-wide units
function drawHudPort(g) {
  uiLayer(g, PK, 0, -HUD_P * PK, () => {
    const h = game.hero;
    g.fillStyle = lgrad(g, 0, 0, 0, HUD_P, [[0, '#1a2236'], [1, '#0a0e1a']]); g.fillRect(0, 0, PW, HUD_P);
    rect(g, 0, 0, PW, 0.6, 'rgba(143,164,200,0.45)'); rect(g, 0, HUD_P - 1, PW, 1, C.red);
    disc(g, 17, 16, 12.4, '#0c1020'); ring(g, 17, 16, 12.8, 1, game.invincible ? '#7fe6ff' : '#8fa4c8');
    g.save(); g.beginPath(); g.arc(17, 16, 11.8, 0, TAU); g.clip(); drawPortrait(g, 'hero', 16, 17.4, 16.5, 1); g.restore();
    rrect(g, 21, 21, 13, 9.4, 2, '#0a0e1a'); T(g, 'x' + game.lives, 27.5, 21.6, C.ink, { align: 'center', scale: 0.95, weight: 700, raw: true });
    T(g, pad7(game.score), 37, 2.6, C.ink, { weight: 700, scale: 1.55 });
    T(g, 'HI', 88, 2.2, C.red, { weight: 700, scale: 0.8 }); T(g, pad7(game.hi), 88, 8.8, C.gold, { weight: 700, scale: 0.88 });
    if (h) for (let i = 0; i < heroMaxHp(); i++) drawHeartV(g, 42 + i * 11.4, 23.4, 1.08, i < h.hp);
    if (h) {
      const kat = h.blade === 'katana';
      panel(g, 126, 3, 34, 24, { r: 3 }); panel(g, 163, 3, 48, 24, { r: 3 });
      g.save(); g.translate(143, kat ? 11 : 15); g.scale(1.5, 1.5); drawBladeIcon(g, 0, 0, kat); g.restore();
      if (kat) T(g, String(h.bladeN), 156, 17.6, h.bladeN <= 5 && blink(4) ? C.red : C.cyan, { align: 'right', scale: 0.9, weight: 700 });
      if (h.wpn) {
        g.save(); g.translate(177, 15.4); g.scale(1.2, 1.2); PICK_DRAW[h.wpn](g); g.restore();
        T(g, String(Math.ceil(h.ammo)), 207, 8.6, h.ammo <= (h.wpn === 'flame' ? 12 : 1) && blink(4) ? C.red : C.ink, { align: 'right', scale: 1.5, weight: 700 });
      } else T(g, 'NO SPECIAL', 187, 11, '#7a88a4', { align: 'center', scale: 0.86 });
    }
    const chain = game.chainN >= 2 && game.time - game.chainT < 1.6;
    T(g, chain ? 'CHAIN X' + game.chainN : (game.stageIdx + 1) + '  ' + game.st.name, 6, 33, chain ? C.gold : C.cyan, { scale: 0.98, weight: 700 });
    const s = game.style || 0, r = styleRank(), col = RANK_COL[r], f = r >= 4 ? 1 : clamp((s - r * 20) / 20, 0, 1), k = 1 + (game.rankPop || 0);
    T(g, 'STYLE', 126, 33.4, C.dim, { scale: 0.88, weight: 700 });
    rrect(g, 147, 35.4, 34, 4.4, 2.2, 'rgba(255,255,255,0.14)'); if (f > 0.06) rrect(g, 147, 35.4, 34 * f, 4.4, 2.2, col);
    g.save(); g.translate(190, 37.4); g.scale(k, k); bigTitle(g, RANKS[r], 0, -5.4, 1.35, { fill: col, stroke: '#0a0c14' }); g.restore();
    T(g, 'x' + RANK_MULT[r], 211, 33.4, col, { align: 'right', scale: 0.95, weight: 700, raw: true });
  });
}
