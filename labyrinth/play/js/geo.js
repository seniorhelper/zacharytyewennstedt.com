// Clay modeling kit: primitives get lumps, colors and grime, then merge into one mesh.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/BufferGeometryUtils.js';
import { noise3, hex } from './util.js';

const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();

export class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.nv = 0; this.m = null; this.aoY = false; this.uvk = 0.55; }
  at(m) { this.m = m; if (m) nm.getNormalMatrix(m); this.nm = m ? nm.clone() : null; return this; }
  // a: 0..0.5 is gloss, 0.5..1 is self-glow
  vert(x, y, z, nx, ny, nz, uu, vv, col, a = 0.08, k = 1) {
    v.set(x, y, z); n.set(nx, ny, nz);
    if (this.m) { v.applyMatrix4(this.m); n.applyMatrix3(this.nm); }
    n.normalize();
    if (this.aoY) { const t = Math.min(1, Math.max(0, v.y / 1.1)); k *= 0.42 + 0.58 * t * (2 - t); }
    this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.u.push(uu, vv);
    this.c.push(Math.sqrt(Math.min(1, col[0] * k)) * 255, Math.sqrt(Math.min(1, col[1] * k)) * 255, Math.sqrt(Math.min(1, col[2] * k)) * 255, a * 255);
    return this.nv++;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // grid from a function f(s,t) -> [x,y,z, shade]; normals from neighbors
  grid(ns, nt, f, col, a = 0.08, uvs = 1, uvt = 1, flip = false) {
    const pts = []; for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) pts.push(f(i / ns, j / nt));
    const id = (i, j) => pts[Math.min(nt, Math.max(0, j)) * (ns + 1) + Math.min(ns, Math.max(0, i))], base = this.nv;
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
      const p = id(i, j), l = id(i - 1, j), r = id(i + 1, j), d = id(i, j - 1), u = id(i, j + 1);
      const ax = r[0] - l[0], ay = r[1] - l[1], az = r[2] - l[2], bx = u[0] - d[0], by = u[1] - d[1], bz = u[2] - d[2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
      this.vert(p[0], p[1], p[2], nx, ny, nz, (i / ns) * uvs, (j / nt) * uvt, p[4] || col, a, p[3] ?? 1);
    }
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) {
      const a0 = base + j * (ns + 1) + i, b0 = a0 + 1, c0 = a0 + ns + 2, d0 = a0 + ns + 1;
      if (flip) this.quad(a0, d0, c0, b0); else this.quad(a0, b0, c0, d0);
    }
  }
  // merge a THREE geometry
  add(g, m, col, a = 0.08, shade) {
    const P = g.attributes.position, N = g.attributes.normal, base = this.nv, k = this.uvk, keep = this.m;
    if (m) this.at(keep ? keep.clone().multiply(m) : m);
    const sx = m ? m.getMaxScaleOnAxis() : 1;
    if (typeof col === 'string') col = hex(col);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); let uu, vv;
      if (ay > ax && ay > az) { uu = x; vv = z; } else if (ax > az) { uu = z; vv = y; } else { uu = x; vv = y; }
      this.vert(x, y, z, nx, ny, nz, uu * k * sx + 0.13, vv * k * sx + 0.37, col, a, shade ? shade(x, y, z, nx, ny, nz) : 1);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.i.push(base + i);
    this.m = keep; if (keep) { nm.getNormalMatrix(keep); this.nm = nm.clone(); } else this.nm = null;
    return this;
  }
  get tris() { return this.i.length / 3; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n.map(x => Math.round(x * 127))), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setIndex(this.nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// push vertices around with noise, welded so nothing cracks
export function lump(g, amp = 0.03, freq = 2.5, seed = 0) {
  g = g.clone(); g.deleteAttribute('uv'); g.deleteAttribute('normal'); if (g.attributes.uv1) g.deleteAttribute('uv1');
  g = mergeVertices(g, 1e-4); g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = noise3(x * freq + seed, y * freq + seed * 1.7, z * freq) * amp;
    P.setXYZ(i, x + N.getX(i) * d, y + N.getY(i) * d, z + N.getZ(i) * d);
  }
  g.computeVertexNormals(); return g;
}
export function rbox(w, h, d, r = 0.08, seg = 3) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), P = g.attributes.position, a = w / 2 - r, b = h / 2 - r, c = d / 2 - r;
  // concentrate the segments at the edges
  const sn = (t, half) => { const k = Math.round((t / half + 1) * seg / 2); return k === 0 ? -half : k === seg ? half : seg === 2 ? 0 : (k === 1 ? -(half - r * 0.6) : k === seg - 1 ? half - r * 0.6 : t); };
  for (let i = 0; i < P.count; i++) {
    const x = sn(P.getX(i), w / 2), y = sn(P.getY(i), h / 2), z = sn(P.getZ(i), d / 2);
    const qx = Math.min(a, Math.max(-a, x)), qy = Math.min(b, Math.max(-b, y)), qz = Math.min(c, Math.max(-c, z));
    let dx = x - qx, dy = y - qy, dz = z - qz; const L = Math.hypot(dx, dy, dz) || 1; const s = L > r ? r / L : 1;
    P.setXYZ(i, qx + dx * s, qy + dy * s, qz + dz * s);
  }
  return g;
}
export const ball = (r = 1, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
export const pill = (r, len, cap = 4, seg = 9) => new THREE.CapsuleGeometry(r, len, cap, seg);
export const cyl = (a, b, h, s = 12, hs = 1, open = false) => new THREE.CylinderGeometry(a, b, h, s, hs, open);
export const cone = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s, 1);
export const torus = (R, r, a = 6, b = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, a, b, arc);
export function tube(pts, r, seg = 10, rad = 6) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rad, false);
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Vector3();
export function mat(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(T.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz));
}
