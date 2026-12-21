// Six wall families plus posts and doorways, each modeled per segment and merged.
import { hex, mixc, mulc } from './util.js';
import { rbox, ball, cyl, cone, pill, lump, mat } from './geo.js';
import { P, T } from './levels.js';

export const WALL_H = { clay: 2.5, metal: 2.6, lava: 2.35, ice: 2.75, water: 2.4, cactus: 2.5, door: 2.9, shift: 2.7 };
const L = P - 0.9;
let lib = null;
function kit() {
  if (lib) return lib; lib = {};
  lib.cope = [0, 1, 2].map(i => lump(rbox(1, 0.24, T + 0.16, 0.09, 2), 0.05, 2.6, i * 5));
  lib.post = [0, 1].map(i => lump(rbox(0.96, 2.7, 0.96, 0.12, 3), 0.055, 1.8, i * 9));
  lib.ball = lump(ball(0.34, 9, 6), 0.05, 3, 2); lib.plinth = lump(rbox(1.12, 0.34, 1.12, 0.1, 2), 0.05, 2.2, 4);
  lib.rock = [0, 1, 2].map(i => lump(ball(0.4, 6, 4), 0.14, 2.4, i * 7));
  lib.rivet = cyl(0.022, 0.05, 0.04, 6, 1, true).rotateX(Math.PI / 2); lib.rail = lump(rbox(L + 0.1, 0.2, T + 0.1, 0.07, 3), 0.02, 3, 1);
  lib.spine = cone(0.016, 0.17, 3); lib.petal = lump(ball(0.13, 6, 4), 0.03, 6, 1); lib.pot = lump(cyl(0.6, 0.48, 0.5, 10, 2), 0.04, 2, 3);
  lib.trough = lump(rbox(L + 0.2, 0.36, T + 0.3, 0.1, 3), 0.05, 2.2, 6); lib.lip = lump(rbox(L + 0.2, 0.26, T + 0.12, 0.09, 3), 0.04, 2.2, 8);
  lib.shift = lump(rbox(L + 0.15, 2.7, T * 0.92, 0.16, 5), 0.07, 1.5, 12);
  return lib;
}

const RED = ['#C8452E', '#D4573A', '#B83A2A', '#DE6B45', '#C24A3C'], PLUM = hex('#5A1E2C');

function pillow(b, s, z0, z1, x0, x1, y0, y1, col, r, a) {
  // one hand-pressed brick: flat-ish face, rolled edges
  const e = 0.045, j = () => (r() - 0.5) * 0.028, k = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], o = [], f = [], dx = [-1, 1, 1, -1], dy = [-1, -1, 1, 1];
  const uo = r() * 3, vo = r() * 3, bow = (r() - 0.35) * 0.04;
  for (let i = 0; i < 4; i++) { const [x, y] = k[i]; o.push(b.vert(x, y, s * z0, dx[i] * 0.8, dy[i] * 0.8, s * 0.5, x * 0.55 + uo, y * 0.55 + vo, col, a, 0.42)); }
  for (let i = 0; i < 4; i++) { const [x, y] = k[i], X = x - dx[i] * e + j(), Y = y - dy[i] * e + j(); f.push(b.vert(X, Y, s * (z1 + j() * 0.7), dx[i] * 0.42, dy[i] * 0.42, s, X * 0.55 + uo, Y * 0.55 + vo, col, a, 0.97)); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, c = b.vert(cx, cy, s * (z1 + bow), 0, 0, s, cx * 0.55 + uo, cy * 0.55 + vo, col, a, 1.06);
  for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; if (s > 0) { b.tri(f[i], f[n], c); b.quad(o[i], o[n], f[n], f[i]); } else { b.tri(f[n], f[i], c); b.quad(o[n], o[i], f[i], f[n]); } }
}
function slab(b, w, h, z, col, y0 = 0, a = 0.02) {
  for (const s of [1, -1]) { const q = [[-w / 2, y0], [w / 2, y0], [w / 2, h], [-w / 2, h]].map(([x, y]) => b.vert(x, y, s * z, 0, 0, s, x * 0.5, y * 0.5, col, a)); if (s > 0) b.quad(...q); else b.quad(q[3], q[2], q[1], q[0]); }
}

const make = {
  clay(bs, r) {
    const k = kit(), b = bs('clay'), rows = 6, rh = 0.375; b.aoY = true; const h0 = 0.02; slab(b, L, rows * rh, T / 2 - 0.1, PLUM);
    for (const s of [1, -1]) for (let y = 0; y < rows; y++) {
      let x = -L / 2 - (y & 1 ? 0.3 : 0); while (x < L / 2 - 0.05) { const w = r.range(0.52, 0.78), x1 = Math.min(L / 2, x + w), x0 = Math.max(-L / 2, x); if (x1 - x0 > 0.12) pillow(b, s, T / 2 - 0.1, T / 2 + 0.01 + r() * 0.05, x0 + 0.012, x1 - 0.012, h0 + y * rh + 0.012, h0 + (y + 1) * rh - 0.012, mulc(hex(r.pick(RED)), r.range(0.85, 1.12)), r, 0.09); x += w; }
    }
    let x = -L / 2 + 0.44; for (let i = 0; i < 3; i++) { b.add(r.pick(k.cope), mat(x, rows * rh + 0.12 + r() * 0.03, 0, 0, r.range(-0.05, 0.05), r.range(-0.04, 0.04), 0.94, r.range(0.9, 1.3), 1), mixc(hex('#E58A5E'), hex('#C8452E'), r() * 0.6), 0.08); x += 0.91; }
  },
  metal(bs, r) {
    const k = kit(), b = bs('metal'), c = bs('clay'); b.aoY = c.aoY = true; const cols = ['#B9A7C9', '#A6B3CC', '#CDB3B5'], h = 2.4; slab(c, L, h, T / 2 - 0.12, hex('#2A1038'));
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) {
      const x0 = -L / 2 + (i * L) / 2 + 0.02, x1 = x0 + L / 2 - 0.04, col = hex(r.pick(cols)), z = T / 2 + r() * 0.03;
      pillow(b, s, T / 2 - 0.12, z, x0, x1, 0.62, h, col, r, 0.4); pillow(b, s, T / 2 - 0.1, z + 0.05, x0, x1, 0.36, 0.6, hex('#8E7BA8'), r, 0.4);
      for (let q = 0; q < 4; q++) for (const y of [0.78, h - 0.14]) b.add(k.rivet, mat(x0 + 0.13 + (q * (x1 - x0 - 0.26)) / 3, y, s * (z + 0.015), 0, s > 0 ? 0 : Math.PI, 0), hex('#F3D9C0'), 0.4);
    }
    // hazard-stripe kickplate in clay
    for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const w = L / 9; pillow(c, s, T / 2 - 0.1, T / 2 + 0.045, -L / 2 + i * w, -L / 2 + (i + 1) * w, 0.02, 0.34, hex(i & 1 ? '#2A1038' : '#FFB02E'), r, 0.12); }
    b.add(k.rail, mat(0, h + 0.1, 0), hex('#C9B8D6'), 0.4);
  },
  lava(bs, r) {
    const k = kit(), b = bs('lava'), c = bs('clay'); c.aoY = false; const h = 2.05, cr = ['#3A1830', '#4A1E30', '#2E1230'].map(hex);
    for (const s of [1, -1]) b.grid(8, 7, (u, v) => { const x = (u - 0.5) * L, y = 0.1 + v * h; return [x, y, s * (T / 2 - 0.05 + 0.05 * Math.sin(x * 4 + y * 3) + (1 - v) * 0.09)]; }, hex('#ffffff'), 0.5, L, h, s < 0);
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) if (r() < 0.85) c.add(r.pick(k.rock), mat(-L / 2 + 0.18 + i * 0.4 + r.range(-0.05, 0.05), r.range(0.02, 0.12), s * (T / 2 - 0.02), r() * 6, r() * 6, 0, r.range(0.55, 0.85), r.range(0.45, 0.8), r.range(0.4, 0.6)), r.pick(cr), 0.05);
    for (let i = 0; i < 6; i++) c.add(r.pick(k.rock), mat(-L / 2 + 0.22 + i * 0.46, 2.18 + r() * 0.08, r.range(-0.08, 0.08), r() * 6, r() * 6, 0, r.range(0.75, 1.05), r.range(0.5, 0.8), 1.05), r.pick(cr), 0.05);
  },
  ice(bs, r) {
    const b = bs('ice'); b.aoY = false; const cols = ['#BDEBFF', '#A9D6F5', '#D9C8FF', '#C6F5F0'].map(hex);
    const prism = (x, z, R, h, tx, tz, tw) => {
      const col = r.pick(cols), n = 6, tip = h, sh = h - R * r.range(1.1, 1.9), P2 = i => { const a = (i / n) * Math.PI * 2 + tw; return [Math.cos(a) * R, Math.sin(a) * R]; };
      const lean = y => [x + tx * y, z + tz * y], ap = [r.range(-0.4, 0.4) * R, r.range(-0.4, 0.4) * R];
      for (let i = 0; i < n; i++) {
        const [ax, az] = P2(i), [bx, bz] = P2(i + 1), nx = ax + bx, nz = az + bz, [lx, lz] = lean(sh), [tx1, tz1] = lean(tip), uo = r() * 4, ju = r.range(-0.12, 0.12) * R;
        const q = [b.vert(x + ax, 0, z + az, nx, 0, nz, uo, 0, col, 0.4, 0.62), b.vert(x + bx, 0, z + bz, nx, 0, nz, uo + 0.3, 0, col, 0.4, 0.62), b.vert(lx + bx * 0.94, sh + ju, lz + bz * 0.94, nx, 0, nz, uo + 0.3, sh, col, 0.4), b.vert(lx + ax * 0.94, sh - ju, lz + az * 0.94, nx, 0, nz, uo, sh, col, 0.4)]; b.quad(q[3], q[2], q[1], q[0]);
        const t = [b.vert(lx + ax * 0.94, sh - ju, lz + az * 0.94, nx, R * 1.4, nz, uo, 0, col, 0.4, 1.1), b.vert(lx + bx * 0.94, sh + ju, lz + bz * 0.94, nx, R * 1.4, nz, uo + 0.4, 0, col, 0.4, 1.1), b.vert(tx1 + ap[0], tip, tz1 + ap[1], nx, R * 1.4, nz, uo + 0.2, 0.5, col, 0.4, 1.2)]; b.tri(t[2], t[1], t[0]);
      }
    };
    for (let i = 0; i < 7; i++) prism(-L / 2 + 0.12 + i * 0.41, r.range(-0.06, 0.06), r.range(0.31, 0.37), r.range(2.0, 2.95), r.range(-0.04, 0.04), r.range(-0.02, 0.02), r());
    for (let i = 0; i < 9; i++) { const s = i & 1 ? 1 : -1; prism(-L / 2 + r() * L, s * r.range(0.24, 0.32), r.range(0.09, 0.17), r.range(0.4, 1.35), r.range(-0.12, 0.12), s * r.range(0, 0.06), r()); }
  },
  cactus(bs, r) {
    const k = kit(), b = bs('clay'); b.aoY = true; const G = ['#55B85E', '#6CC455', '#43A56C', '#8ACB52'].map(hex); slab(b, L, 1.75, 0.1, hex('#1E4A38'));
    const col = (x, z, R, h, c, y0 = 0) => b.grid(12, 6, (u, v) => { const a = u * Math.PI * 2, rib = 1 + 0.15 * Math.cos(a * 6), dome = v > 0.68 ? Math.sqrt(Math.max(0, 1 - ((v - 0.68) / 0.32) ** 2)) : 0.86 + 0.14 * Math.sin((v / 0.68) * Math.PI); const rr = R * rib * dome; return [x + Math.sin(a) * rr, y0 + v * h, z + Math.cos(a) * rr, 0.72 + 0.4 * (rib - 0.85) / 0.3]; }, c, 0.12, 2.4, 1.6);
    for (let i = 0; i < 6; i++) {
      const x = -L / 2 + 0.2 + i * 0.47, h = r.range(1.9, 2.6), c = r.pick(G), z = r.range(-0.1, 0.1), R = r.range(0.27, 0.33); col(x, z, R, h, c);
      for (let q = 0; q < 9; q++) { const a = r() * 6.28, y = r.range(0.3, h * 0.72); b.add(k.spine, mat(x + Math.sin(a) * R * 1.05, y, z + Math.cos(a) * R * 1.05, Math.PI / 2, a, 0), hex('#FFF0CF'), 0.05); }
      if (r() < 0.55) { const s = r() < 0.5 ? 1 : -1, y = r.range(0.8, 1.4); col(x + r.range(-0.1, 0.1), z + s * 0.34, 0.11, r.range(0.45, 0.8), c, y); }
      if (r() < 0.6) { b.add(k.petal, mat(x, h + 0.03, z, 0, r() * 3, 0, 1.2, 0.75, 1.2), hex(r.pick(['#FF7FA8', '#FFC21A', '#FF9EC4'])), 0.2); b.add(k.petal, mat(x, h + 0.12, z, 0, 0, 0, 0.5), hex('#FFF3DC'), 0.2); }
    }
  },
  water(bs, r) {
    const k = kit(), b = bs('water'), c = bs('clay'); c.aoY = false; const st = mixc(hex('#3E7F86'), hex('#8A5A78'), r() * 0.6);
    c.add(k.trough, mat(0, 0.12, 0), st, 0.2); c.add(k.lip, mat(0, 2.42, 0), st, 0.2); for (const s of [1, -1]) c.add(k.rock[0], mat(r.range(-1, 1), 2.6, 0, 0, r() * 6, 0, 0.5, 0.35, 0.5), st, 0.2);
    for (const s of [1, -1]) b.grid(10, 6, (u, v) => { const x = (u - 0.5) * (L + 0.16), y = 0.26 + v * 2.1; return [x, y, s * (T / 2 - 0.02 + 0.03 * Math.sin(x * 5) + (1 - v) * (1 - v) * 0.09)]; }, hex('#ffffff'), 0.5, L, 2.1, s < 0);
  },
};

export function wallSegment(type, bs, r) { (make[type] || make.clay)(bs, r); }

export const POST = { clay: ['#B63E2C', '#E58A5E'], metal: ['#6E5A8C', '#FFB02E'], lava: ['#43203A', '#FF7A2A'], ice: ['#8FA8DC', '#D9F4FF'], water: ['#3C7C86', '#A8E8DE'], cactus: ['#A8502E', '#8BE04E'], shift: ['#6B3C8C', '#F7A8B8'], door: ['#B63E2C', '#FFC21A'] };
export function post(type, b, r, x, z) {
  const k = kit(), [c, t] = POST[type] || POST.clay; b.aoY = true; const ry = r.int(4) * Math.PI / 2;
  b.add(r.pick(k.post), mat(x, 1.33, z, 0, ry, 0), mulc(hex(c), r.range(0.92, 1.08)), 0.09); b.add(k.plinth, mat(x, 0.13, z, 0, ry, 0), mulc(hex(c), 0.8), 0.06);
  b.add(k.plinth, mat(x, 2.72, z, 0, ry, 0, 0.94, 0.62, 0.94), hex(t), 0.14); b.add(k.ball, mat(x, 3.02, z, 0, r() * 6, 0), mulc(hex(t), 0.92), 0.2);
}
export function shiftWall(b) { const k = kit(); b.aoY = true; b.add(k.shift, mat(0, 1.33, 0), '#7A45A0', 0.16); for (const s of [1, -1]) { for (const e of [-0.42, 0.42]) { b.add(k.petal, mat(e, 1.72, s * 0.38, 0, 0, 0, 1.5, 1.15, 0.8), '#5C2F80', 0.1); b.grid(8, 1, (u, v) => [e - 0.17 + u * 0.34, 1.70 - Math.sin(u * Math.PI) * (0.05 + v * 0.022), s * 0.475], hex('#2A1038'), 0.1, 1, 1, s > 0); } b.add(k.petal, mat(0, 1.36, s * 0.42, 0, 0, 0, 1.1, 1.7, 1.2), '#8C55B4', 0.2); b.add(k.rock[1], mat(0, 0.95, s * 0.36, 0, 0, 0, 0.9, 0.2, 0.3), '#4A2268', 0.1); } }

// A doorway cut into one side (local +z faces the player); the back stays solid.
export function doorWall(bs, r, base, accent) {
  const k = kit(), c = bs('clay'); c.aoY = true; const col = hex(POST[base]?.[0] || '#B63E2C'), ac = hex(accent);
  const bx = (w, h, d, x, y, z, cc, a = 0.1) => c.add(lump(rbox(w, h, d, 0.07, 3), 0.03, 2.4, x * 3 + y), mat(x, y, z), cc, a);
  bx(L + 0.1, 2.8, 0.3, 0, 1.38, -0.3, mulc(col, 0.8)); const j = (L - 1.6) / 2;
  for (const s of [-1, 1]) { bx(j + 0.12, 2.8, 0.62, s * (0.8 + j / 2 + 0.04), 1.38, 0.08, col); bx(0.2, 2.35, 0.26, s * 0.9, 1.16, 0.44, ac, 0.2); }
  bx(L + 0.1, 0.62, 0.62, 0, 2.56, 0.08, col); bx(2.15, 0.26, 0.3, 0, 2.38, 0.46, ac, 0.2);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.12 + 0.19 * i); c.add(k.petal, mat(Math.cos(a) * 1.02, 2.42 + Math.sin(a) * 0.34, 0.46, 0, 0, 0, 1.15, 1.15, 1), i & 1 ? '#FFF3DC' : accent, 0.65); }
}
