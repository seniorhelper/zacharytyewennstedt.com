// Everything that wants to flatten, drop, poke or toast you. Each one warns you first.
import * as THREE from 'three';
import { P, DIRS, YAW } from './levels.js';
import { clamp, smooth, hex, rng, onTwos } from './util.js';
import { Builder, mat, rbox, cone, cyl, lump, ball } from './geo.js';
import { boulder, deadTree } from './props.js';

// opening in the floor, local to the cell
export function holeRect(h) {
  if (h.type === 'pit') return [-1.22, -1.22, 1.22, 1.22];
  if (h.type === 'crumble' || h.type === 'trap') return [-1.32, -1.32, 1.32, 1.32];
  if (h.type === 'ledge') { const d = DIRS[h.dir], n = DIRS[(h.dir + 1) % 4], a = [d[0] * -1.15 + n[0] * -1.34, d[1] * -1.15 + n[1] * -1.34], b = [d[0] * 1.15 + n[0] * 0.22, d[1] * 1.15 + n[1] * 0.22]; return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
  return null;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
const put = (im, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { im.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz))); im.instanceMatrix.needsUpdate = true; };

export class Hazards {
  constructor(space, r) {
    this.space = space; this.list = []; const m = space.maze, by = {}; for (const [id, h] of m.hazard) { const o = { ...h, x: (id % m.W) * P, z: ((id / m.W) | 0) * P, t: 0, state: 0, d: DIRS[h.dir ?? 0], n: DIRS[((h.dir ?? 0) + 1) % 4], seed: id }; o.hole = holeRect(h); this.list.push(o); (by[h.type] || (by[h.type] = [])).push(o); }
    const inst = (b, key, opts, n, ro) => { const g = b.build ? b.build() : b, me = new THREE.InstancedMesh(g, space.mat(key, opts), n); me.frustumCulled = false; if (ro) me.renderOrder = ro; space.add(me); return me; };
    const slabs = [...by.crumble || [], ...by.trap || []]; slabs.forEach((o, i) => (o.i = i)); if (slabs.length) { const b = new Builder(); b.add(lump(rbox(0.87, 0.24, 0.87, 0.07, 2), 0.035, 3, 4), null, '#E3A56E', 0.08); b.add(lump(rbox(0.42, 0.06, 0.05, 0.02, 1), 0.005, 9, 2), mat(0.05, 0.115, 0.08, 0, 0.7), '#5A1E2C', 0); b.add(lump(rbox(0.26, 0.06, 0.05, 0.02, 1), 0.005, 9, 3), mat(-0.14, 0.115, -0.08, 0, -0.5), '#5A1E2C', 0); this.slabs = inst(b, 'clay', {}, slabs.length * 9); }
    const bo = by.boulder || []; bo.forEach((o, i) => (o.i = i)); if (bo.length) { const b = new Builder(); boulder(b, 0.95, 3); this.rocks = inst(b, 'clay', {}, bo.length); }
    const tr = by.tree || []; tr.forEach((o, i) => (o.i = i)); if (tr.length) { const b = new Builder(); deadTree(b, 7, 3.3); this.trees = inst(b, 'clay', {}, tr.length); }
    const cr = by.crusher || []; cr.forEach((o, i) => (o.i = i)); if (cr.length) {
      const b = new Builder(); b.add(lump(rbox(2.1, 2.05, 0.3, 0.1, 5), 0.04, 2.2, 5), mat(0, 1.08, -0.2), '#6E5A8C', 0.2); const sp = lump(cone(0.13, 0.52, 7), 0.012, 5); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = -0.84 + i * 0.42 + (j & 1 ? 0.1 : -0.1), y = 0.36 + j * 0.47; b.add(sp, mat(x, y, 0.18, Math.PI / 2), '#FFE2B8', 0.3); b.add(cyl(0.16, 0.18, 0.06, 8), mat(x, y, -0.04, Math.PI / 2), '#43305C', 0.2); } for (let i = 0; i < 8; i++) b.add(rbox(0.26, 0.13, 0.05, 0.02, 2), mat(-0.92 + i * 0.263, 2.06, -0.05), i & 1 ? '#2A1038' : '#FFB02E', 0.12); this.panels = inst(b, 'clay', {}, cr.length * 2);
    }
    const ve = by.vent || []; ve.forEach((o, i) => (o.i = i)); if (ve.length) {
      const b = new Builder(); b.grid(16, 3, (u, v) => { const a = u * Math.PI * 2, R = 0.04 + v * 0.74 * (1 + 0.1 * Math.sin(a * 5)); return [Math.sin(a) * R, 0.05 - v * 0.02, Math.cos(a) * R]; }, hex('#ffffff'), 0.5, 2, 2, true); this.pools = inst(b, 'lava2', { kind: 'lava', wave: [0.5, 0.4, 0.3, 0.05] }, ve.length);
      const j = new Builder(); j.grid(26, 15, (u, v) => { const a = u * Math.PI * 2, R = v > 0.86 ? 0.4 * Math.sqrt(Math.max(0, 1 - ((v - 0.86) / 0.14) ** 2)) : 0.64 - 0.36 * Math.sin(v * 2.2) + 0.05 * Math.sin(a * 5 + v * 9); return [Math.sin(a) * R, v * 3.1, Math.cos(a) * R]; }, hex('#ffffff'), 0.5, 4, 4); this.jets = inst(j, 'lavaJet', { kind: 'lava', wave: [0.5, 0.35, -1.6, 0.26], side: THREE.DoubleSide }, ve.length);
      const k = new Builder(), rr = lump(ball(0.2, 7, 5), 0.07, 3, 2); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283; k.add(rr, mat(Math.sin(a) * 0.86, 0.02, Math.cos(a) * 0.86, 0, a * 3, 0, 1, 0.65, 1), i % 2 ? '#43203A' : '#5A2A38', 0.05); } const rim = inst(k, 'clay', {}, ve.length); ve.forEach((o, i) => put(rim, i, o.x, 0, o.z, 0, i));
    }
    const nb = bo.length + tr.length; if (nb) { const b = new Builder(), c = hex('#1C0828'); const o = b.vert(0, 0, 0, 0, 1, 0, 0, 0, c, 0.62); const rim = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832; rim.push([b.vert(Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72, 0, 1, 0, 0, 0, c, 0.5), b.vert(Math.sin(a), 0, Math.cos(a), 0, 1, 0, 0, 0, c, 0)]); } for (let i = 0; i < 18; i++) { const n = (i + 1) % 18; b.tri(o, rim[i][0], rim[n][0]); b.quad(rim[i][0], rim[i][1], rim[n][1], rim[n][0]); } this.blobs = inst(b, 'blob', { kind: 'unlit', va: true, transparent: true, offset: true }, nb, 2); this.treeBlob = bo.length; }
    this.slabState = slabs; this.reset(true);
  }
  reset() { for (const o of this.list) { o.t = 0; o.state = 0; o.fall = 0; o.solid = true; o.dirty = true; this.pose(o, 0); } }
  // is the ground missing here?
  holeAt(x, z) { for (const o of this.list) if (o.hole) { const a = x - o.x, b = z - o.z, h = o.hole; if (a > h[0] + 0.06 && a < h[2] - 0.06 && b > h[1] + 0.06 && b < h[3] - 0.06) { if ((o.type === 'crumble' || o.type === 'trap') && o.solid) continue; return o; } } return null; }
  // the same clocks the eyes-only arrows and the test pilot read
  gateOpenFor(o) { if (o.type === 'crusher') { const c = this.cyc(o); return c.open; } const c = this.vcyc(o); return c.open; }
  cyc(o) { const O = this.space.slow ? 5.2 : 3.9, T = O + 1.35, t = (this.time + o.phase * 1.7) % T; if (t < O - 0.95) return { f: 0, open: O - t, shake: 0 }; if (t < O) return { f: 0.05, open: O - t, shake: 1 }; const u = t - O; if (u < 0.2) return { f: 0.05 + 0.95 * (u / 0.2), open: 0 }; if (u < 0.75) return { f: 1, open: 0 }; return { f: 1 - (u - 0.75) / 0.6, open: 0 }; }
  vcyc(o) { const O = this.space.slow ? 4.4 : 3.4, T = O + 1.0, t = (this.time + o.phase * 1.9) % T; if (t < O - 1.2) return { j: 0, b: 0, open: O - t }; if (t < O) return { j: 0, b: (t - O + 1.2) / 1.2, open: O - t }; const u = t - O; return { j: Math.sin(clamp(u, 0, 1) * Math.PI) ** 0.5, b: 1, open: 0 }; }
  update(dt, t, g) {
    this.time = t; const k0 = this.space.slow ? 1.35 : 1, here = g.space === this.space && g.mode === 'play', p = g.player, A = g.audio;
    for (const o of this.list) {
      const dx = p.x - o.x, dz = p.z - o.z, al = dx * o.d[0] + dz * o.d[1], lat = dx * o.n[0] + dz * o.n[1], near = here && Math.abs(dx) < 24 && Math.abs(dz) < 24; if (!near && !o.state && !o.dirty) continue; o.dirty = false;
      switch (o.type) {
        case 'pit': case 'ledge': if (near && this.inHole(o, dx, dz)) g.die('pit', o); break;
        case 'crumble': case 'trap': { const on = near && this.inHole(o, dx, dz, 0.1), fuse = (o.type === 'trap' ? 1.5 : 2.25) * k0;
          if (o.state === 0 && on) { o.state = 1; o.t = 0; A?.play('crack', 0.9, o.x, 0, o.z); } else if (o.state === 1) { const k = Math.floor(o.t / 0.55); o.t += dt; if (Math.floor(o.t / 0.55) !== k) A?.play('crack', 0.6 + o.t * 0.3, o.x, 0, o.z); if (o.t > fuse) { o.state = 2; o.t = 0; o.solid = false; A?.play('crumble', 1, o.x, 0, o.z); g.fx?.burst(o.x, 0, o.z, 9, '#E3A56E'); } } else if (o.state === 2) { o.t += dt; if (on) g.die(o.type === 'trap' ? 'trap' : 'crumble', o); if (o.t > 6 && !on) { o.state = 3; o.t = 0; } } else if (o.state === 3) { o.t += dt; if (o.t > 0.6) { o.state = 0; o.solid = true; } } if (o.state || on || !o.posed) this.pose(o, t); break; }
        case 'boulder': if (o.state === 0) { if (near && Math.abs(dx) < 1.75 && Math.abs(dz) < 1.75) { o.state = 1; o.t = 0; A?.play('rumble', 0.9, o.x, 3, o.z); } } else if (o.state === 1) { o.t += dt; if (Math.floor(o.t * 5) !== Math.floor((o.t - dt) * 5)) g.fx?.pebble(o.x, 3.4, o.z); if (o.t > 1.75 * k0) { o.state = 2; o.t = 0; } } else if (o.state === 2) { o.t += dt; if (o.t > 0.34) { o.state = 3; o.t = 0; A?.play('thud', 1, o.x, 0, o.z); g.fx?.burst(o.x, 0.1, o.z, 10, '#A84A3A'); if (near && Math.hypot(dx, dz) < 1.12) g.die('boulder', o); } } else if (o.state === 3) { o.t += dt; if (o.t > 1.1) { o.state = 4; o.t = 0; A?.play('poof', 0.6, o.x, 0, o.z); g.fx?.burst(o.x, 0.5, o.z, 16, '#A84A3A'); } } else { o.t += dt; if (o.t > 6 && Math.hypot(dx, dz) > 3) o.state = 0; } this.pose(o, t); break;
        case 'tree': if (o.state === 0) { if (near && al > -1.95 && al < 1.0 && Math.abs(lat) < 1.4) { o.state = 1; o.t = 0; A?.play('creak', 1, o.x, 1.5, o.z); } } else if (o.state === 1) { o.t += dt; if (o.t > 1.9 * k0) { o.state = 2; o.t = 0; } } else if (o.state === 2) { o.t += dt; if (o.t > 0.5) { o.state = 3; o.t = 0; A?.play('thud', 1, o.x, 0, o.z); g.fx?.burst(o.x - o.d[0] * 0.8, 0.1, o.z - o.d[1] * 0.8, 10, '#5B3344'); if (near && al > -1.6 && al < 1.05 && Math.abs(lat) < 1.4) g.die('tree', o); } } else if (o.state === 3) { o.t += dt; if (o.t > 1.3) { o.state = 4; o.t = 0; } } else if (o.state === 4) { o.t += dt; if (o.t > 7 && Math.hypot(dx, dz) > 4) { o.state = 0; } } this.pose(o, t); break;
        case 'crusher': { const c = this.cyc(o); if (near && c.shake && !o.shook) { o.shook = 1; A?.play('rattle', 0.7, o.x, 1, o.z); } if (!c.shake) o.shook = 0; if (c.f >= 1 && !o.hit) { o.hit = 1; if (near) A?.play('clang', 0.8, o.x, 1, o.z); } if (c.f < 0.5) o.hit = 0; if (near && c.f > 0.7 && Math.abs(al) < 1.18 && Math.abs(lat) < 1.4) g.die('crusher', o); this.pose(o, t, c); break; }
        case 'vent': { const c = this.vcyc(o); if (near && c.j > 0 && !o.hit) { o.hit = 1; A?.play('burst', 0.9, o.x, 1, o.z); } if (c.j === 0) o.hit = 0; if (near && c.b > 0 && !o.bub) { o.bub = 1; A?.play('bubble', 0.8, o.x, 0, o.z); } if (c.b === 0) o.bub = 0; if (near && c.j > 0.55 && Math.hypot(dx, dz) < 0.98) g.die('vent', o); this.pose(o, t, c); break; }
        case 'fakewell': if (near && Math.hypot(dx, dz) < 0.86) g.fakeWell(o); break;
      }
    }
  }
  inHole(o, a, b, m = 0.06) { const h = o.hole; return a > h[0] + m && a < h[2] - m && b > h[1] + m && b < h[3] - m; }
  pose(o, t, c) {
    const i = o.i; o.posed = true;
    if (o.type === 'crumble' || o.type === 'trap') { const tt = onTwos(o.t), sh = o.state === 1 ? 0.012 + o.t * 0.012 : 0; for (let k = 0; k < 9; k++) { const gx = (k % 3) - 1, gz = ((k / 3) | 0) - 1, h = ((k * 37 + o.seed * 11) % 17) / 17; let y = -0.115 + h * 0.012, rx = 0, rz = 0, s = 1; if (o.state === 1) { y -= 0.02 * o.t * h; rx = Math.sin(tt * 31 + k) * sh; rz = Math.cos(tt * 27 + k * 2) * sh; } else if (o.state === 2) { const q = Math.max(0, tt - h * 0.22); y -= q * q * 9; rx = q * (h - 0.5) * 6; rz = q * (0.5 - h) * 4; if (y < -5) s = 0.001; } else if (o.state === 3) { s = clamp(tt / 0.5, 0.001, 1); } put(this.slabs, i * 9 + k, o.x + gx * 0.88, y, o.z + gz * 0.88, rx, ((k * 5 + o.seed) % 4) * Math.PI / 2, rz, s); } }
    else if (o.type === 'boulder') { const tt = onTwos(o.t); let y = -9, sq = 1, sh = 0; if (o.state === 1) sh = smooth(0, 1.6, o.t); else if (o.state === 2) { y = 9 - (o.t / 0.34) ** 2 * 8.2; sh = 1; } else if (o.state === 3) { sh = 1; const q = Math.exp(-tt * 7) * Math.cos(tt * 22) * 0.22; y = 0.78; sq = 1 - q; } put(this.rocks, i, o.x, y, o.z, o.seed, o.seed * 2, 0, 2 - sq, sq, 2 - sq); put(this.blobs, i, o.x, 0.035, o.z, 0, 0, 0, sh ? 0.35 + sh * 0.9 : 0.001); }
    else if (o.type === 'tree') { const tt = onTwos(o.t); let a = 0.05, y = 0, sh = 0; if (o.state === 1) { a = 0.05 + Math.sin(tt * 13) * 0.03 * (0.5 + tt) + tt * 0.07; sh = smooth(0, 1.7, o.t); } else if (o.state === 2) { a = 0.18 + (o.t / 0.5) ** 2 * 1.33; sh = 1; } else if (o.state === 3) { a = 1.51 - Math.exp(-tt * 6) * Math.abs(Math.sin(tt * 14)) * 0.12; sh = 1; y = -smooth(0.9, 1.3, o.t) * 0.9; } else if (o.state === 4) { y = -4; } if (o.state === 4 && o.t > 6) y = -4; const bx = o.x + o.d[0] * 1.35 + o.n[0] * 1.02, bz = o.z + o.d[1] * 1.35 + o.n[1] * 1.02, dir = YAW[o.dir] - 0.40; put(this.trees, i, bx, y, bz, a, dir, 0, 1); if (this.blobs) { const q = this.treeBlob + i; put(this.blobs, q, o.x - o.d[0] * 0.25, 0.035, o.z - o.d[1] * 0.25, 0, YAW[o.dir] - 0.32, 0, sh ? 0.85 : 0.001, 1, sh ? 0.4 + sh * 1.35 : 0.001); } }
    else if (o.type === 'crusher') { c = c || { f: 0 }; const wob = c.shake ? Math.sin(onTwos(t) * 41) * 0.03 : 0, e = 1.62 - 1.24 * c.f + wob; for (const s of [0, 1]) { const k = s ? 1 : -1; put(this.panels, i * 2 + s, o.x + o.n[0] * k * e, 0, o.z + o.n[1] * k * e, 0, YAW[(o.dir + (s ? 1 : 3)) % 4], 0); } }
    else if (o.type === 'vent') { c = c || { j: 0, b: 0 }; const u = 0.55 + 0.45 * c.b + Math.sin(onTwos(t) * 17) * 0.04 * c.b; put(this.pools, i, o.x, 0.02 + c.b * 0.07, o.z, 0, 0, 0, u, 1 + c.b * 2.2 * Math.abs(Math.sin(onTwos(t) * 9)), u); put(this.jets, i, o.x, 0, o.z, 0, onTwos(t) * 5, 0, c.j ? 0.75 + c.j * 0.3 : 0.001, c.j ? c.j : 0.001, c.j ? 0.75 + c.j * 0.3 : 0.001); }
  }
}
