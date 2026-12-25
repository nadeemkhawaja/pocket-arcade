/* ==========================================================================
   Show: a venue for every court, opponents that read the player, and
   slow-motion replays of the best points
   ========================================================================== */

/* ---- venues ------------------------------------------------------------------ */
const VENUES = {
  hard: { sky: '#ffffff', fog: 0xcfe9f8, hemi: [0xd8ecff, 0x5f7d4f, 0.72], sun: [0xfff1dc, 1.25, [-14, 30, 12]], fill: [0xbcd8ff, 0.32], stand: '#ffffff', ground: '#ffffff', expo: 1.08, crowd: ['#1f5fa8', '#ffffff', '#d9f23f'], lamp: 0.5, glow: 0.28 },
  grass: { sky: '#eef6ff', fog: 0xdcebf0, hemi: [0xe4f0ff, 0x6f8f4f, 0.82], sun: [0xfff6e6, 1.12, [-18, 26, 6]], fill: [0xcfe0ff, 0.3], stand: '#b9d8b0', ground: '#ffffff', expo: 1.05, crowd: ['#ffffff', '#efe6d2', '#2f7a46'], lamp: 0.4, glow: 0.28 },
  clay: { sky: '#ffd0a4', fog: 0xf6cfa6, hemi: [0xe9e4f2, 0x8a6a50, 0.62], sun: [0xffd9b0, 1.18, [-24, 17, 9]], fill: [0xc0b0ff, 0.34], stand: '#e8c9b0', ground: '#e9d9a8', expo: 1.06, crowd: ['#fff3e0', '#c65a34', '#23405e'], lamp: 0.6, glow: 0.34 },
  royal: { sky: '#120e2c', fog: 0x120e2c, hemi: [0x8f86d8, 0x2a2450, 0.42], sun: [0xf4ecff, 1.5, [-5, 32, 5]], fill: [0x8a6cff, 0.4], stand: '#5b54a0', ground: '#1c1a38', expo: 1.12, crowd: ['#4a3f86', '#d8b75a', '#8c7fd0'], lamp: 2.2, glow: 0.7, indoor: true }
};
const CROWD_NEUTRAL = ['#e9edf2', '#c9d2dc', '#8f9cad', '#4d5a6e', '#2e3a4c', '#d8c8b0', '#b78f7a'];

function buildVenue() {
  // the indoor arena: a lighting rig hung over the court, seen only on the Royal court
  const rig = new T3.Group();
  const bar = stdMat('#2a2648', 0.5, { metalness: 0.4 });
  const lamp = new T3.MeshBasicMaterial({ color: 0xfff6e0, toneMapped: false });
  const rail = (w, d, x, z) => { const m = new T3.Mesh(new T3.BoxGeometry(w, 0.35, d), bar); m.position.set(x, 19, z); rig.add(m); };
  for (const x of [-9, 9]) rail(0.35, 46, x, 0);
  for (const z of [-22, -11, 0]) rail(18, 0.35, 0, z);
  for (const x of [-9, 9]) for (let z = -21; z <= 2; z += 3.2) {
    const l = new T3.Mesh(new T3.BoxGeometry(0.9, 0.22, 1.5), lamp); l.position.set(x, 18.7, z); rig.add(l);
  }
  // hanging banners behind the far stand
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    const b = new T3.Mesh(new T3.PlaneGeometry(2.6, 7), new T3.MeshStandardMaterial({ color: i % 2 ? 0x6a45c8 : 0xc99a3a, roughness: 0.9, side: T3.DoubleSide }));
    b.position.set(i * 5.4 + Math.sign(i) * 4, 13.5, -30); rig.add(b);
  }
  rig.visible = false;
  world.scene.add(rig);
  world.rig = rig;
  // floor behind the near baseline, where the upright camera looks over the wall
  const ap = new T3.Mesh(new T3.PlaneGeometry(70, 24), new T3.MeshStandardMaterial({ roughness: 0.95 }));
  ap.rotation.x = -PI / 2; ap.position.set(0, -0.008, COURT.RUN_Z + 11.9); ap.receiveShadow = true;
  world.scene.add(ap);
  world.apron = ap;
}

function setVenue(key) {
  const V = VENUES[key] || VENUES.hard, S = SURFACES[key] || SURFACES.hard;
  world.sky.material.color.set(V.sky);
  world.scene.fog.color.setHex(V.fog);
  world.scene.fog.near = V.indoor ? 60 : 140;
  world.hemi.color.setHex(V.hemi[0]); world.hemi.groundColor.setHex(V.hemi[1]); world.hemi.intensity = V.hemi[2];
  world.sun.color.setHex(V.sun[0]); world.sun.intensity = V.sun[1]; world.sun.position.set(V.sun[2][0], V.sun[2][1], V.sun[2][2]);
  world.fill.color.setHex(V.fill[0]); world.fill.intensity = V.fill[1];
  world.renderer.toneMappingExposure = V.expo;
  world.standMat.color.set(V.stand);
  world.groundMat.color.set(V.ground);
  world.lampMat.emissiveIntensity = V.lamp;
  world.ballMesh.material.emissiveIntensity = V.glow;
  world.apron.material.color.set(S.outer);
  world.clouds.visible = world.sunSprite.visible = world.trunks.visible = world.crowns.visible = world.towers.visible = !V.indoor;
  world.rig.visible = !!V.indoor;
  for (const c of world.clouds.children) c.material.color.set(key === 'clay' ? '#ffdcc4' : '#ffffff');
  // supporters in the court's colours, sat in loose groups, among plainly dressed neighbours
  const c = world.crowd, col = new T3.Color(), dim = V.indoor ? 0.5 : 0.92;
  for (let i = 0; i < c.n; i++) {
    const x = c.data[i * 5], z = c.data[i * 5 + 2];
    const block = Math.sin(x * 0.55 + z * 0.35) + Math.sin(z * 0.42 - x * 0.2);
    const themed = Math.random() < (block > 0.5 ? 0.7 : 0.22);
    col.set(themed ? V.crowd[block > 1.1 ? 0 : randInt(0, 2)] : pick(CROWD_NEUTRAL)).multiplyScalar(dim);
    c.bodies.setColorAt(i, col);
    col.set(pick(SKIN_TONES)).multiplyScalar(dim); c.heads.setColorAt(i, col);
  }
  c.bodies.instanceColor.needsUpdate = c.heads.instanceColor.needsUpdate = true;
}

/** The stand behind the camera is taken out of the way whenever the camera sits over it. */
function showNearStand(on) {
  if (world.nearShown === on) return;
  world.nearShown = on;
  world.nearStand.visible = on; world.nearBoard.visible = on;
  if (world.crowd) world.crowd.frame = 5;
}

/* ---- reading the player --------------------------------------------------------- */
/** Remember which side the player favours. Mixing up directions keeps the opponent guessing. */
function noteHabit(team, x) {
  const side = clamp(x / 2.6, -1, 1);
  team.before = team.habit || 0;
  team.habit = lerp(team.habit || 0, side, 0.34);
}
function habitShift(team) {
  const L = team.level;
  return L && !game.doubles && game.mode === 'match' ? (team.habit || 0) * 1.7 * (L.read || 0) : 0;
}

/** From 1 (they were waiting for that shot) to -1 (caught leaning the wrong way). */
function habitRead(team, x) {
  const L = team.level;
  if (!L || !L.read || game.doubles || game.mode !== 'match' || Math.abs(x) < 0.5) return 0;
  return clamp((team.before || 0) * Math.sign(x), -1, 1) * L.read;
}

/* ---- replays --------------------------------------------------------------------- */
const REPLAY_MAX = 620;
const replay = { on: false, frames: [], i: 0, t: 0, since: 9, done: null, keep: null, side: 1, look: new T3.Vector3() };

function replayClear() { replay.frames.length = 0; }
function replayReset() { replay.on = false; replay.done = null; replay.since = 9; replayClear(); replayTag(false); }

function replayRecord(dt) {
  const g = game;
  if (g.mode !== 'match' || !settings.replays || (g.state !== 'rally' && g.state !== 'point' && !(g.state === 'serve' && g.serve && g.serve.stage !== 'ready'))) return;
  const b = g.ball, ps = [];
  for (const t of g.teams) for (const p of t.players) {
    const c = p.ath.cmd;
    ps.push({ x: p.x, z: p.z, yaw: p.yaw, cmd: { action: c.action, stroke: c.stroke, s: c.s, big: c.big, relaxed: c.relaxed, speed: c.speed, lx: c.lx, lz: c.lz, crouch: c.crouch, contactWorld: c.contactWorld } });
  }
  replay.frames.push({ dt, shots: g.rally ? g.rally.shots : 0, over: g.state === 'point', b: [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.live ? 1 : 0], ps });
  if (replay.frames.length > REPLAY_MAX) replay.frames.shift();
}

/** Aces, well-built winners and long rallies earn a second look, but never two points running. */
function replayWorthy(reason) {
  const g = game, r = g.rally;
  if (g.mode !== 'match' || !settings.replays || replay.frames.length < 50) return false;
  replay.since++;
  if (replay.since < 3) return false;
  return reason === 'ace' || (reason === 'winner' && r.shots >= 4) || r.shots >= 9;
}

function replayMaybe(winner, reason, done) {
  if (!replayWorthy(reason)) { done(); return; }
  const g = game, F = replay.frames;
  let end = F.findIndex((f) => f.over);
  end = Math.min(F.length - 1, (end < 0 ? F.length - 1 : end) + 22);
  let start = end, sum = 0;
  while (start > 0 && sum < 3.4) { sum += F[start].dt; start--; }
  replay.on = true; replay.since = 0; replay.done = done;
  replay.i = start; replay.end = end; replay.t = 0; replay.shots = F[start].shots;
  replay.side = g.teams[winner].side;
  const b = g.ball;
  replay.keep = [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.live, b.visible];
  replay.look.set(F[start].b[0], 1, F[start].b[2]);
  hideGuides();
  world.trailPts.length = 0;
  g.camMode = 'replay';
  replayApply(F[start], 0.001);
  camTargets(0); snapCamera(true);
  replayTag(true);
}

function replayApply(f, dt) {
  const b = game.ball;
  [b.x, b.y, b.z, b.vx, b.vy, b.vz] = f.b; b.live = !!f.b[6]; b.visible = true;
  let k = 0;
  for (const t of game.teams) for (const p of t.players) {
    const s = f.ps[k++];
    if (!s) continue;
    p.ath.root.position.set(s.x, 0, s.z); p.ath.root.rotation.y = s.yaw;
    Object.assign(p.ath.cmd, s.cmd);
    p.ath.cmd.look = p.lookV ? p.lookV.set(b.x, b.y, b.z) : null;
    p.ath.animate(dt);
  }
}

function replayUpdate(dt) {
  const F = replay.frames, left = replay.end - replay.i;
  // the finish plays slowest
  const rate = left < 62 ? 0.36 : 0.7;
  replay.t += dt * rate;
  let moved = 0;
  while (replay.i < replay.end && replay.t >= F[replay.i].dt) { replay.t -= F[replay.i].dt; moved += F[replay.i].dt; replay.i++; }
  const f = F[replay.i], n = F[Math.min(replay.i + 1, replay.end)], u = clamp(replay.t / Math.max(0.001, f.dt), 0, 1);
  replayApply(f, dt * rate);
  // glide between recorded frames so slow motion stays smooth
  const b = game.ball;
  b.x = lerp(f.b[0], n.b[0], u); b.y = lerp(f.b[1], n.b[1], u); b.z = lerp(f.b[2], n.b[2], u);
  let k = 0;
  for (const t of game.teams) for (const p of t.players) { const a = f.ps[k], c = n.ps[k]; k++; if (a && c) p.ath.root.position.set(lerp(a.x, c.x, u), 0, lerp(a.z, c.z, u)); }
  if (f.shots !== replay.shots) { replay.shots = f.shots; audio.hit(0.5, b.x, b.z < 0, 'drive'); }
  if (replay.i >= replay.end) replayStop();
}

function replayStop() {
  if (!replay.on) return;
  const g = game, b = g.ball, done = replay.done, K = replay.keep;
  replay.on = false; replay.done = null;
  [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.live, b.visible] = K;
  for (const t of g.teams) for (const p of t.players) { p.ath.root.position.set(p.x, 0, p.z); p.ath.root.rotation.y = p.yaw; }
  world.trailPts.length = 0;
  g.camMode = 'play'; snapCamera(true);
  replayTag(false);
  if (done) done();
}

function replayTag(on) {
  const el = $('replayTag');
  if (!el) return;
  el.hidden = !on;
  document.body.classList.toggle('replaying', on);
}

/** Court-level camera for replays, on the winner's side and clear of the umpire. */
function replayCamera(port) {
  const b = game.ball, L = replay.look;
  L.lerp(_gv.set(b.x * 0.75, clamp(b.y, 0.6, 2.2), b.z * 0.72), 0.12);
  if (port > 0.5) {
    // upright: low behind the winner, so hitter, ball and opponent stay in one tall frame
    const w = game.teams.find((t) => t.side === replay.side).players[0].ath.root.position;
    camRig.tp.set(w.x * 0.7 - replay.side * 1.1, 3.3, replay.side * 18.4);
    camRig.tl.set(lerp(w.x, L.x, 0.5), 0.9, L.z * 0.4);
    return 58;
  }
  camRig.tp.set(-8.9, 2.5, replay.side * 15.5);
  camRig.tl.copy(L);
  return 42;
}
