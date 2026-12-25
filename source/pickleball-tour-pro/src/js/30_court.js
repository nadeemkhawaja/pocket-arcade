/* ============================================================================
   3. THREE.JS ENGINE, COURT & 4 DYNAMIC 3D WORLD VENUES + ANIMATED AUDIENCE
   ============================================================================ */
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
const COARSE = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, COARSE ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 260);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 1.1);
sunLight.position.set(18, 32, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 24;
sunLight.shadow.camera.bottom = -24;
scene.add(sunLight);

// Court Constants (10m x 22m, Kitchen = 3.5m)
const COURT_W = 10;
const COURT_L = 22;
const HALF_W = 5;
const HALF_L = 11;
const KITCHEN_Z = 3.5;

let courtSurfaceMat, kitchenMatYou, kitchenMatCPU, apronMat;

function buildCoreCourt() {
  const g = new THREE.Group();

  // Outer Cushion Apron
  apronMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.7 });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(24, 34), apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.receiveShadow = true;
  g.add(apron);

  // Main Acrylic Court
  courtSurfaceMat = new THREE.MeshStandardMaterial({ color: 0x0066cc, roughness: 0.55 });
  const mainCourt = new THREE.Mesh(new THREE.PlaneGeometry(COURT_W, COURT_L), courtSurfaceMat);
  mainCourt.rotation.x = -Math.PI / 2;
  mainCourt.position.y = 0.01;
  mainCourt.receiveShadow = true;
  g.add(mainCourt);

  // Non-Volley Zone ("THE KITCHEN")
  const kGeo = new THREE.PlaneGeometry(COURT_W, KITCHEN_Z);
  kitchenMatYou = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.5 });
  kitchenMatCPU = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.5 });

  const ky = new THREE.Mesh(kGeo, kitchenMatYou);
  ky.rotation.x = -Math.PI / 2;
  ky.position.set(0, 0.02, KITCHEN_Z / 2);
  ky.receiveShadow = true;
  g.add(ky);

  const kc = new THREE.Mesh(kGeo, kitchenMatCPU);
  kc.rotation.x = -Math.PI / 2;
  kc.position.set(0, 0.02, -KITCHEN_Z / 2);
  kc.receiveShadow = true;
  g.add(kc);

  // Crisp White Lines
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const line = (w, l, x, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.03, z);
    g.add(m);
  };
  const lw = 0.14;
  line(COURT_W + lw, lw, 0, HALF_L);
  line(COURT_W + lw, lw, 0, -HALF_L);
  line(lw, COURT_L, -HALF_W, 0);
  line(lw, COURT_L, HALF_W, 0);
  line(COURT_W, lw, 0, KITCHEN_Z);
  line(COURT_W, lw, 0, -KITCHEN_Z);
  const svcL = HALF_L - KITCHEN_Z;
  line(lw, svcL, 0, KITCHEN_Z + svcL / 2);
  line(lw, svcL, 0, -(KITCHEN_Z + svcL / 2));

  // Net System
  const postMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 });
  [-HALF_W - 0.45, HALF_W + 0.45].forEach(px => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.05, 16), postMat);
    p.position.set(px, 0.52, 0);
    p.castShadow = true;
    g.add(p);
  });

  const net = new THREE.Mesh(
    new THREE.BoxGeometry(COURT_W + 0.8, 0.86, 0.05),
    new THREE.MeshLambertMaterial({ color: 0x111827, transparent: true, opacity: 0.84 })
  );
  net.position.set(0, 0.43, 0);
  g.add(net);

  const tape = new THREE.Mesh(new THREE.BoxGeometry(COURT_W + 0.86, 0.09, 0.07), lineMat);
  tape.position.set(0, 0.88, 0);
  g.add(tape);

  scene.add(g);
}
buildCoreCourt();

/* ============================================================================
   DYNAMIC 3D VENUES & ANIMATED CROWD GENERATOR
   ============================================================================ */
const venueGroup = new THREE.Group();
scene.add(venueGroup);
let crowdActors = [];
let oceanMesh = null;

function makeSkyGradientTexture(topColor, midColor, botColor) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.55, midColor);
  grad.addColorStop(1, botColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}

// Spawn Animated 3D Spectators who watch the ball & jump when cheering!
function populateAudience(rowsConfig) {
  const shirtPalette = [0x00ffa3, 0x00e1ff, 0xff2e55, 0xffd000, 0xa855f7, 0xffffff, 0xf97316];
  const skinPalette = [0xffcba4, 0xf1c27d, 0xe0ac69, 0x8d5524];

  rowsConfig.forEach(cfg => {
    const { count, startX, endX, y, z, rotY } = cfg;
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const x = startX + (endX - startX) * t + (Math.random() - 0.5) * 0.3;

      const spec = new THREE.Group();
      spec.position.set(x, y, z);
      spec.rotation.y = rotY;

      const sColor = shirtPalette[Math.floor(Math.random() * shirtPalette.length)];
      const kColor = skinPalette[Math.floor(Math.random() * skinPalette.length)];

      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.25, 0.55, 10),
        new THREE.MeshLambertMaterial({ color: sColor })
      );
      torso.position.y = 0.28;
      spec.add(torso);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 12, 12),
        new THREE.MeshLambertMaterial({ color: kColor })
      );
      head.position.y = 0.72;
      spec.add(head);

      // Cheering Arms
      const armL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8),
        new THREE.MeshLambertMaterial({ color: sColor })
      );
      armL.position.set(-0.26, 0.45, 0);
      armL.rotation.z = 0.4;
      spec.add(armL);

      const armR = armL.clone();
      armR.position.x = 0.26;
      armR.rotation.z = -0.4;
      spec.add(armR);

      venueGroup.add(spec);
      crowdActors.push({
        group: spec,
        head,
        armL,
        armR,
        baseY: y,
        phase: Math.random() * Math.PI * 2
      });
    }
  });
}

function buildVenueBase(venueType = 'stadium') {
  while (venueGroup.children.length > 0) {
    venueGroup.remove(venueGroup.children[0]);
  }
  crowdActors = [];
  oceanMesh = null;

  if (venueType === 'stadium') {
    // 1. GRAND SLAM ARENA (Bleachers, Floodlights, Jumbotron, 85 Spectators)
    scene.background = makeSkyGradientTexture('#040814', '#0c1938', '#1e3a5f');
    scene.fog = new THREE.FogExp2(0x0c1938, 0.008);
    apronMat.color.setHex(0x162b4d);
    courtSurfaceMat.color.setHex(0x0066cc);
    kitchenMatYou.color.setHex(0xe63946);
    kitchenMatCPU.color.setHex(0xe63946);
    sunLight.color.setHex(0xf8fafc);

    const tierMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

    // Side & Back Bleacher Tiers
    for (let step = 0; step < 4; step++) {
      const h = 0.9 + step * 0.9;
      const distZ = 17.5 + step * 1.6;
      const backStand = new THREE.Mesh(new THREE.BoxGeometry(28, h, 1.5), tierMat);
      backStand.position.set(0, h / 2, -distZ);
      backStand.receiveShadow = true;
      venueGroup.add(backStand);

      // Side Bleachers Left & Right
      const distX = 12.5 + step * 1.5;
      const leftStand = new THREE.Mesh(new THREE.BoxGeometry(1.4, h, 30), tierMat);
      leftStand.position.set(-distX, h / 2, 0);
      venueGroup.add(leftStand);

      const rightStand = leftStand.clone();
      rightStand.position.x = distX;
      venueGroup.add(rightStand);
    }

    // LED Perimeter Sponsor Boards
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x00e1ff });
    const boardBack = new THREE.Mesh(new THREE.BoxGeometry(24, 0.85, 0.3), wallMat);
    boardBack.position.set(0, 0.42, -16.2);
    venueGroup.add(boardBack);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(24, 0.1, 0.34), ledMat);
    trim.position.set(0, 0.85, -16.2);
    venueGroup.add(trim);

    // Giant 3D Jumbotron Screen above North Stand
    const jumboFrame = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 4.4, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.8 })
    );
    jumboFrame.position.set(0, 8.2, -22.5);
    venueGroup.add(jumboFrame);

    const jumboScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(10.8, 3.9),
      new THREE.MeshBasicMaterial({ map: jumboTexture })
    );
    jumboScreen.position.set(0, 8.2, -22.22);
    venueGroup.add(jumboScreen);
    updateJumbotronScreen('GRAND SLAM CENTER COURT');

    // Stadium Light Towers
    [-16, 16].forEach(lx => {
      [-18, 14].forEach(lz => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 16, 10), wallMat);
        pole.position.set(lx, 8, lz);
        venueGroup.add(pole);
        const lamp = new THREE.Mesh(
          new THREE.BoxGeometry(2.8, 1.2, 0.6),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        lamp.position.set(lx, 16, lz);
        lamp.lookAt(0, 0, 0);
        venueGroup.add(lamp);
      });
    });

    // Populate 80+ Stadium Spectators
    populateAudience([
      { count: 18, startX: -11, endX: 11, y: 0.9, z: -17.4, rotY: 0 },
      { count: 18, startX: -11, endX: 11, y: 1.8, z: -19.0, rotY: 0 },
      { count: 16, startX: -10, endX: 10, y: 2.7, z: -20.6, rotY: 0 },
      { count: 14, startX: -12.4, endX: -12.4, y: 0.9, z: -10, rotY: Math.PI / 2 },
      { count: 14, startX: 12.4, endX: 12.4, y: 0.9, z: -10, rotY: -Math.PI / 2 }
    ]);
    // Fix Z spread for side spectators
    crowdActors.slice(-28).forEach((actor, idx) => {
      const sideIdx = idx % 14;
      actor.group.position.z = -11 + sideIdx * 1.65;
    });

  } else if (venueType === 'city') {
    // 2. SUNSET CITY ROOFTOP (Lit Skyscrapers, Dusk Cyber Gradient, Rooftop Lounge)
    scene.background = makeSkyGradientTexture('#1a0b2e', '#7b2cbf', '#ff6d00');
    scene.fog = new THREE.FogExp2(0x240046, 0.007);
    apronMat.color.setHex(0x1f2438);
    courtSurfaceMat.color.setHex(0x3a0ca3);
    kitchenMatYou.color.setHex(0xf72585);
    kitchenMatCPU.color.setHex(0xf72585);
    sunLight.color.setHex(0xffb703);

    // Procedural Lit Window Skyscraper Texture
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 128;
    bCanvas.height = 256;
    const bCtx = bCanvas.getContext('2d');
    bCtx.fillStyle = '#0d1321';
    bCtx.fillRect(0, 0, 128, 256);
    for (let y = 8; y < 248; y += 14) {
      for (let x = 8; x < 120; x += 16) {
        if (Math.random() > 0.32) {
          bCtx.fillStyle = Math.random() > 0.2 ? '#ffd166' : '#00f5d4';
          bCtx.fillRect(x, y, 10, 8);
        }
      }
    }
    const bTex = new THREE.CanvasTexture(bCanvas);
    const bMat = new THREE.MeshBasicMaterial({ map: bTex });

    // Ring of City Skyscrapers around the Rooftop
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2;
      const rad = 28 + Math.random() * 18;
      const bw = 5 + Math.random() * 5;
      const bh = 18 + Math.random() * 34;
      const bMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bMat);
      bMesh.position.set(Math.cos(ang) * rad, bh / 2 - 12, Math.sin(ang) * rad - 4);
      venueGroup.add(bMesh);
    }

    // Rooftop Neon Safety Glass Fencing
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x00e1ff, transparent: true, opacity: 0.22 });
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(24, 2.2, 0.15), glassMat);
    backGlass.position.set(0, 1.1, -17);
    venueGroup.add(backGlass);

    populateAudience([
      { count: 16, startX: -10, endX: 10, y: 0, z: -15.8, rotY: 0 }
    ]);

  } else if (venueType === 'park') {
    // 3. EMERALD CENTRAL PARK (Pine & Oak Trees, Lush Grass, Daylight Sky)
    scene.background = makeSkyGradientTexture('#0284c7', '#38bdf8', '#bae6fd');
    scene.fog = new THREE.FogExp2(0xbae6fd, 0.006);
    apronMat.color.setHex(0x15803d);
    courtSurfaceMat.color.setHex(0x0284c7);
    kitchenMatYou.color.setHex(0x16a34a);
    kitchenMatCPU.color.setHex(0x16a34a);
    sunLight.color.setHex(0xfffbeb);

    // Park Lawn Surround
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshLambertMaterial({ color: 0x166534 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.02;
    venueGroup.add(lawn);

    // 3D Multi-Tiered Trees
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c4033 });
    const leafMat1 = new THREE.MeshLambertMaterial({ color: 0x22c55e });
    const leafMat2 = new THREE.MeshLambertMaterial({ color: 0x15803d });

    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2;
      if (Math.sin(ang) > 0.65 && Math.abs(Math.cos(ang)) < 0.5) continue; // Keep camera view open
      const r = 17 + Math.random() * 16;
      const tree = new THREE.Group();
      tree.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 2.4, 8), trunkMat);
      trunk.position.y = 1.2;
      trunk.castShadow = true;
      tree.add(trunk);

      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.2, 9), leafMat1);
      c1.position.y = 3.2;
      c1.castShadow = true;
      tree.add(c1);

      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.6, 9), leafMat2);
      c2.position.y = 4.6;
      tree.add(c2);

      const s = 0.85 + Math.random() * 0.5;
      tree.scale.setScalar(s);
      venueGroup.add(tree);
    }

    populateAudience([
      { count: 14, startX: -9, endX: 9, y: 0, z: -15.5, rotY: 0 }
    ]);

  } else if (venueType === 'beach') {
    // 4. MALIBU BEACH CLUB (Palm Trees, Shimmering Ocean Water, Golden Sand)
    scene.background = makeSkyGradientTexture('#0ea5e9', '#f59e0b', '#fef08a');
    scene.fog = new THREE.FogExp2(0xfde68a, 0.006);
    apronMat.color.setHex(0xfde047);
    courtSurfaceMat.color.setHex(0x06b6d4);
    kitchenMatYou.color.setHex(0xf97316);
    kitchenMatCPU.color.setHex(0xf97316);
    sunLight.color.setHex(0xfef08a);

    const sand = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshLambertMaterial({ color: 0xfacc15 })
    );
    sand.rotation.x = -Math.PI / 2;
    sand.position.y = -0.02;
    venueGroup.add(sand);

    // Animated Ocean Plane behind North Baseline
    oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 60),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.15, metalness: 0.4 })
    );
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.set(0, 0.02, -46);
    venueGroup.add(oceanMesh);

    // Curved Palm Trees with Fronds
    const barkMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const frondMat = new THREE.MeshLambertMaterial({ color: 0x65a30d, side: THREE.DoubleSide });
    [-14, -10, -5, 5, 10, 14].forEach(px => {
      const palm = new THREE.Group();
      palm.position.set(px, 0, -17.5 - Math.abs(px) * 0.2);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 6.2, 8), barkMat);
      t.position.y = 3.1;
      t.rotation.z = px > 0 ? -0.12 : 0.12;
      palm.add(t);

      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.55), frondMat);
        frond.position.set(0, 6.1, 0);
        frond.rotation.y = (f / 6) * Math.PI * 2;
        frond.rotation.z = 0.35;
        palm.add(frond);
      }
      venueGroup.add(palm);
    });

    populateAudience([
      { count: 14, startX: -9, endX: 9, y: 0, z: -15.5, rotY: 0 }
    ]);
  }
}
