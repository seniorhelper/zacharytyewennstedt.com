// Clay props and characters: signs, posters, the well, trees, boulders, little Martians, stand-in heroes.
import * as THREE from 'three';
import { hex, rng, mixc, mulc, TAU } from './util.js';
import { Builder, rbox, ball, cyl, cone, pill, torus, tube, lump, mat } from './geo.js';
import { canvas, canvasTexture, letters, letterWidth, wrapLetters } from './textures.js';

const INK = '#2A1038', CREAM = '#FFF1D6';

// ---------- signs and posters share one painted atlas ----------
export class Atlas {
  constructor(cols = 4, rows = 8, cw = 256, ch = 128) { this.c = canvas(cols * cw, rows * ch); this.g = this.c.getContext('2d'); Object.assign(this, { cols, rows, cw, ch, n: 0, memo: new Map() }); }
  cell(key, paint, spanY = 1) {
    if (this.memo.has(key)) return this.memo.get(key); const U = this.used || (this.used = new Set()), free = q => { const r = (q / this.cols) | 0; if (r + spanY > this.rows) return false; for (let k = 0; k < spanY; k++) if (U.has(q + k * this.cols)) return false; return true; };
    let n = 0; while (n < this.cols * this.rows && !free(n)) n++; if (n >= this.cols * this.rows) { console.warn('atlas full', key); n = 0; } for (let k = 0; k < spanY; k++) U.add(n + k * this.cols);
    const x = (n % this.cols) * this.cw, y = ((n / this.cols) | 0) * this.ch, g = this.g; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, this.cw, this.ch * spanY); g.clip(); paint(g, this.cw, this.ch * spanY); g.restore();
    const W = this.c.width, H = this.c.height, uv = [(x + 1.5) / W, 1 - (y + this.ch * spanY - 1.5) / H, (x + this.cw - 1.5) / W, 1 - (y + 1.5) / H]; this.memo.set(key, uv); return uv;
  }
  texture() { return canvasTexture(this.c, 8); }
}
function board(g, w, h, bg, edge) { g.fillStyle = edge; g.fillRect(0, 0, w, h); g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 14); g.fill(); g.globalAlpha = 0.12; g.fillStyle = INK; const r = rng(w + h); for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 5 + r() * 26, 2 + r() * 4, r() * 3, 0, TAU); g.fill(); } g.globalAlpha = 1; }
export function arrowSign(atlas, rel, text, lie) {
  return atlas.cell(`s${rel}${text}${lie}`, (g, w, h) => {
    board(g, w, h, '#FFCF6B', '#8A3A28'); g.save(); g.translate(rel === 3 ? 58 : rel === 1 ? w - 58 : w / 2, rel === 0 || rel === 2 ? 38 : h / 2); g.rotate([0, Math.PI / 2, Math.PI, -Math.PI / 2][rel]); g.strokeStyle = '#C8362A'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; const s = rel === 0 || rel === 2 ? 0.7 : 1;
    g.scale(s, s); g.beginPath(); g.moveTo(1, 32); g.lineTo(-1, -26); g.moveTo(-24, -5); g.lineTo(0, -31); g.lineTo(25, -4); g.stroke(); g.restore();
    const tall = rel === 0 || rel === 2, mw = tall ? 216 : 126, mh = tall ? (lie ? 24 : 44) : lie ? 66 : 88; let fs = lie ? 23 : 28, lines; do { fs -= 1; lines = wrapLetters(text, fs, mw); } while (fs > 11 && (lines.length * fs * 1.42 > mh || lines.some(l => letterWidth(l, fs) > mw)));
    const lh = fs * 1.42, cx = rel === 3 ? 173 : rel === 1 ? w - 173 : w / 2; let y = tall ? (lie ? 80 : 92) - (lines.length * lh) / 2 + fs * 0.17 : (lie ? 50 : h / 2) - (lines.length * lh) / 2 + fs * 0.17; for (const l of lines) { letters(g, l, cx, y, fs, INK, { align: 'center' }); y += lh; }
    if (lie) { g.strokeStyle = INK; g.lineWidth = 11; g.lineCap = 'round'; const my = h - 21, mx = w / 2; g.beginPath(); g.moveTo(mx, my - 6); g.quadraticCurveTo(mx - 26, my + 10, mx - 48, my - 8); g.moveTo(mx, my - 6); g.quadraticCurveTo(mx + 26, my + 10, mx + 48, my - 8); g.stroke(); }
  });
}
export function textSign(atlas, text, bg = CREAM, ink = INK, size = 26) {
  return atlas.cell('t' + text + bg, (g, w, h) => { board(g, w, h, bg, '#8A3A28'); let s = size, l = wrapLetters(text, s, w - 40); while (l.length * s * 1.4 > h - 16 || l.some(x => letterWidth(x, s) > w - 30)) { s -= 2; l = wrapLetters(text, s, w - 40); } let y = h / 2 - (l.length * s * 1.4) / 2 + s * 0.2; for (const x of l) { letters(g, x, w / 2, y, s, ink, { align: 'center' }); y += s * 1.4; } });
}
function zachFace(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#D23B2B'; g.beginPath(); g.ellipse(0, 74, 56, 34, 0, 0, TAU); g.fill(); g.fillStyle = '#F2B48C'; g.fillRect(-13, 28, 26, 26); g.beginPath(); g.ellipse(0, 0, 36, 43, 0, 0, TAU); g.fill();
  g.fillStyle = '#F6D26A'; g.beginPath(); g.ellipse(0, -31, 40, 21, 0, Math.PI, TAU); g.fill(); for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(-33 + i * 11, -30 + (i % 2) * 5, 9, 13, (i - 3) * 0.2, 0, TAU); g.fill(); }
  g.fillStyle = '#120A18'; g.beginPath(); g.roundRect(-33, -14, 29, 19, 7); g.roundRect(4, -14, 29, 19, 7); g.fill(); g.fillRect(-6, -11, 12, 5); g.fillStyle = '#ffffff55'; g.fillRect(-27, -10, 8, 4); g.fillRect(10, -10, 8, 4); g.strokeStyle = '#8A3A28'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(3, 14, 13, 0.2, 2.5); g.stroke(); g.restore();
}
export function poster(atlas, top, bottom) {
  return atlas.cell('p' + top + bottom, (g, w, h) => { board(g, w, h, '#FFE9B8', '#C98A4B'); letters(g, top, w / 2, 22, Math.min(30, (w - 44) / letterWidth(top, 1)), '#C8362A', { align: 'center', weight: 1.4 }); zachFace(g, w / 2, h * 0.47, 0.92); const l = wrapLetters(bottom, 16, w - 40); let y = h - 18 - l.length * 23; g.fillStyle = '#FFE9B8'; g.fillRect(12, y - 7, w - 24, l.length * 23 + 8); for (const x of l) { letters(g, x, w / 2, y, 16, INK, { align: 'center' }); y += 23; } }, 2);
}
// textured quad facing +z of m
export function decal(b, m, w, h, uv) { b.at(m); const q = [[-w / 2, -h / 2, uv[0], uv[1]], [w / 2, -h / 2, uv[2], uv[1]], [w / 2, h / 2, uv[2], uv[3]], [-w / 2, h / 2, uv[0], uv[3]]].map(([x, y, u, v]) => b.vert(x, y, 0, 0, 0, 1, u, v, [1, 1, 1], 0.06)); b.quad(...q); b.at(null); }
export function signPost(b, d, m, w, h, uv, tall = 1.25) {
  const M = (x, y, z, ...r) => m.clone().multiply(mat(x, y, z, ...r)); b.add(lump(cyl(0.055, 0.075, tall, 7, 3), 0.02, 4, 2), M(0, tall / 2, -0.07), '#7A3A2C', 0.05); b.add(lump(rbox(w + 0.08, h + 0.08, 0.1, 0.05, 3), 0.018, 4, w * 7), M(0, tall, 0), '#A8502E', 0.06); decal(d, M(0, tall, 0.066), w, h, uv);
}

// ---------- nature ----------
export function deadTree(b, seed = 1, h = 3.4) {
  const r = rng(seed), bark = hex('#5B3344'), tip = hex('#8A5262');
  const limb = (x, y, z, dx, dy, dz, len, rad, depth) => {
    const pts = [], n = 4; let px = x, py = y, pz = z; for (let i = 0; i <= n; i++) { pts.push([px, py, pz]); dx += r.range(-0.25, 0.25); dz += r.range(-0.25, 0.25); dy += r.range(-0.05, 0.12); const l = Math.hypot(dx, dy, dz) || 1; px += (dx / l) * len / n; py += (dy / l) * len / n; pz += (dz / l) * len / n; }
    const g = tube(pts, 1, depth ? 5 : 9, depth ? 5 : 8), P = g.attributes.position, seg = depth ? 5 : 9, rs = (depth ? 5 : 8) + 1, c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    for (let i = 0; i <= seg; i++) { const o = c.getPointAt(i / seg), k = rad * (1 - 0.72 * (i / seg)) * (i === 0 && !depth ? 1.5 : 1); for (let j = 0; j < rs; j++) { const q = i * rs + j; P.setXYZ(q, o.x + (P.getX(q) - o.x) * k, o.y + (P.getY(q) - o.y) * k, o.z + (P.getZ(q) - o.z) * k); } }
    b.add(lump(g, rad * 0.22, 5, seed), null, mixc(bark, tip, depth * 0.4), 0.05); b.add(ball(rad * 0.34, 5, 4), mat(px, py, pz), tip, 0.05);
    if (depth < 2) for (let k = 0; k < (depth ? 2 : 5); k++) { const p = c.getPointAt(depth ? r.range(0.5, 0.95) : r.range(0.42, 0.96)), a = r() * TAU; limb(p.x, p.y, p.z, Math.cos(a), r.range(0.35, 0.9), Math.sin(a), len * r.range(0.34, 0.5), rad * 0.46, depth + 1); }
  };
  limb(0, 0, 0, 0.05, 1, 0.02, h, 0.24, 0); for (let i = 0; i < 4; i++) b.add(lump(ball(0.16, 6, 5), 0.05, 4, i), mat(Math.cos(i * 1.6) * 0.27, 0.04, Math.sin(i * 1.6) * 0.27, 0, i, 0, 1.5, 0.7, 1), bark, 0.05);
}
export function boulder(b, s = 1, seed = 3, c = '#A84A3A') { b.add(lump(new THREE.IcosahedronGeometry(s, 3), 0.24 * s, 1.5 / s, seed), null, c, 0.06, (x, y) => 0.8 + 0.25 * (y / s)); for (let i = 0; i < 5; i++) { const a = i * 1.9, y = Math.sin(i * 2.4) * 0.6; b.add(lump(ball(0.17 * s, 7, 5), 0.03, 4, i), mat(Math.cos(a) * 0.84 * s * Math.sqrt(1 - y * y), y * 0.92 * s, Math.sin(a) * 0.84 * s * Math.sqrt(1 - y * y)), '#7E3140', 0.05); } }
export function well(b, fake) {
  const r = rng(fake ? 9 : 4); b.aoY = false;
  for (let ring = 0; ring < 2; ring++) { const n = 13; for (let i = 0; i < n; i++) { const a = ((i + ring * 0.5) / n) * TAU, R = 1.1 - ring * 0.04; b.add(lump(rbox(0.52, 0.27, 0.36, 0.1, 3), 0.05, 3, i + ring * 20), mat(Math.sin(a) * R, 0.40 + ring * 0.24, Math.cos(a) * R, r.range(-0.06, 0.06), a, r.range(-0.05, 0.05)), mulc(hex(r.pick(['#B79AC4', '#A486B8', '#C9A9C0', '#9A82B4'])), r.range(0.85, 1.1)), 0.1, (x, y) => 0.8 + y); } }
  // mound with a ramp all around, then the shaft
  b.grid(26, 4, (u, v) => { const a = u * TAU, R = 1.05 + v * 0.62; return [Math.sin(a) * R, 0.34 * (1 - v) ** 1.4 - 0.01, Math.cos(a) * R, 0.75 + 0.25 * v]; }, hex('#C8553A'), 0.06, 7, 0.5, true);
  b.grid(22, 7, (u, v) => { const a = u * TAU, R = 0.93 - 0.05 * Math.sin(a * 9 + v * 20) * (v > 0 ? 1 : 0); return [Math.sin(a) * R, 0.62 - v * 6.4, Math.cos(a) * R, 1 - v * 0.35]; }, hex('#8E6AA8'), 0.1, 6, 6, false);
  for (const s of [-1, 1]) b.add(lump(tube([[s * 1.18, 0.1, 0], [s * 1.26, 1.2, 0.02], [s * 1.02, 2.2, 0], [s * 0.42, 2.72, 0], [0, 2.84, 0]], 0.13, 12, 7), 0.04, 3, s), null, '#8E6AA8', 0.1);
  b.add(lump(ball(0.23, 10, 8), 0.03, 4, 1), mat(0, 2.56, 0), fake ? '#FFB02E' : '#8BE04E', 0.92);
}
export function tokenZ(b) { const g = [[0, 0.27, 0.62, 0], [0, -0.27, 0.62, 0], [0, 0, 0.72, 0.82]]; for (const [x, y, l, a] of g) b.add(lump(rbox(l, 0.17, 0.2, 0.07, 3), 0.015, 5, y), mat(x, y, 0, 0, 0, a), '#8BE04E', 0.62); }
export function flag(b) { b.add(lump(cyl(0.04, 0.055, 2, 7, 4), 0.015, 4), mat(0, 1, 0), '#7A3A2C', 0.05); b.add(ball(0.09, 8, 6), mat(0, 2.03, 0), '#FFC21A', 0.3); b.grid(9, 4, (u, v) => { const w = 0.72 * (1 - 0.12 * Math.abs(v - 0.5)); return [0.04 + u * w * (u > 0.95 && Math.abs(v - 0.5) < 0.2 ? 0.8 : 1), 1.94 - v * 0.46, Math.sin(u * 5) * 0.06 * u]; }, hex('#8BE04E'), 0.12, 1, 1, true); b.add(rbox(0.2, 0.05, 0.05, 0.02, 2), mat(0.36, 1.78, 0.05), INK, 0.1); b.add(rbox(0.2, 0.05, 0.05, 0.02, 2), mat(0.36, 1.62, 0.05), INK, 0.1); b.add(rbox(0.24, 0.05, 0.05, 0.02, 2), mat(0.36, 1.7, 0.05, 0, 0, 0.7), INK, 0.1); b.add(lump(ball(0.24, 9, 6), 0.05, 3), mat(0, 0, 0, 0, 0, 0, 1, 0.5, 1), '#A84A3A', 0.05); }
export function warnCone(b, m) { const M = (y, s) => m.clone().multiply(mat(0, y, 0, 0, 0, 0, s, 1, s)); b.add(lump(cyl(0.05, 0.19, 0.5, 9, 4), 0.012, 5), M(0.27, 1), '#FF7A2A', 0.15); b.add(cyl(0.115, 0.15, 0.1, 9), M(0.27, 1.06), CREAM, 0.15); b.add(rbox(0.46, 0.06, 0.46, 0.03, 2), M(0.03, 1), '#FF7A2A', 0.15); }
export function fish(b) { b.add(lump(ball(0.13, 9, 7), 0.02, 5), mat(0, 0, 0, 0, 0, 0, 1.6, 0.95, 0.6), '#FF8A3D', 0.2); b.add(cone(0.12, 0.2, 5), mat(-0.27, 0, 0, 0, 0, -Math.PI / 2, 1, 1, 0.4), '#FFC21A', 0.2); b.add(ball(0.045, 7, 5), mat(0.12, 0.04, 0.065), '#ffffff', 0.4); b.add(ball(0.045, 7, 5), mat(0.12, 0.04, -0.065), '#ffffff', 0.4); b.add(ball(0.024, 5, 4), mat(0.145, 0.04, 0.095), INK, 0.4); b.add(ball(0.024, 5, 4), mat(0.145, 0.04, -0.095), INK, 0.4); }
export function saucer(b, m) {
  const M = (...a) => m.clone().multiply(mat(...a)); const pr = [[0, -0.55], [1.2, -0.5], [2.4, -0.2], [2.75, 0], [2.4, 0.22], [1.3, 0.55], [0, 0.6]].map(p => new THREE.Vector2(...p));
  b.add(lump(new THREE.LatheGeometry(pr, 28), 0.05, 1.4, 3), M(0, 0, 0), '#B9A7D9', 0.35); b.add(lump(new THREE.SphereGeometry(1.12, 18, 9, 0, TAU, 0, 1.5), 0.02, 2), M(0, 0.45, 0), '#8BE0C0', 0.5); b.add(torus(2.7, 0.13, 6, 30), M(0, 0, 0, Math.PI / 2), '#7A5AA8', 0.3); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.add(ball(0.16, 8, 6), M(Math.cos(a) * 2.05, 0.38, Math.sin(a) * 2.05), i % 2 ? '#8BE04E' : '#FFC21A', 0.85); }
}

// ---------- people ----------
// strolling background Martian, about 1.15 m tall
export function folk(b, skin = '#7CC25A', coat = '#E8653F', hat = '#2A1038') {
  b.add(lump(pill(0.2, 0.3, 4, 10), 0.025, 4), mat(0, 0.5, 0), coat, 0.1); b.add(lump(ball(0.22, 12, 9), 0.02, 4), mat(0, 0.92, 0, 0, 0, 0, 1, 1.1, 1), skin, 0.18); for (const s of [-1, 1]) { b.add(pill(0.06, 0.2, 3, 7), mat(s * 0.09, 0.14, s * 0.07), hat, 0.1); b.add(pill(0.05, 0.26, 3, 7), mat(s * 0.25, 0.52, 0, 0, 0, s * 0.35), coat, 0.1); b.add(ball(0.055, 7, 5), mat(s * 0.08, 0.97, 0.19), '#ffffff', 0.4); b.add(ball(0.027, 6, 4), mat(s * 0.08, 0.97, 0.238), INK, 0.4); }
  b.add(lump(cyl(0.17, 0.19, 0.2, 11), 0.015, 5), mat(0, 1.22, 0), hat, 0.15); b.add(cyl(0.29, 0.29, 0.035, 14), mat(0, 1.13, 0), hat, 0.15); b.add(lump(rbox(0.24, 0.17, 0.09, 0.03, 3), 0.01, 5), mat(0.33, 0.3, 0.02), '#FFC21A', 0.15);
}
// stand-in Zach: blond, black shades, red tee. Origin at feet, facing +z. seated=true sits in the recliner.
export function zachParts(seated) {
  const body = new Builder(), head = new Builder(), arm = s => { const b = new Builder(); b.add(lump(pill(0.075, 0.2, 4, 9), 0.01, 5), mat(s * 0.02, -0.13, 0, 0, 0, s * 0.1), '#D8382A', 0.12); b.add(lump(pill(0.055, 0.24, 4, 9), 0.01, 5), mat(s * 0.05, -0.38, 0.06, -0.5), '#F0B088', 0.15); b.add(lump(ball(0.075, 9, 7), 0.012, 5), mat(s * 0.05, -0.54, 0.15), '#F0B088', 0.15); for (let i = 0; i < 3; i++) b.add(pill(0.02, 0.05, 2, 5), mat(s * 0.05 + (i - 1) * 0.035, -0.6, 0.19), '#F0B088', 0.15); return b; };
  const y = seated ? 0.52 : 0.86; body.add(lump(pill(0.21, 0.3, 5, 14), 0.02, 3), mat(0, y + 0.28, 0, 0, 0, 0, 1.1, 1, 0.78), '#D8382A', 0.12); body.add(cyl(0.07, 0.08, 0.14, 9), mat(0, y + 0.62, 0), '#F0B088', 0.15);
  for (const s of [-1, 1]) if (seated) { body.add(lump(pill(0.095, 0.34, 4, 9), 0.012, 4), mat(s * 0.12, y + 0.04, 0.26, Math.PI / 2), '#3A4E8C', 0.08); body.add(lump(pill(0.08, 0.32, 4, 9), 0.012, 4), mat(s * 0.13, y + 0.0, 0.68, 1.25), '#3A4E8C', 0.08); body.add(lump(rbox(0.13, 0.24, 0.11, 0.05, 3), 0.012, 5), mat(s * 0.14, y - 0.01, 0.94, 0.1), '#FFF3DC', 0.12); } else { body.add(lump(pill(0.095, 0.56, 4, 9), 0.012, 4), mat(s * 0.11, 0.46, 0), '#3A4E8C', 0.08); body.add(lump(rbox(0.14, 0.11, 0.28, 0.05, 3), 0.012, 5), mat(s * 0.12, 0.055, 0.05), '#FFF3DC', 0.12); }
  head.add(lump(ball(0.2, 16, 12), 0.012, 4), mat(0, 0.17, 0, 0, 0, 0, 0.92, 1.12, 0.95), '#F0B088', 0.18); head.add(ball(0.035, 7, 6), mat(0, 0.15, 0.2), '#E89E78', 0.18); for (const s of [-1, 1]) head.add(ball(0.045, 7, 6), mat(s * 0.185, 0.16, 0), '#E89E78', 0.18);
  const hr = rng(8); for (let i = 0; i < 26; i++) { const a = hr() * TAU, e = hr.range(0.25, 1.4), R = 0.185; const z = Math.sin(a) * Math.cos(e) * R; if (z > 0.09 && e < 0.8) continue; head.add(lump(ball(0.07, 7, 5), 0.02, 6, i), mat(Math.cos(a) * Math.cos(e) * R, 0.2 + Math.sin(e) * R * 1.08, z - 0.01, 0, a, 0, 1.25, 0.75, 1), hr() < 0.5 ? '#F7D774' : '#EFC554', 0.16); }
  for (const s of [-1, 1]) { head.add(lump(rbox(0.15, 0.095, 0.05, 0.03, 3), 0.004, 6), mat(s * 0.085, 0.2, 0.178, 0, s * 0.22, 0), '#0E0814', 0.5); head.add(rbox(0.02, 0.025, 0.2, 0.01, 2), mat(s * 0.178, 0.21, 0.08), '#0E0814', 0.5); } head.add(rbox(0.05, 0.02, 0.03, 0.01, 2), mat(0, 0.22, 0.2), '#0E0814', 0.5);
  head.add(tube([[-0.065, 0.075, 0.182], [0, 0.045, 0.198], [0.075, 0.085, 0.178]], 0.014, 8, 5), null, '#8A3030', 0.2); return { body, head, armL: arm(-1), armR: arm(1), neckY: y + 0.64, shY: y + 0.5 };
}
// stand-in Clayton: green, swoop of blond hair, 1.1 m
export function claytonParts() {
  const body = new Builder(), head = new Builder(), G = '#7FD04A'; body.add(lump(pill(0.15, 0.2, 5, 12), 0.015, 4), mat(0, 0.42, 0, 0, 0, 0, 1.05, 1, 0.9), G, 0.22); body.add(lump(ball(0.115, 10, 8), 0.01, 4), mat(0, 0.4, 0.07, 0, 0, 0, 1, 1.2, 0.7), '#B6EE84', 0.22); for (const s of [-1, 1]) { body.add(lump(pill(0.055, 0.14, 4, 8), 0.01, 4), mat(s * 0.085, 0.13, 0), G, 0.22); body.add(lump(ball(0.09, 9, 6), 0.01, 4), mat(s * 0.095, 0.035, 0.04, 0, 0, 0, 1, 0.5, 1.4), '#5DAE38', 0.2); }
  head.add(lump(ball(0.25, 18, 14), 0.012, 3), mat(0, 0.2, 0, 0, 0, 0, 1.12, 0.95, 0.92), G, 0.24); for (const s of [-1, 1]) { head.add(ball(0.088, 12, 9), mat(s * 0.105, 0.23, 0.175, 0, 0, 0, 1, 1.18, 0.7), '#FFFDF2', 0.45); head.add(ball(0.045, 9, 7), mat(s * 0.095, 0.225, 0.232, 0, 0, 0, 1, 1.15, 0.6), INK, 0.48); head.add(ball(0.013, 5, 4), mat(s * 0.095 + 0.015, 0.247, 0.258), '#ffffff', 0.9); head.add(tube([[s * 0.13, 0.4, -0.02], [s * 0.19, 0.5, 0], [s * 0.17, 0.59, 0.03]], 0.016, 6, 5), null, '#5DAE38', 0.2); head.add(ball(0.042, 8, 6), mat(s * 0.17, 0.61, 0.03), '#FFC21A', 0.8); }
  for (let i = 0; i < 9; i++) head.add(lump(pill(0.045, 0.14, 3, 7), 0.01, 6, i), mat(-0.12 + i * 0.03, 0.41 + Math.sin(i * 0.5) * 0.035, 0.05 + 0.03 * Math.sin(i), 0.5, 0, -1.0 + i * 0.05), i % 2 ? '#F7D774' : '#EFC554', 0.18); head.add(tube([[-0.09, 0.09, 0.215], [0, 0.055, 0.23], [0.1, 0.1, 0.21]], 0.014, 8, 5), null, '#2F6E22', 0.2);
  const arm = s => { const b = new Builder(); b.add(lump(tube([[0, 0, 0], [s * 0.07, -0.1, 0.02], [s * 0.09, -0.24, 0.05]], 0.036, 7, 7), 0.006, 5), null, G, 0.22); b.add(lump(ball(0.055, 8, 6), 0.01, 5), mat(s * 0.09, -0.27, 0.06), G, 0.22); for (let i = 0; i < 3; i++) b.add(pill(0.017, 0.04, 2, 5), mat(s * 0.09 + (i - 1) * 0.034, -0.32, 0.07, 0, 0, (i - 1) * 0.3), G, 0.22); return b; };
  return { body, head, armL: arm(-1), armR: arm(1), neckY: 0.6, shY: 0.54, shX: 0.15 };
}
export function buildFigure(parts, material, shX = 0.23) {
  const g = new THREE.Object3D(), mk = (b, x, y, name) => { const m = new THREE.Mesh(b.build(), material); m.position.set(x, y, 0); m.name = name; g.add(m); return m; }; const sx = parts.shX || shX;
  g.userData = { body: mk(parts.body, 0, 0, 'body'), head: mk(parts.head, 0, parts.neckY, 'head'), armL: mk(parts.armL, -sx, parts.shY, 'armL'), armR: mk(parts.armR, sx, parts.shY, 'armR') }; return g;
}
export function recliner(b) { const c = '#5A3FA0', c2 = '#7A5CC4', R = (w, h, d, r = 0.12) => lump(rbox(w, h, d, r, 4), 0.025, 2.5, w * 3 + h); b.add(R(0.86, 0.32, 0.8), mat(0, 0.27, 0.05), c, 0.14); b.add(R(0.72, 0.2, 0.72, 0.09), mat(0, 0.45, 0.1), c2, 0.14); b.add(R(0.8, 1.0, 0.28), mat(0, 0.86, -0.46, -0.42), c, 0.14); for (let i = 0; i < 3; i++) b.add(R(0.68, 0.29, 0.16, 0.08), mat(0, 0.62 + i * 0.27, -0.27 - i * 0.12, -0.42), c2, 0.14); for (const s of [-1, 1]) { b.add(R(0.23, 0.46, 0.9, 0.1), mat(s * 0.5, 0.42, 0.02), c, 0.14); b.add(R(0.26, 0.13, 0.86, 0.06), mat(s * 0.5, 0.67, 0.05), c2, 0.14); } b.add(R(0.7, 0.14, 0.46, 0.07), mat(0, 0.42, 0.72, 0.08), c2, 0.14); b.add(cyl(0.02, 0.02, 0.26, 6), mat(0.66, 0.36, 0.2, 0.6), '#FFC21A', 0.3); b.add(ball(0.05, 7, 6), mat(0.66, 0.47, 0.28), '#FFC21A', 0.3); }
