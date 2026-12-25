/* ============================================================================
   9. SCREENS, MATCH DISPLAY, WORLD TOUR AND CONTROLS
   ============================================================================ */
const el = (id) => document.getElementById(id);
const VENUES = [['park', 'Downtown Park', 'Painted walls and brick blocks'], ['beach', 'Malibu Beach Club', 'Palms and rolling surf'], ['city', 'Sunset Rooftop', 'Skyscrapers at dusk'], ['lake', 'Floating Lake Court', 'A pontoon under the mountains'], ['cruise', 'Ocean Cruise Deck', 'Top deck, open sea'], ['stadium', 'Grand Slam Arena', 'Floodlights and a full house']];
const venueName = (v) => VENUES.find((q) => q[0] === v)[1];
const KITS = [['Yellow', 0xf2c230, 0x1b1f27], ['Red', 0xd63a3a, 0xf4f4f2], ['Teal', 0x1f9e8a, 0x1e2a44], ['Violet', 0x7c4fd8, 0xf4f4f2]];
const TOUR = [
  { v: 'park', a: 'MAYA', b: 'TOBIN', s: 0, pts: 7 }, { v: 'beach', a: 'KAI', b: 'NOVA', s: 0.4, pts: 7 }, { v: 'city', a: 'DEX', b: 'IRIS', s: 0.8, pts: 7 },
  { v: 'lake', a: 'OTTO', b: 'WREN', s: 1.2, pts: 7 }, { v: 'cruise', a: 'BLAZE', b: 'CORA', s: 1.6, pts: 7 }, { v: 'stadium', a: 'REX', b: 'LENA', s: 2, pts: 11 }
];
/** Tour rivals sit between the three set levels, so each stop is a small step up. */
function levelAt(s) {
  const L = [LEVELS.rookie, LEVELS.pro, LEVELS.champ], i = Math.min(1, Math.floor(s)), u = s - i, o = Object.assign({}, L[i]);
  for (const k of ['speed', 'react', 'err', 'smart', 'pace', 'win']) o[k] = L[i][k] + (L[i + 1][k] - L[i][k]) * u; return o;
}
let tourAt = store.get('tour', 0), trophies = store.get('trophies', 0), hudDirty = true, setupVenue = 0;

/* ---- pages ---- */
const seg = (name, items, cur) => `<div class="seg">${items.map(([v, t, s]) => `<button type="button" data-set="${name}" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${t}${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`;
const field = (label, html) => `<div class="field"><label>${label}</label>${html}</div>`;
const head = (t, back) => `<div class="head"><button class="btn" type="button" data-go="${back}" aria-label="Back">&lt;</button><h2>${t}</h2></div>`;
const onOff = (k) => seg(k, [['true', 'ON'], ['false', 'OFF']], String(opts[k]));
const PAGES = {
  home: () => `<section class="page home"><div class="logo"><b>PICKLEBALL</b><span>TOUR PRO</span></div><div class="grow"></div>
    <button class="btn main" type="button" data-go="tour">WORLD TOUR<small>${tourAt >= TOUR.length ? 'Champion. Play it again' : `Stop ${tourAt + 1} of ${TOUR.length}: ${venueName(TOUR[tourAt].v)}`}</small></button>
    <button class="btn" type="button" data-go="setup" style="min-height:56px;font-size:25px">QUICK MATCH</button>
    <div class="two"><button class="btn" type="button" data-go="how">HOW TO PLAY</button><button class="btn" type="button" data-go="settings">SETTINGS</button></div></section>`,
  tour: () => `<section class="page dim">${head('WORLD TOUR', 'home')}<div class="scroll"><div class="cols" style="display:grid;gap:8px">${TOUR.map((s, i) => `<div class="stop ${i < tourAt ? 'won' : i === tourAt ? 'now' : 'lock'}"><em>${i + 1}</em><div><strong>${venueName(s.v)}</strong><span>${opts.format === 'doubles' ? `${s.a} and ${s.b}` : s.a}, rated ${(3.5 + s.s).toFixed(1)}${i < tourAt ? ', beaten' : ''}</span></div></div>`).join('')}</div></div>
    ${field('FORMAT', seg('format', [['doubles', 'DOUBLES'], ['singles', 'SINGLES']], opts.format))}<button class="btn main" type="button" data-act="tour">${tourAt >= TOUR.length ? 'START A NEW TOUR' : 'PLAY STOP ' + (tourAt + 1)}</button></section>`,
  setup: () => { const v = VENUES[setupVenue]; return `<section class="page dim" style="background:rgba(8,16,30,.72)">${head('QUICK MATCH', 'home')}<div class="scroll"><div class="venue"><button class="btn" type="button" data-act="prev" aria-label="Previous venue">&lt;</button><div><strong>${v[1]}</strong><span>${v[2]}</span></div><button class="btn" type="button" data-act="next" aria-label="Next venue">&gt;</button></div>
    <div class="cols tri" style="display:grid;gap:11px 20px">${field('FORMAT', seg('format', [['doubles', 'DOUBLES'], ['singles', 'SINGLES']], opts.format))}${field('RIVALS', seg('diff', Object.keys(LEVELS).map((k) => [k, LEVELS[k].name, LEVELS[k].rating]), opts.diff))}${field('GAME TO', seg('points', [[7, '7', 'short'], [11, '11', 'standard'], [15, '15', 'long']], opts.points))}${field('PLAYER', seg('gender', [['female', 'WOMAN'], ['male', 'MAN']], opts.gender))}${field('KIT', seg('kit', KITS.map((k, i) => [i, `<i class="swatch" style="background:#${k[1].toString(16).padStart(6, '0')}"></i>`, k[0]]), opts.kit))}</div></div><button class="btn main" type="button" data-act="quick">PLAY</button></section>`; },
  how: () => `<section class="page dim">${head('HOW TO PLAY', 'home')}<div class="scroll"><div class="cols" style="display:grid;gap:10px">
    ${[['TIMING', 'You run to the ball by yourself. Swing when the closing ring meets the ring at your feet. On time is faster and more accurate.'], ['AIM', 'Hold the stick or the arrows as you swing: left, right, up for deep, down for short.'], ['DRIVE', 'Fast and flat. A high ball becomes a smash.'], ['DINK', 'A soft drop into the kitchen that pulls rivals forward.'], ['LOB', 'High over players standing at the net.'], ['POWER', 'Good timing fills the ring. When it glows, hit a shot that is hard to return.'], ['SERVE', 'Stop the marker in the center. Land it past the kitchen in the far diagonal box.'], ['TWO BOUNCES', 'The serve and the return must each bounce before anyone may volley.'], ['KITCHEN', 'No volleys while standing in the zone beside the net.'], ['SCORE', 'Only the serving side scores. In doubles both partners serve before the ball changes sides. Win by two.']].map((t) => `<div class="tip"><b>${t[0]}</b><span>${t[1]}</span></div>`).join('')}
    <div class="tip"><b>KEYS</b><span>Arrows or WASD move and aim. Space drive, X dink, Z lob, Shift power, P pause.</span></div></div></div></section>`,
  settings: () => `<section class="page dim">${head('SETTINGS', gs.screen === 'play' ? 'pause' : 'home')}<div class="scroll"><div class="cols" style="display:grid;gap:11px 20px">${field('CAMERA', seg('cam', [[0, 'FOLLOW'], [1, 'COURTSIDE'], [2, 'OVERHEAD']], opts.cam))}${field('AUTO RUN TO THE BALL', onOff('autoRun'))}${field('SOUND', onOff('sound'))}${field('UMPIRE VOICE', onOff('voice'))}${field('CAMERA SHAKE', onOff('shake'))}
    ${field('SWING WITH YOUR WEBCAM', `<button class="btn" id="modal-cam-btn" type="button" data-act="webcam" style="width:100%">${camState.on ? 'TURN CAMERA OFF' : 'TURN CAMERA ON'}</button>`)}${field('WEBCAM SENSITIVITY', `<input type="range" id="cam-sens" min="15" max="65" value="${camState.sens}" aria-label="Webcam sensitivity">`)}</div></div></section>`,
  pause: () => `<section class="page dim" style="justify-content:center"><div class="final"><h1>PAUSED</h1><p>${venueName(gs.venue)}, ${gs.scoreYou} to ${gs.scoreCPU}</p></div><div style="display:grid;gap:11px;width:min(420px,100%);margin:0 auto"><button class="btn main" type="button" data-act="resume">RESUME</button><button class="btn" type="button" data-go="settings">SETTINGS</button><button class="btn" type="button" data-act="restart">RESTART MATCH</button><button class="btn" type="button" data-act="quit">QUIT TO MENU</button></div></section>`,
  result: () => { const S = gs.stats, w = gs.scoreYou > gs.scoreCPU, champ = w && gs.tour !== null && gs.tour === TOUR.length - 1, t = gs.tour !== null; return `<section class="page dim" style="background:rgba(8,16,30,.62);justify-content:center"><div class="final"><h1 style="color:${w ? 'var(--opt)' : '#ff9a88'}">${champ ? 'WORLD CHAMPION' : w ? 'YOU WIN' : 'DEFEAT'}</h1><div class="sc">${gs.scoreYou}<i>-</i>${gs.scoreCPU}</div><p>${champ ? 'Six venues, six wins. The trophy is yours.' : `Against ${rivalNames()} at ${venueName(gs.venue)}`}</p></div>
    <div class="card stats"><div><b>${S.winners + S.aces}</b><span>WINNERS</span></div><div><b>${S.faults}</b><span>ERRORS</span></div><div><b>${S.aces}</b><span>ACES</span></div><div><b>${S.perfect}</b><span>PERFECT HITS</span></div><div><b>${S.longest}</b><span>LONGEST RALLY</span></div><div><b>${t ? Math.min(tourAt, TOUR.length) + '/' + TOUR.length : LEVELS[opts.diff].rating}</b><span>${t ? 'TOUR STOPS' : 'RIVAL RATING'}</span></div></div>
    <button class="btn main" type="button" data-act="${t && w && !champ ? 'tour' : 'restart'}">${t && w && !champ ? 'NEXT STOP: ' + venueName(TOUR[tourAt].v).toUpperCase() : w ? 'PLAY AGAIN' : 'TRY AGAIN'}</button><button class="btn" type="button" data-act="quit">MAIN MENU</button></section>`; }
};
let page = 'home';
function show(p) { page = p; el('ui').innerHTML = p ? PAGES[p]() : ''; document.body.dataset.page = p || 'play'; if (p === 'setup') setVenue(VENUES[setupVenue][0]); }
function setVenue(v) { if (gs.venue === v && setVenue.done) return; setVenue.done = true; gs.venue = v; buildVenueEnvironment(v); }
const rivalNames = () => (gs.format === 'doubles' ? gs.rivals.join(' and ') : gs.rivals[0]);

el('ui').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; sfx.init(); sfx.playTick();
  if (b.dataset.go) { show(b.dataset.go); return; }
  if (b.dataset.set) {
    const k = b.dataset.set, v = b.dataset.v; opts[k] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; saveOpts(); applyOpts(k);
    const top = el('ui').querySelector('.scroll'), y = top ? top.scrollTop : 0; show(page); const n = el('ui').querySelector('.scroll'); if (n) n.scrollTop = y; return;
  }
  const a = b.dataset.act;
  if (a === 'prev' || a === 'next') { setupVenue = (setupVenue + (a === 'next' ? 1 : VENUES.length - 1)) % VENUES.length; opts.venue = VENUES[setupVenue][0]; saveOpts(); show('setup'); }
  else if (a === 'quick') startMatch(null);
  else if (a === 'tour') { if (tourAt >= TOUR.length) { tourAt = 0; store.set('tour', 0); } startMatch(tourAt); }
  else if (a === 'restart') startMatch(gs.tour);
  else if (a === 'resume') { gs.paused = false; show(''); }
  else if (a === 'quit') toMenu();
  else if (a === 'webcam') toggleWebcam();
});
el('ui').addEventListener('input', (e) => { if (e.target.id === 'cam-sens') camState.sens = +e.target.value; });
function applyOpts(k) {
  gs.camMode = opts.cam; gs.autoRun = opts.autoRun; sfx.voice = opts.voice; sfx.setOn(opts.sound); if (k === 'cam') camAt.first = true;
  if (!gs.active && ['format', 'gender', 'kit'].includes(k)) { gs.format = opts.format; rebuildAthletes(); demo(); }
}

/* ---- match flow ---- */
function resetMatch(target) {
  Object.assign(gs, { scoreYou: 0, scoreCPU: 0, target, servingTeam: 'you', serverNum: gs.format === 'doubles' ? 2 : 1, server: 0, right: { you: 0, cpu: 0 }, smashMeter: 0, stats: newStats(), later: [], paused: false, slow: 0, active: true });
  resetServePositions();
}
/** Behind the menus the four players rally by themselves. */
function demo() { gs.screen = 'menu'; gs.level = LEVELS.champ; gs.tour = null; gs.bot = 'play'; BOT.sigma = 0.05; resetMatch(99); el('hud').hidden = true; }
function toMenu() { demo(); show('home'); }
function startMatch(stop) {
  sfx.init(); const s = stop === null ? null : TOUR[stop]; gs.tour = stop; gs.format = opts.format; gs.level = s ? levelAt(s.s) : LEVELS[opts.diff];
  const at = VENUES.findIndex((v) => v[0] === (s ? s.v : VENUES[setupVenue][0])), r = TOUR.find((t) => t.v === VENUES[at][0]); gs.rivals = [r.a, r.b];
  setVenue(VENUES[at][0]); gs.bot = null; gs.screen = 'play'; stick.x = stick.z = 0; rebuildAthletes(); resetMatch(s ? s.pts : opts.points); applyOpts(); camAt.first = true;
  el('hud').hidden = false; el('name-you').textContent = gs.format === 'doubles' ? 'YOUR TEAM' : 'YOU'; el('name-cpu').textContent = gs.format === 'doubles' ? gs.rivals.join(' / ') : gs.rivals[0]; el('bug-to').textContent = 'TO ' + gs.target;
  show(''); showCallout('PLAY BALL', `${rivalNames()} at ${venueName(gs.venue)}`, 1500, true); gs.swingLock = 0.5;
}
function matchOver() {
  const w = gs.scoreYou > gs.scoreCPU; if (gs.tour !== null && w) { if (gs.tour === TOUR.length - 1) store.set('trophies', ++trophies); tourAt = Math.max(tourAt, gs.tour + 1); store.set('tour', tourAt); }
  gs.active = false; gs.screen = 'result'; el('hud').hidden = true; for (const a of everyone()) a.mood = (teamOf(a) === 'you') === w ? 'win' : 'lose';
  pUser.mesh.position.set(0, 0, 10.6); show('result'); if (w) spawnConfetti(true);
}
function pauseGame() { if (gs.screen !== 'play' || gs.paused || !gs.active) return; gs.paused = true; stick.x = stick.z = 0; show('pause'); }

/* ---- match display ---- */
let calloutT = 0;
function showCallout(big, small = '', ms = 1600, good) {
  updateJumbotronScreen(big); if (gs.screen !== 'play') return;
  const c = el('callout'); el('callout-big').textContent = big; el('callout-small').textContent = small; c.className = 'show ' + (good === undefined ? '' : good ? 'good' : 'bad'); clearTimeout(calloutT); calloutT = setTimeout(() => { c.className = ''; }, ms);
}
function feedback(s, col) { if (gs.screen !== 'play') return; const f = el('feedback'); f.textContent = s; f.style.color = col; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
let lastChip = '', lastPts = '';
function refreshHUD() {
  if (gs.screen !== 'play') return;
  if (hudDirty) {
    hudDirty = false; const p = gs.scoreYou + ':' + gs.scoreCPU, [oy, oc] = lastPts.split(':');
    el('pts-you').textContent = gs.scoreYou; el('pts-cpu').textContent = gs.scoreCPU;
    if (p !== lastPts) { for (const [id, a, b] of [['pts-you', oy, gs.scoreYou], ['pts-cpu', oc, gs.scoreCPU]]) if (+a < b) { const n = el(id); n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); } lastPts = p; }
    el('bug-call').textContent = getScoreString(); for (const t of ['you', 'cpu']) el('srv-' + t).className = 'srv' + (gs.servingTeam === t ? ' on' + (gs.format === 'doubles' && gs.serverNum === 1 ? ' two' : '') : '');
    el('power-ring').style.strokeDashoffset = 289 * (1 - gs.smashMeter / 100); document.querySelector('.power').classList.toggle('full', gs.smashMeter >= 100);
  }
  const mine = gs.phase === 'pre-serve' && serverOf() === pUser && gs.serveT > 0.1; el('serve').classList.toggle('show', mine); if (mine) el('serve-mark').style.left = 50 + gs.serveBar * 47 + '%';
  const lab = mine ? 'SERVE' : 'DRIVE'; if (el('drive-label').textContent !== lab) el('drive-label').textContent = lab;
  const inc = gs.phase === 'rally' && gs.lastHitter === 'cpu', me = gs.owner === pUser; let c = '';
  if (inc && gs.landing && gs.landing.out && gs.bounces === 0) c = 'leave|LET IT GO'; else if (inc && me && gs.shotCount < 2 && gs.bounces === 0) c = 'warn|LET IT BOUNCE'; else if (inc && me) c = 'mine|YOUR BALL'; else if (inc && gs.owner) c = '|PARTNER HAS IT';
  if (c !== lastChip) { lastChip = c; const [k, s] = c.split('|'); const n = el('chip'); if (s) n.textContent = s; n.className = c ? 'show ' + k : ''; }
}

/* ---- controls ---- */
const useTouch = (on) => document.body.classList.toggle('touch', on);
if (COARSE || navigator.maxTouchPoints > 1) useTouch(true);
const KEYS = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' };
const SHOTS = { ' ': 'drive', x: 'dink', e: 'dink', z: 'lob', q: 'lob', shift: 'erne' };
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') { if (gs.paused) { if (page === 'pause') { gs.paused = false; show(''); } else show('pause'); } else if (gs.screen === 'play') pauseGame(); else if (page !== 'home' && page !== 'result') show('home'); e.preventDefault(); return; }
  if (gs.screen !== 'play' || gs.paused) return;
  if (KEYS[k]) { inputDir[KEYS[k]] = true; useTouch(false); e.preventDefault(); } else if (SHOTS[k] && !e.repeat) { userSwing(SHOTS[k]); useTouch(false); e.preventDefault(); } else if (SHOTS[k]) e.preventDefault();
});
window.addEventListener('keyup', (e) => { const k = KEYS[e.key.toLowerCase()]; if (k) inputDir[k] = false; });
window.addEventListener('blur', () => { for (const k in inputDir) inputDir[k] = false; stick.x = stick.z = 0; });
document.querySelectorAll('.shot').forEach((b) => {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('on'); userSwing(b.dataset.shot); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on'));
});
el('btn-pause').addEventListener('click', pauseGame);
{
  const st = el('stick'), kn = el('knob'); let id = null;
  const move = (e) => { const r = st.getBoundingClientRect(), R0 = r.width * 0.36; let x = (e.clientX - r.left - r.width / 2) / R0, z = (e.clientY - r.top - r.height / 2) / R0; const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } kn.style.transform = `translate(${x * R0}px, ${z * R0}px)`; const dead = Math.hypot(x, z) < 0.18; stick.x = dead ? 0 : x; stick.z = dead ? 0 : z; };
  const end = (e) => { if (e.pointerId !== id) return; id = null; stick.x = stick.z = 0; kn.style.transform = ''; };
  st.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; try { st.setPointerCapture(id); } catch (x) { /* not capturable */ } move(e); }); st.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); }); st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
}
// on the court itself: tap to drive, swipe up to lob, swipe down to dink
let swipeY = null;
canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') useTouch(true); swipeY = e.clientY; });
canvas.addEventListener('pointerup', (e) => { if (swipeY === null) return; const dy = swipeY - e.clientY; swipeY = null; userSwing(dy > 45 ? 'lob' : dy < -45 ? 'dink' : 'drive'); });
