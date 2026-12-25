/* ============================================================================
   5. BALL, TRAIL, GROUND SHADOW, TIMING RING, CONFETTI AND BURSTS
   ============================================================================ */
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 24), new THREE.MeshStandardMaterial({ map: ballTex, emissive: 0x8aa000, emissiveIntensity: 0.45, roughness: 0.35 }));
ballMesh.castShadow = true;
scene.add(ballMesh);

const flat = (geo, col, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.045; scene.add(m); return m; };
const targetRing = flat(new THREE.RingGeometry(0.3, 0.42, 36), 0xffd000, 0.9);
const ballShade = flat(new THREE.CircleGeometry(0.2, 20), 0x000000, 0.45);
const cueRing = flat(new THREE.RingGeometry(0.93, 1, 48), 0xc8ff3a, 0.95);
const cueCore = flat(new THREE.RingGeometry(0.56, 0.68, 40), 0xc8ff3a, 0.9);

/* a fading ribbon behind the ball */
const TRAIL_N = 16, trailPos = new Float32Array(TRAIL_N * 6), trailCol = new Float32Array(TRAIL_N * 8), trailPts = [];
const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 4));
{ const ix = []; for (let i = 0; i < TRAIL_N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailGeo.setIndex(ix); }
const trailMesh = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
trailMesh.frustumCulled = false; scene.add(trailMesh);
function trailReset() { trailPts.length = 0; }
const _side = new THREE.Vector3(), _dir = new THREE.Vector3(), _eye = new THREE.Vector3(), _trailC = new THREE.Color();
function drawTrail() {
  if (gs.phase === 'rally') trailPts.unshift(gs.ball.pos.clone()); else trailPts.pop();
  if (trailPts.length > TRAIL_N) trailPts.length = TRAIL_N;
  trailMesh.visible = trailPts.length > 2; if (!trailMesh.visible) return;
  _trailC.setHex(gs.lastShot === 'erne' ? 0xff7a1a : gs.lastShot === 'smash' ? 0xffd000 : gs.lastShot === 'dink' ? 0x7fe3ff : 0xeaff7a);
  for (let i = 0; i < TRAIL_N; i++) {
    const j = Math.min(i, trailPts.length - 1), p = trailPts[j], q = trailPts[Math.min(j + 1, trailPts.length - 1)], w = 0.12 * (1 - i / TRAIL_N);
    _dir.copy(p).sub(q); _eye.copy(camera.position).sub(p); _side.crossVectors(_dir, _eye); if (_side.lengthSq() > 1e-8) _side.normalize().multiplyScalar(w); else _side.set(0, 0, 0);
    trailPos.set([p.x + _side.x, p.y + _side.y, p.z + _side.z, p.x - _side.x, p.y - _side.y, p.z - _side.z], i * 6);
    const al = i >= trailPts.length ? 0 : 0.6 * (1 - i / TRAIL_N); trailCol.set([_trailC.r, _trailC.g, _trailC.b, al, _trailC.r, _trailC.g, _trailC.b, al], i * 8);
  }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
}
/** The timing ring closes on your feet at the ideal moment to swing. */
function drawCues(dt, now) {
  const b = gs.ball.pos; ballShade.position.set(b.x, 0.05, b.z); ballShade.material.opacity = 0.5 / (1 + b.y * 0.5); ballShade.scale.setScalar(1 + b.y * 0.18);
  const pl = gs.phase === 'rally' && gs.owner === pUser && gs.lastHitter === 'cpu' ? gs.plans[pUser.id] : null, left = pl ? pl.t - gs.rt : -1, show = !!pl && left > -0.12 && gs.screen === 'play' && !(gs.landing && gs.landing.out);
  cueRing.visible = cueCore.visible = show;
  if (show) {
    cueRing.position.set(pl.sx, 0.05, pl.sz); cueCore.position.set(pl.sx, 0.05, pl.sz); const u = Math.max(0, left);
    cueRing.scale.setScalar(0.66 + Math.min(1.5, u) * 1.9); cueRing.material.opacity = clampN(1.3 - u * 0.8, 0.25, 1);
    const hot = Math.abs(left) < 0.1; cueRing.material.color.setHex(hot ? 0xffffff : 0xc8ff3a); cueCore.material.color.setHex(hot ? 0xffffff : 0xc8ff3a);
  }
  targetRing.visible = targetRing.visible && gs.phase === 'rally' && gs.bounces === 0; targetRing.scale.setScalar(1 + Math.sin(now * 0.012) * 0.1);
  drawTrail();
}

const fxParticles = [], pGeo = new THREE.SphereGeometry(0.05, 6, 6), cGeo = new THREE.PlaneGeometry(0.16, 0.1);
function addBit(geo, col, pos, vel, life, g) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide })); m.position.copy(pos); scene.add(m); fxParticles.push({ mesh: m, vel, life, max: life, g });
}
function spawnBurst(pos, col = 0xffffff, count = 8) {
  for (let i = 0; i < count; i++) { const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3; addBit(pGeo, col, pos, new THREE.Vector3(Math.cos(a) * s, 0.8 + Math.random() * 2.6, Math.sin(a) * s), 0.36, 12); }
}
function spawnConfetti(big) {
  const cols = [0xffd000, 0x7fe3ff, 0xff5a7a, 0xc8ff3a, 0xffffff];
  for (let i = 0; i < (big ? 110 : 30); i++) addBit(cGeo, cols[i % 5], new THREE.Vector3((Math.random() - 0.5) * 9, 4 + Math.random() * 4, 5 + Math.random() * 6), new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3), 2.6 + Math.random(), 2.4);
}
function stepFx(dt) {
  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const p = fxParticles[i]; p.life -= dt;
    if (p.life <= 0) { scene.remove(p.mesh); p.mesh.material.dispose(); fxParticles.splice(i, 1); continue; }
    p.vel.y -= p.g * dt; if (p.max > 1) { p.vel.y = Math.max(p.vel.y, -2); p.mesh.rotation.x += dt * 6; p.mesh.rotation.y += dt * 4; }
    p.mesh.position.addScaledVector(p.vel, dt); if (p.mesh.position.y < 0.06) { p.mesh.position.y = 0.06; p.vel.set(0, 0, 0); } p.mesh.material.opacity = Math.min(1, p.life / p.max * 1.6);
  }
}
