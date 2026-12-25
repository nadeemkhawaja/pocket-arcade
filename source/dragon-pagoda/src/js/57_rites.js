/* ==========================================================================
   Rites: Bao the bear stylist, standing jars to smash or bowl, a balance
   meter that staggers guardians, and one signature art for each guardian
   ========================================================================== */

/* ---- the third fighter ------------------------------------------------------- */
HERO_STATS.bao = { name: 'BAO', speed: 76, jumpV: 304, punch: 2, kick: 1, chiGain: 0.9, airJumps: 1, quick: 1.12, armor: 0.72, blurb: ['BEAR STYLE', 'HEAVY FISTS, THICK SKIN'] };
PAL.bao = {
  skin: '#dba67c', skin2: '#b07a56', hair: '#1c1214', top: '#7a2230', top2: '#5a1822', trim: '#efe0bc', inner: '#efe0bc',
  pants: '#7a2230', pants2: '#5a1822', shoe: '#1c1418', sash: '#efe0bc', band: '#e8b23a', head: 'knot', style: 'gi',
  shirtless: true, muscle: 1.3, tape: '#efe6d2'
};
CHARS.bao = { pal: PAL.bao, poses: 'hero', k: 1.6 };

const __headBeforeKnot = drawHeadV;
drawHeadV = function (g, d, hx, hy, nx, ny, tilt, k, expr, ph, seed) {
  if (d.head !== 'knot') { __headBeforeKnot(g, d, hx, hy, nx, ny, tilt, k, expr, ph, seed); return; }
  __headBeforeKnot(g, Object.assign({}, d, { head: 'bald' }), hx, hy, nx, ny, tilt, k, expr, ph, seed);
  const u = k;
  g.save(); g.translate(hx, hy - 0.25 * k); g.rotate(tilt); g.scale(1.12, 1.12);
  // top knot tied with a gold cord, over a strip of hair
  celFill(g, () => { g.beginPath(); g.moveTo(1.5 * u, -2.2 * u); g.quadraticCurveTo(0.4 * u, -3.5 * u, -1.6 * u, -2.7 * u); g.quadraticCurveTo(-2.8 * u, -1.9 * u, -2.7 * u, -0.2 * u); g.quadraticCurveTo(-1.6 * u, -1.6 * u, 1.5 * u, -2.2 * u); g.closePath(); }, -0.8 * u, -2.3 * u, d.hair, d.hairL, d, 0.8 * u);
  celFill(g, () => { g.beginPath(); g.ellipse(-1.2 * u, -3.9 * u, 1.25 * u, 1.1 * u, -0.3, 0, TAU); }, -1.2 * u, -3.9 * u, d.hair, d.hairL, d, 0.6 * u);
  if (!d.tint) {
    line(g, -1.9 * u, -2.95 * u, -0.3 * u, -3.05 * u, 0.5 * u, d.band);
    // short beard along the jaw
    celFill(g, () => { g.beginPath(); g.moveTo(2.2 * u, 1.35 * u); g.quadraticCurveTo(2.5 * u, 2.5 * u, 1.2 * u, 3.2 * u); g.quadraticCurveTo(-0.6 * u, 3.2 * u, -1.5 * u, 1.4 * u); g.lineTo(-1.25 * u, 0.3 * u); g.quadraticCurveTo(-0.3 * u, 1.7 * u, 0.9 * u, 1.75 * u); g.quadraticCurveTo(1.6 * u, 1.75 * u, 2.2 * u, 1.35 * u); g.closePath(); }, 0.5 * u, 2.2 * u, d.hair, d.hairL, d, 0.5 * u);
    line(g, 2.35 * u, 0.85 * u, 1.25 * u, 0.98 * u, 0.42 * u, d.hair);
  }
  g.restore();
};

/* ---- medals ------------------------------------------------------------------- */
MEDALS.push(
  { id: 'bowl', name: 'ROLL OUT', desc: 'BOWL OVER 10 ENEMIES WITH JARS' },
  { id: 'stagger', name: 'OFF BALANCE', desc: 'STAGGER GUARDIANS 5 TIMES' }
);

/* ---- what the upright phone actually shows ---------------------------------------- */
function seenL() { return game.camX + (view.zoom > 1.001 ? view.pan : 0); }
function seenR() { return seenL() + W / Math.max(1, view.zoom); }

/* ---- standing jars ------------------------------------------------------------- */
function placeJars() {
  const F = game.F, vents = F.vents || [];
  const spots = [];
  for (let p = 330; p < F.len - W - 60; p += 330) spots.push(p + rand(-50, 50));
  spots.push(F.len - W + 64, F.len - 128);          // two wait in the guardian's arena
  for (let p of spots) {
    if (vents.some((v) => Math.abs(v - p) < 34)) p += 56;
    game.haz.push({ k: 'jar', x: floorX(F, p), y: GROUND_Y, st: 'stand', t: 0, kind: chance(0.5) ? 1 : 0, hitN: 0, rot: 0, dmg: 0 });
  }
}
const __startFloor = startFloor;
startFloor = function (i) { __startFloor(i); placeJars(); };

function breakJar(z, treasure) {
  if (z.gone) return;
  z.gone = true;
  chip.sfx('shatter');
  const c = z.kind ? ['#e8eef4', '#2f5fae'] : ['#c0452a', '#f2c94c'];
  for (let i = 0; i < 14; i++) fxAdd({ k: 'shard', x: z.x + rand(-5, 5), y: z.y - rand(4, 20), vx: rand(-110, 110), vy: rand(-200, -60), t: 0, life: 0.9, col: c[i % 2] });
  dust(z.x, GROUND_Y, 3);
  if (!treasure) return;
  if (chance(0.12)) { const e = spawnFoe('snake', z.x, sgn(game.hero.x - z.x) || 1); e.cd = 0.6; chip.sfx('hiss'); return; }
  dropItem(pickWeighted({ coin: 5, scroll: 3, bun: game.hero.hp < MAX_HP * 0.5 ? 4 : 1.5, stars: 1 }), z.x, z.y - 10);
}

function hitJar(z, h) {
  const D = h.act && ATK[h.act.k];
  if (D && /ick/.test(D.anim) && !D.air) {
    // a kick sets it rolling
    z.st = 'roll'; z.t = 0; z.vx = h.face * 250; z.hitN = 0;
    chip.sfx('kick'); dust(z.x, GROUND_Y, 3);
  } else { breakJar(z, true); addScore(100, z.x, z.y - 26, false); grantChi(h, 4); }
  return true;
}

function updateJar(z, dt) {
  for (const s of game.shots) if (s.k === 'wave' && Math.abs(s.x - z.x) < 22) { breakJar(z, true); return; }
  const b = game.boss;
  if (b && !b.dead && b.kind === 'ox' && b.st === 'charge' && Math.abs(b.x - z.x) < 16) { breakJar(z, false); return; }
  if (z.st !== 'roll') return;
  z.vx = approach(z.vx, 0, 70 * dt);
  z.x += z.vx * dt; z.rot += (z.vx * dt) / 8;
  if (Math.random() < 0.3) dust(z.x, GROUND_Y, 1);
  const dir = sgn(z.vx) || 1;
  for (const e of game.foes) {
    if (!foeHittable(e) || Math.abs(e.x - z.x) > 12 || e.y < GROUND_Y - 22) continue;
    if (e.kind === 'monk') { if (e.st === 'hurt') continue; setFoeSt(e, 'hurt'); e.stun = 1.3; e.vx = dir * 60; pop(e.x, e.y - 52, 'GUARD BREAK!', '#ffd27a'); }
    else { killFoe(e, dir, 150, true); addScore(e.T.pts + 100, e.x, e.y - e.T.h - 6, true); if (!z.hitN) pop(e.x, e.y - e.T.h - 20, 'BOWLED OVER!', '#ffd27a'); countUp('bowl', 10, 'bowl'); }
    chip.sfx('smash'); hitSpark(e.x, GROUND_Y - 12, true); game.hitStop = Math.max(game.hitStop || 0, 0.05);
    if (++z.hitN >= 3) { breakJar(z, true); return; }
  }
  if (b && !b.dead && b.hittable() && Math.abs(b.x - z.x) < b.D.w + 7) {
    hitSpark(b.x, GROUND_Y - 14, true); breakJar(z, false);
    bossDamage(b, 2, dir, false); addPosture(b, 40); addShake(3);
    return;
  }
  const lo = game.arena ? game.arena.x0 : 8, hi = game.arena ? game.arena.x1 : game.F.len - 8;
  if (z.t > 1.7 || z.x < lo || z.x > hi) breakJar(z, true);
}

/* ---- telegraphed drops and fire pillars used by the guardians' arts --------------- */
const DROP_FX = { fan: ['#d6283d', '#f2c94c'], ember: ['#ff8a2a', '#ffe08a'], shard: ['#c4a7ff', '#eef6ff'] };
function dropAt(x, art, dmg) {
  const A = game.arena;
  game.haz.push({ k: 'drop', art, x: clamp(x, A.x0 + 4, A.x1 - 4), y: HUD_H + 6, st: 'warn', t: 0, dmg: dmg || 4 });
}
function updateDrop(z, dt) {
  if (z.st === 'warn') { if (z.t > 0.75 * game.diff.tele) { z.st = 'fall'; z.t = 0; chip.sfx('fanthrow'); } return; }
  z.y += 460 * dt;
  if (z.y >= GROUND_Y) {
    z.gone = true; sparks(z.x, GROUND_Y - 4, 6, DROP_FX[z.art][0]); dust(z.x, GROUND_Y, 2);
    if (z.art !== 'fan') chip.sfx(z.art === 'shard' ? 'shatter' : 'thud');
  }
}
function updatePillar(z) {
  if (z.st === 'warn') { if (z.t > 0.62 * game.diff.tele) { z.st = 'burst'; z.t = 0; chip.sfx('fire'); addShake(2); } }
  else {
    if (Math.random() < 0.6) fxAdd({ k: 'flame', x: z.x + rand(-8, 8), y: GROUND_Y - 4, vx: rand(-10, 10), vy: rand(-140, -90), t: 0, life: rand(0.25, 0.45) });
    if (z.t > 0.42) z.gone = true;
  }
}

const __updateHazards = updateHazards;
updateHazards = function (dt) {
  // timers advance in the shared loop, which also sweeps away finished pieces
  for (const z of game.haz) {
    if (z.gone) continue;
    if (z.k === 'jar') updateJar(z, dt); else if (z.k === 'drop') updateDrop(z, dt); else if (z.k === 'pillar') updatePillar(z);
  }
  __updateHazards(dt);
};
const __hazHitBox = hazHitBox;
hazHitBox = function (z) {
  if (z.k === 'jar') return z.st === 'stand' ? box(z.x - 8, GROUND_Y - 26, z.x + 8, GROUND_Y) : null;
  if (z.k === 'drop') return z.st === 'fall' ? box(z.x - 8, z.y - 16, z.x + 8, z.y) : null;
  return __hazHitBox(z);
};
const __hazHurtBox = hazHurtBox;
hazHurtBox = function (z) {
  if (z.k === 'drop') return z.st === 'fall' && z.y > GROUND_Y - 70 ? box(z.x - 6, z.y - 14, z.x + 6, z.y) : null;
  if (z.k === 'pillar') return z.st === 'burst' ? box(z.x - 10, GROUND_Y - 48, z.x + 10, GROUND_Y) : null;
  return __hazHurtBox(z);
};
const __hitHazard = hitHazard;
hitHazard = function (z, h) {
  if (z.k === 'jar') return hitJar(z, h);
  if (z.k === 'drop') {
    z.gone = true; sparks(z.x, z.y - 8, 8, DROP_FX[z.art][0]); chip.sfx('parry');
    addScore(200, z.x, z.y - 20, false); grantChi(h, 8); addPosture(game.boss, 6);
    return true;
  }
  return __hitHazard(z, h);
};
const __drawHaz = drawHaz;
drawHaz = function (g, z, cx) {
  const x = z.x - cx;
  if (x < -40 || x > W + 40) return;
  if (z.k === 'jar') {
    g.globalAlpha = 0.55; g.drawImage(shadowSprite(), x - 12, GROUND_Y - 2.4, 24, 5); g.globalAlpha = 1;
    if (z.st === 'roll') { g.save(); g.translate(x, GROUND_Y - 9); g.rotate(z.rot); drawVase(g, 0, 11, z.kind, 1.3); g.restore(); }
    else drawVase(g, x, GROUND_Y + 1, z.kind, 1.42);
  } else if (z.k === 'drop') {
    const c = DROP_FX[z.art], p = z.st === 'warn' ? clamp(z.t / (0.75 * game.diff.tele), 0, 1) : 1;
    g.globalAlpha = 0.35 + 0.5 * p;
    g.strokeStyle = c[0]; g.lineWidth = 1; g.beginPath(); g.ellipse(x, GROUND_Y, 15 - 6 * p, 3.4 - 1.2 * p, 0, 0, TAU); g.stroke();
    ellipse(g, x, GROUND_Y, 7 * p, 1.7 * p, 0, rgba(c[0], 0.55));
    g.globalAlpha = 1;
    if (z.st !== 'fall') return;
    drawGlow(g, x, z.y - 7, 15, c[0], 0.75);
    if (z.art === 'fan') drawFanShot(g, x, z.y - 7, game.t);
    else if (z.art === 'shard') { poly(g, [x, z.y, x - 4.5, z.y - 11, x - 1, z.y - 18, x + 4, z.y - 10], INK); poly(g, [x, z.y - 1.4, x - 3.4, z.y - 11, x - 0.8, z.y - 16.4, x + 2.9, z.y - 10], c[1]); poly(g, [x, z.y - 1.4, x - 0.8, z.y - 16.4, x + 2.9, z.y - 10], c[0]); }
    else { flameTongue(g, x, z.y - 4, 7, 20, game.t * 26, 1); disc(g, x, z.y - 6, 5.6, INK); disc(g, x, z.y - 6, 4.8, '#6a2a18'); disc(g, x - 1, z.y - 5, 2.6, c[0]); }
  } else if (z.k === 'pillar') __drawHaz(g, Object.assign({}, z, { k: 'vent' }), cx);
  else __drawHaz(g, z, cx);
};

/* ---- balance: wear a guardian down and it staggers ---------------------------------- */
const STAGGER_TIME = 2;
function addPosture(b, n) {
  if (!b || b.dead || b.st === 'stun' || b.st === 'enter' || b.st === 'vault' || b.st === 'leap') return;
  b.pos = (b.pos || 0) + n; b.posT = 1.6;
  if (b.pos < 100) return;
  b.pos = 0; b.streak = 0; b.clones = []; b.fanOut = false; b.vx = 0;
  bossSt(b, 'stun');
  chip.sfx('break'); addShake(5); game.hitStop = 0.12; game.punch = Math.max(game.punch || 0, 0.07);
  pop(b.x, b.y - b.D.h - 18, 'STAGGERED!', '#ffe27a');
  if (!game.tutBal) { game.tutBal = true; pop(b.x, b.y - b.D.h - 32, 'STRIKE NOW FOR EXTRA DAMAGE', '#ffffff'); }
  countUp('stagger', 5, 'stagger');
}
const __makeBoss = makeBoss;
makeBoss = function (kind) {
  const b = __makeBoss(kind);
  b.hp = b.max = Math.round(b.max * 1.65);
  b.pos = 0; b.posT = 0; b.artCD = 0;
  const shot = b.shotHit, wave = b.waveHit;
  b.shotHit = (s) => { const r = shot(s); if (r) addPosture(b, s.hero ? 7 : 34); return r; };
  b.waveHit = (dir) => { wave(dir); addPosture(b, 30); };
  return b;
};
const __bossStrike = bossStrike;
bossStrike = function (b, ab, A, h) {
  const before = b.hp, r = __bossStrike(b, ab, A, h);
  if (r === 'hit' && b.hp < before) addPosture(b, (A.fin ? 16 : 9) * (b.kind === 'ox' ? 0.7 : 1));
  else if (r === 'block' && b.st === 'guard') addPosture(b, 15);
  return r;
};
const __bossDamage = bossDamage;
bossDamage = function (b, dmg, dir, heavy) {
  dmg = b.st === 'stun' && b.kind !== 'ox' ? dmg * 1.5 : b.st === 'art' ? dmg * 0.5 : dmg;
  // nobody falls before showing their signature art: the first burst stops short of finishing the fight
  const gate = b.max * 0.42;
  if (!b.opened && b.hp > gate && b.hp - dmg < gate) dmg = b.hp - gate;
  __bossDamage(b, dmg, dir, heavy);
  if (!b.opened && b.hp <= gate + 0.01 && b.st === 'stun') b.t = 99;
};
const __bossDie = bossDie;
bossDie = function (b, dir) {
  for (const z of game.haz) if (z.k === 'drop' || z.k === 'pillar' || z.k === 'bolt') z.gone = true;
  __bossDie(b, dir);
};

/* ---- signature arts ------------------------------------------------------------------ */
const ARTS = {
  fan: { name: 'PETAL STORM', dur: 2.7 },
  spear: { name: 'WAR DRUMS', dur: 3.1 },
  ox: { name: 'FURNACE QUAKE', dur: 2.3 },
  mirror: { name: 'SHATTERED GLASS', dur: 2.9 },
  abbot: { name: 'DRAGON STORM', dur: 2.8 }
};
function startArt(b) {
  bossSt(b, 'art'); bossFace(b); b.vx = 0; b.artN = 0;
  b.artSide = chance(0.5) ? 1 : -1;
  chip.sfx('roar'); addShake(3);
  pop(b.x, b.y - b.D.h - 18, ARTS[b.kind].name, '#ff8a5a');
}
/** Runs fn once for every beat that has come due. */
function artBeats(b, first, gap, count, fn) {
  while (b.artN < count && b.t >= (first + gap * b.artN) * Math.max(0.9, game.diff.tele * 0.9)) { fn(b.artN); b.artN++; }
}
function bossArt(b, h) {
  const A = game.arena, D = ARTS[b.kind];
  switch (b.kind) {
    case 'fan':
      if (Math.floor(b.t * 6) !== Math.floor((b.t - STEP) * 6)) chip.sfx('whirl');
      artBeats(b, 0.35, 0.3, 6, (i) => dropAt(i % 2 ? h.x + b.artSide * (i * 13) : h.x + rand(-8, 8), 'fan'));
      break;
    case 'spear':
      artBeats(b, 0.65, 0.78, 3, (i) => {
        chip.sfx('slam'); addShake(5); b.beatT = b.t; dust(b.x, b.y, 6);
        for (const s of [-1, 1]) game.shots.push({ k: 'shock', x: b.x + s * 14, y: GROUND_Y, vx: s * 165, vy: 0, foe: true, dmg: 4, t: 0, life: 2, pierce: true });
        if (i < 2) spawnVase(clamp(h.x + rand(-50, 50), A.x0 + 6, A.x1 - 6));
      });
      break;
    case 'ox':
      artBeats(b, 0.7, 0.24, 6, (i) => {
        if (!i) { chip.sfx('slam'); addShake(8); dust(b.x + b.face * 20, b.y, 10); }
        const x = b.x + b.face * (40 + i * 46);
        if (x > A.x0 && x < A.x1) game.haz.push({ k: 'pillar', x, st: 'warn', t: 0, dmg: 5, knock: true });
        if (i > 3) dropAt(h.x + rand(-30, 30), 'ember');
      });
      break;
    case 'mirror':
      artBeats(b, 0.35, 0.25, 8, (i) => dropAt(i % 3 === 0 ? h.x : lerp(A.x0 + 10, A.x1 - 10, ((i * 5 + (b.artSide > 0 ? 2 : 0)) % 8) / 7), 'shard'));
      break;
    case 'abbot':
      artBeats(b, 0.4, 0.26, 6, (i) => {
        const f = (i + 0.5) / 6, x = b.artSide > 0 ? lerp(A.x0, A.x1, f) : lerp(A.x1, A.x0, f);
        game.haz.push({ k: 'bolt', x, st: 'warn', t: 0, dmg: 6, knock: true }); chip.sfx('crackle');
      });
      break;
    default: break;
  }
  if (b.t > D.dur * Math.max(0.9, game.diff.tele * 0.9)) { bossSt(b, 'idle'); b.cd = rand(0.6, 1); b.artCD = (b.last ? 6 : 9) + rand(0, 3); }
}
const __bossUpdate = bossUpdate;
bossUpdate = function (b, dt) {
  const h = game.hero;
  b.posT -= dt;
  if (b.posT <= 0) b.pos = Math.max(0, (b.pos || 0) - 7 * dt);
  const own = b.st === 'art' || (b.st === 'stun' && b.kind !== 'ox');
  if (!own || h.dead || b.dead) {
    __bossUpdate(b, dt);
    if (b.dead || h.dead || !b.phase2) return;
    if (b.kind === 'abbot' && !b.last && b.hp < b.max * 0.25) { b.last = true; b.artCD = 0; pop(b.x, b.y - 70, 'LAST STAND!', '#ff5a4a'); chip.sfx('roar'); }
    // crossing half health always opens with the signature art
    if (!b.opened && b.y >= GROUND_Y && !b.clones.length && !b.fanOut && !['enter', 'stun', 'vault', 'leap', 'charge', 'dash', 'slam', 'art'].includes(b.st)) { b.opened = true; startArt(b); return; }
    b.artCD -= dt;
    if (b.st === 'idle' && b.artCD <= 0 && b.y >= GROUND_Y && !b.clones.length && !b.fanOut) startArt(b);
    return;
  }
  b.t += dt; b.flash = Math.max(0, b.flash - dt); b.streakT -= dt; b.aura = Math.max(0, b.aura - dt); b.cd -= dt;
  if (b.st === 'art') { b.vx = 0; bossArt(b, h); }
  else {
    if (b.y < GROUND_Y) bossPhys(b, dt);
    b.vx = 0;
    if (b.t > STAGGER_TIME) { bossSt(b, 'idle'); b.cd = 0.5; }
  }
  bossClamp(b);
};
const __bossPose = bossPose;
bossPose = function (b) {
  if (b.st === 'stun' && b.kind !== 'ox') return ['hurt', 0];
  if (b.st !== 'art') return __bossPose(b);
  switch (b.kind) {
    case 'fan': return ['spin', game.t * 14];
    case 'spear': return b.beatT !== undefined && b.t - b.beatT < 0.3 && b.t >= b.beatT ? ['thrustLow', 1] : ['spin', b.t * 12];
    case 'ox': return b.artN ? ['slam', 1] : ['raise', 0];
    case 'mirror': return ['cast', 1];
    case 'abbot': return ['breath', 0];
    default: return ['idle', 0];
  }
};
const __bossDraw = bossDraw;
bossDraw = function (b, g, cx, refl) {
  if (!refl && b.st === 'art') { drawGlow(g, b.x - cx, b.y - b.D.h / 2, 46, b.kind === 'abbot' ? '#a060ff' : '#ff6a3a', 0.6 + 0.25 * Math.sin(game.t * 14)); }
  __bossDraw(b, g, cx, refl);
  if (!refl && b.st === 'stun' && b.kind !== 'ox') drawDizzy(g, b.x - cx, b.y - b.D.h - 6);
};
