// Headset session: recliner leveling, pinches, clay gloves.
import * as THREE from 'three';
import { clamp } from './util.js';
import { Builder, pill, lump, ball } from './geo.js';

const J = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip', 'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip', 'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip', 'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip', 'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'];
const BONES = []; for (const s of [[1, 2, 3, 4], [6, 7, 8, 9], [11, 12, 13, 14], [16, 17, 18, 19], [21, 22, 23, 24]]) for (let i = 0; i < 3; i++) BONES.push([s[i], s[i + 1]]); for (const k of [2, 6, 11, 16, 21]) BONES.push([0, k]); BONES.push([6, 11], [11, 16], [16, 21]);
const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), m = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), e = new THREE.Euler();

export class XRControl {
  constructor(renderer, calib, game, material) {
    this.r = renderer; this.calib = calib; calib.matrixAutoUpdate = false; this.game = game; this.session = null; this.needCal = false; this.head = new THREE.Matrix4(); this.headRig = new THREE.Matrix4(); this.hands = { left: { down: false, t: 0 }, right: { down: false, t: 0 } }; this.pitch0 = 0;
    const g = new Builder(); g.add(lump(pill(0.5, 0.6, 4, 9), 0.02, 3), null, '#FFFFFF', 0.12); const geo = g.build(); this.gloves = {}; for (const h of ['left', 'right']) { const im = new THREE.InstancedMesh(geo, material, BONES.length); im.frustumCulled = false; im.visible = false; im.matrixAutoUpdate = false; im.renderOrder = 5; calib.add(im); for (let i = 0; i < BONES.length; i++) im.setColorAt(i, new THREE.Color(h === 'left' ? 0x8be04e : 0xffb84a)); this.gloves[h] = im; } this.pts = J.map(() => new THREE.Vector3());
  }
  async supported() { try { return !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch (err) { return false; } }
  async enter() {
    const ses = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local'], optionalFeatures: ['hand-tracking', 'layers'] });
    this.r.xr.setReferenceSpaceType('local'); await this.r.xr.setSession(ses); try { this.r.xr.setFoveation(1); } catch (err) { /* fine */ } try { const f = ses.supportedFrameRates; if (f && f.includes?.(72)) ses.updateTargetFrameRate(72).catch(() => {}); } catch (err) { /* fine */ }
    this.session = ses; this.needCal = true; ses.addEventListener('end', () => { this.session = null; for (const h in this.gloves) this.gloves[h].visible = false; calibReset(this.calib); this.game.onXREnd(); });
    const pick = ev => this.hands[ev.inputSource.handedness === 'left' ? 'left' : 'right'];
    ses.addEventListener('selectstart', ev => { const h = pick(ev); h.down = true; h.t = 0; this.game.onPinch(h === this.hands.left ? 'left' : 'right', true); });
    ses.addEventListener('selectend', ev => { const h = pick(ev); if (!h.down) return; h.down = false; this.game.onPinch(h === this.hands.left ? 'left' : 'right', false, h.t); });
    ses.addEventListener('visibilitychange', () => { if (ses.visibilityState === 'hidden') this.game.onHidden(); }); this.game.onXRStart();
  }
  end() { if (this.session) return this.session.end(); }
  recenter() { this.needCal = true; }
  // Level the world to however far back the chair goes.
  calibrate(H) {
    a.setFromMatrixPosition(H); d.set(0, 0, -1).transformDirection(H); let yaw, pitch = Math.asin(clamp(d.y, -1, 1)); if (Math.abs(d.y) > 0.94) { b.set(0, 1, 0).transformDirection(H).multiplyScalar(d.y > 0 ? -1 : 1); yaw = Math.atan2(-b.x, -b.z); } else yaw = Math.atan2(-d.x, -d.z);
    pitch = clamp(pitch, -0.35, 1.25); if (Math.abs(pitch) < 0.05) pitch = 0; this.pitch0 = pitch; q.setFromEuler(e.set(-pitch, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -yaw)); this.calib.matrix.makeTranslation(0, 1.6, 0).multiply(m.makeRotationFromQuaternion(q)).multiply(m.makeTranslation(-a.x, -a.y, -a.z)); this.calib.updateMatrixWorld(true); this.first = true;
  }
  poll(frame, dt) {
    const ref = this.r.xr.getReferenceSpace(); if (!frame || !ref) return false; const pose = frame.getViewerPose(ref); if (!pose) return false; this.head.fromArray(pose.transform.matrix); if (this.needCal) { this.needCal = false; this.calibrate(this.head); } this.headRig.multiplyMatrices(this.calib.matrix, this.head);
    for (const h of ['left', 'right']) if (this.hands[h].down) this.hands[h].t += dt; for (const h in this.gloves) this.gloves[h].visible = false;
    this.stick = null; for (const src of this.session.inputSources) {
      if (src.gamepad && src.gamepad.axes.length >= 4 && !src.hand) { const [, , x, y] = src.gamepad.axes; if (Math.abs(x) > 0.25 || Math.abs(y) > 0.25) this.stick = { x, y, h: src.handedness }; }
      if (src.hand && frame.getJointPose) this.glove(frame, src, ref);
    } return true;
  }
  glove(frame, src, ref) {
    const im = this.gloves[src.handedness]; if (!im) return; let ok = 0; for (let i = 0; i < J.length; i++) { const jt = src.hand.get(J[i]); const p = jt && frame.getJointPose(jt, ref); if (p) { this.pts[i].set(p.transform.position.x, p.transform.position.y, p.transform.position.z); ok++; } } if (ok < J.length) return; im.visible = true;
    BONES.forEach(([i, j], k) => { a.copy(this.pts[i]); b.copy(this.pts[j]); d.subVectors(b, a); const L = d.length() || 0.001; q.setFromUnitVectors(UP, d.divideScalar(L)); const w = k >= 15 ? 0.030 : 0.0225 - (k % 3) * 0.002; im.setMatrixAt(k, m.compose(a.add(b).multiplyScalar(0.5), q, s.set(w, (L + w * 0.7) / 1.6, w))); }); im.instanceMatrix.needsUpdate = true; const t = this.hands[src.handedness].down; if (im.userData.t !== t) { im.userData.t = t; const c = new THREE.Color(t ? 0xffffff : src.handedness === 'left' ? 0x8be04e : 0xffb84a); for (let i = 0; i < BONES.length; i++) im.setColorAt(i, c); im.instanceColor.needsUpdate = true; }
  }
}
export function calibReset(c) { c.matrix.identity(); c.updateMatrixWorld(true); }
