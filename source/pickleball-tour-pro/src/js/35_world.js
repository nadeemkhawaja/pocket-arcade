/* ============================================================================
   3b. WORLD UPGRADE: cinematic light, sky reflections, textured surfaces,
       animated water, clouds and sun, and two new venues (Floating Lake Court
       and Ocean Cruise Deck). The original venue builders run first
       (buildVenueBase); this layer restyles and adds on top.
   ============================================================================ */
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.02;
sunLight.shadow.radius = 3;
const pmrem = new THREE.PMREMGenerator(renderer);
let envTex = null;

/* ---- small canvas textures ---- */
function canvasTex(w, h, draw, repX = 1, repY = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
function speckle(x, w, h, n, alpha, light) {
  for (let i = 0; i < n; i++) {
    const v = light ? 255 : 0;
    x.fillStyle = `rgba(${v},${v},${v},${Math.random() * alpha})`;
    x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5);
  }
}
// acrylic court finish: near-white grain that the court colour multiplies
const grainTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, w, h); speckle(x, w, h, 5200, 0.09, false); speckle(x, w, h, 2600, 0.12, true); }, 6, 12);
const apronGrainTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#eeeeee'; x.fillRect(0, 0, w, h); speckle(x, w, h, 6000, 0.1, false); speckle(x, w, h, 3000, 0.1, true); }, 8, 10);
function planksTex(base, seam, repX, repY) {
  return canvasTex(512, 512, (x, w, h) => {
    const rows = 12, ph = h / rows;
    for (let r = 0; r < rows; r++) {
      let xo = -((r * 97) % 170);
      while (xo < w) {
        const len = 160 + ((r * 31 + xo) % 120);
        const t = ((r * 13 + xo * 7) % 9) / 9;
        const c = new THREE.Color(base).offsetHSL(0, 0, (t - 0.5) * 0.08);
        x.fillStyle = '#' + c.getHexString(); x.fillRect(xo, r * ph, len, ph);
        x.fillStyle = 'rgba(0,0,0,0.08)';
        for (let g = 0; g < 5; g++) x.fillRect(xo, r * ph + 4 + g * (ph / 5), len, 1);
        x.fillStyle = seam; x.fillRect(xo + len - 2, r * ph, 2, ph);
        xo += len;
      }
      x.fillStyle = seam; x.fillRect(0, r * ph + ph - 2, w, 2);
    }
    speckle(x, w, h, 2500, 0.08, false);
  }, repX, repY);
}
function grassTex() {
  return canvasTex(256, 256, (x, w, h) => {
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#4f8f3e' : '#5a9c48'; x.fillRect(0, i * 32, w, 32); }
    for (let i = 0; i < 9000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(30,70,20,0.35)' : 'rgba(150,200,110,0.25)'; x.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 3); }
  }, 20, 20);
}
function sandTex() {
  return canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#cdb184'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 9) { x.fillStyle = 'rgba(160,130,80,0.12)'; x.beginPath(); x.ellipse(w / 2, y + Math.sin(y) * 2, w, 2, 0, 0, Math.PI * 2); x.fill(); }
    speckle(x, w, h, 7000, 0.18, false); speckle(x, w, h, 3000, 0.25, true);
  }, 22, 22);
}
function brickTex(base, mortar, repX, repY) {
  return canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = mortar; x.fillRect(0, 0, w, h);
    const bw = 32, bh = 14;
    for (let r = 0; r * bh < h; r++) for (let c = -1; c * bw < w; c++) {
      const col = new THREE.Color(base).offsetHSL(0, 0, ((r * 7 + c * 13) % 9 - 4) * 0.012);
      x.fillStyle = '#' + col.getHexString(); x.fillRect(c * bw + (r % 2) * bw / 2 + 1, r * bh + 1, bw - 2, bh - 2);
    }
    speckle(x, w, h, 1800, 0.12, false);
  }, repX, repY);
}
/** A painted wall with bold street lettering in the colours of the club. */
function muralTex(base, inks) {
  return canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    speckle(x, w, h, 9000, 0.06, false);
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (let k = 0; k < 7; k++) {
      x.strokeStyle = inks[k % inks.length]; x.lineWidth = 6 + (k % 3) * 3; x.globalAlpha = 0.8;
      const cx = 70 + k * 140, cy = 80 + (k % 2) * 60;
      x.beginPath();
      for (let s = 0; s < 6; s++) { const a = s * 1.1 + k; x.lineTo(cx + Math.cos(a) * (30 + s * 9), cy + Math.sin(a * 1.3) * (22 + s * 5)); }
      x.stroke();
    }
    x.globalAlpha = 1;
    x.font = '900 92px system-ui, sans-serif'; x.textAlign = 'center';
    x.lineWidth = 10; x.strokeStyle = 'rgba(20,20,30,0.85)'; x.strokeText('POCKET ARCADE', w / 2, 170);
    x.fillStyle = inks[0]; x.fillText('POCKET ARCADE', w / 2, 170);
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, h - 16, w, 16);
  }, 1, 1);
}
function fenceTex() {
  return canvasTex(64, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(200,205,210,0.95)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.moveTo(w, 0); x.lineTo(0, h); x.stroke();
  }, 30, 3);
}
function netTex() {
  return canvasTex(64, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(25,28,34,1)'; x.lineWidth = 5;
    x.strokeRect(0, 0, w, h);
  }, 46, 4);
}
function bannerTex(text, bg, fg) {
  return canvasTex(512, 128, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, 0, w, 10);
    x.font = '900 64px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = fg; x.fillText(text, w / 2, h / 2 + 4);
  }, 1, 1);
}

/* ---- the net: a real see-through mesh ---- */
function upgradeNet() {
  scene.traverse((o) => {
    if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height === 0.86) {
      o.material = new THREE.MeshStandardMaterial({ map: netTex(), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.9 });
      o.geometry = new THREE.PlaneGeometry(COURT_W + 0.8, 0.86);
      o.castShadow = true;
    }
  });
}
upgradeNet();

/* ---- sky reflections for every shiny surface ---- */
function setEnvironment(top, mid, bot, sunDir) {
  const es = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const pos = geo.attributes.position, cols = [];
  const ct = new THREE.Color(top), cm = new THREE.Color(mid), cb = new THREE.Color(bot);
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 10; const c = y > 0 ? cm.clone().lerp(ct, y) : cm.clone().lerp(cb, Math.min(1, -y * 2)); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  es.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  sun.position.copy(sunDir).multiplyScalar(8);
  es.add(sun);
  const rt = pmrem.fromScene(es, 0.03);
  if (envTex) envTex.dispose();
  envTex = rt.texture;
  scene.environment = envTex;
}

/* ---- animated water: rolling swell, sky reflection, sun glints, foam ---- */
const waterMats = [];
function makeWater(w, d, seg, opts) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uTime: { value: 0 }, uFlow: { value: new THREE.Vector2(0, 0) }, uAmp: { value: 1 },
    uDeep: { value: new THREE.Color(opts.deep) }, uShallow: { value: new THREE.Color(opts.shallow) },
    uSky: { value: new THREE.Color(opts.sky) }, uSun: { value: new THREE.Color(opts.sun || 0xfff3d6) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.5, -0.75).normalize() }
  }]);
  uniforms.uFlow.value.set(opts.flowX || 0, opts.flowZ || 0);
  uniforms.uAmp.value = opts.amp || 1;
  if (opts.sunDir) uniforms.uSunDir.value.copy(opts.sunDir).normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms, fog: true,
    vertexShader: `
      uniform float uTime; uniform vec2 uFlow; uniform float uAmp;
      varying vec3 vWorld; varying vec3 vNrm; varying float vCrest;
      #include <fog_pars_vertex>
      float wv(vec2 p, vec2 d, float k, float s, float a, inout vec2 g) { float ph = dot(d, p) * k + uTime * s; g += d * k * a * cos(ph); return a * sin(ph); }
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec2 p = wp.xz + uFlow * uTime;
        vec2 g = vec2(0.0); float h = 0.0;
        h += wv(p, normalize(vec2(1.0, 0.35)), 0.32, 1.1, 0.17 * uAmp, g);
        h += wv(p, normalize(vec2(-0.45, 1.0)), 0.5, 1.6, 0.1 * uAmp, g);
        h += wv(p, normalize(vec2(0.7, -0.8)), 1.05, 2.2, 0.05 * uAmp, g);
        h += wv(p, normalize(vec2(-1.0, -0.25)), 1.8, 3.0, 0.024 * uAmp, g);
        wp.y += h;
        vNrm = normalize(vec3(-g.x, 1.0, -g.y));
        vCrest = h / max(0.001, uAmp);
        vWorld = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec2 uFlow; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform vec3 uSun; uniform vec3 uSunDir;
      varying vec3 vWorld; varying vec3 vNrm; varying float vCrest;
      #include <fog_pars_fragment>
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec3 V = normalize(cameraPosition - vWorld);
        vec2 q = (vWorld.xz + uFlow * uTime) * 1.4 + uTime * vec2(0.35, 0.22);
        vec3 N = normalize(vNrm + vec3(noise(q) - 0.5, 0.0, noise(q + 19.0) - 0.5) * 0.45);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 col = mix(uDeep, uShallow, clamp(vCrest * 2.2 + 0.45, 0.0, 1.0));
        col = mix(col, uSky, 0.12 + fres * 0.7);
        vec3 R = reflect(-uSunDir, N);
        col += uSun * pow(max(dot(R, V), 0.0), 140.0) * 2.4;
        float foam = smoothstep(0.66, 0.95, noise((vWorld.xz + uFlow * uTime) * 0.7 + uTime * 0.25)) * smoothstep(0.1, 0.35, vCrest);
        col = mix(col, vec3(0.94, 0.97, 1.0), foam * 0.55);
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
      }`
  });
  waterMats.push(mat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, seg, seg), mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}

/* ---- clouds and the sun ---- */
let CLOUD_TEX = null;
function cloudTexture() {
  if (CLOUD_TEX) return CLOUD_TEX;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const cx = 40 + Math.random() * 176, cy = 52 + Math.random() * 40, r = 18 + Math.random() * 30;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.6, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  }
  CLOUD_TEX = new THREE.CanvasTexture(c);
  return CLOUD_TEX;
}
function glowTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.25, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
let clouds = [];
function addSky(cfg) {
  clouds = [];
  if (cfg.clouds) {
    for (let i = 0; i < cfg.clouds; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexture(), color: cfg.cloudTint || 0xffffff, transparent: true, opacity: 0.85, fog: false, depthWrite: false }));
      const a = -Math.PI * 0.95 + (i / cfg.clouds) * Math.PI * 0.9 + Math.random() * 0.2;
      const r = 150 + Math.random() * 60;
      sp.position.set(Math.cos(a) * r, 24 + Math.random() * 30, Math.sin(a) * r);
      const s = 50 + Math.random() * 40;
      sp.scale.set(s, s * 0.45, 1);
      venueGroup.add(sp); clouds.push(sp);
    }
  }
  if (cfg.sun) {
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(cfg.sun, 'rgba(255,220,160,0)'), transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    sun.position.copy(cfg.sunPos); sun.scale.set(cfg.sunSize || 60, cfg.sunSize || 60, 1);
    venueGroup.add(sun);
  }
}

/* ---- helpers for scenery ---- */
const M = (hex, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal });
function box(w, h, d, mat, x, y, z, shadow) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (shadow) { m.castShadow = true; m.receiveShadow = true; } venueGroup.add(m); return m; }
function cyl(rt, rb, h, mat, x, y, z, seg = 14) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); venueGroup.add(m); return m; }
function sideCrowd(x, rotY, count, z0, z1, y = 0) {
  populateAudience([{ count, startX: x, endX: x, y, z: z0, rotY }]);
  crowdActors.slice(-count).forEach((a, i) => { a.group.position.z = z0 + (z1 - z0) * (count > 1 ? i / (count - 1) : 0.5); });
}
/* ---- per-venue palettes: calmer, real-world court colours ---- */
const PALETTE = {
  stadium: { court: 0x2f66bf, kitchen: 0x2d4f80, apron: 0x3d8f79 },
  city:    { court: 0x4a4fa6, kitchen: 0x353a78, apron: 0x3f4352 },
  park:    { court: 0x3170c6, kitchen: 0x34557f, apron: 0x45a084 },
  beach:   { court: 0x2c86b0, kitchen: 0x2b6584, apron: 0x3c9a88 },
  lake:    { court: 0x2f6bb4, kitchen: 0x2c4c78, apron: 0xffffff },
  cruise:  { court: 0x2e64b2, kitchen: 0x2b4e7d, apron: 0xffffff }
};
function paintCourt(v) {
  const p = PALETTE[v] || PALETTE.stadium;
  courtSurfaceMat.color.setHex(p.court); kitchenMatYou.color.setHex(p.kitchen); kitchenMatCPU.color.setHex(p.kitchen);
  [courtSurfaceMat, kitchenMatYou, kitchenMatCPU].forEach((m) => { m.map = grainTex; m.roughness = 0.62; m.envMapIntensity = 0.5; m.needsUpdate = true; });
  apronMat.color.setHex(p.apron); apronMat.roughness = 0.85; apronMat.needsUpdate = true;
  apronMat.map = v === 'lake' ? planksTex('#8a6a4a', 'rgba(40,25,10,0.7)', 3, 4) : v === 'cruise' ? planksTex('#a8743f', 'rgba(50,30,12,0.8)', 3, 4) : apronGrainTex;
}

/* ---- lighting moods ---- */
function setMood(m) {
  hemiLight.color.setHex(m.sky); hemiLight.groundColor.setHex(m.ground); hemiLight.intensity = m.hemi * 0.35;
  sunLight.color.setHex(m.sunCol); sunLight.intensity = m.sun;
  renderer.toneMappingExposure = (m.exposure || 1.0) * 0.92;
  scene.fog = new THREE.FogExp2(m.fog, m.fogD);
  scene.background = makeSkyGradientTexture(m.skyTop, m.skyMid, m.skyBot);
  setEnvironment(m.skyTop, m.skyMid, m.skyBot, sunLight.position.clone().normalize());
}

/* ============================================================ venues */
function venueStadium() {
  setMood({ sky: 0x9fb8ff, ground: 0x1a2236, hemi: 0.75, sunCol: 0xffffff, sun: 1.25, fog: 0x0e1730, fogD: 0.006, skyTop: '#03060f', skyMid: '#0b1631', skyBot: '#1b2f52', exposure: 1.25 });
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.85), new THREE.MeshBasicMaterial({ map: bannerTex('POCKET ARCADE  TOUR FINALS', '#0d1f3c', '#7fe3ff') }));
  ban.position.set(0, 0.43, -16.04); venueGroup.add(ban);
}
function venueCity() {
  setMood({ sky: 0xffb0d0, ground: 0x241c3a, hemi: 0.8, sunCol: 0xffc078, sun: 1.15, fog: 0x3a1f5e, fogD: 0.006, skyTop: '#1b0f35', skyMid: '#7a3fa0', skyBot: '#ff8a50' });
  addSky({ clouds: 6, cloudTint: 0xffb6a0, sun: 'rgba(255,190,120,1)', sunPos: new THREE.Vector3(-40, 14, -170), sunSize: 70 });
  // towers near or behind the high camera move out so they never fill the view
  venueGroup.children.forEach((o) => {
    if (o.isMesh && o.geometry.type === 'BoxGeometry' && o.geometry.parameters.height > 15 && o.position.z > -12) {
      const r = Math.hypot(o.position.x, o.position.z + 4), k = Math.max(1, 60 / r);
      o.position.x *= k; o.position.z = (o.position.z + 4) * k - 4;
    }
  });
}
function venuePark() {
  // a downtown park court: painted walls, chain-link fencing, brick blocks and trees beyond
  setMood({ sky: 0xcfe6ff, ground: 0x4a6a3a, hemi: 0.85, sunCol: 0xfff3dc, sun: 1.25, fog: 0xcfe2f0, fogD: 0.0045, skyTop: '#2f7fc8', skyMid: '#8cc4ec', skyBot: '#e4f2fb' });
  addSky({ clouds: 9, sun: 'rgba(255,250,225,1)', sunPos: new THREE.Vector3(60, 90, -160), sunSize: 46 });
  venueGroup.children.forEach((o) => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 140) { o.material = new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 0.95 }); o.receiveShadow = true; } });
  const wallMat = new THREE.MeshStandardMaterial({ map: muralTex('#d8c7a8', ['#e8a521', '#2f6fb5', '#c0392b', '#2e8b57']), roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(26, 3.2, 0.4), [M(0xcfbfa2), M(0xcfbfa2), M(0xcfbfa2), M(0xcfbfa2), wallMat, M(0xcfbfa2)]);
  back.position.set(0, 1.6, -17.6); back.castShadow = back.receiveShadow = true; venueGroup.add(back);
  // chain-link fence above the wall and down both sides
  const fenceMat = new THREE.MeshStandardMaterial({ map: fenceTex(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.4 });
  const postMat = M(0x8a9098, 0.4, 0.7);
  const fence = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.2), fenceMat); fence.position.set(0, 4.3, -17.6); venueGroup.add(fence);
  [-1, 1].forEach((sx) => {
    const sf = new THREE.Mesh(new THREE.PlaneGeometry(34, 2.6), fenceMat); sf.rotation.y = Math.PI / 2; sf.position.set(sx * 13, 1.3, 0); venueGroup.add(sf);
    for (let z = -17; z <= 17; z += 3.4) cyl(0.05, 0.05, 2.7, postMat, sx * 13, 1.35, z, 8);
    // low sponsor boards along the sides
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.8), new THREE.MeshBasicMaterial({ map: bannerTex('POCKET ARCADE', '#f4f6f8', '#2f6fb5'), side: THREE.DoubleSide }));
    bd.rotation.y = -sx * Math.PI / 2; bd.position.set(sx * 12.9, 0.4, -4); venueGroup.add(bd);
  });
  for (let x = -13; x <= 13; x += 3.25) cyl(0.05, 0.05, 2.3, postMat, x, 4.3, -17.6, 8);
  // brick blocks behind
  const brick = new THREE.MeshStandardMaterial({ map: brickTex('#9a4b35', '#d8cfc2', 4, 6), roughness: 0.9 });
  const win = new THREE.MeshStandardMaterial({ color: 0x2a3644, roughness: 0.2, metalness: 0.5 });
  [[-18, 16], [-4, 22], [12, 18], [24, 14]].forEach(([x, h], i) => {
    const b = box(13, h, 9, brick, x, h / 2, -32 - (i % 2) * 4, false);
    for (let r = 0; r < h / 3 - 1; r++) for (let c = 0; c < 4; c++) box(1.4, 1.6, 0.1, win, x - 4.5 + c * 3, 3 + r * 3, b.position.z + 4.52, false);
  });
  // spectators standing along the side fences
  sideCrowd(-14.3, Math.PI / 2, 8, -9, 9);
  sideCrowd(14.3, -Math.PI / 2, 8, -9, 9);
}
function venueBeach() {
  setMood({ sky: 0xd8f0ff, ground: 0xc9b48a, hemi: 0.85, sunCol: 0xfff1d0, sun: 1.3, fog: 0xd6ecf7, fogD: 0.004, skyTop: '#1c78c0', skyMid: '#7cc3ea', skyBot: '#f2e6c8' });
  addSky({ clouds: 8, sun: 'rgba(255,248,220,1)', sunPos: new THREE.Vector3(-70, 70, -170), sunSize: 50 });
  venueGroup.children.slice().forEach((o) => {
    if (o === oceanMesh) venueGroup.remove(o);
    else if (o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 140) {
      o.geometry = new THREE.PlaneGeometry(170, 92); o.position.z = 18;
      o.material = new THREE.MeshStandardMaterial({ map: sandTex(), roughness: 1 }); o.receiveShadow = true;
    }
  });
  const sea = makeWater(420, 230, 120, { deep: 0x0b5a8a, shallow: 0x2bb3c9, sky: 0xbfe6f7, amp: 0.9, sunDir: new THREE.Vector3(-0.35, 0.35, -0.85) });
  sea.position.set(0, -0.12, -143); venueGroup.add(sea);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(170, 2.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.0, -28.4); venueGroup.add(foam); worldFx.foam = foam;
  oceanMesh = null;
}
function venueLake() {
  // a court on a wooden pontoon in the middle of a mountain lake, at golden hour
  setMood({ sky: 0xffd9a8, ground: 0x2c4a58, hemi: 0.8, sunCol: 0xffcf8a, sun: 1.3, fog: 0xe9c79a, fogD: 0.0042, skyTop: '#365c94', skyMid: '#f0a868', skyBot: '#ffe0b0' });
  addSky({ clouds: 7, cloudTint: 0xffd0b0, sun: 'rgba(255,214,150,1)', sunPos: new THREE.Vector3(30, 18, -175), sunSize: 80 });
  const lake = makeWater(700, 700, 150, { deep: 0x123f5c, shallow: 0x2f7d8c, sky: 0xf2c595, sun: 0xffd9a0, amp: 0.55, sunDir: new THREE.Vector3(0.15, 0.12, -1) });
  lake.position.y = -0.62; venueGroup.add(lake);
  // the pontoon: deck edge, white floats and rope posts
  const wood = M(0x5c4330, 0.85), dark = M(0x3e2c1f, 0.9);
  box(24.6, 0.5, 34.6, wood, 0, -0.27, 0, true);
  box(24.9, 0.12, 0.3, dark, 0, -0.02, 17.3, false); box(24.9, 0.12, 0.3, dark, 0, -0.02, -17.3, false);
  const floatMat = M(0xf1f1ec, 0.5);
  [-11.6, -4, 4, 11.6].forEach((x) => { const f = cyl(0.55, 0.55, 33, floatMat, x, -0.62, 0, 18); f.rotation.x = Math.PI / 2; });
  const ropeMat = M(0xd8c39a, 0.9);
  for (let z = -17; z <= 17; z += 2.83) [-12.2, 12.2].forEach((x) => cyl(0.07, 0.07, 1.1, dark, x, 0.55, z, 8));
  [-12.2, 12.2].forEach((x) => { const r = cyl(0.025, 0.025, 34, ropeMat, x, 0.95, 0, 6); r.rotation.x = Math.PI / 2; });
  // the dock with a floating stand behind the far baseline
  box(5, 0.3, 14, wood, 0, -0.2, -24, true);
  box(22, 0.4, 5, wood, 0, -0.2, -20.5, true);
  for (let r = 0; r < 3; r++) box(20, 0.35 + r * 0.45, 1.1, M(0x6f5238, 0.85), 0, (0.35 + r * 0.45) / 2, -19 - r * 1.1, true);
  populateAudience([{ count: 14, startX: -9, endX: 9, y: 0.25, z: -19, rotY: 0 }, { count: 12, startX: -8.5, endX: 8.5, y: 0.7, z: -20.1, rotY: 0 }, { count: 10, startX: -8, endX: 8, y: 1.15, z: -21.2, rotY: 0 }]);
  // moored boats and bobbing buoys
  worldFx.bobbers = [];
  const hullCols = [0xf4f4f0, 0xc0392b, 0x2f6fb5];
  [[-8, -27, 0.2], [7, -28.5, -0.25], [-16, -12, 1.35], [16, 6, -1.4]].forEach(([x, z, ry], i) => {
    const boat = new THREE.Group(); boat.position.set(x, -0.45, z); boat.rotation.y = ry;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2, 0.7, 5.2), M(hullCols[i % 3], 0.5)); boat.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.01, 1.6, 4), M(hullCols[i % 3], 0.5)); bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.5); bow.position.set(0, 0, -3.3); boat.add(bow);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 1.6), M(0xe8e8e2, 0.4)); cab.position.set(0, 0.6, 0.6); boat.add(cab);
    venueGroup.add(boat); worldFx.bobbers.push({ o: boat, base: -0.45, ph: i * 1.7, roll: 0.05 });
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, r = 30 + (i % 3) * 8;
    if (Math.sin(a) > 0.55) continue;
    const b = new THREE.Group(); b.position.set(Math.cos(a) * r, -0.5, Math.sin(a) * r);
    b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.9, 12), M(i % 2 ? 0xe74c3c : 0xf5f5f5, 0.5)));
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 12), M(0xf1c40f, 0.4)); top.position.y = 0.7; b.add(top);
    venueGroup.add(b); worldFx.bobbers.push({ o: b, base: -0.5, ph: i, roll: 0.12 });
  }
  // mountains with snow, and pine islands
  const rock = M(0x3b5566, 0.95), snow = M(0xf4f1ea, 0.8), pine = M(0x23452f, 0.9);
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI + (i / 15) * Math.PI, r = 170 + (i % 4) * 22, h = 40 + ((i * 37) % 45);
    const mx = Math.cos(a) * r, mz = Math.sin(a) * r - 10;
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(h * 0.95, h, 7), rock); mtn.position.set(mx, h / 2 - 2, mz); venueGroup.add(mtn);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(h * 0.95 * 0.3, h * 0.3, 7), snow); cap.position.set(mx, h - 2 - h * 0.15 + 0.2, mz); venueGroup.add(cap);
  }
  [[-48, -70], [55, -85], [-80, -30], [75, -20]].forEach(([x, z], i) => {
    const isl = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 8), M(0x4d5a3a, 0.95)); isl.scale.set(1, 0.18, 0.8); isl.position.set(x, -0.6, z); venueGroup.add(isl);
    for (let t = 0; t < 7; t++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4.6 + (t % 3), 8), pine); tr.position.set(x - 5 + t * 1.7, 2, z + ((t * 13) % 7) - 3); venueGroup.add(tr); }
  });
  // warm lanterns at the corners
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
  [[-12.2, -17], [12.2, -17], [-12.2, 17], [12.2, 17]].forEach(([x, z]) => { cyl(0.08, 0.1, 3, dark, x, 1.5, z, 8); const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), lampMat); l.position.set(x, 3.1, z); venueGroup.add(l); });
}
function venueCruise() {
  // the top deck of a cruise liner under way in the tropics
  setMood({ sky: 0xd6efff, ground: 0x8a6a4a, hemi: 0.85, sunCol: 0xfff4dc, sun: 1.3, fog: 0xcfe9f8, fogD: 0.0028, skyTop: '#0b5fa8', skyMid: '#5fb6ea', skyBot: '#e2f4ff' });
  addSky({ clouds: 10, sun: 'rgba(255,250,230,1)', sunPos: new THREE.Vector3(70, 85, -170), sunSize: 48 });
  const ocean = makeWater(900, 900, 170, { deep: 0x063e72, shallow: 0x1f7fb3, sky: 0xbfe2f7, amp: 1.6, flowZ: 7, sunDir: new THREE.Vector3(0.35, 0.45, -0.82) });
  const oceanRoll = new THREE.Group(); oceanRoll.add(ocean); ocean.position.y = -13; venueGroup.add(oceanRoll); worldFx.roll = oceanRoll;
  // wake behind the ship
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(22, 160), wakeMat); wake.rotation.x = -Math.PI / 2; wake.position.set(0, -12.8, 120); oceanRoll.add(wake);
  // deck and hull
  const teak = new THREE.MeshStandardMaterial({ map: planksTex('#a8743f', 'rgba(50,30,12,0.8)', 6, 14), roughness: 0.8 });
  box(36, 0.3, 120, teak, 0, -0.18, -20, false).receiveShadow = true;
  const white = M(0xf6f7f8, 0.45), navy = M(0x13284a, 0.5), red = M(0xc8272d, 0.5), glass = M(0x1b2b3d, 0.15, 0.6);
  [-1, 1].forEach((sx) => {
    box(0.8, 13, 120, white, sx * 18.4, -6.6, -20, false);
    box(0.84, 1.1, 120, navy, sx * 18.4, -12.2, -20, false);
    // railing: posts, rails and glass panels
    for (let z = -60; z <= 30; z += 3) cyl(0.05, 0.05, 1.2, M(0xc9ced6, 0.3, 0.8), sx * 17.6, 0.6, z, 8);
    const rail = cyl(0.06, 0.06, 90, M(0xc9ced6, 0.3, 0.8), sx * 17.6, 1.2, -15, 8); rail.rotation.x = Math.PI / 2;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(90, 1.05), new THREE.MeshStandardMaterial({ color: 0x9fd4ef, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide }));
    pane.rotation.y = Math.PI / 2; pane.position.set(sx * 17.6, 0.6, -15); venueGroup.add(pane);
    // loungers and umbrellas
    for (let z = -12; z <= 10; z += 5.5) {
      box(0.9, 0.3, 2.2, white, sx * 15.4, 0.15, z, true);
      cyl(0.04, 0.04, 2.6, M(0xb0b4ba), sx * 15.4, 1.3, z - 0.6, 6);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 10), M(z % 11 ? 0xf2a33a : 0x2a9d8f, 0.7)); um.position.set(sx * 15.4, 2.7, z - 0.6); um.castShadow = true; venueGroup.add(um);
    }
  });
  // the pool behind the far baseline
  box(14, 0.5, 7, white, 0, 0.05, -24, true);
  const pool = makeWater(13, 6, 24, { deep: 0x1aa7c9, shallow: 0x6fe3f0, sky: 0xd9f6ff, amp: 0.06 });
  pool.position.set(0, 0.32, -24); venueGroup.add(pool);
  // superstructure: decks of cabins, the bridge, funnels, lifeboats, mast
  for (let i = 0; i < 3; i++) {
    const w = 32 - i * 5, z = -38 - i * 2, y = 2 + i * 3;
    box(w, 3, 14, white, 0, y, z, false);
    box(w + 0.05, 0.9, 0.1, glass, 0, y + 0.2, z + 7.01, false);
  }
  box(26, 1.4, 6, white, 0, 10.2, -36.5, false);
  box(26.05, 0.8, 0.1, glass, 0, 10.3, -33.45, false);
  [-4.5, 4.5].forEach((fx) => {
    const fun = cyl(2.1, 2.5, 8, red, fx, 13.5, -46, 20); fun.rotation.x = -0.12;
    const band = cyl(2.13, 2.13, 1.4, navy, fx, 17, -46.4, 20); band.rotation.x = -0.12;
  });
  const mast = cyl(0.18, 0.25, 9, M(0xdfe3e8, 0.4, 0.5), 0, 15.5, -37, 8);
  box(3, 0.2, 0.4, M(0xdfe3e8, 0.4, 0.5), 0, 18.5, -37, false);
  [-1, 1].forEach((sx) => { for (let i = 0; i < 4; i++) { const lb = cyl(0.9, 0.9, 5, M(0xf28c28, 0.5), sx * 16.3, 4.6, -36 - i * 6, 14); lb.rotation.x = Math.PI / 2; } });
  // bunting from the mast to the rails
  const flagCols = [0xe74c3c, 0xf1c40f, 0x2ecc71, 0x3498db, 0xffffff];
  [-1, 1].forEach((sx) => {
    for (let i = 1; i < 18; i++) {
      const t = i / 18, x = sx * 17.6 * t, y = 18.5 - (18.5 - 1.6) * t - Math.sin(t * Math.PI) * 1.2, z = -37 + 25 * t;
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 3), new THREE.MeshBasicMaterial({ color: flagCols[i % 5] })); f.position.set(x, y - 0.3, z); f.rotation.z = Math.PI; venueGroup.add(f);
    }
  });
  worldFx.smoke = []; worldFx.smokeT = 0; worldFx.funnels = [new THREE.Vector3(-4.5, 17.8, -46.8), new THREE.Vector3(4.5, 17.8, -46.8)];
  // passengers along the rails and behind the court
  populateAudience([{ count: 14, startX: -9, endX: 9, y: 0, z: -16.5, rotY: 0 }]);
  sideCrowd(-16.6, Math.PI / 2, 9, -12, 12);
  sideCrowd(16.6, -Math.PI / 2, 9, -12, 12);
}

/* ---- per-frame life: water, bobbing, roll, smoke, drifting clouds ---- */
const worldFx = {};
function venueTick(dt, now) {
  const t = now / 1000;
  waterMats.forEach((m) => { m.uniforms.uTime.value = t; });
  if (worldFx.bobbers) worldFx.bobbers.forEach((b, i) => { b.o.position.y = b.base + Math.sin(t * 1.3 + b.ph) * 0.12; b.o.rotation.z = Math.sin(t * 1.1 + b.ph) * b.roll; });
  if (worldFx.roll) { worldFx.roll.rotation.z = Math.sin(t * 0.35) * 0.012; worldFx.roll.rotation.x = Math.sin(t * 0.27) * 0.006; }
  if (worldFx.foam) worldFx.foam.material.opacity = 0.35 + Math.sin(t * 0.8) * 0.2;
  clouds.forEach((c, i) => { c.position.x += dt * (0.6 + (i % 3) * 0.25); if (c.position.x > 220) c.position.x = -220; });
  if (worldFx.smoke) {
    worldFx.smokeT -= dt;
    if (worldFx.smokeT <= 0 && worldFx.smoke.length < 24) {
      worldFx.smokeT = 0.35;
      worldFx.funnels.forEach((f) => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshLambertMaterial({ color: 0xd9dde2, transparent: true, opacity: 0.55, depthWrite: false }));
        p.position.copy(f); venueGroup.add(p); worldFx.smoke.push({ m: p, life: 4 });
      });
    }
    for (let i = worldFx.smoke.length - 1; i >= 0; i--) {
      const s = worldFx.smoke[i]; s.life -= dt;
      s.m.position.y += dt * 1.6; s.m.position.z += dt * 3.2; s.m.scale.setScalar(1 + (4 - s.life) * 0.7); s.m.material.opacity = Math.max(0, s.life / 4) * 0.5;
      if (s.life <= 0) { venueGroup.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); worldFx.smoke.splice(i, 1); }
    }
  }
}
const __baseAnimWorld = animateAudienceAndWorld;
animateAudienceAndWorld = function (dt, now) { __baseAnimWorld(dt, now); venueTick(dt, now); };

/* ---- the venue builder the game calls ---- */
function buildVenueEnvironment(venueType = 'stadium') {
  venueGroup.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
  waterMats.length = 0; clouds = [];
  for (const k of Object.keys(worldFx)) delete worldFx[k];
  const base = (venueType === 'lake' || venueType === 'cruise') ? 'stadium' : venueType;
  buildVenueBase(base);
  if (venueType === 'lake' || venueType === 'cruise') {
    // clear the arena's stands and lights, keep nothing of it but the court
    while (venueGroup.children.length) venueGroup.remove(venueGroup.children[0]);
    crowdActors = []; oceanMesh = null;
  }
  paintCourt(venueType);
  ({ stadium: venueStadium, city: venueCity, park: venuePark, beach: venueBeach, lake: venueLake, cruise: venueCruise }[venueType] || venueStadium)();
  // crowd shirts in softer, real-world colours
  const shirts = [0x2f6fb5, 0xe8e8e8, 0xc0392b, 0x2e8b57, 0xf2a33a, 0x34495e, 0x8e6bbf, 0xd35400];
  crowdActors.forEach((a, i) => { a.group.children.forEach((m) => { if (m !== a.head && m.material && m.material.color) { m.material = new THREE.MeshStandardMaterial({ color: shirts[(i * 5 + 3) % shirts.length], roughness: 0.8 }); } }); });
}
