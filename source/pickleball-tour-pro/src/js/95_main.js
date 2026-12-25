/* ---- 3D graphics recovery ----
   Phones may throw away the 3D picture while the game is in the background (another app, a locked
   screen). Without this the court stays black. We ask the browser to hand it back, show a short
   notice meanwhile, and if it never comes back, reload the page. */
const glNotice = document.createElement('div');
glNotice.id = 'gl-notice';
glNotice.innerHTML = '<strong>Reloading the court…</strong><span>Tap if it does not come back</span>';
glNotice.style.cssText = 'position:fixed;inset:0;z-index:90;display:none;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(6,10,18,0.92);color:#fff;font:800 18px system-ui,sans-serif;letter-spacing:0.5px;text-align:center;';
glNotice.querySelector('span').style.cssText = 'font-size:13px;font-weight:600;color:#94a3b8;';
document.body.appendChild(glNotice);
let glLost = false, glTimer = 0;
function glReload() { location.reload(); }
glNotice.addEventListener('click', glReload);
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); glLost = true; glNotice.style.display = 'flex';
  clearTimeout(glTimer);
  if (document.visibilityState === 'visible') glTimer = setTimeout(() => { if (glLost) glReload(); }, 3500);
}, false);
canvas.addEventListener('webglcontextrestored', () => { glLost = false; clearTimeout(glTimer); glNotice.style.display = 'none'; }, false);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const gl = renderer.getContext();
  if (glLost || (gl && gl.isContextLost && gl.isContextLost())) { glNotice.style.display = 'flex'; clearTimeout(glTimer); glTimer = setTimeout(() => { if (glLost || gl.isContextLost()) glReload(); }, 3500); }
});

document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') pauseGame(); });
function resize() { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); camAt.first = true; }
window.addEventListener('resize', resize);

setupVenue = Math.max(0, VENUES.findIndex((v) => v[0] === opts.venue)); gs.format = opts.format;
setVenue(VENUES[setupVenue][0]); rebuildAthletes(); applyOpts(); toMenu();

let lastT = performance.now(), manual = false;
function loop(now) {
  requestAnimationFrame(loop); if (manual) return;
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; updateGame(dt, now); renderer.render(scene, camera);
}
requestAnimationFrame(loop);
/* a handle for the automated tests */
window.__pb = { gs, opts, BOT, LEVELS, TOUR, stick, inputDir, levelAt, manual(v) { manual = v; }, step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) stepPlay(dt); }, tick(n, dt = 1 / 60) { for (let i = 0; i < n; i++) updateGame(dt, performance.now()); }, where() { const v = pUser.mesh.position.clone(); v.y = 1; v.project(camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; }, get camAt() { return camAt; }, frame(dt = 1 / 60, now = performance.now()) { updateGame(dt, now); renderer.render(scene, camera); },
  startMatch, resetMatch, resetServePositions, userSwing, serve, playShot, strike, assignBall, finishRally, matchOver, show, setVenue, planFor, serverOf, receiverOf, mates, isOut, everyone, spawnConfetti, get user() { return pUser; }, get partner() { return pPartner; }, get cpu() { return [pCPU1, pCPU2]; }, get tourAt() { return tourAt; }, set tourAt(v) { tourAt = v; } };
