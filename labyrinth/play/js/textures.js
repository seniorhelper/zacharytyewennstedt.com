// Every texture in the game is computed here at load time.
import * as THREE from 'three';
import { rng, hex, clamp, smooth, TAU } from './util.js';

function tileNoise(size, cells, seed) {
  const r = rng(seed), g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const out = new Float32Array(size * size), k = cells / size;
  for (let y = 0; y < size; y++) {
    const fy = y * k, yi = Math.floor(fy); let v = fy - yi; v = v * v * (3 - 2 * v);
    const y0 = (yi % cells) * cells, y1 = ((yi + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = x * k, xi = Math.floor(fx); let u = fx - xi; u = u * u * (3 - 2 * u);
      const x0 = xi % cells, x1 = (xi + 1) % cells;
      const a = g[y0 + x0] + (g[y0 + x1] - g[y0 + x0]) * u, b = g[y1 + x0] + (g[y1 + x1] - g[y1 + x0]) * u;
      out[y * size + x] = a + (b - a) * v;
    }
  }
  return out;
}
function fbm(size, cells, oct, seed) {
  const out = new Float32Array(size * size); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const n = tileNoise(size, cells << o, seed + o * 17);
    for (let i = 0; i < out.length; i++) out[i] += n[i] * amp;
    sum += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
function data(arr, w, h, opts = {}) {
  const t = new THREE.DataTexture(arr, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = opts.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (opts.wrapS) t.wrapS = opts.wrapS;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = opts.noMips ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = !opts.noMips; t.anisotropy = opts.aniso || 1; t.needsUpdate = true;
  return t;
}

// Clay surface: thumb dents, real whorled fingerprints, wire-tool drags. RG normal, B cavity, A print mask.
export function clayTexture() {
  const S = 512, h = new Float32Array(S * S), mask = new Float32Array(S * S), r = rng(77);
  const a = fbm(S, 5, 3, 1), b = fbm(S, 48, 2, 9), warp = fbm(S, 6, 2, 31);
  for (let i = 0; i < h.length; i++) h[i] = a[i] * 5.5 + b[i] * 0.9;
  for (let k = 0; k < 17; k++) {
    const cx = r() * S, cy = r() * S, R = r.range(30, 58), ang = r() * TAU, sq = r.range(0.62, 0.8), ph = r() * 6;
    const ca = Math.cos(ang), sa = Math.sin(ang), ex = r.range(-6, 6);
    for (let y = -Math.ceil(R); y <= R; y++) for (let x = -Math.ceil(R); x <= R; x++) {
      const u = (x * ca + y * sa) / sq, v = -x * sa + y * ca, d = Math.hypot(u, v);
      if (d > R) continue;
      const i = ((Math.floor(cy + y) + S) % S) * S + ((Math.floor(cx + x) + S) % S);
      const e = 1 - smooth(R * 0.55, R, d), w = (warp[i] - 0.5) * 34;
      const ridge = Math.sin(Math.hypot(u + ex, v * (1 + 0.15 * Math.sin(ang * 3))) * 1.02 + w + ph);
      h[i] += e * (ridge * 0.42 - 1.5 * (1 - (d / R) * (d / R)));
      mask[i] = Math.max(mask[i], e);
    }
  }
  for (let k = 0; k < 13; k++) {
    let x = r() * S, y = r() * S, ang = r() * TAU; const L = r.range(40, 150), dp = r.range(0.7, 1.8), wd = r.range(1.5, 4);
    for (let s = 0; s < L; s += 0.7) {
      ang += (r() - 0.5) * 0.05; x += Math.cos(ang) * 0.7; y += Math.sin(ang) * 0.7;
      const f = Math.sin((s / L) * Math.PI) * dp * 0.5;
      for (let j = -5; j <= 5; j++) {
        const px = Math.floor(x - Math.sin(ang) * j + S * 4) % S, py = Math.floor(y + Math.cos(ang) * j + S * 4) % S;
        h[py * S + px] -= f * Math.exp((-j * j) / (wd * wd)) * 0.5;
      }
    }
  }
  const out = new Uint8Array(S * S * 4); let lo = 1e9, hi = -1e9;
  for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)], dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x];
    out[i * 4] = clamp(128 - dx * 74, 0, 255); out[i * 4 + 1] = clamp(128 - dy * 74, 0, 255);
    out[i * 4 + 2] = ((h[i] - lo) / (hi - lo)) * 255; out[i * 4 + 3] = mask[i] * 255;
  }
  return data(out, S, S, { aniso: 4 });
}

// Four different tileable noises packed in one texture, used by lava, water, ice and metal.
export function noiseTexture() {
  const S = 256, n = [fbm(S, 4, 4, 101), fbm(S, 9, 3, 202), fbm(S, 24, 2, 303), tileNoise(S, 128, 404)], out = new Uint8Array(S * S * 4);
  const r = rng(5), pts = []; for (let i = 0; i < 40; i++) pts.push([r() * S, r() * S]);
  for (let i = 0; i < S * S; i++) {
    const x = i % S, y = (i / S) | 0; let d1 = 1e9, d2 = 1e9;
    for (const p of pts) {
      let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy;
      const d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    out[i * 4] = clamp((n[0][i] - 0.2) * 1.7, 0, 1) * 255; out[i * 4 + 1] = n[1][i] * 255;
    out[i * 4 + 2] = clamp((d2 - d1) / 26, 0, 1) * 255; out[i * 4 + 3] = (n[2][i] * 0.5 + n[3][i] * 0.5) * 255;
  }
  return data(out, S, S, { aniso: 4 });
}

const enc = v => Math.sqrt(clamp(v, 0, 1)) * 255;
// Small panorama for metal and ice reflections, painted to match a level's sky. Stored gamma 2.
export function envTexture(theme) {
  const W = 256, H = 128, out = new Uint8Array(W * H * 4), n = fbm(W, 8, 3, 55);
  const top = hex(theme.top), mid = hex(theme.mid), hor = hex(theme.hor), g = hex(theme.ground), pl = hex('#2A1038'), sun = hex(theme.sun);
  const sa = Math.atan2(theme.sunDir[2], theme.sunDir[0]), se = Math.asin(theme.sunDir[1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const el = (y / (H - 1) - 0.5) * Math.PI, az = (x / W) * TAU - Math.PI, i = (y * W + x) * 4, c = [0, 0, 0];
    const wall = 0.1 + 0.16 * Math.abs(Math.sin(az * 2)) + 0.05 * Math.sin(az * 9);
    for (let k = 0; k < 3; k++) {
      if (el > wall) { const t = clamp((el - wall) / 1.2, 0, 1); c[k] = t < 0.4 ? hor[k] + (mid[k] - hor[k]) * (t / 0.4) : mid[k] + (top[k] - mid[k]) * ((t - 0.4) / 0.6); }
      else { const t = clamp((wall - el) / 0.9, 0, 1); c[k] = (g[k] * (1 - t) + pl[k] * t) * (0.55 + 0.7 * n[(y * W + x) % (W * W)]); }
    }
    let da = Math.abs(az - sa); if (da > Math.PI) da = TAU - da;
    const s = Math.exp(-(da * da * Math.cos(se) + (el - se) * (el - se)) * 9);
    for (let k = 0; k < 3; k++) out[i + k] = enc(c[k] + sun[k] * s * 0.8);
    out[i + 3] = 255;
  }
  return data(out, W, H, { wrapS: THREE.RepeatWrapping, clamp: true });
}

// Photographed stone and sand, packed as normal.xy + tone. Loaded after the first frame so nothing waits on them.
export function detailTexture(url, done) {
  new THREE.TextureLoader().load(url, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.userData.keep = true; t.needsUpdate = true; done(t); }, undefined, () => { /* the flat stand-in stays */ });
}
export function solidTexture(r, g, b, a) { return data(new Uint8Array([r, g, b, a]), 1, 1, { noMips: true }); }

// ---------- lettering: the site's own fonts, sized by the height of a capital letter ----------
const FACE = { d: '400 100px "Bagel Fat One", system-ui, sans-serif', b: '750 100px Onest, system-ui, sans-serif' }, CAP = {};
let probe = null;
export async function loadFonts() { if (!document.fonts) return; const wait = new Promise(r => setTimeout(r, 6000)); try { await Promise.race([Promise.all([document.fonts.load(FACE.d), document.fonts.load(FACE.b)]), wait]); } catch (e) { /* system font covers it */ } CAP.d = CAP.b = 0; }
function face(k) { if (!probe) probe = document.createElement('canvas').getContext('2d'); probe.font = FACE[k]; if (!CAP[k]) CAP[k] = probe.measureText('H').actualBoundingBoxAscent || 70; return CAP[k]; }
export function letterWidth(text, size, body) { const cap = face(body ? 'b' : 'd'); return (probe.measureText(text).width * size) / cap; }
// y is the top of the capitals. opt: align, body (reading font), outline {color, width}
export function letters(g, text, x, y, size, color, opt = {}) {
  const k = opt.body ? 'b' : 'd', cap = face(k); g.font = FACE[k].replace('100px', ((100 * size) / cap).toFixed(2) + 'px'); g.textAlign = opt.align === 'center' ? 'center' : 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  if (opt.outline) { g.strokeStyle = opt.outline[0]; g.lineWidth = opt.outline[1]; g.strokeText(text, x, y + size); } g.fillStyle = color; g.fillText(text, x, y + size);
}
// chunky title: ink shadow, ink outline, clay face
export function titleLetters(g, text, cx, y, size, col) { const o = { align: 'center', outline: ['#2A1038', size * 0.26] }; letters(g, text, cx, y + size * 0.09, size, '#2A1038', o); letters(g, text, cx, y, size, col, o); }
export function wrapLetters(text, size, max, body) {
  const out = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && letterWidth(t, size, body) > max) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function canvasTexture(c, aniso = 4) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}

// ---------- painted illusion patterns (all original) ----------
// Checker whose corner pips grow toward a center, so a flat floor reads as a hill (or a bowl).
export function bulgeTexture(c1, c2, pip) {
  const S = 1024, c = canvas(S, S), g = c.getContext('2d'), N = 16, q = S / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dark = (x + y) & 1; g.fillStyle = dark ? c1 : c2; g.fillRect(x * q, y * q, q + 1, q + 1);
    const cx = x + 0.5 - N / 2, cy = y + 0.5 - N / 2, d = Math.hypot(cx, cy); if (d > N / 2 - 0.6 || d < 0.6) continue;
    g.fillStyle = dark ? pip : c1; const e = q * 0.17, o = q * 0.29, sx = Math.sign(cx), sy = Math.sign(cy);
    const inward = d < N * 0.36 ? 1 : -1;
    for (const [a, b] of [[-sx * inward, sy * inward], [sx * inward, -sy * inward]]) {
      const px = x * q + q / 2 + a * o, py = y * q + q / 2 + b * o; g.beginPath(); g.arc(px, py, e, 0, TAU); g.fill();
    }
  }
  return canvasTexture(c, 8);
}
// Rings of clay beans with a four-step light order. The rings hold still. Your eyes will disagree.
export function driftTexture() {
  const S = 1024, c = canvas(S, S), g = c.getContext('2d'); g.fillStyle = '#8b6fb0'; g.fillRect(0, 0, S, S);
  const cols = ['#1a0a2a', '#e8452c', '#fff3dc', '#8BE04E'];
  const disc = (cx, cy, R, sgn) => {
    g.save(); g.translate(cx, cy); g.fillStyle = '#c9b6dc'; g.beginPath(); g.arc(0, 0, R * 1.03, 0, TAU); g.fill();
    let ro = R; for (let ring = 0; ring < 7; ring++) {
      const ri = ro * 0.76, n = 24, rm = (ro + ri) / 2, len = (TAU * rm) / n / 4;
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
        const a = ((i + (k * sgn) / 4 + (ring % 2) * 0.5) / n) * TAU; g.save(); g.rotate(a); g.translate(rm, 0);
        g.fillStyle = cols[k]; g.beginPath(); const wide = k === 1 || k === 3 ? 0.66 : 0.4; g.ellipse(0, 0, (ro - ri) * 0.47, len * wide, 0, 0, TAU); g.fill(); g.restore();
      }
      ro = ri;
    }
    g.fillStyle = '#1a0a2a'; g.beginPath(); g.arc(0, 0, ro * 0.7, 0, TAU); g.fill(); g.restore();
  };
  disc(256, 256, 244, 1); disc(768, 256, 244, -1); disc(256, 768, 244, -1); disc(768, 768, 244, 1);
  return canvasTexture(c, 8);
}
