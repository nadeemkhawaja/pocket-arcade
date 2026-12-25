/* ============================================================================
   1. ACOUSTIC FOLEY SYNTHESIZER & LIVE UMPIRE SPEECH ENGINE
   ============================================================================ */
class TourAudio {
  constructor() {
    this.ctx = null;
    this.voice = true;
    this.on = true;
  }
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.out = this.ctx.createGain(); this.out.gain.value = this.on ? 1 : 0; this.out.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  speak(text) {
    if (!this.voice || !this.on || gs.screen !== 'play' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.08;
      u.pitch = 1.04;
      u.volume = 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  playPaddlePop(type = 'drive', power = 1.0) {
    if (gs.screen === 'menu' || !this.on) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Crisp Carbon Face Transient Snap
    const len = Math.floor(this.ctx.sampleRate * 0.038);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.007));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(type === 'dink' ? 1150 : 1720, now);
    bp.Q.setValueAtTime(3.0, now);

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(type === 'dink' ? 0.45 : 0.9, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.038);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.out);
    noise.start(now);

    // Hollow Wiffle Shell Resonance
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    const baseF = type === 'erne' ? 940 : (type === 'dink' ? 590 : 750);
    osc.frequency.setValueAtTime(baseF * power, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.055);
    og.gain.setValueAtTime(type === 'dink' ? 0.35 : 0.65, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(og);
    og.connect(this.out);
    osc.start(now);
    osc.stop(now + 0.065);
  }
  setOn(v) { this.on = v; if (this.out) this.out.gain.value = v ? 1 : 0; }
  tone(f0, f1, dur, vol, type) {
    if (!this.ctx || !this.on) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.02);
  }
  playNet() { this.tone(190, 70, 0.16, 0.4, 'triangle'); }
  playTick() { this.tone(900, 1300, 0.05, 0.12, 'triangle'); }
  playBounce() {
    if (gs.screen === 'menu' || !this.on) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(510, now);
    o.frequency.exponentialRampToValueAtTime(165, now + 0.042);
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    o.connect(g);
    g.connect(this.out);
    o.start(now);
    o.stop(now + 0.05);
  }
  playSneakerSqueak() {
    if (gs.screen === 'menu' || !this.on) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(2600 + Math.random() * 350, now);
    o.frequency.exponentialRampToValueAtTime(1900, now + 0.07);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    o.connect(g);
    g.connect(this.out);
    o.start(now);
    o.stop(now + 0.08);
  }
  playCrowdRoar(win = true) {
    if (gs.screen === 'menu' || !this.on) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 1.25;
    const size = Math.floor(this.ctx.sampleRate * dur);
    const b = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = b.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / size) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = b;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(win ? 1250 : 650, now);
    flt.Q.setValueAtTime(1.1, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.out);
    src.start(now);

    const chord = win ? [523.25, 659.25, 783.99, 1046.5] : [349.23, 311.13, 261.63];
    chord.forEach((f, i) => {
      const o = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + i * 0.07);
      og.gain.setValueAtTime(0.2, now + i * 0.07);
      og.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.25);
      o.connect(og);
      og.connect(this.out);
      o.start(now + i * 0.07);
      o.stop(now + i * 0.07 + 0.26);
    });
  }
}
const sfx = new TourAudio();
