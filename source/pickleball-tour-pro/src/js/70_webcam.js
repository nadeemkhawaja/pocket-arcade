/* ============================================================================
   7. WEBCAM HAND-RAISE MOTION SENSOR
   ============================================================================ */
const camState = { sens: 38, on: false, stream: null, prev: null, cd: 0 };
const cTiny = document.createElement('canvas');
cTiny.width = 80;
cTiny.height = 60;
const ctxTiny = cTiny.getContext('2d', { willReadFrequently: true });

async function toggleWebcam() {
  const widget = el('cam-widget'), label = (t) => { const b = el('modal-cam-btn'); if (b) b.textContent = t; };
  if (camState.on) { if (camState.stream) camState.stream.getTracks().forEach((t) => t.stop()); camState.on = false; widget.style.display = 'none'; label('TURN CAMERA ON'); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 160, height: 120, facingMode: 'user' }, audio: false });
    el('cam-video').srcObject = stream; camState.stream = stream; camState.on = true; widget.style.display = 'block'; label('TURN CAMERA OFF');
  } catch (e) { label('CAMERA BLOCKED: ALLOW IT AND TRY AGAIN'); }
}

function updateWebcam(dt) {
  if (!camState.on) return;
  if (camState.cd > 0) camState.cd -= dt;
  const v = document.getElementById('cam-video');
  if (v.readyState < 2) return;

  ctxTiny.drawImage(v, 0, 0, 80, 60);
  const frame = ctxTiny.getImageData(0, 0, 80, 60).data;

  let motion = 0;
  if (camState.prev) {
    for (let y = 0; y < 28; y++) {
      for (let x = 0; x < 80; x++) {
        const i = (y * 80 + x) * 4;
        if (Math.abs(frame[i] - camState.prev[i]) + Math.abs(frame[i + 1] - camState.prev[i + 1]) > 52) {
          motion++;
        }
      }
    }
  }
  camState.prev = new Uint8ClampedArray(frame);

  const ov = document.getElementById('cam-overlay');
  const octx = ov.getContext('2d');
  octx.clearRect(0, 0, 160, 120);

  const thresh = 78 - camState.sens;
  const triggered = motion > thresh;

  octx.strokeStyle = triggered ? '#ffd000' : '#00ffa3';
  octx.lineWidth = triggered ? 4 : 2;
  octx.strokeRect(4, 4, 152, 54);
  octx.fillStyle = triggered ? 'rgba(255, 208, 0, 0.28)' : 'rgba(0, 255, 163, 0.12)';
  octx.fillRect(4, 4, 152, 54);

  if (triggered && camState.cd <= 0) {
    camState.cd = 0.36;
    const nearNVZ = pUser.mesh.position.z < KITCHEN_Z + 1.45;
    if (gs.smashMeter >= 100) userSwing('erne');
    else if (nearNVZ && gs.shotCount >= 2) userSwing('dink');
    else userSwing('drive');
  }
}
