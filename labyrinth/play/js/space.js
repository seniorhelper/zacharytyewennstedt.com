// A Space is one self-contained world. Doors join spaces together, whether or not the geometry makes sense.
import * as THREE from 'three';
import { makeUniforms, clayMaterial, skyMaterial, portalMaterials } from './materials.js';

const I = new THREE.Matrix4();
export class Surface {
  // a walkable plane inside a space: local x/z with y up, placed by matrix M
  constructor(M = new THREE.Matrix4()) { this.M = M; this.inv = M.clone().invert(); }
  height() { return 0; }
  resolve() {}
}

export class Portal {
  // x,y,z on a surface; phi is the yaw you face when walking out of this space; w,h opening; s size of the door
  constructor(space, surf, x, y, z, phi, { w = 1.6, h = 2.25, s = 1, name = '' } = {}) {
    Object.assign(this, { space, surf, x, y, z, phi, w, h, s, name, to: null, open: true });
    this.fx = -Math.sin(phi); this.fz = -Math.cos(phi); this.rx = Math.cos(phi); this.rz = -Math.sin(phi);
    this.F = new THREE.Matrix4().multiplyMatrices(space.surfaces[surf].M, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), phi), new THREE.Vector3(s, s, s)));
    this.back = this.F.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)); // frame seen when arriving
    this.pos = new THREE.Vector3().setFromMatrixPosition(this.F); this.n = new THREE.Vector3(0, 0, -1).transformDirection(this.F);
  }
  depth(px, pz) { return (px - this.x) * this.fx + (pz - this.z) * this.fz; }
  side(px, pz) { return (px - this.x) * this.rx + (pz - this.z) * this.rz; }
}

export class Space {
  constructor(name, theme) {
    this.name = name; this.U = makeUniforms(theme); this.root = new THREE.Group(); this.root.matrixAutoUpdate = false; this.root.name = name;
    this.mats = new Map(); this.matList = []; this.surfaces = []; this.portals = []; this.triggers = []; this.updaters = []; this.fogTint = null; this.disposables = [];
    this.nodes = new Map(); this.scaleTarget = 1;
  }
  mat(key, opts) { let m = this.mats.get(key); if (!m) { m = clayMaterial(this.U, opts); this.mats.set(key, m); this.matList.push(m); } return m; }
  own(m) { this.matList.push(m); return m; }
  sky() {
    const s = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), this.own(skyMaterial(this.U)));
    s.geometry.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(s.geometry.attributes.position.count * 4), 4, true));
    s.renderOrder = -5; s.frustumCulled = false; this.add(s); this.skyMesh = s; return s;
  }
  // instanced draws get their own copy of a material so the renderer never swaps programs mid-frame
  twin(m) { if (!m.uniforms) return m; if (!m.userData.twin) { const t = m.clone(); t.uniforms = m.uniforms; t.defines = m.defines; m.userData = { ...m.userData, twin: t }; t.userData = {}; this.matList.push(t); } return m.userData.twin; }
  add(o, dynamic = false) { if (o.isInstancedMesh) o.material = this.twin(o.material); if (!dynamic) { o.updateMatrix(); o.matrixAutoUpdate = false; } this.root.add(o); return o; }
  mesh(builder, key, opts, dynamic) { const g = builder.build(); const m = new THREE.Mesh(g, this.mat(key, opts)); return this.add(m, dynamic); }
  // nodes: id -> {s:surface,x,z,n:[neighbor ids or 'portal:name'], flags}
  node(id, s, x, z, n, extra) { this.nodes.set(id, { id, s, x, z, n, ...extra }); }
  neighbors(id) { const n = this.nodes.get(id); return n ? n.n : []; }
  nodeAt(id) { return this.nodes.get(id); }
  portal(name) { return this.portals.find(p => p.name === name); }
  setRole(role, stencil) {
    if (this.role === role) return; this.role = role; const g = role === 'ghost'; this.root.visible = role !== 'off'; this.root.renderOrder = g ? 20 : 0;
    for (const m of this.matList) { m.stencilWrite = g && stencil; m.stencilFunc = THREE.EqualStencilFunc; m.stencilRef = 1; m.stencilZPass = m.stencilFail = m.stencilZFail = THREE.KeepStencilOp; }
    if (!g) { this.root.matrix.copy(I); this.U.u.uSpaceInv.value.copy(I); this.U.u.uClipOn.value = 0; this.root.updateMatrixWorld(true); this.ghostOf = null; }
  }
  update(dt, t, game) { for (const f of this.updaters) f(dt, t, game); }
  dispose() {
    this.root.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    for (const m of this.matList) { if (m.uniforms?.uMap?.value && !m.uniforms.uMap.value.userData.keep) m.uniforms.uMap.value.dispose(); m.dispose(); }
    if (this.lm) this.lm.dispose(); this.root.removeFromParent();
  }
}

// Draws the space behind the nearest visible door, in true stereo, using the stencil buffer.
export class PortalView {
  constructor(scene, hasStencil) {
    this.has = hasStencil; const m = portalMaterials(); this.group = new THREE.Group(); this.group.renderOrder = 10; this.group.matrixAutoUpdate = false;
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, -0.5);
    this.a = new THREE.Mesh(g, m.mark); this.b = new THREE.Mesh(g, m.clear); this.a.renderOrder = 1; this.b.renderOrder = 2;
    for (const x of [this.a, this.b]) { x.frustumCulled = false; this.group.add(x); }
    this.group.visible = false; scene.add(this.group); this.ghost = null; this.active = null; this.tmp = new THREE.Vector3(); this.M = new THREE.Matrix4(); this.f = new THREE.Vector3();
  }
  update(space, cam, spaces) {
    let best = null, bd = 1e9; cam.updateWorldMatrix(true, false); this.tmp.setFromMatrixPosition(cam.matrixWorld); this.f.set(0, 0, -1).transformDirection(cam.matrixWorld);
    if (this.has) for (const p of space.portals) {
      if (!p.to || !p.open) continue; const dx = this.tmp.x - p.pos.x, dy = this.tmp.y - p.pos.y, dz = this.tmp.z - p.pos.z, d = Math.hypot(dx, dy, dz);
      if (d > (space.portalRange || 17)) continue; const front = -(dx * p.n.x + dy * p.n.y + dz * p.n.z); if (front < -0.4) continue;
      const facing = -(dx * this.f.x + dy * this.f.y + dz * this.f.z) / (d || 1); if (d > 2.5 && facing < 0.1) continue;
      const score = d - facing * 3; if (score < bd) { bd = score; best = p; }
    }
    const target = best ? best.to.space : null;
    if (this.ghost && this.ghost !== target && this.ghost !== space) this.ghost.setRole('off');
    space.setRole('current', this.has); this.group.visible = !!best; this.active = best; this.ghost = target;
    if (!best) return;
    this.group.matrix.copy(best.F); this.a.scale.set(best.w, best.h, 0.42); this.b.scale.copy(this.a.scale); this.group.updateMatrixWorld(true);
    target.setRole('ghost', this.has);
    if (target.ghostOf !== best) {
      target.ghostOf = best; target.root.matrix.multiplyMatrices(best.F, this.M.copy(best.to.back).invert()); target.root.updateMatrixWorld(true);
      target.U.u.uSpaceInv.value.copy(target.root.matrix).invert(); target.U.u.uClipOn.value = 1;
      target.U.u.uClip.value.set(best.n.x, best.n.y, best.n.z, -(best.pos.x * best.n.x + best.pos.y * best.n.y + best.pos.z * best.n.z) + 0.012);
    }
  }
}
