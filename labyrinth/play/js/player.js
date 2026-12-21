// Where you are, which way is down, and how you slide around corners.
import * as THREE from 'three';
import { clamp, wrapAngle } from './util.js';

const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(), m = new THREE.Matrix4(), t2 = new THREE.Matrix4();
export const EYE = 1.6, RADIUS = 0.36;

export class Player {
  constructor(rig) { this.rig = rig; rig.matrixAutoUpdate = false; this.surf = 0; this.x = this.y = this.z = 0; this.ox = this.oz = 0; this.yaw = 0; this.scale = 1; this.speed = 0; this.vx = 0; this.vz = 0; this.hx = 0; this.hz = 0; this.hy = 0; this.sink = 0; this.stepAcc = 0; this.moved = 0; this.onPortal = null; }
  place(surf, x, z, yaw, space) { this.surf = surf; this.x = this.ox = x; this.z = this.oz = z; this.yaw = yaw; this.speed = 0; this.vx = this.vz = 0; this.sink = 0; this.y = space.surfaces[surf].height(x, z); }
  shift(dx, dz) { this.x += dx; this.z += dz; this.ox += dx; this.oz += dz; if (this.space) this.y = this.space.surfaces[this.surf].height(this.x, this.z); }
  // horizontal move on the current surface with sliding, doors and small substeps
  move(space, dx, dz) {
    this.space = space; const L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / (0.12 * this.scale))); let left = [dx / n, dz / n];
    for (let i = 0; i < n; i++) {
      const S = this.space.surfaces[this.surf], bx = this.x, bz = this.z; this.ox = bx; this.oz = bz; this.x += left[0]; this.z += left[1]; S.resolve(this, RADIUS * this.scale, this.scale);
      this.moved += Math.hypot(this.x - bx, this.z - bz) / this.scale;
      for (const p of this.space.portals) {
        if (p.surf !== this.surf || !p.open || !p.to) continue; const d0 = p.depth(bx, bz), d1 = p.depth(this.x, this.z); if (d0 > 0 || d1 <= 0 || d1 > 0.6 * p.s) continue; if (Math.abs(p.side(this.x, this.z)) > p.w / 2 * p.s) continue;
        const o = p.to, lat = p.side(this.x, this.z) / p.s, dep = d1 / p.s, inYaw = o.phi + Math.PI, fx = -Math.sin(inYaw), fz = -Math.cos(inYaw), rx = Math.cos(inYaw), rz = -Math.sin(inYaw), k = o.s / p.s, turn = inYaw - p.phi;
        this.x = o.x + (rx * lat + fx * dep) * o.s; this.z = o.z + (rz * lat + fz * dep) * o.s; this.ox = this.x; this.oz = this.z; this.surf = o.surf; this.yaw = wrapAngle(this.yaw + turn); this.scale = Math.abs(this.scale * k - 1) < 0.02 ? 1 : this.scale * k; const c = Math.cos(turn), s = Math.sin(turn); left = [(left[0] * c + left[1] * s) * k, (-left[0] * s + left[1] * c) * k];
        this.space = o.space; this.y = o.space.surfaces[o.surf].height(this.x, this.z); this.onPortal?.(p, o, turn, k); break;
      }
    }
    return this.space;
  }
  update(dt) { const S = this.space.surfaces[this.surf], h = S.height(this.x, this.z); this.y += (h - this.y) * Math.min(1, dt * 14); }
  // rig = surface * position * yaw * size, shifted so the head is exactly at (x, z)
  pose(space) {
    const S = space.surfaces[this.surf]; q.setFromAxisAngle(Y, this.yaw); one.setScalar(this.scale); m.compose(v.set(this.x, this.y - this.sink, this.z), q, one); t2.makeTranslation(-this.hx, this.hy, -this.hz); this.rig.matrix.multiplyMatrices(S.M, m).multiply(t2); this.rig.matrixWorldNeedsUpdate = true; this.rig.updateMatrixWorld(true);
  }
}
