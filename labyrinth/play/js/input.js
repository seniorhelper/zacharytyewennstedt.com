// Keyboard, mouse, touch. Same intents as the headset: go, turn, look.
import { clamp } from './util.js';
const $ = id => document.getElementById(id);
export class Input {
  constructor(canvas, game) {
    this.g = game; this.keys = new Set(); this.go = false; this.drag = new Map(); this.touch = false; this.second = false; const c = canvas;
    addEventListener('keydown', e => { if (e.target.closest?.('#menu') && ['Enter', ' ', 'Tab'].includes(e.key)) return; const k = e.code; if (k === 'Escape' || k === 'KeyP') { if (!e.repeat) game.togglePause(); return; } if (e.ctrlKey || e.metaKey) return; if (!this.keys.has(k)) { if (k === 'KeyQ') game.turn(-1); if (k === 'KeyE') game.turn(1); if (k === 'KeyM') game.toggleMute(); } this.keys.add(k); if (/^Arrow|Space/.test(k) && !game.ui.menu) e.preventDefault(); game.audio.start(); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.go = false; this.drag.clear(); this.second = false; $('go').classList.remove('on'); });
    c.addEventListener('pointerdown', e => { game.audio.start(); c.setPointerCapture?.(e.pointerId); if (e.pointerType === 'touch') this.useTouch(); this.drag.set(e.pointerId, [e.clientX, e.clientY]); if (e.pointerType === 'touch' && this.drag.size > 1) this.second = true; });
    c.addEventListener('pointermove', e => { if (document.pointerLockElement === c) { game.lookBy(e.movementX * 0.0024, e.movementY * 0.0022); return; } const p = this.drag.get(e.pointerId); if (!p) return; const k = e.pointerType === 'touch' ? 0.0052 : 0.0036, first = this.drag.keys().next().value === e.pointerId; if (first) game.lookBy((e.clientX - p[0]) * k * (e.pointerType === 'touch' ? 1 : -1) * (e.pointerType === 'touch' ? -1 : -1), (e.clientY - p[1]) * k * (e.pointerType === 'touch' ? -1 : 1) * (e.pointerType === 'touch' ? -1 : 1)); p[0] = e.clientX; p[1] = e.clientY; });
    const up = e => { this.drag.delete(e.pointerId); if (this.drag.size < 2) this.second = false; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('dblclick', () => { if (!this.touch && game.mode === 'play' && !game.ui.menu) c.requestPointerLock?.(); });
    const go = $('go'), on = v => e => { e.preventDefault(); this.go = v; go.classList.toggle('on', v); if (v) { game.audio.start(); go.setPointerCapture?.(e.pointerId); } }; go.addEventListener('pointerdown', on(true)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) go.addEventListener(n, on(false));
    $('tl').addEventListener('pointerdown', e => { e.preventDefault(); game.turn(-1); }); $('tr').addEventListener('pointerdown', e => { e.preventDefault(); game.turn(1); }); $('pause').addEventListener('click', () => game.togglePause()); $('mute').addEventListener('click', () => { game.audio.start(); game.toggleMute(); }); if (matchMedia('(pointer:coarse)').matches) this.useTouch(); for (const n of ['gesturestart', 'touchmove']) document.addEventListener(n, e => { if (!e.target.closest?.('#menu')) e.preventDefault(); }, { passive: false });
  }
  useTouch() { if (this.touch) return; this.touch = true; this.g.refreshChrome(); }
  has(...k) { for (const x of k) if (this.keys.has(x)) return 1; return 0; }
  read(o) { o.fwd = clamp(this.has('KeyW', 'ArrowUp') + (this.go || this.second ? 1 : 0), 0, 1) - this.has('KeyS', 'ArrowDown'); o.side = this.has('KeyD') - this.has('KeyA'); o.turn = this.has('ArrowRight') - this.has('ArrowLeft'); return o; }
}
