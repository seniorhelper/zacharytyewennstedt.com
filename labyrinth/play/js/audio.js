// All sound is synthesized on the spot. No files.
import { clamp, rng } from './util.js';
const r = rng(99);
export class Audio3 {
  constructor() { this.ctx = null; this.muted = false; this.music = true; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; let c; try { c = this.ctx = new C(); } catch (e) { return; }
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.8; const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = this.music ? 0.32 : 0; this.mus.connect(this.out);
    const len = c.sampleRate * 2, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let br = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; br = (br + 0.03 * w) / 1.03; d[i] = w * 0.35 + br * 5; }
    // a small echoey room for the music
    const dl = c.createDelay(1); dl.delayTime.value = 0.42; const fb = c.createGain(); fb.gain.value = 0.36; const lp = c.createBiquadFilter(); lp.frequency.value = 1500; this.mus.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.out);
    this.wind = this.loop(260, 0.6, 0.05); this.lava = this.loop(120, 1.2, 0, true); this.water = this.loop(1500, 0.5, 0, true); this.warp = this.loop(500, 3, 0); this.hum = this.osc('sine', 98, 0, true); this.hum2 = this.osc('sine', 147.5, 0, true);
    this.next = c.currentTime + 0.3; this.bar = 0; this.bub = 0;
  }
  loop(f, q, g, pan) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f; bf.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(bf); bf.connect(a); let p = null; if (pan && c.createStereoPanner) { p = c.createStereoPanner(); a.connect(p); p.connect(this.sfx); } else a.connect(this.sfx); s.start(0, Math.random()); return { f: bf, g: a, p }; }
  osc(type, f, g, pan) { const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.value = f; const a = c.createGain(); a.gain.value = g; o.connect(a); let p = null; if (pan && c.createStereoPanner) { p = c.createStereoPanner(); a.connect(p); p.connect(this.sfx); } else a.connect(this.sfx); o.start(); return { o, g: a, p }; }
  setMuted(m) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05); }
  setMusic(m) { this.music = m; if (this.ctx) this.mus.gain.setTargetAtTime(m ? 0.32 : 0, this.ctx.currentTime, 0.2); }
  set(l, g, pan) { const t = this.ctx.currentTime; l.g.gain.setTargetAtTime(g, t, 0.15); if (l.p && pan !== undefined) l.p.pan.setTargetAtTime(clamp(pan, -1, 1), t, 0.1); }
  // called a few times a second with what is around the listener
  ambience(o) { if (!this.ctx) return; this.set(this.wind, o.wind); this.wind.f.frequency.setTargetAtTime(230 + Math.sin(this.ctx.currentTime * 0.4) * 90, this.ctx.currentTime, 0.5); this.set(this.lava, o.lava * 0.6, o.lavaPan); this.set(this.water, o.water * 0.16, o.waterPan); this.set(this.warp, o.warp * 0.4); this.warp.f.frequency.setTargetAtTime(300 + o.warp * 700, this.ctx.currentTime, 0.4); this.set(this.hum, o.well * 0.12, o.wellPan); this.set(this.hum2, o.well * 0.06, o.wellPan); if (o.lava > 0.15 && Math.random() < 0.25) this.blip(70 + Math.random() * 90, 150 + Math.random() * 120, 0.09, 0.12 * o.lava, 'sine', o.lavaPan || 0); this.tune(o.mood || 0); }
  blip(f0, f1, len, g, type = 'sine', pan = 0, delay = 0, dest) { const c = this.ctx; if (!c) return; const t = c.currentTime + delay, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + Math.min(0.02, len * 0.2)); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a); this.tail(a, pan, dest); o.start(t); o.stop(t + len + 0.05); }
  hiss(f0, f1, q, len, g, pan = 0, delay = 0, type = 'bandpass') { const c = this.ctx; if (!c) return; const t = c.currentTime + delay, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); const a = c.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + Math.min(0.03, len * 0.15)); a.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(a); this.tail(a, pan); s.start(t, Math.random()); s.stop(t + len + 0.05); }
  tail(a, pan, dest) { const c = this.ctx, d = dest || this.sfx; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); a.connect(p); p.connect(d); } else a.connect(d); }
  // positional one-shot; listener is {x,z,lx,lz} facing (lx,lz)
  play(name, vol = 1, x, y, z) {
    if (!this.ctx || this.muted) return; let pan = 0, g = vol; const L = this.at; if (x !== undefined && L) { const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz) || 1; pan = ((dx * -L.lz + dz * L.lx) / d) * Math.min(1, d / 2) * 0.8; g *= clamp(1.25 - d / 16, 0, 1) / (1 + d * 0.12); if (g < 0.02) return; } const R = () => r();
    switch (name) {
      case 'step': this.hiss(420 + R() * 160, 140, 1.4, 0.11, 0.24 * g, pan); this.blip(150 + R() * 40, 80, 0.07, 0.07 * g, 'sine', pan); break;
      case 'crack': for (let i = 0; i < 4; i++) this.hiss(1900 + R() * 1500, 500, 5, 0.045, 0.5 * g, pan, i * 0.05 * (1 + R())); this.blip(120, 60, 0.2, 0.2 * g, 'triangle', pan); break;
      case 'crumble': this.hiss(700, 90, 0.8, 0.9, 0.7 * g, pan); for (let i = 0; i < 7; i++) this.blip(220 + R() * 200, 60, 0.1, 0.13 * g, 'triangle', pan, i * 0.08); break;
      case 'rumble': this.hiss(90, 140, 0.9, 1.75, 1.0 * g, pan, 0, 'lowpass'); for (let i = 0; i < 9; i++) this.blip(700 + R() * 700, 400, 0.04, 0.09 * g, 'triangle', pan, 0.15 + i * 0.16); this.blip(900, 240, 1.5, 0.06 * g, 'sine', pan, 0.35); break;
      case 'thud': this.blip(130, 32, 0.45, 0.9 * g, 'sine', pan); this.hiss(500, 80, 0.8, 0.35, 0.7 * g, pan); break;
      case 'poof': this.hiss(900, 240, 0.7, 0.4, 0.5 * g, pan); this.blip(320, 780, 0.14, 0.12 * g, 'sine', pan); break;
      case 'creak': for (let i = 0; i < 9; i++) this.blip(170 + i * 13 + R() * 50, 120 + i * 10, 0.17, 0.12 * g, 'sawtooth', pan, i * 0.19 + R() * 0.05); break;
      case 'rattle': for (let i = 0; i < 9; i++) this.blip(480 + (i & 1) * 160, 300, 0.05, 0.13 * g, 'square', pan, i * 0.1); break;
      case 'clang': this.blip(230, 190, 0.6, 0.3 * g, 'triangle', pan); this.blip(617, 600, 0.5, 0.14 * g, 'sine', pan); this.blip(120, 40, 0.25, 0.6 * g, 'sine', pan); break;
      case 'burst': this.hiss(300, 1100, 0.7, 0.8, 0.8 * g, pan); this.blip(80, 45, 0.6, 0.5 * g, 'sine', pan); break;
      case 'bubble': for (let i = 0; i < 9; i++) this.blip(110 + R() * 120, 280 + R() * 200, 0.09, 0.2 * g, 'sine', pan, i * 0.12); break;
      case 'grind': this.hiss(130, 200, 2, 1.1, 0.8 * g, pan); for (let i = 0; i < 6; i++) this.blip(70 + R() * 25, 55, 0.14, 0.2 * g, 'sawtooth', pan, i * 0.16); break;
      case 'token': [660, 880, 1320].forEach((f, i) => this.blip(f, f * 1.01, 0.22, 0.16 * g, 'triangle', pan, i * 0.07)); break;
      case 'check': [392, 523, 659, 784].forEach((f, i) => this.blip(f, f, 0.3, 0.14 * g, 'triangle', pan, i * 0.09)); break;
      case 'click': this.blip(520, 700, 0.07, 0.16 * g, 'sine'); break; case 'hover': this.blip(400, 420, 0.04, 0.05 * g, 'sine'); break; case 'turn': this.hiss(700, 1200, 1.2, 0.09, 0.16 * g); break;
      case 'fall': this.blip(740, 90, 0.8, 0.2 * g, 'sine'); this.hiss(1400, 200, 0.9, 0.8, 0.3 * g); break;
      case 'splat': this.hiss(600, 120, 0.8, 0.28, 0.7 * g); this.blip(190, 70, 0.18, 0.4 * g, 'sine'); [311, 294, 277, 208].forEach((f, i) => this.blip(f, f * (i === 3 ? 0.9 : 0.99), i === 3 ? 0.6 : 0.2, 0.13 * g, 'triangle', 0, 0.35 + i * 0.2)); break;
      case 'flip': this.blip(200, 700, 0.35, 0.15 * g, 'sine'); this.blip(300, 1050, 0.35, 0.08 * g, 'sine', 0, 0.05); break; case 'shrink': this.blip(300, 1200, 0.5, 0.18 * g, 'triangle'); break; case 'grow': this.blip(1200, 260, 0.5, 0.18 * g, 'triangle'); break;
      case 'whoosh': this.hiss(200, 1500, 1.1, 1.4, 0.6 * g); break; case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { this.blip(f, f, 0.4, 0.15, 'triangle', 0, i * 0.13); this.blip(f / 2, f / 2, 0.4, 0.1, 'sine', 0, i * 0.13); }); break;
      case 'nope': [330, 233].forEach((f, i) => this.blip(f, f * 0.96, 0.3, 0.18 * g, 'square', 0, i * 0.24)); break;
    }
  }
  // generative bed: slow bass, kalimba plucks from a five-note scale, mood picks the root
  tune(mood) {
    const c = this.ctx; if (!this.music || this.muted || c.currentTime < this.next - 0.25) return; if (c.currentTime > this.next + 1) this.next = c.currentTime + 0.1; const roots = [146.8, 130.8, 164.8, 110, 174.6], sc = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 5, 7, 11], [0, 1, 5, 7, 8], [0, 4, 7, 9, 12]][mood] || [0, 2, 4, 7, 9], root = roots[mood] || 146.8, beat = mood === 3 ? 0.42 : 0.5, at = this.next - c.currentTime, st = [0, 0, -5, -3][Math.floor(this.bar / 16) % 4], f = n => root * 2 ** ((n + st) / 12), k = this.bar % 16;
    if (k % 8 === 0) { this.blip(f(0) / 2, f(0) / 2, 2.6, 0.34, 'triangle', 0, at, this.mus); this.blip(f(7) / 2, f(7) / 2, 2.4, 0.1, 'sine', 0, at + 0.02, this.mus); } if (k % 4 === 2) this.blip(95, 50, 0.12, 0.22, 'sine', 0, at, this.mus);
    if (r() < (k % 2 ? 0.34 : 0.62)) { this.mel = clamp((this.mel ?? 4) + r.int(5) - 2, 0, 12); const n = sc[this.mel % 5] + 12 * Math.floor(this.mel / 5); this.blip(f(n) * 2, f(n) * 2 * 0.998, 0.55, 0.2, 'triangle', r() * 0.8 - 0.4, at + r() * 0.012, this.mus); this.blip(f(n) * 6, f(n) * 6, 0.08, 0.05, 'sine', 0, at, this.mus); } this.bar++; this.next += beat;
  }
}
