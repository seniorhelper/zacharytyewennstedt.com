// The rooms that should not fit, should not end and should not be walkable. All of them are.
import * as THREE from 'three';
import { Space, Surface, Portal } from './space.js';
import { P, DIRS, YAW, HALF } from './levels.js';
import { hex, rng, mixc, mulc, clamp, noise3, onTwos, TAU, smooth } from './util.js';
import { Builder, mat, rbox, ball, cyl, torus, tube, lump, cone, pill } from './geo.js';
import { pushRect, pushCircle } from './maze.js';
import { bulgeTexture, driftTexture } from './textures.js';
import * as props from './props.js';

const PI = Math.PI;
function frameDoor(b, M, w, h, c, c2, deep = 0.3) { // clay door frame, opening centered on the local origin
  const A = (x, y, z, ww, hh, dd, cc, a = 0.14) => b.add(lump(rbox(ww, hh, dd, 0.07, 3), 0.025, 2.6, x * 3 + y), M.clone().multiply(mat(x, y, z)), cc, a);
  for (const s of [-1, 1]) A(s * (w / 2 + 0.13), h / 2 + 0.03, 0.02, 0.26, h + 0.08, deep, c); A(0, h + 0.14, 0.02, w + 0.62, 0.28, deep + 0.06, c); for (let i = 0; i < 5; i++) { const a = PI * (0.1 + 0.2 * i); b.add(lump(ball(0.12, 8, 6), 0.02, 5, i), M.clone().multiply(mat(Math.cos(a) * (w / 2 + 0.05), h + 0.24 + Math.sin(a) * 0.26, 0.12)), i & 1 ? '#FFF3DC' : c2, 0.66); }
}

// ------------------------------------------------------------------ the tiny hut
export class HutSpace extends Space {
  constructor() {
    super('hut', 'indoor'); const R = 8.6, S = new Surface(); this.surfaces = [S]; S.height = () => 0; this.portalRange = 26;
    S.resolve = (p, rad) => { const inDoor = Math.abs(p.x) < (p.z > 0 ? 0.58 : 0.8); const d = Math.hypot(p.x, p.z), lim = R - rad; let hit = false; if (Math.abs(p.z) > R - 1.1 && inDoor) { const w = (p.z > 0 ? 0.58 : 0.8) - 0.24; p.x = clamp(p.x, -w, w); hit = false; } else if (d > lim) { p.x *= lim / d; p.z *= lim / d; hit = true; } for (const c of this.cols) hit = pushCircle(p, c[0], c[1], c[2], rad) || hit; return hit; };
    this.portals.push(new Portal(this, 0, 0, 0, R, PI, { name: 'in', w: 1.15, h: 1.78 }), new Portal(this, 0, 0, 0, -R, 0, { name: 'out' }));
    const b = new Builder(), c = hex('#8A4E86'), c2 = hex('#E58A5E'), dome = 9.2;
    // wall ring with door gaps, then the dome
    const N = 56; for (let i = 0; i < N; i++) { const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU; for (let k = 0; k < 5; k++) { const y0 = k * 0.84, y1 = y0 + 0.84; const mid = (a0 + a1) / 2, dx = Math.sin(mid) * R; if (k < 3 && Math.abs(dx) < (Math.cos(mid) > 0 ? 0.62 : 0.95) && Math.abs(Math.cos(mid)) > 0.9) { if (Math.cos(mid) < 0 || k < 2) continue; } const pt = (a, y) => { const n = noise3(a * 5, y * 1.4, 2) * 0.12, r2 = R + 0.12 + n; return [Math.sin(a) * r2, y, Math.cos(a) * r2, 0.6 + 0.4 * smooth(0, 1.4, y) + n]; }; const col = mulc(mixc(c, c2, ((i >> 1) & 1) * 0.35 + (k === 4 ? 0.5 : 0)), 0.9); b.grid(1, 1, (u, v) => pt(a1 + (a0 - a1) * u, y0 + (y1 - y0) * v), col, 0.08, 0.5, 0.5); } }
    b.grid(40, 9, (u, v) => { const a = -u * TAU, e = v * PI / 2, rr = (R + 0.15) * Math.cos(e); return [Math.sin(a) * rr, 4.2 + Math.sin(e) * (dome - 4.2), Math.cos(a) * rr, 1 - v * 0.3, mixc(hex('#A98BDC'), hex('#3A1E6C'), v)]; }, c, 0.08, 14, 5);
    for (let i = 0; i < 46; i++) { const r = this.r || (this.r = rng(4)), a = r() * TAU, e = r.range(0.2, 1.4), rr = R * 0.98 * Math.cos(e); b.add(ball(r.range(0.05, 0.13), 7, 5), mat(Math.sin(a) * rr, 4.2 + Math.sin(e) * (dome - 4.3), Math.cos(a) * rr), r.pick(['#FFF3DC', '#8BE04E', '#FFC21A']), 0.85); }
    this.cols = []; for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, x = Math.sin(a) * 7.5, z = Math.cos(a) * 7.5; this.cols.push([x, z, 0.42]); b.add(lump(cyl(0.34, 0.42, 4.6, 12, 6), 0.06, 1.6, i), mat(x, 2.2, z), i & 1 ? '#E58A5E' : '#7A5CC4', 0.12, (x2, y) => 0.65 + 0.35 * smooth(-2.3, -0.6, y)); b.add(lump(rbox(1.05, 0.3, 1.05, 0.1, 3), 0.04, 2, i), mat(x, 4.45, z, 0, a, 0), '#FFC21A', 0.16); b.add(lump(rbox(1.0, 0.24, 1.0, 0.1, 3), 0.04, 2, i), mat(x, 0.1, z, 0, a, 0), '#5C2F80', 0.1); }
    // hollow masks: every face here is dented INTO the wall
    const face = (x, y) => { const e = Math.hypot(x / 0.86, y / 1.12); if (e >= 1) return 0; let d = 0.62 * Math.sqrt(1 - e * e); const g = (cx, cy, sx, sy, k) => k * Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2); d += g(0, -0.05, 0.13, 0.26, 0.30) + g(0, -0.2, 0.17, 0.1, 0.14) + g(0.33, 0.36, 0.26, 0.09, 0.13) + g(-0.33, 0.36, 0.26, 0.09, 0.13) - g(0.33, 0.14, 0.19, 0.13, 0.24) - g(-0.33, 0.14, 0.19, 0.13, 0.24) + g(0, -0.5, 0.3, 0.06, 0.1) - g(0, -0.575, 0.3, 0.035, 0.09) + g(0, -0.66, 0.24, 0.06, 0.09) + g(0, -0.95, 0.2, 0.14, 0.1) + g(0.42, -0.2, 0.2, 0.2, 0.08) + g(-0.42, -0.2, 0.2, 0.2, 0.08); return Math.max(0, d); };
    const mask = (a, s, y, col, R2 = 7.9) => { const M = mat(Math.sin(a) * R2, y, Math.cos(a) * R2, 0, a + PI, 0, s); const bb = b; const keep = M; bb.at(keep); const cc = hex(col); bb.grid(44, 22, (u, v) => { const t = u * TAU, r2 = v, x = Math.sin(t) * r2 * 0.86, yy = Math.cos(t) * r2 * 1.12, d = face(x, yy); let sh = 1, c3 = cc; const ex = Math.min(Math.hypot((x - 0.33) / 0.15, (yy - 0.14) / 0.085), Math.hypot((x + 0.33) / 0.15, (yy - 0.14) / 0.085)); if (ex < 1) c3 = hex(ex < 0.42 ? '#2A1038' : '#FFF9EA'); else if (Math.hypot(x / 0.3, (yy + 0.57) / 0.1) < 1) c3 = hex('#8E2A3A'); return [x, yy, -d * 0.95, sh, c3]; }, cc, 0.16, 4, 2, false); bb.at(null); b.add(lump(torus(1, 0.09, 7, 34), 0.03, 4), M.clone().multiply(mat(0, 0, 0.02, 0, 0, 0, 0.9, 1.16, 1)), '#FFC21A', 0.2); };
    mask(PI * 0.75, 1.25, 2.3, '#F2A06A', 7.7); mask(-PI * 0.75, 1.25, 2.3, '#8FCB6A', 7.7); mask(PI * 0.25, 1.25, 2.3, '#C79AE0', 7.7); mask(-PI * 0.25, 1.25, 2.3, '#F28A9A', 7.7); mask(PI, 1.0, 4.9, '#F6D26A', 7.6);
    frameDoor(b, mat(0, 0, R, 0, PI, 0), 1.15, 1.78, '#8BE04E', '#FFC21A'); frameDoor(b, mat(0, 0, -R, 0, 0, 0), 1.6, 2.25, '#FFC21A', '#8BE04E'); this.mesh(b, 'clay');
    // bulging checker floor
    const f = new Builder(); f.grid(12, 4, (u, v) => { const a = u * TAU, r = v * (R + 0.1); return [Math.sin(a) * r, 0, Math.cos(a) * r, 1 - 0.35 * smooth(R - 1.6, R, r)]; }, hex('#ffffff'), 0.1, 1, 1, true); const P2 = f.p, U = f.u; for (let i = 0; i < f.nv; i++) { U[i * 2] = P2[i * 3] / (2 * R + 0.3) + 0.5; U[i * 2 + 1] = P2[i * 3 + 2] / (2 * R + 0.3) + 0.5; } this.mesh(f, 'floor', { map: bulgeTexture('#5A2A6E', '#FFD9A8', '#FFF6E2'), bump: 0.12 });
    // drifting rugs hung on both sides
    const d = new Builder(); for (const s of [-1, 1]) { d.at(mat(s * 7.95, 2.7, 0, 0, -s * PI / 2, 0)); d.quad(...[[-2.1, -2.1, 0, 0], [2.1, -2.1, 1, 0], [2.1, 2.1, 1, 1], [-2.1, 2.1, 0, 1]].map(([x, y, u, v]) => d.vert(x, y, 0, 0, 0, 1, u, v, [1, 1, 1], 0.08))); d.at(null); } this.mesh(d, 'drift', { map: driftTexture(), bump: 0.1 });
    const at = new props.Atlas(1, 2, 512, 256), dc = new Builder(), sb = new Builder(); props.signPost(sb, dc, mat(1.5, 0, 6.1, 0, -0.35, 0), 1.2, 0.6, props.textSign(at, 'ROOMIER THAN IT LOOKS'), 1.3); props.signPost(sb, dc, mat(-1.5, 0, -5.6, 0, 0.35, 0), 1.2, 0.6, props.textSign(at, 'THEY ARE ALL LOOKING AT YOU'), 1.3); this.mesh(sb, 'clay'); this.mesh(dc, 'txt', { map: at.texture(), bump: 0.2 });
    this.node('in', 0, 0, 7.2, ['p:in', 'mid']); this.node('mid', 0, 0, 0, ['in', 'out']); this.node('out', 0, 0, -7.2, ['p:out', 'mid']);
  }
  nearestNode(p) { return p.z > 3.6 ? 'in' : p.z < -3.6 ? 'out' : 'mid'; }
}

// ------------------------------------------------------------------ the staircase that never ends
const L0 = 3.6, RUN = 4.8, RISE = 1.6;
export class StairsSpace extends Space {
  constructor() {
    super('stairs', 'indoor'); this.loops = 0; const S = new Surface(); this.surfaces = [S]; this.U.u.uFogK.value = 0.034; this.U.u.uFog.value.set(...hex('#2A1038'));
    S.height = (x, z) => (z > -L0 ? 0 : (-L0 - z) * (RISE / RUN)); S.resolve = (p, rad) => { const w = 1.3 - rad; let h = false; if (Math.abs(p.x) > w) { p.x = clamp(p.x, -w, w); h = true; } if (p.z > -0.9) { const k = 0.8 - 0.25; if (Math.abs(p.x) > k) { if (p.z > -rad) { p.z = -rad; h = true; } } } return h; };
    this.portals.push(new Portal(this, 0, 0, 0, 0, PI, { name: 'in' }), new Portal(this, 0, 0, 0, 0, PI, { name: 'out' })); this.portals[1].open = false; this.portalRange = 22;
    const mod = new Builder(), wall = hex('#9A5A9A'), trim = '#FFC21A', step = ['#E8764E', '#F0A070'];
    const at = new props.Atlas(2, 2, 512, 256), dec = new Builder(); const slope = RISE / RUN;
    for (let i = 0; i < 12; i++) mod.add(lump(rbox(2.7, RISE / 12 + 0.16, 0.44, 0.045, 3), 0.018, 2.2, i), mat(0, (i + 1) * RISE / 12 - (RISE / 12 + 0.16) / 2 - 0.02, -(i + 0.5) * 0.4), step[i & 1], 0.12, (x, y, z, nx, ny) => (ny > 0.5 ? 1 : 0.7) * (0.75 + 0.25 * smooth(1.35, 0.8, Math.abs(x))));
    const W = 1.36; for (const s of [-1, 1]) mod.grid(8, 5, (u, v) => { const z = -u * RUN, n = noise3(0, v * 4, u * 8) * 0.0; return [s * (W + n), z * -slope + v * 3.1 - 0.1, z, 0.55 + 0.45 * Math.sin(Math.min(1, v * 1.3) * PI / 2)]; }, wall, 0.1, 2.6, 1.7, s > 0);
    mod.grid(1, 1, (u, v) => [-W + 2 * W * u, 3.0 + v * RISE, -v * RUN, 0.6], hex('#5C2F80'), 0.08, 1.5, 2.6, true);
    const arch = z => { const y = -z * slope; for (const s of [-1, 1]) { mod.add(lump(rbox(0.24, 2.9, 0.34, 0.08, 3), 0.03, 2.2, s), mat(s * 1.3, y + 1.4, z), '#7A5CC4', 0.14, (x, yy) => 0.7 + 0.3 * smooth(-1.4, 0, yy)); mod.add(lump(ball(0.13, 9, 7), 0.02, 4), mat(s * 1.15, y + 2.15, z), trim, 0.95); mod.add(cyl(0.05, 0.09, 0.2, 7), mat(s * 1.18, y + 1.97, z), '#2A1038', 0.2); } mod.add(lump(rbox(2.7, 0.3, 0.36, 0.09, 3), 0.03, 2, 3), mat(0, y + 2.92, z), '#7A5CC4', 0.14); }; arch(-0.6);
    const zc = -2.9; for (const s of [-1, 1]) { mod.add(lump(rbox(0.1, 1.1, 1.1, 0.05, 3), 0.03, 3, s), mat(s * 1.33, -zc * slope + 1.55, zc), trim, 0.16); }
    props.decal(dec, mat(1.27, -zc * slope + 1.55, zc, 0, -PI / 2, 0), 0.92, 0.46 * 2, props.textSign(at, 'ALMOST THERE!', '#FFF1D6', '#2A1038', 74)); props.decal(dec, mat(-1.27, -zc * slope + 1.55, zc, 0, PI / 2, 0), 0.92, 0.92, props.textSign(at, 'NICE LEGS. KEEP GOING.', '#8BE04E', '#2A1038', 60));
    const n = 11, mk = (bd, key, o) => { const im = new THREE.InstancedMesh(bd.build(), this.mat(key, o), n); for (let i = 0; i < n; i++) im.setMatrixAt(i, mat(0, i * RISE, -L0 - i * RUN)); im.frustumCulled = false; this.add(im); }; mk(mod, 'clay', {}); mk(dec, 'txt', { map: at.texture(), bump: 0.2 });
    const b = new Builder(); b.grid(4, 5, (u, v) => [-W + 2 * W * u, 0, -v * L0, 0.72 + 0.28 * Math.sin(u * PI)], hex('#D8683E'), 0.08, 1.5, 2, false); for (const s of [-1, 1]) b.grid(4, 4, (u, v) => [s * W, v * 3.05, -u * L0, 0.55 + 0.45 * v], wall, 0.1, 2, 1.7, s > 0); b.grid(1, 1, (u, v) => [-W + 2 * W * u, 3.0, -v * L0, 0.6], hex('#5C2F80'), 0.08, 1.5, 2, true);
    b.grid(1, 1, (u, v) => [0.8 + (W - 0.8) * u, v * 3, -0.02], wall, 0.1, 0.3, 1.6, true); b.grid(1, 1, (u, v) => [-W + (W - 0.8) * u, v * 3, -0.02], wall, 0.1, 0.3, 1.6, true); b.grid(1, 1, (u, v) => [-0.8 + 1.6 * u, 2.25 + v * 0.8, -0.02], wall, 0.1, 0.9, 0.5, true); frameDoor(b, mat(0, 0, -0.08, 0, PI, 0), 1.6, 2.25, '#8BE04E', '#FFC21A', 0.2); this.mesh(b, 'clay');
    this.node('land', 0, 0, -1.6, []); this.node('mid', 0, 0, -9.6, []); this.node('up', 0, 0, -16.4, []);
    this.updaters.push((dt, t, g) => { if (g.space !== this) return; const p = g.player; if (p.z < -15.9 && (g.look.z < -0.15 || p.z < -32)) { p.shift(0, RUN); this.loops++; this.portals[0].open = false; this.portals[1].open = true; g.onLoop?.(this.loops); } });
  }
  enter(from) { if (from === 'in') { this.loops = 0; this.portals[0].open = true; this.portals[1].open = false; } }
  neighbors(id) { const d = this.loops ? 'p:out' : 'p:in'; return id === 'land' ? [d, 'mid'] : id === 'mid' ? ['land', 'up'] : ['mid']; }
  plan(id) { return this.loops ? (id === 'land' ? 'p:out' : id === 'mid' ? 'land' : 'mid') : id === 'land' ? 'mid' : 'up'; }
  nearestNode(p) { return p.z > -5.6 ? 'land' : p.z > -13 ? 'mid' : 'up'; }
}

// ------------------------------------------------------------------ gravity is a matter of opinion
const G = 7;
class GSurf extends Surface {
  constructor(k) { super(mat(0, G, 0, 0, 0, k * PI / 2).multiply(mat(0, -G, 0))); this.k = k; this.rects = []; this.ramps = []; }
  // ramps: x0,x1,z0,z1,h at z0,h at z1
  height(x, z) { let h = 0; for (const r of this.ramps) if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) h = Math.max(h, r[4] + (r[5] - r[4]) * (z - r[2]) / (r[3] - r[2])); return h; }
}
export class GravitySpace extends Space {
  constructor(variant = 0) {
    super('gravity', 'indoor'); const m = variant ? -1 : 1; this.m = m; this.surfaces = [0, 1, 2, 3].map(k => new GSurf(k)); this.portalRange = 30; this.sky(); this.U.u.uFogK.value = 0.006;
    const ACC = ['#E8653F', '#2FA7A0', '#F2B63C', '#A06AD8'], names = ['floor', 'right', 'up', 'left'];
    // arches: surface k (+x edge) joins k+1 (-x edge) at a given z
    this.arches = [{ k: 0, z: m > 0 ? 2.5 : -2.5, c: '#4CF0D8' }, { k: 1, z: m > 0 ? -3.5 : 4.5, c: '#FFC21A' }, { k: 2, z: m > 0 ? 4.5 : -3.5, c: '#D59AFF' }, { k: 3, z: m > 0 ? -2.5 : 2.5, c: '#FF7FA8' }];
    const S = this.surfaces, cu = -3 * m; const sx = (a, b) => [Math.min(a, b), Math.max(a, b)];
    { const [a, b2] = sx(cu - 1.2, cu + 1.2); S[2].ramps.push([a, b2, -9, -4.4, 1.6, 1.6], [a, b2, -4.4, 0.4, 1.6, 0]); } S[2].rects.push([Math.min(0.6 * m, 1.0 * m), -7, Math.max(0.6 * m, 1.0 * m), 7]);
    S[0].ramps.push([-1.2, 1.2, -7.2, -5.2, 1.5, 1.5], [-1.2, 1.2, -5.2, -0.9, 1.5, 0]); const E = S[m > 0 ? 1 : 3], Wd = S[m > 0 ? 3 : 1]; E.rects.push(m > 0 ? [-7, -0.5, 3.4, -0.1] : [-3.4, -0.5, 7, -0.1]); E.ramps.push([-2.4, 2.4, 4.2, 7.2, 1.2, 1.2]); Wd.rects.push([-0.2, -7, 0.2, 1.6]); Wd.ramps.push([-6, -3.6, -6.8, -2.5, 1.4, 0]);
    for (const s of S) s.resolve = (p, rad) => this.collide(s, p, rad);
    this.portals.push(new Portal(this, 0, 0, 0, G, PI, { name: 'in' }), new Portal(this, 2, cu, 1.6, -G, 0, { name: 'out' }));
    const b = new Builder(), r = rng(12);
    S.forEach((s, k) => {
      b.at(s.M); const A = hex(ACC[k]), B2 = mixc(A, hex('#FFF1D6'), 0.55), N = 10, q = (2 * G) / N; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) b.add(this.tile || (this.tile = lump(rbox(q - 0.05, 0.2, q - 0.05, 0.06, 2), 0.02, 2, 1)), mat(-G + (i + 0.5) * q, -0.1 + r() * 0.012, -G + (j + 0.5) * q, 0, r.int(4) * PI / 2, 0), mulc((i + j) & 1 ? A : B2, r.range(0.86, 1.04)), 0.12);
      // staircases become real steps
      for (const [x0, x1, z0, z1, h0, h1] of s.ramps) { const w = x1 - x0, cx = (x0 + x1) / 2; if (h0 === h1) b.add(lump(rbox(w, h0, Math.min(z1, 7) - Math.max(z0, -7), 0.08, 4), 0.03, 1.4, k), mat(cx, h0 / 2 - 0.02, (Math.max(z0, -7) + Math.min(z1, 7)) / 2), mixc(A, hex('#2A1038'), 0.25), 0.1, (x, y) => 0.65 + 0.5 * (y / h0 + 0.5)); else { const n = Math.round(Math.abs(z1 - z0) / 0.4), hh = Math.max(h0, h1); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, hy = h0 + (h1 - h0) * t + (hh / n) * 0.5; b.add(lump(rbox(w, hy, (z1 - z0) / n + 0.02, 0.045, 2), 0.012, 2, i), mat(cx, hy / 2, z0 + (z1 - z0) * t), i & 1 ? B2 : mixc(A, hex('#FFF1D6'), 0.25), 0.12, (x, y, z, nx, ny) => (ny > 0.5 ? 1 : 0.72)); } } }
      for (const [x0, z0, x1, z1] of s.rects) { const w = x1 - x0, d = z1 - z0, long = Math.max(w, d), n = Math.round(long / 1.0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.add(lump(rbox(w > d ? w / n : w, 1.15, w > d ? d : d / n, 0.12, 3), 0.05, 1.8, i + k), mat(w > d ? x0 + w * t : (x0 + x1) / 2, 0.56, w > d ? (z0 + z1) / 2 : z0 + d * t), mulc(hex('#6A4CA0'), r.range(0.9, 1.15)), 0.12, (x, y) => 0.72 + 0.4 * (y + 0.5)); b.add(ball(0.15, 8, 6), mat(w > d ? x0 + w * t : (x0 + x1) / 2, 1.22, w > d ? (z0 + z1) / 2 : z0 + d * t), i & 1 ? '#FFC21A' : '#FFF1D6', 0.3); } }
      // low railing on the ±x edges, open at the arches
      for (const e of [-1, 1]) { const ar = this.arches.find(a => a.k === (e > 0 ? k : (k + 3) % 4)); for (let z = -6.6; z < 6.8; z += 0.55) if (Math.abs(z - ar.z) > 1.05) { b.add(lump(cyl(0.07, 0.1, 0.62, 7, 2), 0.02, 4), mat(e * 6.62, 0.3, z), '#FFF1D6', 0.14); b.add(lump(rbox(0.2, 0.13, 0.58, 0.05, 2), 0.01, 3), mat(e * 6.62, 0.66, z), ACC[k], 0.14); } }
      b.at(null);
    });
    // glowing arches, one on each side of every fold
    for (const a of this.arches) for (const [k, e] of [[a.k, 1], [(a.k + 1) % 4, -1]]) { b.at(S[k].M); const M = mat(e * 6.72, 0, a.z, 0, PI / 2, 0); b.add(lump(tube([[-0.92, 0, 0], [-0.95, 1.3, 0], [-0.66, 2.1, 0], [0, 2.42, 0], [0.66, 2.1, 0], [0.95, 1.3, 0], [0.92, 0, 0]], 0.17, 16, 8), 0.03, 3, k), M, a.c, 0.62); for (let i = 0; i < 3; i++) b.add(lump(rbox(0.2, 0.05, 1.1 - i * 0.28, 0.02, 2), 0.01, 3), mat(e * (4.9 + i * 0.36), 0.02, a.z), a.c, 0.75); b.at(null); }
    // front and back walls with round-cornered windows onto open space
    for (const s of [-1, 1]) { const door = (x, y) => (s > 0 ? Math.abs(x) < 0.8 && y < 2.25 : Math.abs(x + cu) < 0.8 && y > 14 - 1.6 - 2.25 && y < 14 - 1.6); const win = (x, y) => [[-3.6, 4.4], [3.6, 4.4], [-3.6, 8.7], [3.6, 8.7], [0, 6.6]].some(([a, c], i) => Math.abs(x - a) < 1.0 && Math.abs(y - c) < 1.0); const xs = [-7, -5.8, -4.6, -3.8, -2.6, -2.2, -1, -0.8, 0, 0.8, 1, 2.2, 2.6, 3.8, 4.6, 5.8, 7], ys = [0, 1.2, 2.25, 3.4, 4.4, 5.4, 5.6, 6.6, 7.6, 7.7, 8.7, 9.7, 10.15, 11.4, 12.4, 13.2, 14]; for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const mx = (xs[i] + xs[i + 1]) / 2, my = (ys[j] + ys[j + 1]) / 2; if (door(mx, my) || win(mx, my)) continue; const cc = mulc(mixc(hex('#B06AA8'), hex('#7A4AA8'), my / 14), (i + j) & 1 ? 0.92 : 1.04); b.grid(1, 1, (u, v) => [xs[i] + (xs[i + 1] - xs[i]) * u, ys[j] + (ys[j + 1] - ys[j]) * v, s * (G + 0.02), 1], cc, 0.08, (xs[i + 1] - xs[i]) * 0.5, (ys[j + 1] - ys[j]) * 0.5, s > 0); } for (const [a, c] of [[-3.6, 4.4], [3.6, 4.4], [-3.6, 8.7], [3.6, 8.7], [0, 6.6]]) b.add(lump(torus(1.22, 0.2, 7, 4), 0.03, 3, a), mat(a, c, s * 6.95, 0, 0, PI / 4, 1.0), '#FFC21A', 0.18), b.add(lump(rbox(0.1, 2.1, 0.1, 0.04, 2), 0.01, 3), mat(a, c, s * 6.97), '#FFF1D6', 0.14), b.add(lump(rbox(2.1, 0.1, 0.1, 0.04, 2), 0.01, 3), mat(a, c, s * 6.97), '#FFF1D6', 0.14); }
    frameDoor(b, mat(0, 0, G - 0.05, 0, PI, 0), 1.6, 2.25, '#E8653F', '#FFF1D6', 0.2); b.at(S[2].M); frameDoor(b, mat(cu, 1.6, -G + 0.05), 1.6, 2.25, '#8BE04E', '#FFC21A', 0.2); b.at(null); b.at(S[0].M); frameDoor(b, mat(0, 1.5, -G + 0.05), 1.3, 2.0, '#A8502E', '#FFF1D6', 0.18); b.add(lump(rbox(1.3, 2.0, 0.1, 0.05, 3), 0.02, 3), mat(0, 2.5, -G + 0.03), '#5C2F80', 0.1); b.at(null);
    // flights that cross the middle of the room for no good reason
    const flight = (x0, y0, x1, y1, z, c) => { const n = 15, a = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i <= n; i++) { const t = i / n; b.add(lump(rbox(0.62, 0.34, 1.15, 0.06, 2), 0.015, 3, i), mat(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z), i & 1 ? c : '#FFF1D6', 0.14); } b.add(lump(rbox(Math.hypot(x1 - x0, y1 - y0) + 0.3, 0.16, 0.9, 0.06, 4), 0.03, 2), mat((x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, a), mixc(hex(c), hex('#2A1038'), 0.3), 0.12); };
    flight(-7, 6.4, -0.6, 10.6, -3.4, '#E8653F'); flight(-0.6, 10.6, 7, 7.6, -3.4, '#2FA7A0'); flight(7, 5.2, 1.4, 9.4, 4.4, '#F2B63C'); flight(1.4, 9.4, -7, 6.0, 4.4, '#A06AD8'); this.mesh(b, 'clay');
    // signs, some of them the right way up
    const at = new props.Atlas(2, 4, 512, 256), dc = new Builder(), sb = new Builder(); const sg = (k, x, z, ry, t, y = 0) => { sb.at(null); props.signPost(sb, dc, S[k].M.clone().multiply(mat(x, y, z, 0, ry, 0)), 1.3, 0.65, props.textSign(at, t, '#FFF1D6', '#2A1038', 62), 1.35); s2.push([k, x, z]); }, s2 = [];
    sg(0, -1.9, 4.3, 0.25, 'THE DOOR IS ON THE CEILING. OBVIOUSLY.'); sg(2, -5.0 * m * -1 + (m > 0 ? -1.3 : 1.3), 2.2, 0, 'WRONG CEILING. TRY THE OTHER WALL.'); sg(2, cu + 1.75 * m, 1.6, 0, 'ZACH, PROBABLY'); sg(m > 0 ? 1 : 3, -5.2 * m, 4.6, 0, 'WALLS ARE JUST SHY FLOORS.'); this.mesh(sb, 'clay'); this.mesh(dc, 'txt', { map: at.texture(), bump: 0.2 }); this.signC = s2;
    // locals out for a stroll
    const fb = new Builder(); props.folk(fb); this.paths = [[0, 4.6, -5.6, 4.6, 5.4], [0, -4.4, 5.6, -4.4, -0.2], [1, 5.4, -5.8, 5.4, 5.6], [1, -4.6, 1.0, 1.8, 1.0], [2, -5.4, 5.8, 5.8 * -1 + 0.2, 0.8], [2, 4.4, -5.4, 4.4, 2.8], [3, 3.4, 4.8, -5.4, 4.8], [3, 4.6, -5.4, 4.6, 5.6], [2, -1.4, 5.5, -5.2, 5.5], [1, 1.4, -5.8, 1.4, -2.2]]; this.folk = new THREE.InstancedMesh(fb.build(), this.mat('clay', {}), this.paths.length); this.folk.frustumCulled = false; this.add(this.folk);
    const M1 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), V = new THREE.Vector3(), One = new THREE.Vector3(1, 1, 1); this.updaters.push((dt, t, g) => { const tt = onTwos(t); for (let i = 0; i < this.paths.length; i++) { const [k, x0, z0, x1, z1] = this.paths[i], P0 = g.player, L = Math.hypot(x1 - x0, z1 - z0), c = ((tt * 0.55 + i * 3.1) % (2 * L)) / L, f = c < 1 ? c : 2 - c; let x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; if (g.space === this && P0.surf === k) { const ax = x - P0.x, az = z - P0.z, d = Math.hypot(ax, az) || 1; if (d < 1.5) { x += (ax / d) * (1.5 - d); z += (az / d) * (1.5 - d); } } const dr = Math.atan2((x1 - x0) * (c < 1 ? 1 : -1), (z1 - z0) * (c < 1 ? 1 : -1)); M1.compose(V.set(x, S[k].height(x, z) + Math.abs(Math.sin(tt * 6 + i)) * 0.05, z), Q.setFromEuler(Eu.set(0, dr, Math.sin(tt * 6 + i) * 0.1)), One); M1.premultiply(S[k].M); this.folk.setMatrixAt(i, M1); } this.folk.instanceMatrix.needsUpdate = true;
      if (g.space !== this || g.busy) return; const p = g.player, k = p.surf, a1 = this.arches[k], a0 = this.arches[(k + 3) % 4]; if (p.x > 5.95 && Math.abs(p.z - a1.z) < 0.95) g.reorient((k + 1) % 4, -5.3, p.z, a1); else if (p.x < -5.95 && Math.abs(p.z - a0.z) < 0.95) g.reorient((k + 3) % 4, 5.3, p.z, a0); });
    this.graph(cu);
  }
  collide(s, p, rad) {
    let hit = false; const o = s.last || (s.last = { x: p.x, z: p.z }); const L = 6.35, h0 = s.height(p.ox, p.oz);
    const up = (x, z) => Math.abs(s.height(x, z) - h0) > 0.42; for (const [dx, dz] of [[rad, 0], [-rad, 0], [0, rad], [0, -rad], [0, 0]]) if (up(p.x + dx, p.z + dz)) { const a = up(p.x + dx, p.oz + dz), b = up(p.ox + dx, p.z + dz); if (a || !b) { p.x = p.ox; hit = true; } if (b || (!a && !b)) { p.z = p.oz; hit = true; } if (up(p.x + dx, p.z + dz)) { p.x = p.ox; p.z = p.oz; } }
    for (const r of s.rects) hit = pushRect(p, r[0], r[1], r[2], r[3], rad) || hit; for (const c of this.signC) if (this.surfaces[c[0]] === s) hit = pushCircle(p, c[1], c[2], 0.12, rad) || hit;
    if (Math.abs(p.x) > L) { p.x = clamp(p.x, -L, L); hit = true; } const door = this.portals.find(q => q.surf === s.k && Math.abs(p.x - q.x) < 0.8 && Math.sign(p.z) === Math.sign(q.z)); if (door && Math.abs(p.z) > G - 0.7) p.x = clamp(p.x, door.x - 0.55, door.x + 0.55); else if (Math.abs(p.z) > G - rad) { p.z = clamp(p.z, -G + rad, G - rad); hit = true; } return hit;
  }
  graph(cu) {
    const m = this.m, N = (id, s, x, z, n) => this.node(id, s, x, z, n), A = this.arches, good = m > 0 ? 1 : 3, bad = m > 0 ? 3 : 1, gz0 = m > 0 ? A[0].z : A[3].z, gz1 = m > 0 ? A[1].z : A[2].z, bz0 = m > 0 ? A[3].z : A[0].z, bz1 = m > 0 ? A[2].z : A[1].z;
    N('f0', 0, 0, 5.4, ['p:in', 'fr', 'fl']); N('fr', 0, 3.4 * m, gz0, ['f0', 'fR']); N('fl', 0, -3.4 * m, bz0, ['f0', 'fL']); N('fR', 0, 6.3 * m, gz0, ['fr', 'e0']); N('fL', 0, -6.3 * m, bz0, ['fl', 'w0']);
    N('e0', good, -5.2 * m, gz0, ['fR', 'e1']); N('e1', good, 5.0 * m, gz0, ['e0', 'e2']); N('e2', good, 5.0 * m, gz1, ['e1', 'eU']); N('eU', good, 6.3 * m, gz1, ['e2', 'c0']);
    N('c0', 2, -5.4 * m, gz1, ['eU', 'c1']); N('c1', 2, -5.4 * m, 1.5, ['c0', 'c2']); N('c2', 2, cu, 1.5, ['c1', 'c3']); N('c3', 2, cu, -5.6, ['c2', 'p:out']);
    N('w0', bad, 5.2 * m, bz0, ['fL', 'w1']); N('w1', bad, 3.0 * m, 3.4, ['w0', 'w2']); N('w2', bad, -4.8 * m, bz1, ['w1', 'wU']); N('wU', bad, -6.3 * m, bz1, ['w2', 'd0']); N('d0', 2, 4.6 * m, bz1, ['wU']);
  }
  // closest stretch of path, then whichever end of it is nearer
  nearestNode(p) {
    let b = null, bd = 1e9; for (const n of this.nodes.values()) if (n.s === p.surf) for (const k of n.n) { const m = this.nodes.get(k); if (!m || m.s !== n.s) continue; const dx = m.x - n.x, dz = m.z - n.z, L = dx * dx + dz * dz || 1, t = clamp(((p.x - n.x) * dx + (p.z - n.z) * dz) / L, 0, 1), d = Math.hypot(p.x - n.x - dx * t, p.z - n.z - dz * t); if (d < bd - 0.001) { bd = d; b = t < 0.5 ? n.id : m.id; } }
    if (!b) for (const n of this.nodes.values()) if (n.s === p.surf) b = n.id; return b;
  }
}

// ------------------------------------------------------------------ the corridor that shrinks on you
const CK = 0.0574, END = 11.9, KEND = 1 - CK * END;
export class CorridorSpace extends Space {
  constructor() {
    super('corridor', 'indoor'); this.small = KEND; const S = new Surface(); this.surfaces = [S]; this.sky(); this.U.u.uFogK.value = 0.004; this.portalRange = 26; const kd = z => 1 + CK * z; this.pad = [0, -9.3];
    S.height = (x, z) => 1.6 * CK * clamp(-z, 0, END); S.resolve = (p, rad, sc = 1) => { let h = false; const k = kd(Math.min(0, p.z)), w = Math.max(0.05, 1.42 * k - rad); const nearDoor = p.z < -END + 0.5 || p.z > -0.6; const ww = nearDoor ? Math.min(w, (p.z > -1 ? 0.55 : 0.8 * KEND - rad * 0.7)) : w; if (Math.abs(p.x) > ww) { p.x = clamp(p.x, -ww, ww); h = true; } const lim = sc > 0.9 ? -9.75 : -99; if (p.z < lim) { p.z = lim; h = true; } return h; };
    this.portals.push(new Portal(this, 0, 0, 0, 0, PI, { name: 'in' }), new Portal(this, 0, 0, 1.6 * (1 - KEND), -END, 0, { name: 'out', s: KEND }));
    // everything is modeled as a long ordinary hall, then squeezed toward the doorway's eye point
    const D1 = END / KEND, map = (x, y, d) => { const k = 1 / (1 + CK * d); return [x * k, 1.6 + (y - 1.6) * k, -d * k]; }, b = new Builder(), r = rng(3); const q = 0.75, H = 5.4, W = 1.5;
    const box = (x0, x1, y0, y1, d0, d1, c, a = 0.1, sh = 1) => { const g = rbox(x1 - x0, y1 - y0, d1 - d0, Math.min(0.06, (x1 - x0) / 3, (y1 - y0) / 3), 2).clone(), Pp = g.attributes.position; for (let i = 0; i < Pp.count; i++) { const e = map(Pp.getX(i) + (x0 + x1) / 2, Pp.getY(i) + (y0 + y1) / 2, -Pp.getZ(i) + (d0 + d1) / 2); Pp.setXYZ(i, ...e); } const l = lump(g, 0.0001, 1); b.add(l, null, mulc(hex(c), sh), a); };
    for (let d = 0, i = 0; d < D1 + 1; d += q, i++) for (let j = 0; j < 4; j++) box(-W + j * q + 0.012, -W + (j + 1) * q - 0.012, -0.14, 0, d + 0.012, Math.min(D1 + 1, d + q - 0.012), (i + j) & 1 ? '#5A2A6E' : '#FFD9A8', 0.14, r.range(0.9, 1.05) * (j === 0 || j === 3 ? 0.86 : 1));
    for (let d = 0, i = 0; d < D1 + 0.5; d += 1.5, i++) for (const s of [-1, 1]) { const x0 = s > 0 ? W : -W - 0.2, x1 = s > 0 ? W + 0.2 : -W; for (let y = 0; y < 5; y++) box(x0, x1, y * 1.0 + 0.012, (y + 1) - 0.012, d + 0.012 + (y & 1 ? -0.0 : 0), Math.min(D1 + 0.5, d + 1.488), ['#E07A52', '#D4663F', '#E8936A'][(i + y) % 3], 0.1, 0.62 + 0.1 * Math.min(y, 4)); if (i % 2 === 0) { const px0 = s > 0 ? W - 0.22 : -W, px1 = s > 0 ? W : -W + 0.22; box(px0, px1, 0, 4.7, d + 0.5, d + 0.95, '#7A5CC4', 0.14); box(s > 0 ? W - 0.3 : -W, s > 0 ? W : -W + 0.3, 4.6, 5.05, d + 0.4, d + 1.05, '#FFC21A', 0.2); } }
    // identical statues, or so it seems
    for (let d = 5.2, i = 0; d < D1 - 1; d += 6, i++) for (const s of [-1, 1]) { const sb = new Builder(); props.folk(sb, '#D9C6E8', '#C7B0DE', '#9A7CC0'); const k = 1 / (1 + CK * d), [x, y, z] = map(s * 1.12, 0.32, d); const g = sb.build(), M = mat(x, y, z, 0, -s * PI / 2, 0, k * 1.32); const PP = g.attributes.position, NN = g.attributes.normal, base = b.nv; const v = new THREE.Vector3(), n = new THREE.Vector3(); for (let j = 0; j < PP.count; j++) { v.fromBufferAttribute(PP, j).applyMatrix4(M); n.fromBufferAttribute(NN, j).transformDirection(M); b.vert(v.x, v.y, v.z, n.x, n.y, n.z, PP.getX(j), PP.getY(j), hex(s > 0 ? '#CDB6E6' : '#BFE0B0'), 0.12); } for (let j = 0; j < g.index.count; j++) b.i.push(base + g.index.getX(j)); g.dispose(); box(s > 0 ? 0.8 : -1.48, s > 0 ? 1.48 : -0.8, 0, 0.32, d - 0.34, d + 0.34, '#5C2F80', 0.1); }
    { const e = map(0, 0, D1), k = KEND, M = mat(0, e[1], -END + 0.01, 0, 0, 0, k); b.at(M); frameDoor(b, mat(0, 0, 0.12), 1.6, 2.25, '#8BE04E', '#FFC21A', 0.2); for (const [x0, x1, y0, y1] of [[-1.7, -0.8, 0, 5.4], [0.8, 1.7, 0, 5.4], [-0.8, 0.8, 2.25, 5.4]]) b.grid(1, 1, (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, 0.02], hex('#D4663F'), 0.1, 1, 2); b.at(null); }
    frameDoor(b, mat(0, 0, -0.1, 0, PI, 0), 1.6, 2.25, '#F7A8B8', '#FFC21A', 0.2); for (const [x0, x1, y0, y1] of [[-1.7, -0.8, 0, 5.4], [0.8, 1.7, 0, 5.4], [-0.8, 0.8, 2.25, 5.4]]) b.grid(1, 1, (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, -0.02], hex('#D4663F'), 0.1, 1, 2, true);
    const [px, pz] = this.pad, ph = S.height(0, pz); b.add(lump(cyl(0.33, 0.38, 0.07, 20, 1), 0.012, 4), mat(px, ph + 0.02, pz, 0.09), '#8BE04E', 0.72); b.add(lump(cyl(0.2, 0.2, 0.05, 18, 1), 0.006, 4), mat(px, ph + 0.05, pz, 0.09), '#2F6E22', 0.2); this.mesh(b, 'clay');
    const at = new props.Atlas(1, 2, 512, 256), dc = new Builder(), sb = new Builder(); const kz = kd(-8.4); props.signPost(sb, dc, mat(-0.56, S.height(0, -8.5), -8.5, 0, 0.35, 0, 0.8), 0.9, 0.45, props.textSign(at, 'STAND ON THE GREEN BUTTON. THINK SMALL.', '#FFF1D6', '#2A1038', 56), 1.5); this.mesh(sb, 'clay'); this.mesh(dc, 'txt', { map: at.texture(), bump: 0.2 });
    this.node('a', 0, 0, -1.4, ['p:in', 'pad']); this.node('pad', 0, 0, -9.3, ['a', 'z']); this.node('z', 0, 0, -11.2, ['pad', 'p:out']); this.armed = true;
    this.updaters.push((dt, t, g) => { if (g.space !== this || g.busy) return; const p = g.player, d = Math.hypot(p.x - px, p.z - pz); this.portals[0].open = p.scale > 0.9; if (d > 0.62) this.armed = true; if (d < 0.3 && this.armed) { this.armed = false; g.resize(p.scale > 0.9 ? KEND : 1); } });
  }
  enter(from) { this.armed = true; this.portals[0].open = true; }
  neighbors(id) { const n = super.neighbors(id); return id === 'pad' && this.big !== false && this.gameRef && this.gameRef.player.scale > 0.9 ? ['a'] : n; }
  nearestNode(p) { return p.z > -5 ? 'a' : p.z > -10.4 ? 'pad' : 'z'; }
}

// ------------------------------------------------------------------ scattered blocks that spell it out from one spot
const PIX = { Z: ['1111', '0001', '0110', '1000', '1111'], A: ['0110', '1001', '1111', '1001', '1001'], C: ['0111', '1000', '1000', '1000', '0111'], H: ['1001', '1001', '1111', '1001', '1001'] };
export function addAnamorph(space) {
  const an = space.def.anamorph; if (!an) return; const [sx, sz] = an.stand, ex = sx * P, ez = sz * P, r = rng(77), pts = []; let row = 0; for (let y = 0; y < 5; y++) 'ZACH'.split('').forEach((c, i) => PIX[c][y].split('').forEach((v, x) => { if (v === '1') pts.push([i * 5 + x - 9, 4.5 - y]); })); for (const [x, y] of [[0, -2], [0, -3], [-2, -3], [2, -3], [-1, -4], [0, -4], [1, -4], [0, -5]]) pts.push([x, y]);
  const cubes = [], px = 0.044, UP = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), eye = new THREE.Vector3(ex, 1.6, ez);
  for (const [cx, cz, d] of space.maze.anDoors) { const good = cx === an.good[0] && cz === an.good[1] && d === an.good[2], f = DIRS[d], R = DIRS[(d + 1) % 4], el = 0.40, F = new THREE.Vector3(f[0] * Math.cos(el), Math.sin(el), f[1] * Math.cos(el)), RR = new THREE.Vector3(R[0], 0, R[1]), U = new THREE.Vector3().crossVectors(RR, F); if (U.y < 0) U.negate(); const list = good ? pts : pts.map(() => [r.range(-9.5, 9.5), r.range(-5, 5)]); for (const [x, y] of list) { const dir = F.clone().addScaledVector(RR, x * px).addScaledVector(U, y * px), t = r.range(2.3, 6.6), pos = eye.clone().addScaledVector(dir, t), s = px * t * dir.length() * 0.99; const g = new THREE.Matrix4().lookAt(eye, pos, UP); if (!good) g.multiply(m4.makeRotationFromEuler(new THREE.Euler(r() * 2, r() * 2, r() * 2))); g.setPosition(pos); g.multiply(m4.makeScale(s, s, s * r.range(0.6, 1.4))); cubes.push(g); } }
  const b = new Builder(); b.add(rbox(1, 1, 1, 0.09, 2), null, '#8BE04E', 0.6); const im = new THREE.InstancedMesh(b.build(), space.mat('clay', {}), cubes.length); cubes.forEach((g, i) => im.setMatrixAt(i, g)); space.add(im); im.computeBoundingSphere();
  // where to stand
  const f = new Builder(); f.add(lump(torus(0.62, 0.07, 6, 28), 0.02, 4), mat(ex, 0.03, ez, PI / 2), '#8BE04E', 0.75); for (const s of [-1, 1]) { f.add(lump(ball(0.12, 9, 6), 0.02, 4), mat(ex + s * 0.17, 0.02, ez - 0.05, 0, 0, 0, 0.85, 0.3, 1.4), '#FFF1D6', 0.3); f.add(ball(0.09, 8, 6), mat(ex + s * 0.17, 0.02, ez + 0.2, 0, 0, 0, 0.85, 0.3, 1), '#FFF1D6', 0.3); } space.mesh(f, 'clay'); space.anaCount = cubes.length;
}
export function makeSpace(name, opt) { return name === 'hut' ? new HutSpace() : name === 'stairs' ? new StairsSpace() : name === 'gravity' ? new GravitySpace(opt || 0) : new CorridorSpace(); }
