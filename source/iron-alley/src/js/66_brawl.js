/* ==========================================================================
   The second layer of the fight: Duke the wrestler, running tackles, the
   forward throw, fury, three more kinds of gang member, marked danger zones
   on the floor, and a signature attack for each boss.
   ========================================================================== */

Object.assign(PAL, {
  duke: { skin: '#d9a07a', skin2: '#b07a58', hair: '#e8c468', top: '#2a6a4a', top2: '#1c4a34', pants: '#1f5a40', pants2: '#153e2c', boot: '#c89a2a', boot2: '#f0c84a', gear: '#f0c84a', head: 'spiky',
    muscle: 1.55, singlet: '#1f6a48', legwear: 'tights', stripe: '#f0c84a', kneepad: '#f4f2ec', lace: '#5a3a10', tape: '#f4f2ec', stache: 'full' },
  volt: { skin: '#e8bc98', skin2: '#c0906c', hair: '#ffe04a', top: '#3a2a6a', top2: '#281c4c', vest: '#3a2a6a', vest2: '#281c4c', pants: '#1c1a28', pants2: '#12111a', boot: '#ffe04a', boot2: '#c8a820', band: '#5af0ff', gear: '#5af0ff', head: 'pony',
    muscle: 0.7, legwear: 'tights', stripe: '#5af0ff', tape: '#5af0ff' },
  cinder: { skin: '#c89070', skin2: '#9c6a4e', hair: '#2a1a14', top: '#c85a1a', top2: '#8e3c0e', pants: '#3a3630', pants2: '#282520', boot: '#1a1614', boot2: '#3c342e', beanie: '#8a2a10', accent: '#ffb03a', gear: '#ffb03a', head: 'beanie', muscle: 0.8 },
  wall: { skin: '#b8866a', skin2: '#8e624a', hair: '#1a1a20', top: '#2a3646', top2: '#1c2632', vest: '#3a4a60', vest2: '#283446', pants: '#222a36', pants2: '#181e28', boot: '#101216', boot2: '#2c3038', cap: '#2a3a52', gear: '#8aa0c0', head: 'capb', muscle: 1.25 }
});
Object.assign(CHARS, {
  duke: { pal: PAL.duke, poses: 'street', k: 2.86 }, volt: { pal: PAL.volt, poses: 'street', k: 2.42 },
  cinder: { pal: PAL.cinder, poses: 'street', k: 2.5 }, wall: { pal: PAL.wall, poses: 'street', k: 2.78 }
});
HEROES.duke = { name: 'DUKE', kind: 'duke', hp: 145, speed: 52, power: 1.2, jump: 275, throwK: 1.4, blurb: 'THE WRESTLER. THROWS SHAKE THE STREET.', stats: [6, 2, 2] };

Object.assign(FOES, {
  volt: { name: 'VOLT', kind: 'volt', hp: 36, speed: 66, atk: ['zap'], score: 600, aggro: 0.7, dash: true, weapon: 'baton' },
  cinder: { name: 'CINDER', kind: 'cinder', hp: 34, speed: 44, atk: ['ejab'], score: 600, aggro: 0.5, fire: true },
  wall: { name: 'BULWARK', kind: 'wall', hp: 56, speed: 36, atk: ['bash', 'ejab'], score: 900, aggro: 0.5, shield: 6 }
});
Object.assign(ATK, {
  tossMove: { anim: 'toss', t: [0.16, 0.2, 0.3], r: [-999, -998], dmg: 0, push: 0 },
  rush: { anim: 'charge', t: [0.05, 0.3, 0.2], r: [0, 34], dmg: 12, kd: true, launch: 160, push: 150, sfx: 'heavy', stop: 0.09, move: 235 },
  fury: { anim: 'slam', t: [0.34, 0.16, 0.4], r: [-999, -998], dmg: 0, push: 0, sfx: 'heavy', inv: true },
  zap: { anim: 'swing', t: [0.36, 0.2, 0.44], r: [6, 36], dmg: 9, push: 20, stun: 0.8, sfx: 'metal', stop: 0.07, move: 230 },
  bottle: { anim: 'lob', t: [0.42, 0.12, 0.42], r: [-999, -998], dmg: 0, push: 0, sfx: 'throw' },
  bash: { anim: 'cross', t: [0.38, 0.1, 0.44], r: [4, 36], dmg: 10, kd: true, launch: 140, push: 130, sfx: 'metal', stop: 0.08 }
});
Object.assign(game, { zones: [], patches: [] });

/* ---- a stun baton for Volt ------------------------------------------------------------------ */
const __heldV = drawHeldV;
drawHeldV = function (g, d, hand, item, angDeg, k, rot) {
  if (item !== 'baton') return __heldV(g, d, hand, item, angDeg, k, rot);
  g.save(); g.translate(hand[0], hand[1]); g.rotate(((angDeg || 0) + (rot || 0)) * Math.PI / 180);
  line(g, -1.6 * k, 0, 9 * k, 0, 1.5 * k, d.ink); line(g, -1.4 * k, 0, 8.8 * k, 0, 0.9 * k, '#3a4256'); line(g, 5.4 * k, 0, 8.8 * k, 0, 0.9 * k, d.tint ? d.ink : '#9ff6ff');
  if (!d.tint && settings.fx) drawGlow(g, 7.4 * k, 0, (3 + Math.sin(game.t * 40)) * k, '#5af0ff', 0.8);
  g.restore();
};

/* ---- danger zones: a mark on the floor fills up, then it goes off ------------------------------ */
function addZone(o) { game.zones.push(Object.assign({ t: 0, delay: 0.8, rx: 20, rz: 13, dmg: 12, k: 'rock' }, o)); }
function inZone(h, z, m) { return Math.abs(h.x - z.x) < z.rx + (m || 0) && Math.abs(h.z - z.z) < z.rz + (m || 0) * 0.5; }
const ZONE_SFX = { rock: 'crate', bolt: 'metal', fire: 'throw', bottle: 'glass' };
function updateZones(dt) {
  const g = game;
  for (const z of g.zones.slice()) {
    const was = z.t; z.t += dt;
    if (was < z.delay && z.t >= z.delay) {
      chip.sfx(ZONE_SFX[z.k], { v: 0.8 }); g.shake = Math.max(g.shake, z.k === 'bottle' ? 2 : 4);
      for (let i = 0; i < 7; i++) g.fx.push({ k: z.k === 'rock' ? 'bit' : 'spark', x: z.x + rand(-z.rx, z.rx) * 0.7, z: z.z, y: -rand(2, 14), vx: rand(-90, 90), vy: -rand(90, 240), g: 600, t: 0, life: rand(0.3, 0.6), col: z.k === 'rock' ? '#a89a90' : z.k === 'bolt' ? '#9ff6ff' : '#ffb040', r: rand(2, 4) });
      for (const h of g.heroes) if (h.active && !h.dead && h.h < 26 && inZone(h, z)) landHit({ face: 1, foe: true, hero: false, def: {}, x: z.x + (h.x >= z.x ? -1 : 1) }, h, { dmg: z.dmg, kd: true, launch: 180, push: 60, sfx: z.k === 'bolt' ? 'metal' : 'heavy', stop: 0.08 }, 'zone');
      if (z.k === 'bottle') g.patches.push({ x: z.x, z: z.z, rx: 24, rz: 12, t: 0, life: 3.2, tick: 0 });
    }
    if (z.t > z.delay + 0.4) g.zones.splice(g.zones.indexOf(z), 1);
  }
  // burning ground singes whoever stands in it, the gang included, but never finishes anyone off
  for (const p of g.patches.slice()) {
    p.t += dt; p.tick -= dt;
    if (p.tick <= 0) { p.tick = 0.4; for (const f of fighters()) if (grounded(f) && f.inv <= 0 && f.state !== 'dead' && inZone(f, p) && f.hp > 1) { f.hp = Math.max(1, f.hp - 3 * (f.hero ? game.diff.dmg : 1)); f.flash = 0.1; } }
    if (p.t > p.life) g.patches.splice(g.patches.indexOf(p), 1);
  }
}
function drawZones(g) {
  for (const p of game.patches) {
    const a = Math.min(1, p.t * 5, (p.life - p.t) * 2);
    g.globalAlpha = a; ellipse(g, p.x, p.z, p.rx, p.rz * 0.7, 0, 'rgba(60,16,4,0.6)');
    for (let i = 0; i < 9; i++) { const q = (game.t * 1.7 + i * 0.37) % 1, x = p.x + Math.sin(i * 2.4) * p.rx * 0.8, y = p.z + Math.cos(i * 1.7) * p.rz * 0.45, hh = (10 + (i % 3) * 5) * (1 - q * 0.5); g.globalAlpha = a * (1 - q * 0.7); poly(g, [x - 4, y, x + Math.sin(game.t * 9 + i) * 2, y - hh, x + 4, y], i % 2 ? '#ff7a1a' : '#ffc23a'); }
    g.globalAlpha = 1; if (settings.fx) drawGlow(g, p.x, p.z - 4, 34, '#ff7a1a', 0.5 * a);
  }
  for (const z of game.zones) {
    const u = Math.min(1, z.t / z.delay), col = z.k === 'bolt' ? '#5af0ff' : z.k === 'rock' ? '#ff5a4a' : '#ff8a30';
    if (z.t < z.delay) {
      g.globalAlpha = 0.24 + 0.2 * u; ellipse(g, z.x, z.z, z.rx * u, z.rz * u * 0.8, 0, col);
      g.globalAlpha = blink(10) && u > 0.6 ? 1 : 0.8; g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.ellipse(z.x, z.z, z.rx, z.rz * 0.8, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
    } else {
      const q = (z.t - z.delay) / 0.4; g.globalAlpha = 1 - q;
      if (z.k === 'rock') { poly(g, [z.x - 15, z.z + 4, z.x - 9, z.z - 26 * (1 - q), z.x - 1, z.z - 12, z.x + 5, z.z - 36 * (1 - q), z.x + 15, z.z + 4], '#6a5a54'); poly(g, [z.x + 5, z.z - 36 * (1 - q), z.x + 15, z.z + 4, z.x + 4, z.z + 4], '#3e3430'); }
      else if (z.k === 'bolt') { g.strokeStyle = '#eaffff'; g.lineWidth = 3 * (1 - q) + 0.6; g.beginPath(); g.moveTo(z.x + 14, z.z - 190); for (let i = 1; i < 7; i++) g.lineTo(z.x + Math.sin(i * 7.3 + Math.floor(q * 5) * 2) * 10, z.z - 190 + i * 27); g.lineTo(z.x, z.z); g.stroke(); drawGlow(g, z.x, z.z - 20, 46, '#5af0ff', 0.9); }
      else { for (const s of [-10, 0, 10]) poly(g, [z.x + s - 9, z.z + 3, z.x + s + Math.sin(q * 9 + s) * 4, z.z - (s ? 38 : 62) * (1 - q * 0.6), z.x + s + 9, z.z + 3], s ? '#ff7a1a' : '#ffd04a'); drawGlow(g, z.x, z.z - 20, 44, '#ff7a1a', 0.8); }
      g.globalAlpha = 1;
    }
  }
}
/** Bottles in the air sit above everyone. */
function drawBottles(g) {
  for (const z of game.zones) if (z.k === 'bottle' && z.t < z.delay && z.from) {
    const u = z.t / z.delay, x = lerp(z.from.x, z.x, u), y = lerp(z.from.z - 44, z.z, u) - Math.sin(Math.PI * u) * 58;
    g.save(); g.translate(x, y); g.rotate(z.t * 11); rrect(g, -2.4, -5, 4.8, 9, 1.4, '#5a8a3a'); rect(g, -1.1, -8, 2.2, 4, '#d8d0b0'); g.restore(); drawGlow(g, x, y - 5, 9, '#ff9a30', 0.9);
  }
}

/* ---- hits: shields, armour during a boss's signature move, and the fury meter --------------------- */
const __landHit = landHit;
landHit = function (a, b, A, key) {
  if (b.foe && !a.foe && b.guardT > game.t && key !== 'fury') return false;   // the blow a shield just took is spent
  if (b.foe && b.shield > 0 && !a.foe && b.hp > 0 && ['idle', 'walk', 'attack'].includes(b.state) && !(b.state === 'attack' && atkPhase(b) > 0) && ((a.x === undefined ? 0 : a.x) - b.x) * b.face > 0 && key !== 'fury' && key !== 'shot' && b.inv <= 0) {
    b.guardT = game.t + 0.24; b.shield -= A.kd ? 4 : key === 'kick' ? 2 : 1; b.vx = Math.sign(b.x - a.x) * 40;
    sparks(b.x + b.face * 14, b.z, 34, 0.5, '#d8e6ff'); chip.sfx('block'); game.hitstop = Math.max(game.hitstop, 0.05); game.focus = b; game.focusT = 3;
    if (b.shield <= 0) {
      b.shield = 0; b.atk = null; setSt(b, 'dizzy', 'dizzy'); b.stun = 2; chip.sfx('glass'); popAt(b.x, b.z, 'SHIELD BROKEN', '#9ad0ff');
      for (let i = 0; i < 9; i++) game.fx.push({ k: 'bit', x: b.x + b.face * 12, z: b.z, y: -rand(16, 50), vx: rand(-110, 110), vy: -rand(40, 190), g: 600, t: 0, life: 0.7, col: '#9ab4d8', r: rand(2, 5) });
      if (a.hero) { game.stats.shields = (game.stats.shields || 0) + 1; if (game.stats.shields >= 5) award('shield'); }
    }
    return false;
  }
  const art = b.state === 'art' ? { st: b.st, anim: b.anim, frame: b.frame } : null, hp0 = b.hp, foes0 = a.thrownN;
  const ok = __landHit(a, b, A, key);
  if (!ok) return ok;
  if (art && b.hp > 0) Object.assign(b, { state: 'art', st: art.st, anim: art.anim, frame: art.frame, vx: 0, vh: 0, h: 0, kdCount: 0 });
  if (a.hero && key !== 'fury') a.meter = Math.min(100, (a.meter || 0) + Math.max(0, hp0 - b.hp) * 0.62);
  if (b.hero) b.meter = Math.min(100, (b.meter || 0) + Math.max(0, hp0 - b.hp) * 0.8);
  return ok;
};

/* ---- heroes: run, tackle, throw forward, fury ------------------------------------------------------ */
/** The forward throw: the enemy flies ahead and takes his friends down with him. */
function hurl(h) {
  const t = h.hold;
  h.hold = null; t.heldBy = null;
  setSt(h, 'attack', 'lob'); h.atk = 'tossMove'; h.atkHit = new Set(); h.vx = 0;
  t.hp = Math.max(0, t.hp - 13 * h.power * (h.def.throwK || 1)); t.flash = 0.12; t.ko = t.hp <= 0; t.lastHitBy = h; t.thrownBy = h; t.atk = null; t.bounce = false;
  setSt(t, 'flung', 'flung'); t.h = 14; t.vh = 190; t.vx = h.face * (t.heavy ? 230 : 310); t.face = -h.face;
  game.focus = t; game.focusT = 3; chip.sfx('throw'); chip.sfx('heavy', { v: 0.6 });
  h.score += 400; game.stats.throws++; if (game.stats.throws >= 15) award('suplex');
}
function unleash(h) {
  h.meter = 0; h.atkFury = false; h.vx = 0; h.vz = 0; startAttack(h, 'fury'); h.inv = 0.9;
  game.slowmo = Math.max(game.slowmo, 0.18); chip.sfx('power');
  game.banner = { s: { kade: 'IRON QUAKE', suki: 'STORM HEEL', duke: 'DUKE BOMB' }[h.kind] || 'FURY', sub: h.name + ' UNLEASHED', t: 0.6 };
}
function furyBlast(h) {
  const g = game; let n = 0;
  g.shake = Math.max(g.shake, 10); g.flash = 0.16; chip.sfx('heavy', { p: 0.7 }); chip.sfx('special');
  for (let i = 0; i < 3; i++) g.fx.push({ k: 'ring', x: h.x, z: h.z, y: 0, t: -i * 0.08, life: 0.5, col: i % 2 ? '#ffffff' : '#ffb03a' });
  dust(h.x, h.z, 2);
  for (const f of g.foes) if (!f.dead && Math.abs(f.x - h.x) < 150 && f.state !== 'down') { f.inv = 0; if (landHit(h, f, { dmg: f.boss ? 34 : 30, kd: true, launch: 230, push: 130, sfx: 'heavy', stop: 0.12 }, 'fury')) n++; }
  if (n >= 4) award('fury');
}
const __updateHero = updateHero;
updateHero = function (h, I, P, dt) {
  const dirX = (I.right || P.right ? 1 : 0) - (I.left || P.left ? 1 : 0);
  // double tap a direction to run
  const tap = P.right ? 1 : P.left ? -1 : 0;
  if (tap) { if (h.tapD === tap && game.t - (h.tapT || -9) < 0.3 && canAct(h) && h.weapon !== 'drum') h.running = tap; h.tapD = tap; h.tapT = game.t; }
  if (h.running && (dirX !== h.running || !['idle', 'walk', 'air'].includes(h.state))) { h.running = 0; if (h.anim === 'run') h.anim = h.state === 'walk' ? 'walk' : 'idle'; }
  if (P.special && h.meter >= 100 && ['idle', 'walk', 'pinned'].includes(h.state)) { if (h.pinnedBy) freePin(h, true); unleash(h); return; }
  if (h.running && h.state === 'walk' && (P.punch || P.kick)) { h.running = 0; h.buf = null; h.face = dirX; startAttack(h, 'rush'); chip.sfx('swingH'); return; }
  if (h.state === 'grab' && h.hold && h.hold.heldBy === h && (P.jump || (P.kick && dirX === h.face))) { h.buf = null; hurl(h); return; }
  const was = h.state;
  __updateHero(h, I, P, dt);
  if (h.running) {
    if (h.state === 'walk') { h.vx = h.running * h.speed * 1.85; if (h.anim !== 'run') { h.anim = 'run'; h.frame = 0; } if (Math.random() < dt * 9) game.fx.push({ k: 'puff', x: h.x - h.running * 10, z: h.z, y: -1, vx: -h.running * 30, vy: -8, t: 0, life: 0.35, r: 4, col: game.stageDef.dust }); }
    else if (h.state === 'air' && was !== 'air') h.vx = h.running * h.speed * 1.9;
  }
};
const __updateFighter = updateFighter;
updateFighter = function (f, dt) {
  __updateFighter(f, dt);
  if (f.anim === 'run') f.frame += dt * 13;
  if (f.state === 'art') updateArt(f, dt);
};
const __updateAttack = updateAttack;
updateAttack = function (f, dt) {
  if (f.atk === 'fury' && atkPhase(f) >= 1 && !f.atkFury) { f.atkFury = true; furyBlast(f); }
  __updateAttack(f, dt);
};

/* ---- bosses: one signature attack each, marked on the floor before it lands -------------------------- */
const BOSS_ARTS = {
  tank: { name: 'RUBBLE MARCH', dur: 1.7, start(f, t, s) {
    for (let r = 0; r < (game.diff.pace > 1 ? 2 : 1); r++) for (let i = 0; i < 6; i++) { const x = f.x + f.face * (42 + i * 36); if (x > game.camX && x < game.camX + W) addZone({ x, z: clamp(t.z + (r ? (t.z > 170 ? -30 : 30) : 0), Z0, Z1), delay: (0.75 + i * 0.14) * s, k: 'rock', dmg: 14 }); }
  } },
  ratchet: { name: 'LIVE WIRES', dur: 2.2, start(f, t, s) {
    for (let i = 0; i < 6; i++) addZone({ x: clamp(t.x + (i % 3 === 0 ? 0 : rand(-90, 90)), game.camX + 20, game.camX + W - 20), z: i % 3 === 0 ? t.z : rand(Z0 + 6, Z1 - 4), delay: (0.8 + i * 0.22) * s, k: 'bolt', dmg: 12 });
  } },
  forge: { name: 'FURNACE LINE', dur: 2.3, start(f, t, s) {
    const top = t.z < (Z0 + Z1) / 2;
    for (let r = 0; r < 2; r++) for (let x = game.camX + 18; x < game.camX + W; x += 38) addZone({ x, z: (top ? r === 0 : r === 1) ? Z0 + 14 : Z1 - 12, rz: 17, rx: 21, delay: (1.05 + r * 0.95) * s, k: 'fire', dmg: 15 });
  } },
  warden: { name: 'LIGHTNING CHASE', dur: 2.7, chase: [0, 0.5, 1, 1.5], start() {} }
};
function bossArt(f) {
  const A = BOSS_ARTS[f.type], t = f.target || liveHeroes()[0];
  if (!A || !t) return;
  f.face = Math.sign(t.x - f.x) || f.face; f.vx = f.vz = 0; f.atk = null; f.opened = true; f.artN = 0; f.artCool = 11 / game.diff.pace;
  setSt(f, 'art', f.type === 'warden' ? 'taunt' : 'slam'); f.artS = clamp(1.25 - game.diff.pace * 0.22, 0.85, 1.12);
  A.start(f, t, f.artS); chip.sfx('roar'); chip.sfx('warn');
  game.banner = { s: A.name, sub: 'GET OFF THE MARKS', t: 0, boss: true };
}
function updateArt(f, dt) {
  const A = BOSS_ARTS[f.type];
  f.frame = f.anim === 'slam' ? (f.st < 0.6 ? 0 : Math.min(1, (f.st - 0.6) * 9)) : f.st * 3; f.vx = f.vz = 0;
  if (A.chase) while (f.artN < A.chase.length && f.st >= A.chase[f.artN]) { f.artN++; for (const h of liveHeroes()) addZone({ x: h.x, z: h.z, delay: 0.78 * f.artS, k: 'bolt', dmg: 13, rx: 22 }); }
  // the effort leaves him winded: the moment to hit back, or to grab
  if (f.st > A.dur) { setSt(f, 'dizzy', 'dizzy'); f.stun = 1.7; popAt(f.x, f.z, 'WINDED!', '#ffd27a'); f.cool = 1; }
}

/* ---- the gang: turns, no blows from off the screen, and the new faces ----------------------------------- */
function seenX() { return view.zoom > 1.15 && SV.zf > 1 ? [SV.x0, SV.x0 + SV.w] : [game.camX, game.camX + W]; }
const __newFoe = newFoe;
newFoe = function (type, x, z, extra) { const f = __newFoe(type, x, z, extra); if (f.def.shield) f.shield = f.def.shield; f.artCool = 7; return f; };
const __updateFoe = updateFoe;
updateFoe = function (f, dt) {
  if (f.dead || f.dummy || f.spawnT > 0 || !canAct(f)) { __updateFoe(f, dt); return; }
  if (f.artCool > 0) f.artCool -= dt;
  const t = f.target;
  if (t && f.boss && BOSS_ARTS[f.type] && grounded(f) && f.hp < f.maxHp * 0.7 && (!f.opened || f.artCool <= 0) && !f.held && t.state !== 'down') { bossArt(f); return; }
  // take turns, and only from inside the picture
  const [l, r] = seenX(), busy = game.foes.filter((o) => o !== f && o.target === t && !o.dead && (o.state === 'attack' || o.state === 'jattack' || (o.state === 'air' && o.atkPending))).length;
  if (f.x < l + 4 || f.x > r - 4 || busy >= game.diff.turns) f.cool = Math.max(f.cool, 0.14);
  if (t && f.cool <= 0) {
    const dx = t.x - f.x, adx = Math.abs(dx), dz = Math.abs(t.z - f.z);
    if (f.def.dash && adx > 44 && adx < 120 && dz < 7 && t.state !== 'down') { f.face = Math.sign(dx) || 1; f.vz = 0; startAttack(f, 'zap'); chip.sfx('warn', { v: 0.6 }); f.cool = 2.2 + Math.random(); return; }
    if (f.def.fire && adx > 54 && adx < 210 && t.state !== 'down' && game.zones.filter((z) => z.k === 'bottle').length < 2) {
      f.face = Math.sign(dx) || 1; f.vx = f.vz = 0; startAttack(f, 'bottle'); f.cool = 3.4 + Math.random() * 1.4;
      addZone({ x: clamp(t.x + rand(-10, 10), game.camX + 10, game.camX + W - 10), z: clamp(t.z, Z0, Z1), k: 'bottle', delay: 1.15, rx: 18, rz: 12, dmg: 8, from: { x: f.x, z: f.z } }); return;
    }
  }
  if (f.def.fire && f.plan === 'attack' && t && Math.abs(t.x - f.x) > 50) f.plan = 'circle';
  __updateFoe(f, dt);
  // knocked past the edge of the street: walk back in, well clear of the corner, before anything else
  const L0 = game.camX, R0 = game.camX + W;
  if (f.x < L0 + 6) f.enter = 1; else if (f.x > R0 - 6) f.enter = -1; else if (f.enter && (f.enter > 0 ? f.x > L0 + 52 : f.x < R0 - 52)) f.enter = 0;
  if (f.enter && canAct(f) && f.state !== 'attack') { if (f.state === 'idle') setSt(f, 'walk', 'walk'); f.vx = f.enter * Math.max(f.speed || f.def.speed || 50, 52) * 1.15; f.face = f.enter; }
};
const __updatePlay = updatePlay;
updatePlay = function (dt) { updateZones(dt); __updatePlay(dt); };
const __startStage = startStage;
startStage = function (si) { game.zones = []; game.patches = []; for (const h of game.heroes) { h.running = 0; } __startStage(si); };

/* ---- drawing: shield, wind-up glints and the smear of a blow ------------------------------------------------ */
function drawExtras(g, f) {
  const k = CHARS[f.kind].k;
  if (f.shield > 0 && !['down', 'fall', 'getup', 'flung', 'tossed'].includes(f.state)) {
    const x = f.face * k * (f.state === 'attack' && atkPhase(f) === 1 ? 13 : 8.5), y = -k * 15.5;
    g.save(); g.translate(x, y); g.scale(f.face, 1);
    roundRectPath(g, -k * 2.4, -k * 9.4, k * 4.8, k * 18.8, k * 1.6); g.fillStyle = lgrad(g, -k * 2.4, 0, k * 2.4, 0, [[0, 'rgba(120,160,210,0.6)'], [0.5, 'rgba(210,230,255,0.72)'], [1, 'rgba(90,120,170,0.7)']]); g.fill(); g.strokeStyle = '#1a2230'; g.lineWidth = 1.4; g.stroke();
    rect(g, -k * 2, -k * 1.6, k * 4, k * 3.2, 'rgba(26,36,56,0.85)'); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.8;
    if (f.shield < 4) { g.beginPath(); g.moveTo(-k * 1.6, -k * 8); g.lineTo(k * 0.4, -k * 5); g.lineTo(-k * 0.6, -k * 3); g.stroke(); }
    if (f.shield < 2) { g.beginPath(); g.moveTo(k * 1.8, k * 8); g.lineTo(-k * 0.2, k * 5); g.lineTo(k * 1, k * 2.4); g.stroke(); }
    g.restore();
  }
  if (f.state !== 'attack' && f.state !== 'jattack') return;
  const A = ATK[f.atk]; if (!A) return;
  const ph = atkPhase(f);
  if (ph === 0 && f.foe && A.t[0] >= 0.2) {
    // a glint warns of every blow: white for a tap, red for one that floors you
    const u = f.st / A.t[0], s = (A.kd ? 13 : 8) * Math.sin(Math.min(1, u * 1.15) * Math.PI), x = f.face * k * 6, y = -k * 27;
    if (s > 0.5) { poly(g, [x - s, y, x, y - s * 0.16, x + s, y, x, y + s * 0.16], A.kd ? '#ff5a4a' : '#ffffff'); poly(g, [x, y - s, x + s * 0.16, y, x, y + s, x - s * 0.16, y], A.kd ? '#ff5a4a' : '#ffffff'); if (settings.fx) drawGlow(g, x, y, s * 1.6, A.kd ? '#ff3a2a' : '#cfe4ff', 0.7); }
  }
  if (ph === 1 && A.dmg > 0) {
    const Y = { kick: -14, round: -21, jkick: -13, upper: -26, slam: -12, elbow: -20, charge: -17 }[A.anim] || -20, dir = A.anim === 'elbow' ? -f.face : f.face, u = clamp((f.st - A.t[0]) / Math.min(0.12, A.t[1]), 0, 1), big = A.kd || A.weapon ? 1.35 : 0.85;
    g.save(); g.translate(0, k * Y); g.scale(dir, 1); g.globalAlpha = 0.5 * (1 - u * 0.75); g.lineCap = 'round'; g.strokeStyle = f.weapon === 'baton' ? '#9ff6ff' : '#fff6dc';
    if (A.anim === 'spin') { g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, k * 15, k * 4, 0, 0, TAU); g.stroke(); }
    else for (let i = 0; i < 3; i++) { g.lineWidth = (3.4 - i) * big; g.beginPath(); g.ellipse(0, 0, k * (15 - i * 1.4), k * (9 - i) * big, 0, -1.0 + i * 0.12, 0.5 - i * 0.2); g.stroke(); }
    g.restore();
  }
}

/* ---- the bot reads the marks and uses the new moves ----------------------------------------------------------- */
const __botThink = botThink;
botThink = function (h) {
  __botThink(h);
  const b = BOT.get(h), I = b.held, P = b.pressed;
  if (h.meter >= 100 && game.foes.filter((f) => !f.dead && Math.abs(f.x - h.x) < 120).length >= 2) P.special = true;
  if (h.state === 'grab' && h.knees >= 1 && game.foes.some((f) => f !== h.hold && !f.dead && (f.x - h.x) * h.face > 40)) { P.punch = P.kick = false; P.jump = true; }
  const z = game.zones.find((q) => q.t < q.delay && q.delay - q.t < 0.75 && inZone(h, q, 7)) || game.patches.find((q) => inZone(h, q, 4));
  if (z && canAct(h)) {
    I.left = I.right = I.up = I.down = false; P.punch = P.kick = P.jump = false;
    const wide = z.k === 'fire';
    if (wide) { if (z.z > 170) I.up = true; else I.down = true; }
    else { if (h.x >= z.x ? h.x < game.camX + W - 40 : h.x < game.camX + 40) I.right = true; else I.left = true; if (h.z > z.z ? h.z < Z1 - 6 : h.z < Z0 + 6) I.down = true; else I.up = true; }
  }
};
