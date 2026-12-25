/* ============================================================================
   4. ATHLETES: realistic proportions, two-tone kit, bending knees
   Same rig fields as before (mesh, bodyRoot, torso, legL/legR, domArm/offArm with
   shoulder/elbow/hand, ponytailPivot) so the rest of the game drives them unchanged.
   ============================================================================ */
function createProPaddleMesh(accentHex = 0x00ffa3) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.8 }));
  g.add(handle);
  const w = 0.16, h = 0.21, r = 0.06;
  const s = new THREE.Shape();
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);
  const bladeGeo = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.008, bevelThickness: 0.008 });
  bladeGeo.center();
  const faceMat = new THREE.MeshStandardMaterial({ map: paddleTex, roughness: 0.35, metalness: 0.15 });
  const rimMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4 });
  const blade = new THREE.Mesh(bladeGeo, [faceMat, rimMat]);
  blade.position.y = 0.31;
  blade.castShadow = true;
  g.add(blade);
  g.rotation.z = -Math.PI / 2;
  g.position.set(0.06, -0.06, 0.08);
  return g;
}

/** A two-tone athletic shirt: a diagonal colour panel and a collar trim, wrapped round the torso. */
function makeShirtTexture(mainHex, panelHex) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  const hex = (h) => '#' + h.toString(16).padStart(6, '0');
  x.fillStyle = hex(mainHex); x.fillRect(0, 0, 256, 128);
  x.fillStyle = hex(panelHex);
  x.beginPath(); x.moveTo(40, 0); x.lineTo(118, 0); x.lineTo(70, 128); x.lineTo(-10, 128); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(168, 0); x.lineTo(240, 0); x.lineTo(196, 128); x.lineTo(122, 128); x.closePath(); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(0, 0, 256, 7);
  x.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 256; i += 4) x.fillRect(i, 0, 1, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** A small, natural face: brows, eyes and a mouth, painted on the front of the head. */
function makeFaceTexture(skinHex, isFemale) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  const col = new THREE.Color(skinHex);
  const css = (k) => `rgb(${Math.round(col.r * 255 * k)},${Math.round(col.g * 255 * k)},${Math.round(col.b * 255 * k)})`;
  x.fillStyle = css(1); x.fillRect(0, 0, 256, 128);
  // the face sits at u = 0.25 (sphere front after rotation); a soft cheek tone
  const cx = 64;
  x.fillStyle = css(0.92); x.beginPath(); x.ellipse(cx, 84, 26, 14, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2b1d16';
  x.fillRect(cx - 19, 52, 13, 3); x.fillRect(cx + 6, 52, 13, 3);           // brows
  x.fillStyle = '#ffffff'; x.fillRect(cx - 17, 59, 10, 6); x.fillRect(cx + 7, 59, 10, 6);
  x.fillStyle = '#3a2a20'; x.fillRect(cx - 14, 59, 5, 6); x.fillRect(cx + 10, 59, 5, 6); // eyes
  if (isFemale) { x.fillStyle = '#1a1210'; x.fillRect(cx - 18, 58, 12, 1); x.fillRect(cx + 6, 58, 12, 1); }
  x.fillStyle = css(0.78); x.fillRect(cx - 2, 64, 4, 12);                   // nose shade
  x.fillStyle = isFemale ? '#b4535a' : '#8a4a40'; x.fillRect(cx - 9, 84, 18, 3); // mouth
  return new THREE.CanvasTexture(c);
}

let athleteCount = 0;
function buildStylizedAthlete(opts) {
  const { gender, primaryHex, secondaryHex, skinHex, hairHex, isPlayerSide } = opts;
  const panelHex = opts.panelHex !== undefined ? opts.panelHex : 0xffffff;
  const isFemale = (gender === 'female');
  const HIP = 0.98;
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = HIP;
  root.add(bodyRoot);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });
  const shirtMat = new THREE.MeshStandardMaterial({ map: makeShirtTexture(primaryHex, panelHex), roughness: 0.7 });
  const topMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.7 });
  const botMat = new THREE.MeshStandardMaterial({ color: secondaryHex, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.5 });
  const soleMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.6 });
  const face = isPlayerSide ? -1 : 1;     // the way the player faces along z (toward the net)
  const cast = (m) => { m.castShadow = true; return m; };

  // legs: hip > thigh > knee pivot > shin > ankle > shoe
  function makeLeg(xPos) {
    const hip = new THREE.Group();
    hip.position.set(xPos, 0, 0);
    const thigh = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.064, 0.46, 12), skinMat));
    thigh.position.y = -0.23;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.46;
    hip.add(knee);
    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), skinMat));
    const shin = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.043, 0.42, 12), skinMat));
    shin.position.y = -0.21;
    knee.add(shin);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.046, 0.09, 10), sockMat);
    sock.position.y = -0.4;
    knee.add(sock);
    const shoe = cast(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.27), shoeMat));
    shoe.position.set(0, -0.47, face * 0.06);
    knee.add(shoe);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), shoeMat);
    toe.scale.set(1, 0.65, 1); toe.position.set(0, -0.47, face * 0.18);
    knee.add(toe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.026, 0.33), soleMat);
    sole.position.set(0, -0.515, face * 0.08);
    knee.add(sole);
    hip.userData.knee = knee;
    return hip;
  }
  const legL = makeLeg(-0.1);
  const legR = makeLeg(0.1);
  bodyRoot.add(legL, legR);

  const torso = new THREE.Group();
  bodyRoot.add(torso);

  // shorts or a skort
  if (isFemale) {
    const skort = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.25, 0.27, 16), botMat));
    skort.position.y = -0.06;
    torso.add(skort);
  } else {
    const shorts = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.18, 14), botMat));
    shorts.scale.z = 0.8; shorts.position.y = 0.0;
    torso.add(shorts);
    [-0.1, 0.1].forEach(sx => {
      const leg = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.105, 0.24, 12), botMat));
      leg.position.set(sx, -0.14, 0);
      torso.add(leg);
    });
  }

  // torso: a tapered body, broader at the shoulders, in the two-tone shirt
  const chestW = isFemale ? 0.19 : 0.235, waistW = isFemale ? 0.15 : 0.18;
  const body = cast(new THREE.Mesh(new THREE.CylinderGeometry(chestW, waistW, 0.56, 18, 1, false), [shirtMat, topMat, topMat]));
  body.scale.z = 0.62; body.position.y = 0.36;
  body.rotation.y = face > 0 ? Math.PI : 0;
  torso.add(body);
  const shoulders = cast(new THREE.Mesh(new THREE.SphereGeometry(chestW, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), topMat));
  shoulders.scale.set(1, 0.32, 0.62); shoulders.position.y = 0.64;
  torso.add(shoulders);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.1, 10), skinMat);
  neck.position.y = 0.71;
  torso.add(neck);

  // head: small and natural, face toward the net
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.86;
  torso.add(headPivot);
  const headMat = new THREE.MeshStandardMaterial({ map: makeFaceTexture(skinHex, isFemale), roughness: 0.6 });
  const head = cast(new THREE.Mesh(new THREE.SphereGeometry(0.118, 22, 16), headMat));
  head.scale.set(0.92, 1.08, 1);
  head.rotation.y = isPlayerSide ? Math.PI / 2 : -Math.PI / 2;
  headPivot.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.124, 20, 12, 0, Math.PI * 2, 0, Math.PI * (isFemale ? 0.62 : 0.5)), hairMat);
  hair.scale.set(0.95, 1.1, 1.04);
  hair.position.set(0, 0.008, -face * 0.012);
  headPivot.add(hair);
  // back of the head is hair, so the near player reads correctly from behind
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.121, 16, 10, Math.PI * 0.5 + (isPlayerSide ? 0 : Math.PI), Math.PI, 0, Math.PI * 0.78), hairMat);
  back.scale.set(0.93, 1.09, 1.01);
  headPivot.add(back);

  let ponytailPivot = null;
  if (isFemale) {
    ponytailPivot = new THREE.Group();
    ponytailPivot.position.set(0, 0.05, -face * 0.11);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.01, 6, 12), topMat);
    ponytailPivot.add(tie);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 10), hairMat);
    tail.rotation.x = face * Math.PI * 0.82;
    tail.position.set(0, -0.08, -face * 0.06);
    ponytailPivot.add(tail);
    headPivot.add(ponytailPivot);
  }
  // headband in the kit colour
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.014, 6, 24), sockMat);
  band.rotation.x = Math.PI / 2; band.position.y = 0.045;
  headPivot.add(band);

  // arms: short sleeve, upper arm, elbow pivot, forearm, wristband, hand
  function makeArm(isRight) {
    const sgn = isRight ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sgn * (chestW + 0.035), 0.6, 0);
    const sleeve = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.15, 12), topMat));
    sleeve.position.y = -0.05;
    shoulder.add(sleeve);
    const upper = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.3, 10), skinMat));
    upper.position.y = -0.15;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    shoulder.add(elbow);
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.043, 8, 8), skinMat));
    const fore = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.033, 0.26, 10), skinMat));
    fore.position.y = -0.13;
    elbow.add(fore);
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.05, 10), sockMat);
    wrist.position.y = -0.22;
    elbow.add(wrist);
    // the hand: a palm with four fingers curled round the grip and the thumb laid along it
    const hand = new THREE.Group();
    hand.position.y = -0.28;
    elbow.add(hand);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 0.04), skinMat);
    hand.add(palm);
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0105, 6, 10, Math.PI * 1.25), skinMat);
      finger.rotation.y = Math.PI / 2;
      finger.rotation.x = -Math.PI * 0.35;
      finger.position.set(-0.026 + f * 0.0175, -0.045, 0.012);
      hand.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.055, 6), skinMat);
    thumb.rotation.z = Math.PI / 2 - 0.4;
    thumb.position.set(-0.03, -0.035, 0.03);
    hand.add(thumb);
    return { shoulder, elbow, hand };
  }
  const armR = makeArm(true);
  const armL = makeArm(false);
  torso.add(armR.shoulder, armL.shoulder);
  const domArm = isPlayerSide ? armR : armL;
  const offArm = isPlayerSide ? armL : armR;
  const paddle = createProPaddleMesh(primaryHex);
  if (!isPlayerSide) paddle.rotation.z = Math.PI / 2;
  domArm.hand.add(paddle);

  // the marker under the feet: a dashed ring for your side, a faint one for the opponents
  const ringMat = new THREE.MeshBasicMaterial({ color: isPlayerSide ? 0xffffff : 0xff6b81, transparent: true, opacity: isPlayerSide ? 0.8 : 0.35, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Group();
  const DASHES = 16;
  for (let i = 0; i < DASHES; i++) {
    const seg = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 4, 1, (i / DASHES) * Math.PI * 2, (Math.PI * 2 / DASHES) * 0.6), ringMat);
    ring.add(seg);
  }
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.035;
  root.add(ring);

  domArm.shoulder.rotation.order = 'YXZ'; root.scale.setScalar(1.12);
  scene.add(root);
  return {
    id: ++athleteCount, vx: 0, vz: 0, prep: 0, prepHand: 1, swingHand: 1, mood: null, mesh: root, bodyRoot, torso, legL, legR, domArm, offArm, ponytailPivot, isPlayerSide,
    hipY: HIP, head: headPivot, cycle: 0, swing: 0, swingType: 'drive', prevVx: 0
  };
}


let pUser, pPartner, pCPU1, pCPU2;
const userConfig = {
  gender: 'female',
  primaryHex: 0xf2c230,
  secondaryHex: 0x1b1f27,
  skinHex: 0xffcba4,
  hairHex: 0x3b2314
};

function rebuildAthletes() {
  [pUser, pPartner, pCPU1, pCPU2].forEach(p => {
    if (p && p.mesh) { scene.remove(p.mesh); p.mesh.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { if (m.map && m.map !== paddleTex) m.map.dispose(); m.dispose(); } } }); }
  });

  userConfig.gender = opts.gender; userConfig.primaryHex = KITS[opts.kit][1]; userConfig.secondaryHex = KITS[opts.kit][2];
  pUser = buildStylizedAthlete({
    gender: userConfig.gender,
    primaryHex: userConfig.primaryHex,
    secondaryHex: userConfig.secondaryHex,
    skinHex: userConfig.skinHex,
    hairHex: userConfig.hairHex,
    isPlayerSide: true
  });

  pPartner = buildStylizedAthlete({
    gender: userConfig.gender === 'female' ? 'male' : 'female',
    primaryHex: userConfig.primaryHex,
    secondaryHex: userConfig.secondaryHex,
    skinHex: 0xe0ac69,
    hairHex: 0x1e1b18,
    isPlayerSide: true
  });

  pCPU1 = buildStylizedAthlete({
    gender: 'male',
    primaryHex: opts.kit === 1 ? 0x2b3d8f : 0xd63a3a,
    secondaryHex: 0x1b1f27,
    skinHex: 0xf1c27d,
    hairHex: 0x271c19,
    isPlayerSide: false
  });

  pCPU2 = buildStylizedAthlete({
    gender: 'female',
    primaryHex: opts.kit === 1 ? 0x2b3d8f : 0xd63a3a,
    secondaryHex: 0xf4f4f2,
    skinHex: 0xffdbac,
    hairHex: 0x7c2d12,
    isPlayerSide: false
  });

}
