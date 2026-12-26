// Turns a level plan into a walkable Space: light map, chunks, props, doors, collisions and the look-to-walk graph.
import * as THREE from 'three';
import { Space, Surface, Portal } from './space.js';
import { P, T, HALF, DIRS, YAW, LEVELS, fatal } from './levels.js';
import { rng, hex, mixc, mulc, noise3, clamp, smooth, TAU, onTwos } from './util.js';
import { Builder, mat, lump, ball, rbox, cone, cyl } from './geo.js';
import { wallSegment, post, doorWall, shiftWall, WALL_H } from './walls.js';
import { swirlMaterial } from './materials.js';
import * as props from './props.js';
import { Hazards, holeRect } from './hazards.js';
import { buildGallery } from './gallery.js';

const LMN = 512, DOOR_ACCENT = { hut: '#8BE04E', stairs: '#FFC21A', gravity: '#4CC9F0', corridor: '#F7A8B8' };
const CHUNK = 3;

function pushRect(p, x0, z0, x1, z1, rad) {
  const cx = clamp(p.x, x0, x1), cz = clamp(p.z, z0, z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
  if (d2 >= rad * rad) return false;
  if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (rad - d) / d; p.x += dx * k; p.z += dz * k; return true; }
  const a = p.x - x0, b = x1 - p.x, c = p.z - z0, e = z1 - p.z, m = Math.min(a, b, c, e);
  if (m === a) p.x = x0 - rad; else if (m === b) p.x = x1 + rad; else if (m === c) p.z = z0 - rad; else p.z = z1 + rad; return true;
}
export { pushRect };
export function pushCircle(p, x, z, r, rad) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), R = r + rad; if (d >= R || d < 1e-6) return false; p.x = x + (dx / d) * R; p.z = z + (dz / d) * R; return true; }

class MazeSurface extends Surface {
  constructor(space) { super(); this.space = space; this.m = space.maze; this.circles = []; this.rects = []; this.mounds = []; }
  height(x, z) { for (const m of this.mounds) { const d = Math.hypot(x - m.x, z - m.z); if (d < 1.9) return 0.32 * smooth(1.75, 1.15, d); } return 0; }
  resolve(p, rad) {
    const m = this.m, sp = this.space, W1 = P - HALF; let hit = false; const cx = Math.round(p.x / P), cz = Math.round(p.z / P);
    for (let pass = 0; pass < 2; pass++) {
      for (let zz = cz - 1; zz <= cz + 1; zz++) for (let xx = cx - 1; xx <= cx + 1; xx++) {
        if (xx < 0 || zz < 0 || xx >= m.W || zz >= m.H) continue; const X = xx * P, Z = zz * P;
        for (let d = 0; d < 4; d++) {
          const w = m.get(xx, zz, d); if (!w || (xx !== cx || zz !== cz) && w.t === 'door') continue;
          if (w.t === 'door') { const po = sp.doorAt(xx, zz, d); if (po && po.open) { if (d === 0 || d === 2) { const a = d === 0 ? Z - W1 : Z + HALF, b = d === 0 ? Z - HALF : Z + W1; hit = pushRect(p, X - P / 2, a, X - 0.8, b, Math.min(rad, 0.3)) || hit; hit = pushRect(p, X + 0.8, a, X + P / 2, b, Math.min(rad, 0.3)) || hit; } else { const a = d === 3 ? X - W1 : X + HALF, b = d === 3 ? X - HALF : X + W1; hit = pushRect(p, a, Z - P / 2, b, Z - 0.8, Math.min(rad, 0.3)) || hit; hit = pushRect(p, a, Z + 0.8, b, Z + P / 2, Math.min(rad, 0.3)) || hit; } continue; } }
          if (d === 0) hit = pushRect(p, X - P / 2, Z - W1, X + P / 2, Z - HALF, rad) || hit; else if (d === 2) hit = pushRect(p, X - P / 2, Z + HALF, X + P / 2, Z + W1, rad) || hit;
          else if (d === 1) hit = pushRect(p, X + HALF, Z - P / 2, X + W1, Z + P / 2, rad) || hit; else hit = pushRect(p, X - W1, Z - P / 2, X - HALF, Z + P / 2, rad) || hit;
        }
      }
      const px = Math.round(p.x / P - 0.5), pz = Math.round(p.z / P - 0.5); if (sp.hasPost(px, pz)) { const X = (px + 0.5) * P, Z = (pz + 0.5) * P; hit = pushRect(p, X - 0.48, Z - 0.48, X + 0.48, Z + 0.48, rad) || hit; }
      for (const r of this.rects) hit = pushRect(p, r[0], r[1], r[2], r[3], Math.min(rad, r[4] || rad)) || hit;
    }
    for (const c of this.circles) hit = pushCircle(p, c[0], c[1], c[2], rad) || hit;
    return hit;
  }
}

export class MazeSpace extends Space {
  constructor(maze) {
    super('maze', maze.def.theme); this.maze = maze; this.def = maze.def; this.surfaces = [new MazeSurface(this)]; this.doorMap = new Map(); this.posts = new Uint8Array((maze.W + 1) * (maze.H + 1)); this.size = [maze.W * P, maze.H * P]; this.fx = []; this.portalRange = 15; this.signHints = [];
  }
  doorAt(x, z, d) { return this.doorMap.get(x + ',' + z + ',' + d); }
  hasPost(ix, iz) { ix++; iz++; return ix >= 0 && iz >= 0 && ix <= this.maze.W && iz <= this.maze.H && this.posts[iz * (this.maze.W + 1) + ix] === 1; }
  cellOf(x, z) { return [Math.round(x / P), Math.round(z / P)]; }
  adjacent(ix, iz) { // walls touching a lattice corner
    const m = this.maze, o = [], add = (x, z, d) => { if (x >= 0 && z >= 0 && x < m.W && z < m.H) { const w = m.get(x, z, d); if (w) o.push(w); } }; ix--; iz--;
    add(ix, iz, 1); add(ix, iz, 2); add(ix + 1, iz, 3); add(ix + 1, iz, 2); add(ix, iz + 1, 1); add(ix, iz + 1, 0); add(ix + 1, iz + 1, 3); add(ix + 1, iz + 1, 0); return o;
  }

  *build() {
    const m = this.maze, { W, H } = m, r = rng(m.def.seed * 31 + 5), atlas = new props.Atlas(4, 8), S = this.surfaces[0], def = m.def;
    for (let z = 0; z <= H; z++) for (let x = 0; x <= W; x++) if (this.adjacent(x, z).some(w => w.t !== 'shift' || true)) this.posts[z * (W + 1) + x] = 1;
    this.crystals = this.pickCrystals(); this.initLight(); yield; for (let j = 0; j < LMN; j += 4) { this.computeLight(0, j, LMN, j + 4, true); yield; } for (let j = 0; j < LMN; j += 64) { this.soften(0, j, LMN, j + 64); yield; } this.uploadLight(); this.sky(); yield;
    // ---- chunks
    const wells = []; if (def.well) wells.push([...def.well, false]); for (const [id, h] of m.hazard) if (h.type === 'fakewell') wells.push([id % W, (id / W) | 0, true]);
    const isWell = (x, z) => wells.some(w => w[0] === x && w[1] === z);
    this.decalB = new Builder(); const fishSpots = [];
    for (let cz = 0; cz < H; cz += CHUNK) for (let cx = 0; cx < W; cx += CHUNK) {
      const set = {}, bs = k => { const b = set[k] || (set[k] = new Builder()); b.at(this._m); return b; };
      for (let z = cz; z < Math.min(H, cz + CHUNK); z++) for (let x = cx; x < Math.min(W, cx + CHUNK); x++) {
        this._m = null; if (m.region(x, z) !== '.') this.floorCell(bs, x, z, r, isWell(x, z));
        for (let d = 0; d < 4; d++) {
          const w = m.get(x, z, d); if (!w || w.t === 'shift') continue; const nb = m.region(x + DIRS[d][0], z + DIRS[d][1]);
          if (w.t === 'door') { const po = this.linkAt(x, z, d); if (!po) { if (!this.linkAt(x + DIRS[d][0], z + DIRS[d][1], (d + 2) % 4)) continue; if (nb !== '.' && m.region(x, z) !== '.') continue; continue; } const nx = x * P + DIRS[d][0] * P / 2, nz = z * P + DIRS[d][1] * P / 2; this._m = mat(nx, 0, nz, 0, YAW[d]); doorWall(bs, r, w.base, DOOR_ACCENT[po] || '#FFC21A'); this._m = null; continue; }
          if ((d === 0 || d === 3) && nb !== '.' && x + DIRS[d][0] >= 0 && z + DIRS[d][1] >= 0) continue; // the other cell owns it
          const X = x * P + DIRS[d][0] * P / 2, Z = z * P + DIRS[d][1] * P / 2; this._m = mat(X, 0, Z, 0, d === 0 || d === 2 ? 0 : Math.PI / 2); wallSegment(w.t, bs, r); if (w.t === 'water') fishSpots.push([X, Z, d === 0 || d === 2 ? 0 : 1]);
          this._m = null;
        }
      }
      for (let z = cz; z <= Math.min(H, cz + CHUNK) - (cz + CHUNK >= H ? 0 : 1); z++) for (let x = cx; x <= Math.min(W, cx + CHUNK) - (cx + CHUNK >= W ? 0 : 1); x++) if (this.posts[z * (W + 1) + x]) {
        const t = this.adjacent(x, z).map(w => (w.t === 'door' ? w.base : w.t)), cnt = {}; let best = t[0]; for (const k of t) { cnt[k] = (cnt[k] || 0) + 1; if (cnt[k] > cnt[best]) best = k; } this._m = null; post(best, bs('clay'), r, (x - 0.5) * P, (z - 0.5) * P);
      }
      yield;
      for (const k in set) { const o = { clay: { terra: 1 }, metal: { kind: 'metal' }, lava: { kind: 'lava' }, ice: { kind: 'ice', side: undefined }, water: { kind: 'water', transparent: true } }[k]; const me = this.mesh(set[k], k === 'clay' ? 'terra' : k, o); if (k === 'water') me.renderOrder = 3; (this.chunks || (this.chunks = [])).push({ x0: cx - 1, z0: cz - 1, x1: Math.min(W, cx + CHUNK), z1: Math.min(H, cz + CHUNK), me }); }
      yield;
    }
    this.outside(r); this.buildCrystals(); yield;
    // ---- wells
    const beam = new Builder(); this.swirls = []; const sw = this.own(swirlMaterial(this.U)); this.wells = wells;
    for (const [x, z, fake] of wells) {
      const b = new Builder(); b.at(mat(x * P, 0, z * P, 0, 0.7)); props.well(b, fake); this.mesh(b, 'clay'); S.mounds.push({ x: x * P, z: z * P });
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.94, 28), sw); s.geometry.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(s.geometry.attributes.position.count * 4).fill(255), 4, true)); s.position.set(x * P, -1.15, z * P); s.rotation.x = -Math.PI / 2; if (fake) s.scale.set(1, -1, 1); this.add(s); this.swirls.push(s);
      const c = hex(fake ? '#FFB02E' : '#8BE04E'); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, a2 = ((i + 1) / 12) * TAU; const v = (ang, y, k, R) => beam.vert(x * P + Math.sin(ang) * R, y, z * P + Math.cos(ang) * R, Math.sin(ang), 0, Math.cos(ang), 0, 0, c, k); beam.quad(v(a, 1.2, 0, 0.62), v(a2, 1.2, 0, 0.62), v(a2, 4, 0.3, 0.8), v(a, 4, 0.3, 0.8)); beam.quad(v(a, 4, 0.3, 0.8), v(a2, 4, 0.3, 0.8), v(a2, 16, 0, 1.5), v(a, 16, 0, 1.5)); }
    }
    if (wells.length) { const bm = this.mesh(beam, 'beam', { kind: 'unlit', va: true, transparent: true, side: THREE.DoubleSide }); bm.renderOrder = 6; }
    // ---- signs
    for (const s of m.signs) this.placeSign(atlas, s, r);
    if (m.key === 'tutorial') this.tutorialSigns(atlas);
    if (m.key === 'gallery') { this.pads = buildGallery(this); this.wallText(atlas, 2, 5, 2, 'ZACH MADE ALL OF THESE'); }
    if (m.key === 'easy') { this.wallText(atlas, def.start[0], def.start[1], 1, 'ZACH IS IN HERE SOMEWHERE'); }
    if (m.key === 'madness') this.wallText(atlas, def.start[0], def.start[1], 3, 'MUSTACHE = LIAR'); if (m.key === 'medium') this.wallText(atlas, def.start[0], def.start[1], 3, 'DAYS SINCE LAST INCIDENT: 0'); if (m.key === 'hard') this.wallText(atlas, def.start[0], def.start[1], 3, 'TRUST NOTHING. ESPECIALLY FLOORS.');
    yield;
    // ---- hut shell, links
    this.links();
    // ---- tokens and checkpoints
    const tb = new Builder(); props.tokenZ(tb); this.tokenGeo = tb.build(); this.tokens = m.tokens.map(([x, z]) => { const p = this.nodePos(x, z); return { x: p[0], z: p[1], got: false }; });
    if (this.tokens.length) { this.tokenMesh = new THREE.InstancedMesh(this.tokenGeo, this.mat('clay', {}), this.tokens.length); this.tokenMesh.frustumCulled = false; this.add(this.tokenMesh); }
    const fb = new Builder(); props.flag(fb); this.flagGeo = fb.build(); this.checks = m.checks.map(([x, z]) => { const me = new THREE.Mesh(this.flagGeo, this.mat('clay2', { side: THREE.DoubleSide })); const [ox, oz] = this.cornerSpot(x, z); me.position.set(x * P + ox, -1.45, z * P + oz); this.add(me, true); return { x: x * P, z: z * P, cell: [x, z], on: false, mesh: me, y: -1.45 }; });
    // ---- fish between the water sheets
    if (fishSpots.length) { const b = new Builder(); props.fish(b); const n = Math.min(60, fishSpots.length); this.fish = new THREE.InstancedMesh(b.build(), this.mat('clay', {}), n); this.fish.frustumCulled = false; this.add(this.fish); this.fishSpots = r.shuffle(fishSpots).slice(0, n).map(f => [...f, r() * 9, r.range(0.7, 1.7), r.range(0.5, 1)]); }
    // ---- moving walls
    if (m.shift) { const b = new Builder(); shiftWall(b); this.shiftGeo = b.build(); this.shifts = m.shift.map((s, k) => { const me = new THREE.Mesh(this.shiftGeo, this.mat('clay', {})); const X = s.x * P + DIRS[s.d][0] * P / 2, Z = s.z * P + DIRS[s.d][1] * P / 2; me.position.set(X, s.closed ? 0 : -3.2, Z); me.rotation.y = s.d === 2 ? 0 : Math.PI / 2; this.add(me, true); return { ...s, k, mesh: me, X, Z, y: s.closed ? 0 : -3.2 }; }); this.shiftCool = 3; }
    yield;
    this.hazards = new Hazards(this, r, atlas); yield;
    const dm = this.mesh(this.decalB, 'decal', { map: atlas.texture(), bump: 0.25 }); dm.frustumCulled = false; this.buildNodes(); this.updaters.push((dt, t, g) => this.tick(dt, t, g));
  }

  // ---------- crystals: small lights that pool teal on the floor and walls ----------
  pickCrystals() {
    const m = this.maze, r = rng(m.def.seed * 7 + 3), out = []; if (m.key === 'tutorial' || m.key === 'gallery') return out; const max = Math.min(18, Math.round((m.W * m.H) / 5)), cells = [];
    for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) if (m.region(x, z) !== '.' && !m.haz(x, z) && !m.inRoom(x, z)) cells.push([x, z]); r.shuffle(cells);
    for (const [x, z] of cells) {
      if (out.length >= max) break; if (m.signs.some(s => s.x === x && s.z === z) || m.checks.some(c => c[0] === x && c[1] === z) || (x === m.def.start[0] && z === m.def.start[1]) || out.some(c => Math.abs(c.cx - x) + Math.abs(c.cz - z) < 2)) continue;
      const ds = [0, 1, 2, 3].filter(d => { const w = m.get(x, z, d); return w && ['clay', 'cactus', 'metal'].includes(w.t); }); if (!ds.length) continue; const d = r.pick(ds), f = DIRS[d], R = DIRS[(d + 1) % 4], o = r.range(-0.9, 0.9);
      out.push({ cx: x, cz: z, x: x * P + f[0] * 1.17 + R[0] * o, z: z * P + f[1] * 1.17 + R[1] * o, yaw: YAW[d], s: r.range(1.0, 1.5), seed: r.int(99) });
    }
    return out;
  }
  buildCrystals() {
    if (!this.crystals.length) return; const b = new Builder(), S = this.surfaces[0];
    for (const c of this.crystals) {
      const r = rng(c.seed + 11), M = (...a) => mat(c.x, 0, c.z, 0, c.yaw).multiply(mat(...a)); b.add(lump(ball(0.3, 8, 6), 0.07, 3, c.seed), M(0, 0.03, 0, 0, 0, 0, 1.1 * c.s, 0.4 * c.s, 0.8 * c.s), '#7E3140', 0.06);
      const n = 3 + r.int(3); for (let i = 0; i < n; i++) { const h = r.range(0.35, 0.95) * c.s, w = r.range(0.06, 0.11) * c.s, a = ((i + 0.5) / n - 0.5) * 1.6 + r.range(-0.15, 0.15); b.add(cyl(w * 0.2, w, h, 6, 1), M(Math.sin(a) * 0.22 * c.s, h * 0.42, r.range(-0.06, 0.08), r.range(-0.12, 0.3), r() * 6, -a * 0.55), i % 2 ? '#7FF5E6' : '#4CC9F0', r.range(0.74, 0.9)); }
      S.circles.push([c.x, c.z, 0.2]);
    }
    this.mesh(b, 'clay');
  }
  // the next few steps toward the way out of this part of the maze
  route(x, z, max = 9) { const m = this.maze, c = this.cellOf(x, z); if (c[0] < 0 || c[1] < 0 || c[0] >= m.W || c[1] >= m.H || m.region(c[0], c[1]) === '.') return null; const leg = m.legs.find(([a]) => m.region(a[0], a[1]) === m.region(c[0], c[1])); if (!leg) return null; const p = m.path(c, leg[1], fatal(m)) || m.path(c, leg[1]); return p ? p.slice(0, max).map(q => this.nodePos(q[0], q[1])) : null; }

  linkAt(x, z, d) { const L = (this.def.links || []); for (const l of L) { if (l.from.cell && l.from.cell[0] === x && l.from.cell[1] === z && l.from.dir === d) return l.space; if (l.to.cell[0] === x && l.to.cell[1] === z && l.to.dir === d) return l.space; } return null; }
  cornerSpot(x, z) { for (const [a, b] of [[1.02, 1.02], [-1.02, 1.02], [1.02, -1.02], [-1.02, -1.02]]) if (!this.maze.signs.some(s => s.x === x && s.z === z)) return [a, b]; return [1.02, 1.02]; }

  // ---------- light map: R shadow height, G contact shade, B lava glow, A water glow ----------
  initLight() {
    const m = this.maze, pad = 5, span = Math.max(m.W, m.H) * P + pad * 2, ox = -P / 2 - pad, oz = -P / 2 - pad; this.lmO = [ox, oz]; this.lmK = LMN / span; this.occ = new Uint8Array(LMN * LMN); this.hot = new Uint8Array(LMN * LMN); this.wet = new Uint8Array(LMN * LMN); this.lmData = new Uint8Array(LMN * LMN * 4); this.rasterAll(); this.cry = new Uint8Array(LMN * LMN); for (const c of this.crystals) this.fill(this.cry, c.x - 0.45, c.z - 0.45, c.x + 0.45, c.z + 0.45, 255); if (m.key === 'gallery') this.fill(this.cry, 2 * P - 1.7, 2.5 * P - 1.7, 2 * P + 1.7, 2.5 * P + 1.7, 110);
    this.lm = new THREE.DataTexture(this.lmData, LMN, LMN, THREE.RGBAFormat); this.lm.magFilter = this.lm.minFilter = THREE.LinearFilter; this.lm.generateMipmaps = false; const u = this.U.u; u.uLM.value = this.lm; u.uLMon.value = 1; u.uLMx.value.set(this.lmK / LMN, this.lmK / LMN, -ox * this.lmK / LMN, -oz * this.lmK / LMN);
  }
  fill(a, x0, z0, x1, z1, v) { const k = this.lmK, [ox, oz] = this.lmO; const i0 = Math.max(0, Math.round((x0 - ox) * k)), i1 = Math.min(LMN, Math.round((x1 - ox) * k)), j0 = Math.max(0, Math.round((z0 - oz) * k)), j1 = Math.min(LMN, Math.round((z1 - oz) * k)); for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) if (v === 0 || v > a[j * LMN + i]) a[j * LMN + i] = v; }
  rasterWall(x, z, d, h, t) { const X = x * P + DIRS[d][0] * P / 2, Z = z * P + DIRS[d][1] * P / 2, hor = d === 0 || d === 2, a = P / 2 - 0.45, b = T / 2; const q = hor ? [X - a, Z - b, X + a, Z + b] : [X - b, Z - a, X + b, Z + a]; this.fill(this.occ, ...q, h * 60); if (t === 'lava') this.fill(this.hot, ...q, 255); if (t === 'water' || t === 'ice') this.fill(this.wet, ...q, t === 'ice' ? 90 : 200); }
  rasterAll() {
    const m = this.maze; for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) { for (let d = 0; d < 4; d++) { const w = m.get(x, z, d); if (w) this.rasterWall(x, z, d, WALL_H[w.t] || 2.6, w.t); } const h = m.haz(x, z); if (h && this.def.theme === 'forge' && holeRect(h)) { const q = holeRect(h); this.fill(this.hot, x * P + q[0], z * P + q[1], x * P + q[2], z * P + q[3], 90); } if (h && h.type === 'vent') this.fill(this.hot, x * P - 0.6, z * P - 0.6, x * P + 0.6, z * P + 0.6, 150); }
    for (let z = 0; z <= m.H; z++) for (let x = 0; x <= m.W; x++) if (this.posts[z * (m.W + 1) + x]) this.fill(this.occ, (x - 0.5) * P - 0.46, (z - 0.5) * P - 0.46, (x - 0.5) * P + 0.46, (z - 0.5) * P + 0.46, 2.95 * 60);
  }
  computeLight(i0, j0, i1, j1, part) {
    const raw = this.raw || (this.raw = new Uint8Array(LMN * LMN)); const { occ, hot, wet, cry, lmData: D, lmK: k } = this, s = this.U.theme.sunDir, hl = Math.hypot(s[0], s[2]), dx = s[0] / hl, dz = s[2] / hl, tan = s[1] / hl, steps = Math.ceil((3 / tan) * k), at = (a, i, j) => (i < 0 || j < 0 || i >= LMN || j >= LMN ? 0 : a[j * LMN + i]);
    const ring = [[0.22, 8, 1], [0.5, 8, 0.8], [0.95, 8, 0.45]], off = []; let ws = 0; for (const [R, n, w] of ring) for (let q = 0; q < n; q++) { const a = (q / n) * TAU + R * 3; off.push([Math.round(Math.cos(a) * R * k), Math.round(Math.sin(a) * R * k), w]); ws += w; }
    const goff = []; for (const [R, n, w] of [[0.5, 8, 1], [1.1, 10, 0.8], [1.8, 12, 0.5], [2.6, 12, 0.28]]) for (let q = 0; q < n; q++) { const a = (q / n) * TAU + R; goff.push([Math.round(Math.cos(a) * R * k), Math.round(Math.sin(a) * R * k), w]); }
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      let hs = 0; const sk = tan / k; for (let q = 1; q < steps; q++) { const o = at(occ, Math.round(i + dx * q), Math.round(j + dz * q)); if (o) { const h = o / 60 - q * sk; if (h > hs) hs = h; } }
      let ao = 0; for (const [a, b, w] of off) if (at(occ, i + a, j + b)) ao += w; ao = 1 - Math.min(1, (ao / ws) * 1.55) * 0.72; let g = 0, c = 0; if (this.def.theme !== 'x') for (const [a, b, w] of goff) { g += at(hot, i + a, j + b) * w; c += at(wet, i + a, j + b) * w + at(cry, i + a, j + b) * w * 3; } const n = (j * LMN + i) * 4;
      raw[j * LMN + i] = clamp(hs / 4, 0, 1) * 255; D[n + 1] = ao * 255; D[n + 2] = clamp(g / 1500, 0, 1) * 255; D[n + 3] = clamp(c / 2600, 0, 1) * 255;
    }
    if (!part) this.soften(i0, j0, i1, j1);
  }
  soften(i0, j0, i1, j1) {
    const raw = this.raw, D = this.lmData; for (let j = Math.max(1, j0); j < Math.min(LMN - 1, j1); j++) for (let i = Math.max(1, i0); i < Math.min(LMN - 1, i1); i++) { const q = j * LMN + i; D[q * 4] = (raw[q] * 4 + (raw[q - 1] + raw[q + 1] + raw[q - LMN] + raw[q + LMN]) * 2 + raw[q - LMN - 1] + raw[q - LMN + 1] + raw[q + LMN - 1] + raw[q + LMN + 1]) / 16; }
  }
  uploadLight() { this.lm.needsUpdate = true; }
  // how much open water is near a point (crystals glow the same teal but make no sound)
  waterAt(x, z) { const k = this.lmK, [ox, oz] = this.lmO; let c = 0; for (let q = 0; q < 16; q++) { const a = (q / 16) * TAU, R = q & 1 ? 1.4 : 2.3, i = Math.round((x + Math.cos(a) * R - ox) * k), j = Math.round((z + Math.sin(a) * R - oz) * k); if (i >= 0 && j >= 0 && i < LMN && j < LMN) c += this.wet[j * LMN + i]; } return clamp(c / 1300, 0, 1); }
  glowAt(x, z, ch) { const i = Math.round((x - this.lmO[0]) * this.lmK), j = Math.round((z - this.lmO[1]) * this.lmK); return i < 0 || j < 0 || i >= LMN || j >= LMN ? 0 : this.lmData[(j * LMN + i) * 4 + ch] / 255; }

  // ---------- floor ----------
  floorCell(bs, x, z, r, isWell) {
    const b = bs('clay'); b.aoY = false; const X = x * P, Z = z * P, h = this.maze.haz(x, z), hole = isWell ? [-0.98, -0.98, 0.98, 0.98] : h ? holeRect(h) : null, zt = this.def.zones(x, z), dusk = this.def.theme === 'dusk';
    const tone = { ice: ['#C9A6D0', 0.45], water: ['#B88A8E', 0.45], lava: ['#5A2A3C', 0.6], metal: ['#8A5A68', 0.45], cactus: ['#E8A060', 0.5], clay: ['#EFA874', 0.35] }[zt] || ['#C8452E', 0], base = mixc(hex({ dusk: '#8E4C78', forge: '#A85A4C', rose: '#DE9088', noon: '#E58F5E' }[this.def.theme]), hex(tone[0]), tone[1]);
    const f = (px, pz) => { const n = noise3(px * 1.1, 3, pz * 1.1), n2 = noise3(px * 0.35, 8, pz * 0.35); return [px, 0.02 * n, pz, 0.93 + 0.12 * n + 0.10 * n2]; };
    const patch = (x0, z0, x1, z1) => { const nx = Math.max(1, Math.round((x1 - x0) / 0.62)), nz = Math.max(1, Math.round((z1 - z0) / 0.62)); if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return; b.grid(nx, nz, (u, v) => { const q = f(X + x0 + (x1 - x0) * u, Z + z0 + (z1 - z0) * v); return [...q, base]; }, base, 0.07, (x1 - x0) * 0.42, (z1 - z0) * 0.42, true); };
    const e = P / 2; if (!hole) patch(-e, -e, e, e); else {
      const [a, c, d, g] = hole; patch(-e, -e, e, c); patch(-e, g, e, e); patch(-e, c, a, g); patch(d, c, e, g);
      if (!isWell) this.shaft(bs, X, Z, hole, r, h);
    }
    if (isWell) return; // the well brings its own mound
    const n = 3 + r.int(6), pc = ['#9E3A34', '#E0784E', '#7E3140', '#D98A66'];
    for (let i = 0; i < n; i++) { const px = r.range(-1.3, 1.3), pz = r.range(-1.3, 1.3); if (hole && px > hole[0] - 0.15 && px < hole[2] + 0.15 && pz > hole[1] - 0.15 && pz < hole[3] + 0.15) continue; const s = r.range(0.05, 0.15) * (Math.max(Math.abs(px), Math.abs(pz)) > 0.9 ? 1.2 : 0.55); b.add(this.peb || (this.peb = lump(ball(1, 6, 4), 0.25, 1.6, 3)), mat(X + px, s * 0.25, Z + pz, 0, r() * 6, 0, s, s * 0.62, s * 0.85), r.pick(pc), 0.07); }
    if (!h && r() < 0.35) for (let i = 0; i < 3 + r.int(3); i++) { const px = r.range(-0.95, 0.95), pz = r.range(-0.95, 0.95); b.add(this.flagst || (this.flagst = lump(cyl(1, 1.05, 0.16, 7, 1), 0.07, 2.4, 1)), mat(X + px, -0.015, Z + pz, 0, r() * 6, 0, r.range(0.22, 0.42), 0.5, r.range(0.22, 0.4)), mulc(mixc(base, hex('#F0A878'), 0.35), r.range(0.8, 1.1)), 0.1); }
  }
  shaft(bs, X, Z, [x0, z0, x1, z1], r, h) {
    const b = bs('clay'), D = 4.6, col = hex(this.def.theme === 'forge' ? '#A8402E' : '#A03A34'), seg = (ax, az, bx, bz) => b.grid(5, 7, (u, v) => { const y = -v * D, px = ax + (bx - ax) * u, pz = az + (bz - az) * u, n = v > 0 ? noise3(px * 2.2 + X, y * 1.6, pz * 2.2 + Z) * 0.12 : 0, l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l; return [X + px + nx * n, y, Z + pz + nz * n, 1]; }, col, 0.06, 1.4, 2.4, true);
    seg(x0, z0, x1, z0); seg(x1, z0, x1, z1); seg(x1, z1, x0, z1); seg(x0, z1, x0, z0);
    const lip = this.lipG || (this.lipG = [0, 1, 2].map(i => lump(ball(0.2, 7, 5), 0.07, 3, i * 4))); const peri = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]];
    if (h.type === 'pit' || h.type === 'ledge') for (const [ax, az, bx, bz] of peri) { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.33); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.add(r.pick(lip), mat(X + ax + (bx - ax) * t, -0.02, Z + az + (bz - az) * t, 0, r() * 6, 0, r.range(0.7, 1.05), r.range(0.4, 0.7), r.range(0.7, 1)), r() < 0.5 ? '#8E3034' : '#B84A38', 0.06); } }
    if (this.def.theme === 'forge') { const l = bs('lava'); l.grid(5, 5, (u, v) => [X + x0 + (x1 - x0) * u, -2.6, Z + z0 + (z1 - z0) * v], hex('#ffffff'), 0.5, 3, 3, true); }
    else { const s = this.spk || (this.spk = lump(cone(0.2, 1.5, 7), 0.03, 3)); for (let i = 0; i < 9; i++) b.add(s, mat(X + r.range(x0 + 0.25, x1 - 0.25), -3.0, Z + r.range(z0 + 0.25, z1 - 0.25), r.range(-0.12, 0.12), 0, r.range(-0.12, 0.12), 1.1), '#FFE2B8', 0.72); b.grid(1, 1, (u, v) => [X + x0 + (x1 - x0) * u, -3.8, Z + z0 + (z1 - z0) * v], hex('#2A1038'), 0, 1, 1, true); }
    if (h.type === 'pit' && ['easy', 'medium'].includes(this.maze.key)) { const [dx, dz] = DIRS[h.dir]; for (const s of [-1, 1]) props.warnCone(b, mat(X + dx * 1.55 + dz * s * 1.05, 0, Z + dz * 1.55 + dx * s * 1.05, 0, r() * 3, r.range(-0.06, 0.06))); }
  }
  // ---------- the rest of Mars ----------
  outside(r) {
    const [W, H] = this.size, b = new Builder(), cx = W / 2 - P / 2, cz = H / 2 - P / 2, hw = W / 2 + 0.35, hh = H / 2 + 0.35, base = hex(this.def.theme === 'dusk' ? '#8A3E68' : '#D0603E'), pale = hex(this.def.theme === 'dusk' ? '#6A62B8' : '#F0A070');
    b.grid(72, 9, (u, v) => { const a = u * 8, s = Math.floor(a) % 8, f = a - Math.floor(a), k = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]], p = k[s], q = k[s + 1], ex = p[0] + (q[0] - p[0]) * f, ez = p[1] + (q[1] - p[1]) * f, out = Math.pow(v, 2.1) * 170, L = Math.hypot(ex * hw, ez * hh), rx = cx + ex * hw + (ex * hw / L) * out, rz = cz + ez * hh + (ez * hh / L) * out, y = -0.03 + smooth(0, 30, out) * (noise3(rx * 0.06, 1, rz * 0.06) * 2.4 + 1.2) + smooth(40, 170, out) * 5; return [rx, y, rz, 0.95 + 0.1 * noise3(rx * 0.3, 5, rz * 0.3), mixc(base, pale, smooth(0, 90, out) * 0.6)]; }, base, 0.05, 90, 30, true);
    for (let i = 0; i < 34; i++) { const a = r() * TAU, d = r.range(4, 38), x = cx + Math.cos(a) * (hw * 1.25 + d), z = cz + Math.sin(a) * (hh * 1.25 + d), s = r.range(0.5, 2.4); if (Math.abs(x - cx) < hw + s + 0.4 && Math.abs(z - cz) < hh + s + 0.4) continue; b.add(this.bigRock || (this.bigRock = lump(ball(1, 11, 8), 0.4, 1.3, 7)), mat(x, s * 0.35, z, 0, r() * 6, 0, s, s * r.range(0.6, 1.2), s), mulc(base, r.range(0.7, 1.1)), 0.06); }
    // layered buttes close enough to peek over the walls
    for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + r.range(-0.15, 0.15), d = r.range(38, 78) + Math.max(hw, hh), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, R = r.range(7, 15), h = r.range(13, 27); let y = -1; const tiers = 5; for (let k = 0; k < tiers; k++) { const hh2 = (h / tiers) * r.range(0.8, 1.2), rr = R * (1 - k * 0.12) * (k % 2 ? 0.9 : 1); b.add(lump(cyl(rr * 0.95, rr, hh2, 14, 1), R * 0.12, 0.16, i * 7 + (k >> 1)), mat(x, y + hh2 / 2, z), mixc(k % 2 ? hex(this.def.theme === 'dusk' ? '#7A5AA8' : '#F0A070') : base, hex('#8A3A5A'), 0.2), 0.04); y += hh2 * 0.97; } }
    const st = this.def.start; props.saucer(b, mat(st[0] * P - 5.4, 2.1, hh * 2 + 3.2 - P / 2, 0.15, 0.4, 0.42, 1.15)); for (let i = 0; i < 3; i++) props.deadTree(b.at(mat(cx + r.range(-1, 1) * hw, 0, (i % 2 ? -P / 2 - 2.2 : H - P / 2 + 2.4) + r.range(-0.5, 0.5), 0, r() * 6, 0, 1.25)), i + 40, 3.6); b.at(null);
    this.mesh(b, 'far', { bump: 0.4, terra: 1 }).frustumCulled = false;
  }
  // ---------- signs ----------
  placeSign(atlas, s, r) {
    const rel = (s.point - s.face + 4) % 4, f = DIRS[s.face], R = DIRS[(s.face + 1) % 4], txt = s.lie ? r.pick(['ZACH! TOTALLY!', 'SAFE AND FUN', 'FREE SNACKS', 'TRUST ME']) : r.pick(['ZACH', 'THIS WAY', 'ZACH WENT HERE', 'ZACH-ISH']); const uv = arrowUV(atlas, rel, txt, s.lie), ahead = !this.maze.open(s.x, s.z, s.face), X = s.x * P, Z = s.z * P, yaw = YAW[s.face];
    const b = this.signB || (this.signB = new Builder()); let px, pz, ry = yaw; if (ahead) { px = X + f[0] * 1.16; pz = Z + f[1] * 1.16; } else { const side = rel === 1 ? -1 : 1; px = X + f[0] * 0.95 + R[0] * side * 1.04; pz = Z + f[1] * 0.95 + R[1] * side * 1.04; ry = yaw - side * 0.42; }
    const c = new Builder(); props.signPost(c, this.decalB, mat(px, 0, pz, 0, ry, 0), ahead ? 1.24 : 0.86, ahead ? 0.62 : 0.43, uv, ahead ? 1.35 : 1.2); this.mesh(c, 'clay'); this.surfaces[0].circles.push([px, pz, 0.1]);
  }
  wallText(atlas, x, z, d, text) { if (!this.maze.get(x, z, d)) d = [0, 1, 2, 3].find(q => this.maze.get(x, z, q)); const uv = props.textSign(atlas, text), f = DIRS[d], b = new Builder(), M = mat(x * P + f[0] * 1.27, 1.55, z * P + f[1] * 1.27, 0, YAW[d], 0); b.add(lump(rbox(1.52, 0.8, 0.12, 0.06, 3), 0.02, 3, 1), M, '#A8502E', 0.06); props.decal(this.decalB, M.clone().multiply(mat(0, 0, 0.078)), 1.42, 0.71, uv); this.mesh(b, 'clay'); }
  tutorialSigns(atlas) { this.tut = atlas; }

  // ---------- links to other spaces ----------
  links() {
    this.portals = []; const S = this.surfaces[0]; (this.def.links || []).forEach((L, i) => {
      const door = (e, name) => { const [x, z] = e.cell, d = e.dir, p = new Portal(this, 0, x * P + DIRS[d][0] * HALF, 0, z * P + DIRS[d][1] * HALF, YAW[d], { name }); this.portals.push(p); this.doorMap.set(x + ',' + z + ',' + d, p); return p; };
      let a; if (L.from.hut) { const [hx, hz] = L.from.hut, X = (hx + 0.5) * P, Z = (hz + 0.5) * P; this.hut = [X, Z]; a = new Portal(this, 0, X, 0, Z + 1.05, 0, { name: 'a' + i, w: 1.15, h: 1.78 }); this.portals.push(a); this.buildHut(X, Z); S.rects.push([X - 1.05, Z - 1.05, X - 0.58, Z + 1.05, 0.25], [X + 0.58, Z - 1.05, X + 1.05, Z + 1.05, 0.25], [X - 1.05, Z - 1.05, X + 1.05, Z + 0.5, 0.25]); } else a = door(L.from, 'a' + i);
      a.link = { i, end: 'a', L }; const b = door(L.to, 'b' + i); b.link = { i, end: 'b', L };
    });
  }
  buildHut(X, Z) {
    const b = new Builder(); b.aoY = true; const at = (...a) => mat(X, 0, Z).multiply(mat(...a)), c = '#D98A4B'; for (const s of [-1, 1]) { b.add(lump(rbox(0.17, 1.95, 2.1, 0.07, 4), 0.05, 2.2, s), at(s * 0.965, 0.97, 0), c, 0.08); b.add(lump(rbox(0.46, 1.95, 0.18, 0.07, 3), 0.03, 2.4, s + 3), at(s * 0.80, 0.97, 0.96), c, 0.08); b.add(lump(rbox(0.14, 1.85, 0.16, 0.06, 3), 0.02, 3, s), at(s * 0.65, 0.92, 1.1), '#8BE04E', 0.15); }
    b.add(lump(rbox(2.1, 1.95, 0.17, 0.07, 4), 0.05, 2.2, 7), at(0, 0.97, -0.965), c, 0.08); b.add(lump(rbox(1.5, 0.2, 0.18, 0.06, 3), 0.02, 3), at(0, 1.88, 1.08), '#8BE04E', 0.15);
    b.add(lump(new THREE.SphereGeometry(1.5, 20, 8, 0, TAU, 0, Math.PI / 2), 0.09, 2.4, 5), at(0, 1.92, 0, 0, 0, 0, 1, 0.78, 1), '#7A5CC4', 0.14); for (let i = 0; i < 22; i++) b.add(lump(ball(0.13, 7, 5), 0.03, 4, i), at(Math.cos((i / 22) * TAU) * 1.47, 1.95, Math.sin((i / 22) * TAU) * 1.47), i % 2 ? '#9A7CE0' : '#6A4CB0', 0.14); for (let i = 0; i < 9; i++) b.add(ball(0.15, 9, 6), at(Math.cos(i * 2.4) * 0.35 * Math.sqrt(i), 1.95 + Math.sqrt(Math.max(0, 1 - (i * 0.1225) / 2.25)) * 1.17, Math.sin(i * 2.4) * 0.35 * Math.sqrt(i), 0, 0, 0, 1, 0.4, 1), '#FFF3DC', 0.16); b.add(lump(cyl(0.12, 0.15, 0.5, 8, 2), 0.02, 4), at(0.6, 2.95, -0.3, 0, 0, -0.12), '#A8502E', 0.08); this.mesh(b, 'clay');
  }

  // ---------- walk graph ----------
  nodePos(x, z) { const h = this.maze.haz(x, z); if (h && h.type === 'ledge') { const n = DIRS[(h.dir + 1) % 4]; return [x * P + n[0] * 0.8, z * P + n[1] * 0.8]; } return [x * P, z * P]; }
  buildNodes() {
    const m = this.maze; for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) if (m.region(x, z) !== '.') { const h = m.haz(x, z), [nx, nz] = this.nodePos(x, z), id = 'c' + m.id(x, z); const n = { id, s: 0, x: nx, z: nz, cell: [x, z], dead: h && (h.type === 'pit' || h.type === 'trap' || h.type === 'fakewell'), type: h && h.type }; if (h && (h.type === 'crusher' || h.type === 'vent')) { const d = DIRS[h.dir]; n.gate = [[x * P - d[0] * 1.72, z * P - d[1] * 1.72], [x * P + d[0] * 1.72, z * P + d[1] * 1.72]]; n.dir = h.dir; } if (this.def.well && x === this.def.well[0] && z === this.def.well[1]) n.goal = true; if (this.def.goal && x === this.def.goal[0] && z === this.def.goal[1]) n.goal = true; this.nodes.set(id, n); }
    if (this.hut) { const [X, Z] = this.hut, [hx, hz] = this.maze.def.links.find(l => l.from.hut).from.hut; this.nodes.set('hut', { id: 'hut', s: 0, x: X, z: Z + 2.1, links: ['c' + m.id(hx, hz + 1), 'c' + m.id(hx + 1, hz + 1), 'p:a' + m.def.links.findIndex(l => l.from.hut)] }); }
  }
  neighbors(id) {
    const n = this.nodes.get(id), out = []; if (!n) return out; if (n.links) return n.links; const [x, z] = n.cell, m = this.maze;
    for (let d = 0; d < 4; d++) { const w = m.get(x, z, d); if (!w) { const k = 'c' + m.id(x + DIRS[d][0], z + DIRS[d][1]); if (this.nodes.has(k)) out.push(k); } else if (w.t === 'door') { const p = this.doorAt(x, z, d); if (p) out.push('p:' + p.name); } }
    if (this.hut) { const h = this.nodes.get('hut'); if (h.links.includes(id)) out.push('hut'); } return out;
  }
  nearestNode(p) { const [x, z] = this.cellOf(p.x, p.z), id = 'c' + this.maze.id(clamp(x, 0, this.maze.W - 1), clamp(z, 0, this.maze.H - 1)); if (this.hut) { const h = this.nodes.get('hut'); if (Math.hypot(p.x - h.x, p.z - h.z) < 0.8) return 'hut'; } return this.nodes.has(id) ? id : null; }

  // ---------- skip chunks nobody can see: a fan of rays through open doors, water included ----------
  cull(x, z, all) {
    const m = this.maze, W = m.W, H = m.H, seen = this.seenC || (this.seenC = new Uint8Array(W * H)); if (all) { for (const c of this.chunks) c.me.visible = true; this.cullKey = -1; return; } seen.fill(0); const sx = x / P + 0.5, sz = z / P + 0.5;
    for (let i = 0; i < 120; i++) { const a = (i / 120) * TAU, dx = Math.cos(a), dz = Math.sin(a); let cx = Math.floor(sx), cz = Math.floor(sz), px = dx > 0 ? (cx + 1 - sx) / dx : (sx - cx) / -dx, pz = dz > 0 ? (cz + 1 - sz) / dz : (sz - cz) / -dz; const ix = 1 / Math.abs(dx || 1e-9), iz = 1 / Math.abs(dz || 1e-9);
      for (let k = 0; k < 24; k++) { if (cx < 0 || cz < 0 || cx >= W || cz >= H) break; seen[cz * W + cx] = 1; const d = px < pz ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0, w = m.get(cx, cz, d); if (w && w.t !== 'water') break; if (px < pz) { cx += dx > 0 ? 1 : -1; px += ix; } else { cz += dz > 0 ? 1 : -1; pz += iz; } } }
    for (const c of this.chunks) { let v = Math.hypot(Math.max(c.x0 - sx, 0, sx - c.x1), Math.max(c.z0 - sz, 0, sz - c.z1)) < 1.7; for (let zz = Math.max(0, c.z0); zz < Math.min(H, c.z1 + 1) && !v; zz++) for (let xx = Math.max(0, c.x0); xx < Math.min(W, c.x1 + 1); xx++) if (seen[zz * W + xx]) { v = true; break; } c.me.visible = v; }
  }

  // ---------- per frame ----------
  tick(dt, t, g) {
    const M = this._mm || (this._mm = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), e = this._e || (this._e = new THREE.Euler()), v = this._v || (this._v = new THREE.Vector3()), s = this._s || (this._s = new THREE.Vector3()), tt = onTwos(t);
    if (this.tokenMesh) { for (let i = 0; i < this.tokens.length; i++) { const k = this.tokens[i]; const c = k.got ? 0.0001 : 1; M.compose(v.set(k.x, 1.12 + Math.sin(tt * 2 + i) * 0.07, k.z), q.setFromEuler(e.set(0, tt * 1.6 + i, 0)), s.set(c, c, c)); this.tokenMesh.setMatrixAt(i, M); } this.tokenMesh.instanceMatrix.needsUpdate = true; }
    if (this.fish) { for (let i = 0; i < this.fishSpots.length; i++) { const [X, Z, o, ph, y, sp] = this.fishSpots[i], a = (tt * 0.35 * sp + ph) % TAU, along = Math.sin(a) * 1.05, dir = Math.cos(a) > 0 ? 0 : Math.PI; M.compose(v.set(X + (o ? 0 : along), y + Math.sin(tt * 1.3 + ph) * 0.12, Z + (o ? along : 0)), q.setFromEuler(e.set(0, (o ? -Math.PI / 2 : 0) + dir + Math.sin(tt * 9 + ph) * 0.22, 0)), s.set(1, 1, 1)); this.fish.setMatrixAt(i, M); } this.fish.instanceMatrix.needsUpdate = true; }
    for (const c of this.checks) { const ty = c.on ? 0 : -1.45; if (c.y !== ty) { c.y += clamp(ty - c.y, -dt * 3, dt * 3); c.mesh.position.y = Math.round(c.y * 12) / 12; } if (c.on) c.mesh.rotation.y = Math.sin(tt * 2.2) * 0.12; }
    if (this.shifts) this.tickShifts(dt, g); this.hazards.update(dt, t, g); this.cullT = (this.cullT || 0) - dt; if (this.cullT <= 0 || g.space !== this.lastSpace) { this.cullT = 0.12; this.lastSpace = g.space; if (g.space === this) this.cull(g.player.x, g.player.z, g.mode === 'menu' && !g.inXR); else if (g.portals.active?.to.space === this) { const o = g.portals.active.to; this.cull(o.x, o.z); } }
  }
  tickShifts(dt, g) {
    for (const w of this.shifts) { const ty = w.closed ? 0 : -3.2; if (w.y !== ty) { w.y += clamp(ty - w.y, -dt * 2.4, dt * 2.4); w.mesh.position.y = w.y; } }
    if (g.space !== this || g.mode !== 'play') return; this.shiftCool -= dt; if (this.shiftCool > 0) return; this.shiftCool = 0.5; const p = g.player, look = g.look;
    let best = null, bs = 1e9; for (const w of this.shifts) { if (w.y !== (w.closed ? 0 : -3.2)) continue; const dx = w.X - p.x, dz = w.Z - p.z, d = Math.hypot(dx, dz); if (d < 4.4 || d > 17) continue; if ((dx * look.x + dz * look.z) / d > 0.05) continue; const sc = d + (w.last || 0); if (sc < bs) { bs = sc; best = w; } }
    if (best && this.tryShift(best, g)) { best.last = (best.last || 0) + 12; this.shiftCool = 5; g.audio?.play('grind', 0.5, best.X, 1, best.Z); }
  }
  tryShift(w, g) {
    const m = this.maze, old = m.get(w.x, w.z, w.d); m.set(w.x, w.z, w.d, w.closed ? null : { t: 'shift', k: w.k }); const cell = this.cellOf(g.player.x, g.player.z), leg = m.legs.find(([a]) => m.region(...a) === m.region(...cell)); const bl = (x, z) => ['pit', 'trap', 'fakewell'].includes(m.haz(x, z)?.type);
    if (!leg || !m.path(cell, leg[1], bl) || !m.path(leg[0], leg[1], bl)) { m.set(w.x, w.z, w.d, old); return false; } w.closed = !w.closed; this.relight(w); return true;
  }
  relight(w) { const X = w.X, Z = w.Z, q = w.d === 2 ? [X - 1.4, Z - 0.42, X + 1.4, Z + 0.42] : [X - 0.42, Z - 1.4, X + 0.42, Z + 1.4]; this.fill(this.occ, ...q, w.closed ? 2.7 * 60 : 0); const k = this.lmK, c = (v, o) => Math.round((v - o) * k), R = 3.4; this.computeLight(Math.max(0, c(X - R, this.lmO[0])), Math.max(0, c(Z - R, this.lmO[1])), Math.min(LMN, c(X + R, this.lmO[0])), Math.min(LMN, c(Z + R, this.lmO[1]))); this.uploadLight(); }
}
const arrowUV = props.arrowSign;
