/* ============================================================================
   8. MOTION: running, the ready stance, a coiled wind-up, forehands and
   backhands, celebrations, the crowd, and the camera
   ============================================================================ */
/* The wrist. Each pose says where the paddle should point and where its face should look in the world, so
   the face meets the ball squarely whatever the arm is doing. `out` is toward the playing-hand side. */
const wr = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Quaternion(), arm: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3() };
function aimPaddle(a, dt) {
  const sgn = a.isPlayerSide ? 1 : -1, hand = a.domArm.hand;
  hand.updateWorldMatrix(true, false); hand.getWorldQuaternion(wr.p);
  wr.arm.set(0, -1, 0).applyQuaternion(wr.p);
  // out, up, toward the net, share of the forearm line; then the face: out, up, net
  let P = [-0.3, 1, 0.12, 0.25], F = [0, 0.05, 1], k = 12;
  if (a.mood === 'win') P = [0, 1, 0, 0.6];
  else if (a.mood === 'lose') { P = [0.15, -1, 0.1, 0.8]; F = [1, 0, 0.5]; }
  else if (a.swing > 0) {
    const u = 1 - a.swing / 0.66, h = a.swingHand || 1, t = clampN((u - 0.12) / 0.45, 0, 1); k = 26;
    if (a.swingType === 'dink') { P = [h * 0.95, -0.35 + t * 0.5, 0.25, 0.35]; F = [0, 0.4, 1]; }
    else if (a.swingType === 'erne') { P = [0.1, 1 - t * 1.1, 0.25 + t * 0.7, 0.6]; F = [0, -0.25 - t * 0.6, 1 - t * 0.5]; }
    else if (a.swingType === 'lob') { P = [h * 0.8 * (1 - t), -0.3 + t * 1.3, 0.3, 0.4]; F = [0, 0.65 - t * 0.3, 1]; }
    else { P = [h * (1 - t * 1.5), 0.1 + t * 0.85, 0.15, 0.3]; F = [-h * t * 0.7, 0.08, 1]; }
  } else if (a.prep > 0.05) {
    const w = a.prep, h = a.prepHand || 1;
    P = [-0.3 + w * (h * 0.95 + 0.3), 1 - w * 0.6, 0.12 - w * 0.4, 0.25]; F = [h * w * 0.5, 0.05, 1]; k = 16;
  }
  wr.y.set(P[0] * sgn, P[1], -P[2] * sgn).normalize().addScaledVector(wr.arm, P[3]).normalize();
  wr.z.set(F[0] * sgn, F[1], -F[2] * sgn); wr.z.addScaledVector(wr.y, -wr.z.dot(wr.y)).normalize();
  wr.x.crossVectors(wr.y, wr.z);
  wr.q.setFromRotationMatrix(wr.m.makeBasis(wr.x, wr.y, wr.z)).premultiply(wr.p.invert());
  a.paddle.quaternion.slerp(wr.q, Math.min(1, dt * k));
}

function animateAthlete(a, dt) { poseAthlete(a, dt); aimPaddle(a, dt); }

function poseAthlete(a, dt) {
  const sgn = a.isPlayerSide ? 1 : -1, vx = a.vx || 0, vz = a.vz || 0, spd = Math.hypot(vx, vz), HIP = a.hipY;
  const kL = a.legL.userData.knee, kR = a.legR.userData.knee, ease = (c, t, k) => c + (t - c) * Math.min(1, dt * k);
  if (Math.abs(vx - a.prevVx) > 3.2 && gs.active && Math.random() < 0.25) sfx.playSneakerSqueak();
  a.prevVx = vx;
  if (a.mood === 'win' || a.mood === 'lose') {
    a.cycle += dt * 9; const up = a.mood === 'win';
    a.bodyRoot.position.y = up ? HIP + Math.abs(Math.sin(a.cycle)) * 0.16 : ease(a.bodyRoot.position.y, HIP - 0.06, 6);
    for (const l of [a.legL, a.legR]) { l.rotation.x = ease(l.rotation.x, 0.05 * sgn, 9); l.rotation.z = ease(l.rotation.z, 0, 9); }
    kL.rotation.x = ease(kL.rotation.x, -sgn * 0.1, 9); kR.rotation.x = ease(kR.rotation.x, -sgn * 0.1, 9);
    a.torso.rotation.x = ease(a.torso.rotation.x, up ? sgn * 0.08 : -sgn * 0.3, 6); a.torso.rotation.y = ease(a.torso.rotation.y, 0, 8); a.torso.rotation.z = ease(a.torso.rotation.z, 0, 8);
    a.head.rotation.x = ease(a.head.rotation.x, up ? 0 : -sgn * 0.35, 6);
    const pump = up ? 2.5 + Math.sin(a.cycle) * 0.3 : 0.15;
    a.domArm.shoulder.rotation.set(ease(a.domArm.shoulder.rotation.x, sgn * pump, 9), 0, 0); a.offArm.shoulder.rotation.x = ease(a.offArm.shoulder.rotation.x, sgn * pump * 0.9, 9);
    a.domArm.elbow.rotation.x = ease(a.domArm.elbow.rotation.x, sgn * (up ? 0.6 : 0.1), 9); a.offArm.elbow.rotation.x = ease(a.offArm.elbow.rotation.x, sgn * (up ? 0.6 : 0.1), 9);
    a.swing = 0; return;
  }
  // heads follow the ball
  const p = a.mesh.position, yaw = Math.atan2(gs.ball.pos.x - p.x, Math.max(1.5, Math.abs(gs.ball.pos.z - p.z))); a.head.rotation.y = ease(a.head.rotation.y, clampN(-yaw * sgn, -0.8, 0.8), 9); a.head.rotation.x = ease(a.head.rotation.x, 0, 8);
  if (spd > 0.6) {
    a.cycle += dt * (4 + spd * 1.75);
    const s = Math.sin(a.cycle), amp = Math.min(0.85, 0.28 + spd * 0.085), fwd = -vz * sgn >= -0.5 || Math.abs(vx) > Math.abs(vz) ? 1 : -1, side = Math.abs(vx) / (spd + 0.01);
    a.legL.rotation.x = -sgn * s * amp * fwd * (1 - side * 0.45); a.legR.rotation.x = sgn * s * amp * fwd * (1 - side * 0.45);
    a.legL.rotation.z = ease(a.legL.rotation.z, -0.06 - side * 0.22 * Math.max(0, s), 14); a.legR.rotation.z = ease(a.legR.rotation.z, 0.06 + side * 0.22 * Math.max(0, -s), 14);
    kL.rotation.x = -sgn * (Math.max(0, s) * amp * 1.4 + 0.22); kR.rotation.x = -sgn * (Math.max(0, -s) * amp * 1.4 + 0.22);
    a.bodyRoot.position.y = ease(a.bodyRoot.position.y, HIP - 0.07 + Math.abs(Math.cos(a.cycle)) * 0.05, 18);
    a.torso.rotation.x = ease(a.torso.rotation.x, -sgn * 0.16, 8); a.torso.rotation.z = ease(a.torso.rotation.z, -vx * 0.028, 8);
    if (a.swing <= 0 && a.prep < 0.3) { a.offArm.shoulder.rotation.x = sgn * s * amp * 0.8; a.offArm.elbow.rotation.x = ease(a.offArm.elbow.rotation.x, sgn * 1.1, 8); }
    if (a.ponytailPivot) { a.ponytailPivot.rotation.x = Math.sin(a.cycle * 2) * 0.3; a.ponytailPivot.rotation.z = -vx * 0.05; }
  } else {
    a.cycle += dt * 3.4; const low = a.prep * 0.08;
    a.legL.rotation.x = ease(a.legL.rotation.x, sgn * (0.36 + low), 10); a.legL.rotation.z = ease(a.legL.rotation.z, -0.16, 10);
    a.legR.rotation.x = ease(a.legR.rotation.x, sgn * (0.36 + low), 10); a.legR.rotation.z = ease(a.legR.rotation.z, 0.16, 10);
    kL.rotation.x = ease(kL.rotation.x, -sgn * 0.7, 10); kR.rotation.x = ease(kR.rotation.x, -sgn * 0.7, 10);
    a.bodyRoot.position.y = ease(a.bodyRoot.position.y, HIP - 0.13 - low + Math.sin(a.cycle) * 0.012, 10);
    a.torso.rotation.x = ease(a.torso.rotation.x, -sgn * 0.22, 8); a.torso.rotation.z = ease(a.torso.rotation.z, 0, 8);
    if (a.swing <= 0) { a.offArm.shoulder.rotation.x = ease(a.offArm.shoulder.rotation.x, sgn * 0.6, 8); a.offArm.elbow.rotation.x = ease(a.offArm.elbow.rotation.x, sgn * 1.0, 8); }
    if (a.ponytailPivot) a.ponytailPivot.rotation.x = Math.sin(a.cycle) * 0.06;
  }
  const D = a.domArm;
  if (a.swing > 0) {
    // contact happens at the start; the arm whips through, across and up
    a.swing = Math.max(0, a.swing - dt * 1.9); const u = 1 - a.swing / 0.66, thru = Math.sin(Math.min(1, u * 1.9) * Math.PI / 2), back = u > 0.6 ? (u - 0.6) / 0.4 : 0, h = a.swingHand || 1, k = 1 - back;
    if (a.swingType === 'dink') { D.shoulder.rotation.set(sgn * (0.5 + thru * 0.7 * k), h < 0 ? 0.95 * k : 0, 0); D.elbow.rotation.set(sgn * 0.35, 0, 0); a.torso.rotation.y = h * 0.12 * k; a.bodyRoot.position.y = Math.min(a.bodyRoot.position.y, HIP - 0.2); }
    else if (a.swingType === 'erne' || a.swingType === 'lob') {
      const over = a.swingType === 'erne'; D.shoulder.rotation.set(sgn * (over ? 2.9 - thru * 2.2 * k : 0.2 + thru * 2.3 * k), 0, -sgn * thru * 0.3 * k); D.elbow.rotation.set(sgn * (over ? 0.5 * (1 - thru) : 0.3), 0, 0);
      a.torso.rotation.x = -sgn * (over ? 0.1 + thru * 0.35 * k : 0.05); a.torso.rotation.y = (-0.4 + thru * 0.8) * k; if (over) a.bodyRoot.position.y = HIP + Math.sin(Math.min(1, u * 1.6) * Math.PI) * 0.28;
    } else { a.torso.rotation.y = h * (-0.55 + thru * 1.35) * k; D.shoulder.rotation.set(sgn * (0.75 + thru * 0.75 * k), h * (-0.8 + thru * 2) * k, 0); D.elbow.rotation.set(sgn * (0.25 + back * 0.5), 0, 0); }
    a.offArm.shoulder.rotation.x = ease(a.offArm.shoulder.rotation.x, sgn * 0.8, 12);
  } else {
    // wind-up: shoulders turn and the paddle goes back as the ball arrives
    const w = a.prep, h = a.prepHand || 1;
    a.torso.rotation.y = ease(a.torso.rotation.y, -h * 0.62 * w, 14);
    D.shoulder.rotation.set(ease(D.shoulder.rotation.x, sgn * (0.6 + w * 0.1), 12), ease(D.shoulder.rotation.y, -h * 0.95 * w, 14), ease(D.shoulder.rotation.z, 0, 10)); D.elbow.rotation.set(ease(D.elbow.rotation.x, sgn * (0.95 - w * 0.45), 12), 0, 0);
  }
}

function animateAudienceAndWorld(dt, now) {
  if (gs.cheerTimer > 0) gs.cheerTimer = Math.max(0, gs.cheerTimer - dt);
  const loud = gs.cheerTimer > 0;
  crowdActors.forEach((c) => {
    const keen = loud && Math.sin(c.phase * 7) > -0.5;                    // not everyone leaps at once
    c.group.position.y = c.baseY + (keen ? Math.abs(Math.sin(now * 0.009 + c.phase)) * 0.3 : Math.sin(now * 0.003 + c.phase) * 0.02);
    c.armL.rotation.z = keen ? 2.5 + Math.sin(now * 0.02 + c.phase) * 0.4 : 0.35; c.armR.rotation.z = -c.armL.rotation.z;
    c.head.rotation.y = gs.ball.pos.x * 0.06;
  });
  if (oceanMesh) oceanMesh.position.y = 0.02 + Math.sin(now * 0.002) * 0.08;
  stepFx(dt);
}

/* ---- camera: low and close behind you, following both player and ball ------------------------------------ */
const CAMS = {
  tall: [{ y: 7.6, back: 9.6, fov: 58, look: 2.5, fx: 0.9, zf: 0.42 }, { y: 4.3, back: 7, fov: 60, look: 0.6, fx: 0.85, zf: 0.7 }, { y: 19, back: 8.6, fov: 52, look: 1.6, fx: 0.55, zf: 0.1 }],
  wide: [{ y: 6.9, back: 9.4, fov: 40, look: -1.4, fx: 0.42, zf: 0.35 }, { y: 3.9, back: 6.6, fov: 46, look: -2, fx: 0.7, zf: 0.65 }, { y: 20, back: 8, fov: 44, look: 0.2, fx: 0.1, zf: 0 }]
};
const camAt = { x: 0, z: 20, lx: 0, first: true };
function moveCamera(dt, now) {
  if (gs.camShake > 0) gs.camShake = Math.max(0, gs.camShake - dt * 1.3);
  const sh = opts.shake ? gs.camShake : 0, tall = camera.aspect < 0.8, C = CAMS[tall ? 'tall' : 'wide'][gs.camMode];
  if (gs.screen === 'menu' || gs.screen === 'result') {
    const t = now * 0.00016, x = Math.sin(t) * 3.4, p = gs.screen === 'result' ? 1 : 0; if (Math.abs(camera.fov - (tall ? 56 : 40)) > 0.01) { camera.fov = tall ? 56 : 40; camera.updateProjectionMatrix(); }
    camera.position.set(x + (tall ? 0 : 1.5), 3.4 + Math.sin(t * 1.7) * 0.5, 17.6 - p); camera.lookAt(x * 0.25 + (tall ? 0 : -2.6), tall ? 2.1 : 1.1, 0); camAt.first = true; return;
  }
  const u = pUser.mesh.position, bx = gs.phase === 'pre-serve' ? u.x * 0.5 : gs.ball.pos.x, wx = clampN(u.x * 0.64 + bx * 0.36, -4, 4) * C.fx, wz = 9.8 + (u.z - 9.8) * C.zf + C.back;
  const k = camAt.first ? 1 : Math.min(1, dt * 3.4); camAt.first = false;
  camAt.x += (wx - camAt.x) * k; camAt.z += (wz - camAt.z) * k; camAt.lx += (wx * 0.62 - camAt.lx) * k;
  if (Math.abs(camera.fov - C.fov) > 0.01) { camera.fov = C.fov; camera.updateProjectionMatrix(); }
  camera.position.set(camAt.x + (Math.random() - 0.5) * sh, C.y + (Math.random() - 0.5) * sh, camAt.z); camera.lookAt(camAt.lx, 0, C.look + (camAt.z - 9.8 - C.back) * 0.6);
}

function updateGame(dt, now) {
  if (!gs.paused) {
    let d = dt; if (gs.slow > 0) { gs.slow -= dt; d = dt * 0.35; }
    updateWebcam(dt); stepPlay(d);
    for (const a of [pUser, pPartner, pCPU1, pCPU2]) animateAthlete(a, d);
    animateAudienceAndWorld(d, now); drawCues(d, now);
  }
  moveCamera(gs.paused ? 0 : dt, now);
  refreshHUD();
}
