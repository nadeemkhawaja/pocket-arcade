/* ============================================================================
   2. PROCEDURAL TEXTURES (FACES, CARBON PADDLE, SKY DOMES, 3D JUMBOTRON)
   ============================================================================ */
function createStylizedFaceTexture(skinColorHex, isFemale) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const hexStr = '#' + skinColorHex.toString(16).padStart(6, '0');
  ctx.fillStyle = hexStr;
  ctx.fillRect(0, 0, 256, 256);

  // Soft Rosy Cheek Blush (Switch Sports Style)
  ctx.fillStyle = 'rgba(255, 90, 120, 0.28)';
  ctx.beginPath();
  ctx.ellipse(76, 148, 20, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(180, 148, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Eyes (Centered on front of sphere UV)
  const drawEye = (cx, cy) => {
    // White sclera
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 17, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris
    ctx.fillStyle = isFemale ? '#10b981' : '#2563eb';
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 12, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy + 1, 7, 0, Math.PI * 2);
    ctx.fill();

    // Glossy Anime/Switch Catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 5, 4, 0, Math.PI * 2);
    ctx.arc(cx + 4, cy + 5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Upper Eyelash Line
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = isFemale ? 4.5 : 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Female Winged Eyelash flick
    if (isFemale) {
      ctx.beginPath();
      const dir = cx < 128 ? -1 : 1;
      ctx.moveTo(cx + dir * 16, cy - 6);
      ctx.lineTo(cx + dir * 23, cy - 13);
      ctx.stroke();
    }

    // Eyebrow
    ctx.strokeStyle = '#271c19';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 19, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  };

  drawEye(94, 122);
  drawEye(162, 122);

  // Cute Athletic Nose highlight
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.arc(128, 140, 4, 0, Math.PI * 2);
  ctx.fill();

  // Confident Smile
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(128, 152, 16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function createCarbonPaddleTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111622';
  ctx.fillRect(0, 0, 256, 256);

  // Carbon-Fiber Diagonal Weave
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 3;
  for (let i = -256; i < 512; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }
  // Neon Tour Target Graphics
  ctx.strokeStyle = '#00ffa3';
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 42, 160, 172);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRO TOUR', 128, 128);
  ctx.fillStyle = '#00e1ff';
  ctx.font = '800 18px sans-serif';
  ctx.fillText('CARBON 16MM', 128, 154);

  return new THREE.CanvasTexture(c);
}

function createWiffleBallTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9ff00';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#2b3300';
  for (let r = 1; r <= 4; r++) {
    const y = (r / 5) * 128;
    for (let col = 0; col < 10; col++) {
      const x = ((col + (r % 2) * 0.5) / 10) * 256;
      ctx.beginPath();
      ctx.arc(x, y, 6.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return new THREE.CanvasTexture(c);
}

// Live 3D Stadium Jumbotron Texture
const jumboCanvas = document.createElement('canvas');
jumboCanvas.width = 512;
jumboCanvas.height = 192;
const jumboCtx = jumboCanvas.getContext('2d');
const jumboTexture = new THREE.CanvasTexture(jumboCanvas);

function updateJumbotronScreen(headline = 'WELCOME TO CENTER COURT') {
  jumboCtx.fillStyle = '#050b16';
  jumboCtx.fillRect(0, 0, 512, 192);
  jumboCtx.strokeStyle = '#00ffa3';
  jumboCtx.lineWidth = 6;
  jumboCtx.strokeRect(6, 6, 500, 180);

  jumboCtx.fillStyle = '#00e1ff';
  jumboCtx.font = '900 22px sans-serif';
  jumboCtx.textAlign = 'center';
  jumboCtx.fillText(headline.toUpperCase(), 256, 44);

  jumboCtx.fillStyle = '#ffffff';
  jumboCtx.font = '900 64px sans-serif';
  const yPts = window.gameState ? window.gameState.scoreYou : 0;
  const cPts = window.gameState ? window.gameState.scoreCPU : 0;
  jumboCtx.fillText(`YOU  ${yPts}  -  ${cPts}  PRO`, 256, 120);

  jumboCtx.fillStyle = '#ffd000';
  jumboCtx.font = '800 20px sans-serif';
  jumboCtx.fillText('OFFICIAL PICKLEBALL WORLD CHAMPIONSHIP', 256, 162);
  jumboTexture.needsUpdate = true;
}

const paddleTex = createCarbonPaddleTexture();
const ballTex = createWiffleBallTexture();
