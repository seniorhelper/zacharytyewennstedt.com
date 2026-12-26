// Sound. The music, the wind and the footsteps are recorded loops in /labyrinth/play/audio/.
// Hazards and chimes are voiced live, then softened and sent through one shared room so nothing pokes the ear.
import { clamp, rng } from './util.js';
const r = rng(99), BASE = '/labyrinth/play/audio/';
// name: [file, loop start, loop length]
const FILES = { calm: ['music-calm.m4a', 0.5, 96], deep: ['music-deep.m4a', 0.5, 96], wind: ['wind.m4a', 0.5, 24], steps: ['steps.m4a'] };
const STEP = { slot: 0.5, n: 6, dur: 0.32 };
export class Audio3 {
  constructor() { this.ctx = null; this.muted = false; this.music = true; this.musicVol = 0.6; this.sfxVol = 0.7; this.buf = {}; this.loops = {}; this.want = 'calm'; this.lastStep = -1; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; let c; try { c = this.ctx = new C(); } catch (e) { return; }
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.9; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.3; this.out.connect(comp); comp.connect(c.destination);
    this.fx = c.createGain(); this.fx.gain.value = this.sfxVol; this.fx.connect(this.out); this.mus = c.createGain(); this.mus.gain.value = this.music ? this.musicVol : 0; this.mus.connect(this.out);
    // one-shots: a gentle top cut, plus a short room
    this.sfx = c.createGain(); this.sfx.gain.value = 0.62; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.4; this.sfx.connect(lp); lp.connect(this.fx);
    const send = c.createGain(); send.gain.value = 0.3; const room = c.createConvolver(); room.buffer = this.roomIR(1.5); lp.connect(send); send.connect(room); room.connect(this.fx);
    const len = c.sampleRate * 2, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let br = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; br = (br + 0.03 * w) / 1.03; d[i] = w * 0.3 + br * 5; }
    this.lava = this.loop(95, 0.9, 0, true); this.water = this.loop(820, 0.6, 0, true); this.warp = this.loop(500, 3, 0); this.hum = this.osc('sine', 98, 0, true); this.hum2 = this.osc('sine', 147, 0, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else c.resume(); });
    for (const k in FILES) this.fetch(k);
  }
  roomIR(sec) { const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let s = 0; for (let i = 0; i < n; i++) { const t = i / n; s += ((Math.random() * 2 - 1) - s) * (0.55 - 0.4 * t); d[i] = s * Math.pow(1 - t, 3.2) * (i < 400 ? i / 400 : 1); } } return b; }
  async fetch(k) { try { const res = await fetch(BASE + FILES[k][0]); if (!res.ok) return; const raw = await res.arrayBuffer(); this.buf[k] = await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(raw, ok, no); if (p && p.catch) p.catch(no); }); if (k !== 'steps') this.startLoop(k); } catch (e) { /* the game plays on without that file */ } }
  startLoop(k) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), [, a, L] = FILES[k]; s.buffer = this.buf[k]; s.loop = true; s.loopStart = a; s.loopEnd = a + L; g.gain.value = 0; s.connect(g); g.connect(k === 'wind' ? this.fx : this.mus); s.start(0, a); this.loops[k] = g; if (k !== 'wind') this.mood(this.want, true); }
  // which piece of music plays: 'calm' or 'deep'. They cross over slowly.
  mood(m, force) { if (m === this.want && !force) return; this.want = m; if (!this.ctx) return; const t = this.ctx.currentTime; for (const k of ['calm', 'deep']) if (this.loops[k]) this.loops[k].gain.setTargetAtTime(k === m ? 1 : 0, t, 1.6); }
  loop(f, q, g, pan) { const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f; bf.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(bf); bf.connect(a); let p = null; if (pan && c.createStereoPanner) { p = c.createStereoPanner(); a.connect(p); p.connect(this.fx); } else a.connect(this.fx); s.start(); return { g: a, f: bf, p }; }
  osc(type, f, g, pan) { const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.value = f; const a = c.createGain(); a.gain.value = g; o.connect(a); let p = null; if (pan && c.createStereoPanner) { p = c.createStereoPanner(); a.connect(p); p.connect(this.fx); } else a.connect(this.fx); o.start(); return { o, g: a, p }; }
  setMuted(m) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05); }
  setMusic(m) { this.music = m; if (this.ctx) this.mus.gain.setTargetAtTime(m ? this.musicVol : 0, this.ctx.currentTime, 0.2); }
  setVol(kind, v) { if (kind === 'music') { this.musicVol = v; if (this.ctx) this.mus.gain.setTargetAtTime(this.music ? v : 0, this.ctx.currentTime, 0.1); } else { this.sfxVol = v; if (this.ctx) this.fx.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); } }
  set(l, g, pan) { const t = this.ctx.currentTime; l.g.gain.setTargetAtTime(g, t, 0.25); if (l.p && pan !== undefined) l.p.pan.setTargetAtTime(clamp(pan, -1, 1), t, 0.15); }
  // called a few times a second with what is around the listener
  ambience(o) {
    if (!this.ctx) return; const t = this.ctx.currentTime; if (this.loops.wind) this.loops.wind.gain.setTargetAtTime(o.wind * 4.2, t, 0.6);
    this.set(this.lava, o.lava * 0.42, o.lavaPan); this.set(this.water, o.water * 0.07, o.waterPan); this.set(this.warp, o.warp * 0.32); this.warp.f.frequency.setTargetAtTime(300 + o.warp * 600, t, 0.4); this.set(this.hum, o.well * 0.06, o.wellPan); this.set(this.hum2, o.well * 0.03, o.wellPan);
    if (o.lava > 0.25 && Math.random() < 0.06) this.blip(60 + Math.random() * 50, 110 + Math.random() * 60, 0.14, 0.07 * o.lava, 'sine', o.lavaPan || 0); this.mood(o.mood >= 2 && o.mood !== 4 ? 'deep' : 'calm');
  }
  blip(f0, f1, len, g, type = 'sine', pan = 0, delay = 0, dest) { const c = this.ctx; if (!c) return; const t = c.currentTime + delay, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + Math.min(0.012, len * 0.2)); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a); this.tail(a, pan, dest); o.start(t); o.stop(t + len + 0.03); }
  hiss(f0, f1, q, len, g, pan = 0, delay = 0, type = 'bandpass') { const c = this.ctx; if (!c) return; const t = c.currentTime + delay, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); const a = c.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + Math.min(0.02, len * 0.25)); a.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(a); this.tail(a, pan); s.start(t, Math.random() * 1.5); s.stop(t + len + 0.03); }
  // a soft struck bar: the note, a quiet octave and a short glassy top
  bell(f, len, g, pan = 0, delay = 0) { this.blip(f, f * 0.999, len, g, 'sine', pan, delay); this.blip(f * 2, f * 2, len * 0.5, g * 0.22, 'sine', pan, delay); this.blip(f * 2.76, f * 2.76, len * 0.22, g * 0.12, 'sine', pan, delay); }
  tail(a, pan, dest) { const c = this.ctx, d = dest || this.sfx; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); a.connect(p); p.connect(d); } else a.connect(d); }
  step(g, pan) {
    const c = this.ctx, b = this.buf.steps; if (!b) { this.hiss(360 + r() * 120, 140, 1.2, 0.12, 0.16 * g, pan); return; } let i = r.int(STEP.n); if (i === this.lastStep) i = (i + 1) % STEP.n; this.lastStep = i;
    const s = c.createBufferSource(), a = c.createGain(); s.buffer = b; s.playbackRate.value = 0.9 + r() * 0.2; a.gain.value = 0.55 * g; s.connect(a); this.tail(a, pan); s.start(c.currentTime, i * STEP.slot, STEP.dur);
  }
  // positional one-shot; listener is {x,z,lx,lz} facing (lx,lz)
  play(name, vol = 1, x, y, z) {
    if (!this.ctx || this.muted) return; let pan = 0, g = vol; const L = this.at; if (x !== undefined && L) { const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz) || 1; pan = ((dx * -L.lz + dz * L.lx) / d) * Math.min(1, d / 2) * 0.8; g *= clamp(1.25 - d / 16, 0, 1) / (1 + d * 0.12); if (g < 0.02) return; } const R = () => r();
    switch (name) {
      case 'step': this.step(g, pan); break;
      case 'crack': for (let i = 0; i < 4; i++) this.hiss(1500 + R() * 900, 420, 4, 0.05, 0.36 * g, pan, i * 0.05 * (1 + R())); this.blip(110, 60, 0.22, 0.2 * g, 'sine', pan); break;
      case 'crumble': this.hiss(600, 90, 0.8, 0.9, 0.6 * g, pan); for (let i = 0; i < 6; i++) this.blip(180 + R() * 120, 60, 0.11, 0.1 * g, 'sine', pan, i * 0.09); break;
      case 'rumble': this.hiss(80, 130, 0.9, 1.75, 0.95 * g, pan, 0, 'lowpass'); for (let i = 0; i < 7; i++) this.hiss(500 + R() * 400, 260, 2, 0.06, 0.1 * g, pan, 0.15 + i * 0.2); break;
      case 'thud': this.blip(120, 34, 0.45, 0.85 * g, 'sine', pan); this.hiss(420, 80, 0.8, 0.35, 0.55 * g, pan); break;
      case 'poof': this.hiss(800, 220, 0.7, 0.4, 0.42 * g, pan); this.blip(280, 520, 0.14, 0.08 * g, 'sine', pan); break;
      case 'creak': for (let i = 0; i < 7; i++) this.blip(120 + i * 9 + R() * 30, 96 + i * 8, 0.2, 0.09 * g, 'triangle', pan, i * 0.21 + R() * 0.05); break;
      case 'rattle': for (let i = 0; i < 7; i++) this.hiss(900 + (i & 1) * 300, 500, 6, 0.05, 0.16 * g, pan, i * 0.11); break;
      case 'clang': this.blip(196, 180, 0.7, 0.24 * g, 'triangle', pan); this.bell(392, 0.8, 0.1 * g, pan); this.blip(110, 40, 0.25, 0.5 * g, 'sine', pan); break;
      case 'burst': this.hiss(260, 900, 0.7, 0.8, 0.65 * g, pan); this.blip(75, 45, 0.6, 0.45 * g, 'sine', pan); break;
      case 'bubble': for (let i = 0; i < 6; i++) this.blip(90 + R() * 80, 180 + R() * 120, 0.1, 0.14 * g, 'sine', pan, i * 0.15); break;
      case 'grind': this.hiss(120, 180, 2, 1.1, 0.7 * g, pan); for (let i = 0; i < 5; i++) this.blip(62 + R() * 18, 52, 0.16, 0.16 * g, 'triangle', pan, i * 0.18); break;
      case 'token': this.bell(784, 0.7, 0.13 * g, pan); this.bell(1175, 0.9, 0.1 * g, pan, 0.09); break;
      case 'check': [294, 440, 587].forEach((f, i) => this.bell(f, 1.1, 0.11 * g, pan, i * 0.12)); break;
      case 'click': this.blip(300, 240, 0.05, 0.12 * g, 'sine'); this.hiss(1400, 700, 1.5, 0.03, 0.05 * g); break; case 'hover': this.blip(340, 330, 0.03, 0.03 * g, 'sine'); break; case 'turn': this.hiss(500, 800, 1, 0.1, 0.07 * g); break;
      case 'fall': this.blip(520, 90, 0.8, 0.16 * g, 'sine'); this.hiss(900, 180, 0.9, 0.8, 0.26 * g); break;
      case 'splat': this.hiss(520, 120, 0.8, 0.28, 0.6 * g); this.blip(170, 70, 0.18, 0.35 * g, 'sine'); [294, 277, 262, 196].forEach((f, i) => this.bell(f, i === 3 ? 1.2 : 0.4, 0.09 * g, 0, 0.35 + i * 0.22)); break;
      case 'flip': this.blip(180, 520, 0.4, 0.12 * g, 'sine'); this.hiss(400, 1200, 1.2, 0.4, 0.12 * g); break; case 'shrink': this.blip(260, 780, 0.5, 0.13 * g, 'sine'); break; case 'grow': this.blip(780, 240, 0.5, 0.13 * g, 'sine'); break;
      case 'whoosh': this.hiss(180, 1100, 1.1, 1.4, 0.5 * g); break; case 'win': [587, 740, 880, 1175, 880, 1175, 1480].forEach((f, i) => this.bell(f / 2, 1.4, 0.11, (i % 2 ? 0.3 : -0.3), i * 0.15)); break;
      case 'nope': [220, 165].forEach((f, i) => this.bell(f, 0.6, 0.16 * g, 0, i * 0.26)); break;
      case 'chime': [587, 880].forEach((f, i) => this.bell(f, 1.2, 0.09 * g, pan, i * 0.14)); break;
    }
  }
}
