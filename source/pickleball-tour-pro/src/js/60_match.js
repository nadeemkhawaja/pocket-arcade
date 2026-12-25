/* ============================================================================
   6. THE MATCH: rules, ball flight, timing, and four players who think
   Every hit computes the ball's whole flight in advance. Players then choose
   where and when to meet it, so rallies are won by placement, pace and errors.
   ============================================================================ */
const GRAV = 19.8, BALL_R = 0.13, BOUNCE = 0.61, NET_H = 0.93;
const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);
const randN = (a, b) => a + Math.random() * (b - a);

const store = {
  get(k, d) { try { const v = localStorage.getItem('pickleTour.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('pickleTour.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
};
const opts = Object.assign({ format: 'doubles', diff: 'pro', points: 11, venue: 'stadium', gender: 'female', kit: 0, autoRun: true, voice: true, sound: true, cam: 0, shake: true }, store.get('opts', {}));
function saveOpts() { store.set('opts', opts); }

/* speed in metres a second, delay before reacting, error rate, and how often the open court is chosen */
const LEVELS = {
  rookie: { name: 'CLUB', rating: '3.5', speed: 4.6, react: 0.24, err: 0.074, smart: 0.3, pace: 0.88, win: 1.35 },
  pro:    { name: 'PRO', rating: '4.5', speed: 6, react: 0.16, err: 0.042, smart: 0.65, pace: 1.03, win: 0.95 },
  champ:  { name: 'MASTER', rating: '5.5', speed: 6.7, react: 0.13, err: 0.032, smart: 0.8, pace: 1.09, win: 0.85 }
};
const PARTNER = { speed: 5.7, react: 0.2, err: 0.06, smart: 0.5, pace: 1 };
const USER_SPEED = 7.2;

window.gameState = {
  screen: 'menu', active: false, paused: false, venue: 'stadium', format: 'doubles', diff: 'pro', autoRun: true, camMode: 0, camShake: 0, cheerTimer: 0,
  scoreYou: 0, scoreCPU: 0, target: 11, servingTeam: 'you', serverNum: 2, phase: 'pre-serve', shotCount: 0, bounces: 0, lastHitter: 'you', smashMeter: 0,
  right: { you: 0, cpu: 0 }, server: 0, rt: 0, slow: 0, heat: 0, forced: false, box: -1, tour: null, rivals: ['REX', 'LENA'], level: LEVELS.pro,
  serveBar: 0, serveT: 0, owner: null, plans: {}, path: null, queued: null, swingLock: 0, stats: null, later: [], bot: null, judge: false,
  ball: { pos: new THREE.Vector3(2.2, 1.1, 10.2), vel: new THREE.Vector3(), spinX: 0, tx: 0, tz: 0, from: 0 }
};
const gs = window.gameState;
const inputDir = { up: false, down: false, left: false, right: false };
const stick = { x: 0, z: 0 };                 // the thumb stick, -1 to 1
function moveInput() {
  const x = (inputDir.right ? 1 : 0) - (inputDir.left ? 1 : 0) + stick.x, z = (inputDir.down ? 1 : 0) - (inputDir.up ? 1 : 0) + stick.z, m = Math.hypot(x, z);
  return m > 1 ? { x: x / m, z: z / m } : { x, z };
}
function newStats() { return { winners: 0, faults: 0, aces: 0, perfect: 0, swings: 0, longest: 0, rally: 0, rivalFaults: 0 }; }
function after(s, fn) { gs.later.push({ t: s, fn }); }
const teamOf = (a) => (a.isPlayerSide ? 'you' : 'cpu');
const other = (t) => (t === 'you' ? 'cpu' : 'you');
const mates = (t) => (t === 'you' ? [pUser, pPartner] : [pCPU1, pCPU2]).slice(0, gs.format === 'doubles' ? 2 : 1);
const everyone = () => mates('you').concat(mates('cpu'));
const brain = (a) => (a.isPlayerSide ? PARTNER : gs.level);

/* ---- score and serving -------------------------------------------------------------------------- */
function getScoreString() {
  const s = gs.servingTeam === 'you' ? gs.scoreYou : gs.scoreCPU, r = gs.servingTeam === 'you' ? gs.scoreCPU : gs.scoreYou;
  return gs.format === 'doubles' ? `${s} - ${r} - ${gs.serverNum}` : `${s} - ${r}`;
}
/** Who stands on the right: in doubles partners swap only when their own serve wins a point; in singles the score decides. */
function rightIdx(team) { return gs.right[team]; }
function serverSide() {   // +1 when serving from the right-hand box
  if (gs.format === 'singles') return (gs.servingTeam === 'you' ? gs.scoreYou : gs.scoreCPU) % 2 === 0 ? 1 : -1;
  return gs.server === rightIdx(gs.servingTeam) ? 1 : -1;
}
function serverOf() { return mates(gs.servingTeam)[gs.format === 'singles' ? 0 : gs.server]; }
function receiverOf() {
  const t = other(gs.servingTeam), m = mates(t); if (m.length === 1) return m[0];
  return m[(serverSide() > 0) === (rightIdx(t) === 0) ? 0 : 1];
}
function placeAthlete(a, x, z) { a.mesh.position.set(x, 0, z); a.vx = a.vz = 0; a.prep = 0; a.mood = null; a.whiff = 0; }

function resetServePositions() {
  if (!pUser) return;
  gs.phase = 'pre-serve'; gs.shotCount = 0; gs.bounces = 0; gs.owner = null; gs.plans = {}; gs.path = null; gs.queued = null; gs.judge = false; gs.serveT = 0; gs.swingLock = 0.25;
  const dbl = gs.format === 'doubles';
  pPartner.mesh.visible = dbl; pCPU2.mesh.visible = dbl;
  const sv = serverOf(), rc = receiverOf(), side = serverSide();
  for (const team of ['you', 'cpu']) {
    const d = team === 'you' ? 1 : -1;                          // z direction of that half; its right-hand box is at x = +d
    for (const a of mates(team)) {
      const isS = a === sv, isR = a === rc, mine = isS || isR ? side : -side;
      // servers wait at the baseline, so does the receiver; only the receiver's partner may stand at the kitchen
      placeAthlete(a, d * mine * 2.4, d * (isS ? HALF_L + 0.45 : isR ? HALF_L + 0.2 : team === gs.servingTeam ? HALF_L - 0.5 : KITCHEN_Z + 0.55));
    }
  }
  const d = sv.isPlayerSide ? 1 : -1;
  gs.ball.pos.set(sv.mesh.position.x + d * 0.42, 0.95, sv.mesh.position.z - d * 0.4);
  gs.ball.vel.set(0, 0, 0); gs.ball.spinX = 0; ballMesh.position.copy(gs.ball.pos); trailReset();
  targetRing.visible = false; cueRing.visible = false;
  if (sv !== pUser) after(1.25, () => { if (gs.phase === 'pre-serve') serve(sv, randN(0.25, 0.9), 0); });
  hudDirty = true;
}

function serve(a, quality, aim) {
  const d = a.isPlayerSide ? -1 : 1, box = a.mesh.position.x >= 0 ? -1 : 1;
  gs.phase = 'rally'; gs.box = box; gs.shotCount = 0; gs.stats.rally = 1;
  const b = a === pUser ? null : brain(a), miss = b && Math.random() < b.err * 0.35;
  const tx = box * clampN(2.5 + aim * box * 1.9 + randN(-0.3, 0.3), 0.55, 4.6), tz = d * (miss ? randN(11.4, 12) : 7 + quality * 3.1);
  const start = new THREE.Vector3(a.mesh.position.x - d * 0.42, 0.8, a.mesh.position.z + d * 0.45);
  strike(a, start, tx, tz, 1.22 - quality * 0.24, 0, 'serve', quality);
}

/* ---- ball flight ----------------------------------------------------------------------------------- */
/** The shortest flight time at or above T that still clears the net. */
function clearNet(s, tz, T, gap) {
  if (s.z * tz >= 0) return T;
  for (let i = 0; i < 60; i++, T += 0.03) { const tn = T * (s.z / (s.z - tz)), vy = (BALL_R - s.y) / T + 0.5 * GRAV * T; if (s.y + vy * tn - 0.5 * GRAV * tn * tn > NET_H + BALL_R + gap) return T; }
  return T;
}
function launchTo(s, tx, tz, T, spin) {
  const b = gs.ball;
  b.pos.copy(s); b.spinX = spin || 0; b.vel.set((tx - s.x) / T - b.spinX * T / 2, (BALL_R - s.y) / T + 0.5 * GRAV * T, (tz - s.z) / T); b.tx = tx; b.tz = tz;
}
function stepBall(b, dt) {
  b.vel.y -= GRAV * dt; b.vel.x += b.spinX * dt; b.pos.addScaledVector(b.vel, dt);
  if (b.pos.y <= BALL_R && b.vel.y < 0) { b.pos.y = BALL_R; b.vel.y = -b.vel.y * BOUNCE; b.vel.x *= 0.86; b.vel.z *= 0.8; b.spinX *= 0.3; return true; }
  return false;
}
/** Every moment of the coming flight, up to the second bounce. */
function predict() {
  const b = { pos: gs.ball.pos.clone(), vel: gs.ball.vel.clone(), spinX: gs.ball.spinX }, out = []; let n = gs.bounces;
  for (let i = 1; i < 260; i++) { const z0 = b.pos.z; if (stepBall(b, 1 / 60)) n++; if (n >= 2) break; if (z0 * b.pos.z < 0 && b.pos.y < NET_H && Math.abs(b.pos.x) < HALF_W + 0.4) break; out.push({ t: gs.rt + i / 60, x: b.pos.x, y: b.pos.y, z: b.pos.z, n, v: Math.hypot(b.vel.x, b.vel.z) }); }
  return out;
}
const isOut = (x, z) => Math.abs(x) > HALF_W + 0.18 || Math.abs(z) > HALF_L + 0.18;
function serveGood(x, z) { return !isOut(x, z) && Math.abs(z) > KITCHEN_Z + 0.08 && x * gs.box > -0.15; }

/** The best place for one player to meet the ball: legal, comfortable, and within reach if possible. */
function planFor(a, speed, react) {
  const d = a.isPlayerSide ? 1 : -1, must = gs.shotCount < 2, p = a.mesh.position, start = gs.rt + react; let best = null;
  for (let i = 0; i < gs.path.length; i += 2) {
    const q = gs.path[i];
    if (q.z * d < 0.35 || q.y < 0.28 || q.y > 2.45 || (must && q.n < 1)) continue;
    for (const hand of [1, -1]) {                               // forehand, then backhand
      const sx = q.x - d * hand * (hand > 0 ? 0.55 : 0.45), sz = Math.max(q.z + d * 0.42, -99) * 1, z = d > 0 ? sz : q.z - 0.42;
      if (q.n < 1 && Math.abs(z) < KITCHEN_Z + 0.2) continue;   // no volleys from the kitchen
      const need = Math.max(0, Math.hypot(sx - p.x, z - p.z) - 0.25) / speed, late = need - Math.max(0, q.t - start);
      const cost = (late > 0 ? 6 + late * 14 : 0) + Math.abs(q.y - 1.05) * 0.75 + (hand < 0 ? 0.22 : 0) + (q.t - gs.rt) * 0.5 + (q.y < 0.5 ? 0.6 : 0) + (q.y > 1.7 && q.n < 1 ? -0.5 : 0);
      if (!best || cost < best.cost) best = { t: q.t, x: q.x, y: q.y, z: q.z, v: q.v, n: q.n, sx, sz: z, hand, late, cost, start };
    }
  }
  return best;
}
/** After every hit, the receiving team decides whose ball it is. */
function assignBall() {
  gs.path = predict(); gs.plans = {}; gs.owner = null; gs.queued = null;
  const team = other(gs.lastHitter), land = gs.path.find((q) => q.n === 1), b = gs.ball;
  gs.landing = land ? { x: land.x, z: land.z, out: gs.shotCount === 0 ? !serveGood(land.x, land.z) : isOut(land.x, land.z) } : null;
  const m = mates(team), must = gs.shotCount === 0 ? receiverOf() : null;
  for (const a of m) {
    if (must && a !== must) continue;
    const pl = a === pUser ? planFor(a, USER_SPEED, 0.05) : planFor(a, brain(a).speed, brain(a).react);
    if (!pl) continue;
    if (a === pUser) pl.cost -= 0.35;                           // a shared ball is yours
    gs.plans[a.id] = pl;
    if (!gs.owner || pl.cost < gs.plans[gs.owner.id].cost) gs.owner = a;
  }
  // players leave a ball that is sailing out, and better players judge it more often
  gs.judge = false;
  if (gs.landing && gs.landing.out && gs.owner && gs.owner !== pUser) { const over = Math.max(Math.abs(b.tx) - HALF_W, Math.abs(b.tz) - HALF_L); gs.judge = Math.random() < clampN(over * 1.3, 0, 1) * (0.45 + brain(gs.owner).smart * 0.6); }
  if (gs.landing) { targetRing.position.set(gs.landing.x, 0.045, gs.landing.z); targetRing.visible = true; targetRing.material.color.setHex(gs.landing.out ? 0xff4a5a : 0xffd000); }
  hudDirty = true;
}

/* ---- hitting --------------------------------------------------------------------------------------------- */
const contactPos = new THREE.Vector3();
function strike(a, from, tx, tz, T, spin, type, quality) {
  a.swing = 0.66; a.swingType = type === 'smash' ? 'erne' : type === 'serve' ? 'dink' : type; a.prep = 0;
  a.swingHand = type === 'serve' ? 1 : ((from.x - a.mesh.position.x) * (a.isPlayerSide ? 1 : -1) >= -0.05 ? 1 : -1);
  sfx.playPaddlePop(type === 'smash' ? 'erne' : type, quality || 1);
  spawnBurst(from, type === 'erne' || type === 'smash' ? 0xffd000 : type === 'dink' ? 0x7fe3ff : 0xeaff7a, type === 'erne' || type === 'smash' ? 14 : 6);
  gs.lastHitter = teamOf(a); gs.bounces = 0; gs.lastShot = type; gs.lastBy = a;
  launchTo(from, tx, tz, T, spin); assignBall();
}
/** Launch a chosen shot. err is null, 'net' or 'out' for a mistake. */
function playShot(a, type, tx, tz, o) {
  const d = a.isPlayerSide ? -1 : 1, s = contactPos.copy(gs.ball.pos); s.y = Math.max(0.3, s.y);
  gs.shotCount++; gs.stats.rally++;
  const dist = Math.abs(tz * d - s.z * d), pace = o.pace || 1;
  let T = type === 'dink' ? 0.62 + dist * 0.045 : type === 'lob' ? 1.62 : type === 'erne' ? dist / 27 : type === 'smash' ? dist / (22 * pace) : dist / (18.5 * pace);
  if (type !== 'lob') T = Math.max(T, 0.34);
  if (o.err === 'out') tz = d * (HALF_L + randN(0.5, 1.9));
  if (o.err === 'wide') tx = Math.sign(tx || 1) * (HALF_W + randN(0.35, 1.2));
  if (o.err === 'net') { // driven low into the tape
    const vz = (tz - s.z) / T, tn = -s.z / vz, y = randN(0.3, 0.78); a.swing = 0.66;
    strike(a, s, tx, tz, T, 0, type, 0.8);
    gs.ball.vel.y = (y - s.y) / tn + 0.5 * GRAV * tn; gs.path = predict(); gs.plans = {}; gs.owner = null; targetRing.visible = false; return;
  }
  T = clearNet(s, tz, T, type === 'dink' ? 0.14 : type === 'lob' ? 0.5 : 0.1);
  strike(a, s, tx, tz, T, o.spin || 0, type, o.quality || 1);
}

/** Rivals and your partner: read the court, choose a shot, sometimes miss. */
function aiShot(a, pl, stretch) {
  const heat = gs.heat; gs.heat = 0;                            // a perfectly struck ball is harder to control
  const B = brain(a), d = a.isPlayerSide ? -1 : 1, foes = mates(other(teamOf(a))), y = gs.ball.pos.y, me = Math.abs(a.mesh.position.z), near = me < KITCHEN_Z + 1.9;
  const deepFoe = foes.every((f) => Math.abs(f.mesh.position.z) > 6.6), netFoe = foes.every((f) => Math.abs(f.mesh.position.z) < 5.6), high = y > 1.25 && near, r = Math.random();
  let type = 'drive';
  if (y > 1.75) type = 'smash';
  else if (high) type = 'drive';
  else if (near) type = r < (netFoe ? 0.66 : 0.38) ? 'dink' : r > 0.93 && netFoe ? 'lob' : 'drive';
  else if (netFoe && gs.shotCount >= 1) type = r < 0.42 ? 'dink' : r < 0.52 ? 'lob' : 'drive';
  if (y < 0.5 && type === 'drive' && near) type = 'dink';
  // aim for the gap that is farthest from anyone, or somewhere ordinary
  let tx = randN(-3.6, 3.6);
  if (Math.random() < B.smart) { let bd = -1; for (const c of [-4.1, -2.4, 0, 2.4, 4.1]) { const g = Math.min(...foes.map((f) => Math.abs(f.mesh.position.x - c))) + randN(0, 0.9); if (g > bd) { bd = g; tx = c + randN(-0.4, 0.4); } } }
  const tz = d * (type === 'dink' ? randN(1.5, 3.1) : type === 'lob' ? randN(8.6, 10.3) : type === 'smash' ? randN(5, 9) : deepFoe && Math.random() < 0.3 ? randN(4.4, 6.5) : randN(6.8, 10.1));
  const pr = B.err * (1 + heat + 1.6 * stretch + (pl.v > 13 ? 0.8 : 0) + (y < 0.5 ? 0.5 : 0) + (type === 'dink' ? -0.25 : type === 'smash' ? 0.2 : 0) + Math.min(1, gs.shotCount * 0.03));
  const e = Math.random() < pr ? (Math.random() < 0.48 ? 'net' : Math.random() < 0.6 ? 'out' : 'wide') : null;
  gs.forced = !!e && heat > 0;
  playShot(a, type, tx, tz, { err: e, pace: B.pace * randN(0.86, 1.02) * (1 - stretch * 0.25), spin: type === 'drive' ? randN(-1.6, 1.6) : 0, quality: 1 });
}

/** Your button press. Early presses wait for the ball; the closer to the moment, the better the shot. */
function userSwing(type) {
  type = type || 'drive';
  if (!gs.active || gs.paused || gs.bot === 'off') return;
  sfx.init();
  if (type === 'erne' && gs.smashMeter < 100) type = 'drive';
  if (gs.phase === 'pre-serve') {
    if (gs.swingLock > 0 || serverOf() !== pUser) return;
    const v = gs.serveBar, q = 1 - Math.abs(v), W0 = gs.level.win;                       // the marker's distance from the middle
    let t; if (q > 1 - 0.16 * W0) { t = 1; gs.stats.perfect++; feedback('PERFECT SERVE', '#c8ff3a'); } else t = 0.2 + q * 0.55;
    serve(pUser, t, moveInput().x);
    return;
  }
  if (gs.phase !== 'rally' || gs.lastHitter === 'you' || gs.swingLock > 0) return;
  const pl = gs.plans[pUser.id], W = 1;
  if (gs.owner !== pUser || !pl) { // your partner has this one, unless it is right beside you
    if (!(pl && Math.hypot(pUser.mesh.position.x - pl.sx, pUser.mesh.position.z - pl.sz) < 1.1)) return;
    gs.owner = pUser;
  }
  const e = gs.rt - pl.t;
  if (e < -0.62 * W) { pUser.whiff = 0.3; feedback('TOO EARLY', '#ffb03a'); gs.swingLock = 0.3; pUser.swing = 0.6; pUser.swingType = 'drive'; return; }
  gs.queued = { type, e };
}
/** Carries out a queued swing as soon as the ball is there to be hit. */
function resolveUserSwing() {
  const q = gs.queued, pl = gs.plans[pUser.id]; if (!q || !pl) return;
  const win = gs.level.win, early = 0.15 * win;
  if (gs.rt < pl.t - (q.e < 0 ? Math.min(-q.e, early) : 0)) return;
  const b = gs.ball.pos, p = pUser.mesh.position, must = gs.shotCount < 2, kitchen = Math.abs(p.z) <= KITCHEN_Z + 0.1;
  if (gs.bounces === 0 && (must || kitchen)) {
    if (gs.autoRun) return;                                       // the assist lets it bounce for you
    gs.queued = null; gs.stats.faults++;
    finishRally('cpu', must ? 'LET IT BOUNCE' : 'KITCHEN FAULT', must ? 'The serve and the return must both bounce' : 'No volleys from inside the kitchen'); return;
  }
  gs.queued = null; gs.stats.swings++;
  // a slightly late swing still catches the ball beside or just behind you, with a weaker shot
  const late = clampN(q.e, 0, 0.24 * win), slack = late * Math.hypot(gs.ball.vel.x, gs.ball.vel.z), reach = Math.max(0, Math.hypot(b.x - p.x, b.z - p.z) - slack);
  if (reach > 2.15 || b.y > 2.7) { pUser.swing = 0.66; pUser.swingType = q.type; gs.swingLock = 0.35; feedback('OUT OF REACH', '#ff7a7a'); return; }
  const ae = Math.abs(q.e), inp = moveInput(), d = -1; let grade, scatter, pace, err = null;
  if (ae < 0.075 * win && reach < 1.5) { grade = 'PERFECT'; scatter = 0.12; pace = 1.2; gs.stats.perfect++; }
  else if (ae < 0.2 * win && reach < 1.8) { grade = 'GOOD'; scatter = 0.45; pace = 1.03; }
  else { grade = q.e < 0 ? 'EARLY' : 'LATE'; scatter = 1; pace = 0.86; const pr = (0.07 + (ae - 0.2) * 0.3 + (reach > 1.8 ? 0.1 : 0)) / win; if (Math.random() < pr) err = Math.random() < 0.5 ? 'net' : 'out'; }
  let type = q.type; if (type === 'drive' && b.y > 1.7) type = 'smash';
  // aim with the stick; with no aim, go to the more open half
  const foes = mates('cpu'), open = foes.length > 1 ? 0 : foes[0].mesh.position.x > 0 ? -2.2 : 2.2;
  let tx = Math.abs(inp.x) > 0.25 ? inp.x * 4.15 : open + randN(-0.8, 0.8);
  tx += (q.e < 0 ? -1 : 1) * (pl.hand > 0 ? 1 : -1) * Math.min(0.9, ae * 3) + randN(-scatter, scatter);
  const depth = -inp.z;                                         // up is deeper
  let tz = type === 'dink' ? 2.3 + depth * 0.8 : type === 'lob' ? 9.5 + depth * 0.7 : type === 'smash' || type === 'erne' ? 7 + depth * 2 : 8.4 + depth * 1.7;
  tz += randN(-scatter, scatter) * (type === 'dink' ? 0.35 : 0.8);
  if (type === 'erne') { gs.smashMeter = 0; gs.camShake = 0.35; gs.slow = 0.22; pace = 1; err = null; feedback('POWER SHOT', '#ffd000'); }
  else { gs.smashMeter = Math.min(100, gs.smashMeter + (grade === 'PERFECT' ? 26 : grade === 'GOOD' ? 14 : 5)); feedback(grade + (type === 'smash' ? ' SMASH' : ''), grade === 'PERFECT' ? '#c8ff3a' : grade === 'GOOD' ? '#7fe3ff' : '#ffb03a'); if (type === 'smash' || grade === 'PERFECT') gs.camShake = Math.max(gs.camShake, 0.1); }
  gs.heat = type === 'erne' ? 4 : grade === 'PERFECT' ? 0.7 : 0; gs.forced = false;
  playShot(pUser, type, clampN(tx, -4.75, 4.75), d * clampN(tz, 1.2, 10.75), { err, pace, spin: type === 'drive' ? inp.x * 1.8 : 0, quality: grade === 'PERFECT' ? 1.12 : 0.98 });
}

/* ---- points and games ------------------------------------------------------------------------------------- */
function finishRally(winner, title, reason) {
  if (gs.phase === 'dead') return;
  gs.phase = 'dead'; gs.cheerTimer = 1.8; gs.queued = null; targetRing.visible = false; cueRing.visible = false;
  gs.stats.longest = Math.max(gs.stats.longest, gs.stats.rally);
  sfx.playCrowdRoar(winner === 'you');
  for (const a of everyone()) a.mood = teamOf(a) === winner ? 'win' : 'lose';
  const scored = winner === gs.servingTeam, t = gs.servingTeam; let sub = reason;
  if (scored) {
    if (winner === 'you') gs.scoreYou++; else gs.scoreCPU++;
    if (gs.format === 'doubles') gs.right[t] = 1 - gs.right[t];
    sub += winner === 'you' ? '  +1 for you' : '  +1 for them';
  } else if (gs.format === 'doubles' && gs.serverNum === 1) { gs.serverNum = 2; gs.server = 1 - gs.server; sub += '  Second server'; }
  else { gs.servingTeam = winner; gs.serverNum = 1; gs.server = gs.format === 'doubles' ? gs.right[winner] : 0; sub += winner === 'you' ? '  Your serve' : '  Their serve'; }
  showCallout(title, sub, 1900, winner === 'you');
  hudDirty = true;
  const top = Math.max(gs.scoreYou, gs.scoreCPU), lead = Math.abs(gs.scoreYou - gs.scoreCPU);
  if (top >= gs.target && lead >= 2) {
    spawnConfetti(gs.scoreYou > gs.scoreCPU); sfx.speak(`Game. ${gs.scoreYou} to ${gs.scoreCPU}`); gs.slow = 0.5; after(2.3, matchOver);
  } else after(1.9, () => { resetServePositions(); sfx.speak(getScoreString().replace(/ - /g, ', ')); });
}
function pointByBall(kind) {   // the ball decided the rally: who last hit it, and how
  const hitter = gs.lastHitter, S = gs.stats, mine = gs.lastBy === pUser;
  if (kind === 'good') {
    const ace = gs.shotCount === 0; if (mine) { if (ace) S.aces++; else S.winners++; }
    finishRally(hitter, ace ? 'ACE!' : gs.lastShot === 'erne' ? 'UNSTOPPABLE!' : gs.lastShot === 'smash' ? 'SMASH WINNER!' : gs.lastShot === 'dink' ? 'DROP WINNER!' : 'WINNER!', hitter === 'you' ? (mine ? 'Great shot.' : 'Your partner finds the gap.') : 'Too good from them.');
  } else {
    const forced = hitter === 'cpu' && gs.forced; if (mine) S.faults++; else if (forced) S.winners++; else if (hitter === 'cpu') S.rivalFaults++;
    finishRally(other(hitter), kind === 'net' ? 'INTO THE NET' : kind === 'kitchen' ? 'SHORT SERVE' : kind === 'box' ? 'WRONG BOX' : 'OUT!', kind === 'kitchen' ? 'A serve must land past the kitchen.' : kind === 'box' ? 'A serve goes to the far diagonal box.' : hitter === 'you' ? (mine ? 'Your error.' : 'Your partner misses.') : forced ? 'You forced the error.' : 'Their error.');
  }
}

/* ---- movement ------------------------------------------------------------------------------------------------ */
function walkTo(a, x, z, speed, dt) {
  const p = a.mesh.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), want = d < 0.04 ? 0 : Math.min(speed, d * 9), k = Math.min(1, dt * 11);
  a.vx += ((d ? dx / d * want : 0) - a.vx) * k; a.vz += ((d ? dz / d * want : 0) - a.vz) * k;
  p.x += a.vx * dt; p.z += a.vz * dt; clampAthlete(a);
}
function clampAthlete(a) {
  const p = a.mesh.position, d = a.isPlayerSide ? 1 : -1; p.x = clampN(p.x, -HALF_W - 1.7, HALF_W + 1.7); const z = clampN(p.z * d, 0.55, HALF_L + 2.6); p.z = z * d;
}
/** Where a player waits when the ball is not theirs. */
function homeSpot(a) {
  const t = teamOf(a), d = a.isPlayerSide ? 1 : -1, m = mates(t), up = gs.shotCount >= 2 || (gs.shotCount === 1 && gs.servingTeam !== t);
  const b = gs.ball.pos.x * 0.16, z = d * (up ? KITCHEN_Z + 0.6 : HALF_L - 0.3);
  if (m.length === 1) return [b * 1.6, d * (up ? 6.4 : HALF_L - 0.1)];
  const mate = m[0] === a ? m[1] : m[0], s = a.mesh.position.x === mate.mesh.position.x ? 1 : Math.sign(a.mesh.position.x - mate.mesh.position.x);
  return [s * 2.35 + b, z];
}
function moveAthletes(dt) {
  for (const a of everyone()) {
    const pl = gs.owner === a ? gs.plans[a.id] : null, team = teamOf(a), incoming = gs.phase === 'rally' && gs.lastHitter !== team;
    const due = pl ? pl.t - gs.rt : 9; a.prep += ((incoming && pl && due < 0.62 && due > -0.1 ? 1 : 0) - a.prep) * Math.min(1, dt * 12); a.prepHand = pl ? pl.hand : 1;
    if (a === pUser) { moveUser(a, pl, due, dt); continue; }
    if (gs.phase !== 'rally') { walkTo(a, a.mesh.position.x, a.mesh.position.z, 0, dt); continue; }
    const B = brain(a);
    if (incoming && pl && !gs.judge) {
      if (gs.rt >= pl.start) walkTo(a, pl.sx, pl.sz, B.speed, dt); else walkTo(a, a.mesh.position.x, a.mesh.position.z, 0, dt);
      if (gs.rt >= pl.t) {
        const off = Math.hypot(a.mesh.position.x - pl.sx, a.mesh.position.z - pl.sz);
        gs.owner = null;
        if (off < 1.15) aiShot(a, pl, clampN(off / 1.15, 0, 1)); else { a.swing = 0.66; a.swingType = 'drive'; }
      }
    } else { const h = homeSpot(a); walkTo(a, h[0], h[1], B.speed * 0.8, dt); }
  }
}
function moveUser(a, pl, due, dt) {
  const i = moveInput(), used = Math.hypot(i.x, i.z) > 0.2, live = gs.phase === 'rally', incoming = live && gs.lastHitter === 'cpu', p = a.mesh.position;
  if (gs.phase === 'pre-serve') {   // the server may slide along their own half of the baseline
    if (serverOf() === a && used) { const s = Math.sign(p.x) || 1; walkTo(a, clampN(p.x + i.x, s > 0 ? 0.4 : -4.6, s > 0 ? 4.6 : -0.4), p.z, 3.4, dt); gs.ball.pos.x = p.x + 0.42; } else walkTo(a, p.x, p.z, 0, dt);
    return;
  }
  if (!live) { walkTo(a, p.x, p.z, 0, dt); return; }
  // as the ball arrives the stick aims instead of dragging you off it
  const planted = gs.autoRun && incoming && pl && due < 0.65;
  if (used && !planted) { const k = Math.min(1, dt * 13); a.vx += (i.x * USER_SPEED - a.vx) * k; a.vz += (i.z * USER_SPEED - a.vz) * k; p.x += a.vx * dt; p.z += a.vz * dt; clampAthlete(a); return; }
  if (gs.autoRun && incoming && pl && !(gs.landing && gs.landing.out)) { walkTo(a, pl.sx, pl.sz, USER_SPEED, dt); return; }
  if (gs.autoRun) { const h = homeSpot(a); walkTo(a, h[0], h[1], USER_SPEED * 0.62, dt); } else walkTo(a, p.x, p.z, 0, dt);
}

/* ---- one step of play ------------------------------------------------------------------------------------------ */
function stepPlay(dt) {
  gs.rt += dt; gs.swingLock = Math.max(0, gs.swingLock - dt);
  for (const l of gs.later.slice()) { l.t -= dt; if (l.t <= 0) { gs.later.splice(gs.later.indexOf(l), 1); l.fn(); } }
  if (!gs.active) return;
  if (gs.phase === 'pre-serve') { gs.serveT += dt; gs.serveBar = Math.sin(gs.serveT * 3.1); }
  if (gs.bot === 'play') botUser(dt);
  moveAthletes(dt);
  resolveUserSwing();
  if (gs.phase === 'rally' || (gs.phase === 'dead' && gs.ball.vel.lengthSq() > 0)) stepLiveBall(dt);
  if (gs.phase === 'pre-serve') { const s = serverOf(), d = s.isPlayerSide ? 1 : -1; gs.ball.pos.set(s.mesh.position.x + d * 0.42, 0.92 + Math.abs(Math.sin(gs.serveT * 4.2)) * 0.12, s.mesh.position.z - d * 0.42); }
  ballMesh.position.copy(gs.ball.pos); ballMesh.rotation.x += gs.ball.vel.z * dt * 1.2; ballMesh.rotation.z -= gs.ball.vel.x * dt * 1.2;
}
function stepLiveBall(dt) {
  const b = gs.ball, z0 = b.pos.z, y0 = b.pos.y, live = gs.phase === 'rally', bounced = stepBall(b, dt);
  // the net is solid
  if (z0 * b.pos.z < 0 && Math.abs(b.pos.x) < HALF_W + 0.45) {
    const u = Math.abs(z0) / (Math.abs(z0) + Math.abs(b.pos.z)), y = y0 + (b.pos.y - y0) * u;
    if (y < NET_H) { b.pos.z = Math.sign(z0) * 0.14; b.vel.z *= -0.12; b.vel.x *= 0.3; b.vel.y = Math.min(b.vel.y, 0) * 0.3; b.spinX = 0; sfx.playNet(); if (live) { pointByBall('net'); return; } }
  }
  if (!bounced) return;
  gs.bounces++; if (Math.abs(b.vel.y) > 0.8) { sfx.playBounce(); if (live) spawnBurst(b.pos, 0xffffff, 4); }
  if (!live) return;
  if (gs.bounces === 1) {
    if (isOut(b.pos.x, b.pos.z)) pointByBall('out');
    else if (gs.shotCount === 0 && !serveGood(b.pos.x, b.pos.z)) pointByBall(Math.abs(b.pos.z) <= KITCHEN_Z + 0.08 ? 'kitchen' : 'box');
  } else if (gs.bounces >= 2) pointByBall('good');
}

/* A stand-in for the person playing, used by the demo behind the menu and for measuring balance. */
const BOT = { sigma: 0.09, aim: 0.6, press: null, key: 0 };
function botUser() {
  if (gs.phase === 'pre-serve') { if (serverOf() === pUser && gs.serveT > 0.9 && Math.abs(gs.serveBar) < 0.35) userSwing('drive'); return; }
  const pl = gs.plans[pUser.id]; stick.x = stick.z = 0;
  if (gs.phase !== 'rally' || gs.owner !== pUser || !pl || (gs.landing && gs.landing.out)) { BOT.press = null; return; }
  if (BOT.key !== pl.t) { BOT.key = pl.t; BOT.press = pl.t + (Math.random() + Math.random() + Math.random() - 1.5) * 1.7 * BOT.sigma; BOT.ax = Math.random() < BOT.aim ? (Math.random() < 0.5 ? -1 : 1) * randN(0.5, 1) : 0; }
  if (pl.t - gs.rt < 0.45) stick.x = BOT.ax;
  if (BOT.press !== null && gs.rt >= BOT.press) { BOT.press = null; const near = pUser.mesh.position.z < KITCHEN_Z + 1.9, r = Math.random(); userSwing(gs.smashMeter >= 100 ? 'erne' : pl.y > 1.2 ? 'drive' : near && r < 0.5 ? 'dink' : r > 0.95 ? 'lob' : 'drive'); }
}
