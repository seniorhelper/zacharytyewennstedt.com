// The ride down the well, and who is waiting at the bottom.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { Space, Surface } from './space.js';
import { Builder, mat, lump, ball, rbox, torus, cyl, cone, tube } from './geo.js';
import { swirlMaterial, clayMaterial } from './materials.js';
import * as props from './props.js';
import { hex, mixc, noise3, onTwos, TAU, rng, clamp, smooth } from './util.js';
import { pushCircle } from './maze.js';

export class RideSpace extends Space {
  constructor() {
    super('ride', 'dusk'); const S = new Surface(); this.surfaces = [S]; S.resolve = p => { p.x = p.z = 0; }; const g = new THREE.CylinderGeometry(3.4, 3.4, 90, 40, 24, true); g.rotateX(-Math.PI / 2); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * 4).fill(255), 4, true)); this.tm = this.own(swirlMaterial(this.U, true)); this.tm.uniforms.uGo.value = 0.6; const tb = new THREE.Mesh(g, this.tm); tb.position.set(0, 1.5, -38); tb.frustumCulled = false; this.add(tb); this.U.u.uFogK.value = 0.002;
    const b = new Builder(); b.add(lump(cyl(1.0, 0.8, 0.3, 26, 2), 0.04, 3), mat(0, -0.16, 0), '#8E6AA8', 0.14); b.add(lump(torus(1.35, 0.075, 8, 44), 0.018, 5), mat(0, 1.0, 0, Math.PI / 2), '#FFC21A', 0.25); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.add(lump(tube([[Math.cos(a) * 0.92, -0.05, Math.sin(a) * 0.92], [Math.cos(a) * 1.3, 0.45, Math.sin(a) * 1.3], [Math.cos(a) * 1.35, 1.0, Math.sin(a) * 1.35]], 0.04, 8, 6), 0.01, 5), null, '#7A5CC4', 0.2); b.add(ball(0.09, 9, 7), mat(Math.cos(a) * 1.35, 1.05, Math.sin(a) * 1.35), i & 1 ? '#8BE04E' : '#E8653F', 0.6); } this.mesh(b, 'clay');
    // things other people dropped down the well
    const mk = f => { const q = new Builder(); f(q); const m = this.mesh(q, 'clay', {}, true); return m; }; this.junk = [mk(q => props.recliner(q)), mk(q => props.tokenZ(q)), mk(q => props.fish(q)), mk(q => props.boulder(q, 0.4, 5)), mk(q => props.folk(q)), mk(q => props.warnCone(q, mat())), mk(q => props.fish(q)), mk(q => props.tokenZ(q))]; this.junk.forEach((m, i) => (m.userData.o = [i * 1.9, 2.0 + (i % 3) * 0.35, i * 8.5]));
    this.updaters.push((dt, t, G) => { const tt = onTwos(t); this.junk.forEach(m => { const [a, r, o] = m.userData.o, z = -62 + ((t * 5 + o) % 68); m.position.set(Math.cos(a) * r, 1.4 + Math.sin(a) * r * 0.8, z); m.rotation.set(tt * 0.9 + o, tt * 0.7 + o, 0); }); });
  }
}

export class FinaleSpace extends Space {
  constructor(theme = 'void') {
    super('finale', theme); this.sky(); const R = 7.5, S = new Surface(); this.surfaces = [S]; this.U.u.uFogK.value = 0.0012; S.height = (x, z) => { const d = Math.min(3, Math.hypot(x, z)); return Math.sqrt(R * R - d * d) - R; }; S.resolve = (p, rad) => { let h = false; for (const c of [[0, -1.3, 0.85], [-1.55, -0.9, 0.35], [1.42, -1.25, 0.3]]) h = pushCircle(p, ...c, rad) || h; const d = Math.hypot(p.x, p.z); if (d > 2.8) { p.x *= 2.8 / d; p.z *= 2.8 / d; h = true; } return h; };
    const b = new Builder(), r = rng(6); const pl = new THREE.IcosahedronGeometry(R, 7); b.add(lump(pl, 0.10, 0.9, 3), mat(0, -R, 0), '#D8583A', 0.07, (x, y, z) => 0.86 + 0.2 * noise3(x * 0.8, y * 0.8, z * 0.8)); for (let i = 0; i < 26; i++) { const a = r() * TAU, e = r.range(0.35, 2.9), d = [Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e)], q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d)), M = new THREE.Matrix4().compose(new THREE.Vector3(d[0] * R, d[1] * R - R, d[2] * R), q, new THREE.Vector3(1, 1, 1)); if (i % 3) { const s = r.range(0.15, 0.5); b.add(lump(torus(s, s * 0.3, 6, 16), 0.04, 3, i), M.clone().multiply(mat(0, 0, 0, Math.PI / 2)), '#B8432E', 0.06); } else props.boulder(b.at(M.clone().multiply(mat(0, 0.1, 0, 0, 0, 0, 0.35))), 1, i), b.at(null); }
    props.deadTree(b.at(mat(2.4, -0.45, -2.4, 0, 1, -0.15, 0.62)), 5, 3); b.at(null); props.flag(b.at(mat(-2.3, -0.4, -1.9, 0, 0.3))); b.at(null); this.mesh(b, 'clay'); b.at(null); const cb0 = new Builder(); props.recliner(cb0.at(mat(0, -0.12, -1.35))); this.chair = this.mesh(cb0, 'clay');
    const at = new props.Atlas(1, 1, 512, 256), dc = new Builder(), sb = new Builder(); props.signPost(sb, dc, mat(1.42, -0.18, -1.25, 0, -0.4), 1.1, 0.55, props.textSign(at, 'YOU FOUND HIM. NICE.', '#FFF1D6', '#2A1038', 78), 1.35); this.mesh(sb, 'clay'); this.mesh(dc, 'txt', { map: at.texture(), bump: 0.2 });
    this.zach = this.hold(props.buildFigure(props.zachParts(true), this.mat('clay', {})), 0, -0.1, -1.36); this.clay = this.hold(props.buildFigure(props.claytonParts(), this.mat('clay', {})), -1.5, -0.2, -0.95, 0.42);
    // confetti pellets
    const cb = new Builder(); cb.add(rbox(0.07, 0.02, 0.05, 0.008, 1), null, '#ffffff', 0.5); this.conf = new THREE.InstancedMesh(cb.build(), this.mat('conf', {}), 110); const cols = [0xff5a1f, 0xffc21a, 0x8be04e, 0x4cc9f0, 0xff7fa8].map(c => new THREE.Color(c)); this.cd = []; for (let i = 0; i < 110; i++) { this.conf.setColorAt(i, cols[i % 5]); this.cd.push([r.range(-4, 4), r() * 8, r.range(-5, 2), r.range(0.5, 1.1), r() * 6]); } this.conf.frustumCulled = false; this.add(this.conf);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1); this.updaters.push((dt, t) => { const tt = onTwos(t); for (let i = 0; i < 110; i++) { const [x, y0, z, v, p] = this.cd[i]; const y = 6 - ((y0 + tt * v) % 8); M.compose(V.set(x + Math.sin(tt + p) * 0.3, y, z), Q.setFromEuler(E.set(tt * 2 + p, p, tt * 1.4 + p)), O); this.conf.setMatrixAt(i, M); } this.conf.instanceMatrix.needsUpdate = true; this.wave(tt); });
  }
  hold(fig, x, y, z, ry = 0) { fig.position.set(x, y, z); fig.rotation.y = ry; this.add(fig, true); return fig; }
  wave(t) {
    const Z = this.zach.userData, C = this.clay.userData; if (Z.real) { const s = 1 + Math.sin(t * 2) * 0.008; this.zach.scale.set(1, s, 1); this.zach.rotation.set(Math.sin(t * 1.4) * 0.022, 0, Math.sin(t * 0.9) * 0.012); } if (C.real) { const k = Math.abs(Math.sin(t * 4.2)), q = 1 - 0.09 * (1 - k) ** 3; this.clay.position.y = -0.13 + k * 0.17; this.clay.scale.set(2 - q, q, 2 - q); this.clay.rotation.set(0, 0.42 + Math.sin(t * 2.1) * 0.22, Math.sin(t * 4.2) * 0.07); }
    if (Z.head) { Z.head.rotation.set(Math.sin(t * 1.3) * 0.07, Math.sin(t * 0.8) * 0.18, Math.sin(t * 1.9) * 0.04); if (Z.armR) { Z.armR.rotation.z = (Z.wave || 2.45) + Math.sin(t * 7) * 0.28; Z.armR.rotation.x = -0.15; } if (Z.armL) Z.armL.rotation.set(-0.55, 0, -0.25); }
    if (C.head) { C.head.rotation.set(0, Math.sin(t * 1.7) * 0.22, Math.sin(t * 2.3) * 0.13); this.clay.position.y = -0.2 + Math.abs(Math.sin(t * 4.5)) * 0.14; if (C.armL) C.armL.rotation.z = -2.2 + Math.sin(t * 9) * 0.3; if (C.armR) C.armR.rotation.z = 2.2 - Math.sin(t * 9) * 0.3; }
  }
  // Swap in the sculpted heroes when their files exist; keep the stand-ins when they do not.
  use(models) {
    const take = (src, old, h, x, y, z, ry) => { const g = new THREE.Object3D(), m = new THREE.Mesh(src, this.mat('hero', { bump: 0.3 })); m.scale.setScalar(h / src.boundingBox.max.y); g.add(m); g.userData = { real: true }; old.removeFromParent(); return this.hold(g, x, y, z, ry); };
    if (models.zach) { this.zach = take(models.zach, this.zach, models.zach.userData.h, 0, -0.1, -1.3, 0); this.chair.visible = false; } if (models.clayton) this.clay = take(models.clayton, this.clay, 1.25, -1.12, -0.11, -0.62, 0.36);
  }
}
// Flatten a sculpted figure into one mesh: colors move into the vertices, so each hero is a single draw.
function bake(scene, h) {
  scene.updateMatrixWorld(true); const p = [], n = [], u = [], c = [], ix = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); let base = 0;
  scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, m = o.material, k = m.color || { r: 1, g: 1, b: 1 }, gl = clamp((1 - (m.roughness ?? 0.6)) * 0.5, 0.05, 0.47) * 255; nm.getNormalMatrix(o.matrixWorld); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); p.push(v.x, v.y, v.z); const a = v.x * 0.9 + v.z * 0.5, b = v.y * 0.9; v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z); u.push(a, b); c.push(Math.sqrt(k.r) * 255, Math.sqrt(k.g) * 255, Math.sqrt(k.b) * 255, gl); } if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) ix.push(base + i); base += P.count; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(c), 4, true)); g.setIndex(ix); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData = { keep: true, h: h || g.boundingBox.max.y }; return g;
}
export async function loadHeroes() {
  const L = new GLTFLoader(), one = async f => { try { return bake((await L.loadAsync('/labyrinth/play/assets/' + f)).scene); } catch (e) { return null; } }; const [zach, clayton] = await Promise.all([one('zach_recliner.glb'), one('clayton.glb')]); return { zach, clayton };
}
