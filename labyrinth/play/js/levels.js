// Level plans and the maze generator. Pure logic, no rendering, so the solver can prove every level.
import { rng } from './util.js';

export const P = 3.6, T = 0.8, HALF = (P - T) / 2;
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];       // N E S W
export const YAW = [0, -Math.PI / 2, Math.PI, Math.PI / 2];   // yaw that faces each direction

const row = (s, n) => Array(n).fill(s);
export const LEVELS = {
  tutorial: {
    name: 'Boot camp', theme: 'noon', seed: 1, rows: ['AAA', '..A', '..A'], braid: 0, start: [0, 0, 1], goal: [2, 2], zones: () => 'clay', hearts: 3, onPath: [], pits: 0, tokens: 0, checkEvery: 0, signs: 0,
  },
  gallery: {
    name: 'The Gallery', theme: 'rose', seed: 77, gallery: true, rows: row('AAAAA', 6), braid: 0, start: [2, 5, 0], goal: [2, 0], rooms: [[0, 0, 5, 6]], zones: () => 'clay', hearts: 3, onPath: [], pits: 0, tokens: 0, checkEvery: 0, signs: 0, light: 'Every picture is something Zach built. Step on a pad to open it.',
  },
  easy: {
    name: 'Crash Site', blurb: 'Small, sunny and only slightly lethal.', theme: 'noon', seed: 351, rows: row('AAAAAAA', 7), braid: 0.35, start: [3, 6, 0], well: [3, 0], hearts: 3,
    rooms: [[2, 0, 3, 2]], zones: (x, z) => (z < 2 ? 'water' : x > 4 && z > 3 ? 'cactus' : x < 2 && z > 2 ? 'cactus' : 'clay'),
    onPath: ['boulder'], pits: 2, dead: [], tokens: 5, checkEvery: 7, signs: 9, lies: 0, light: 'Zach went in for a quick look. That was three snacks ago.',
  },
  medium: {
    name: 'Lava Works', blurb: 'Hot walls, bad floors, worse ceilings.', theme: 'forge', seed: 159, rows: row('AAAAAAAAAA', 10), braid: 0.22, start: [0, 9, 0], well: [9, 0], hearts: 3,
    rooms: [[4, 4, 2, 2], [8, 0, 2, 2]], zones: (x, z) => (x > 7 && z < 2 ? 'clay' : (x > 5 && z > 5) || (x < 4 && z < 4) ? 'lava' : (x + z) % 9 < 5 && z > 5 ? 'clay' : 'metal'),
    onPath: ['crumble', 'boulder', 'crusher', 'vent', 'crumble', 'boulder', 'crusher', 'ledge', 'vent'], pits: 4, dead: ['trap', 'trap'], tokens: 8, checkEvery: 8, signs: 6, lies: 0, light: 'Mind the walls. And the floor. Also the sky.',
  },
  hard: {
    name: 'The Upside-Down Hall', blurb: 'Your eyes are about to file a complaint.', theme: 'rose', seed: 321,
    rows: [...row('AAAABBBBCCCC', 5), ...row('DDDDEEEEEEEE', 5)], braid: 0.15, start: [0, 4, 0], well: [11, 5], hearts: 3,
    rooms: [[2, 0, 2, 2], [6, 7, 3, 3], [10, 5, 2, 2]], zones: (x, z) => (z < 5 ? (x < 4 ? 'ice' : x < 8 ? 'water' : 'cactus') : x < 4 ? 'ice' : x > 9 && z < 7 ? 'clay' : (x + z) % 5 < 3 ? 'water' : 'cactus'),
    links: [
      { space: 'hut', from: { hut: [2, 0], enter: 2 }, to: { cell: [4, 4], dir: 3 } },
      { space: 'stairs', from: { cell: [7, 0], dir: 0 }, to: { cell: [8, 4], dir: 3 } },
      { space: 'gravity', from: { cell: [11, 0], dir: 1 }, to: { cell: [3, 5], dir: 0 } },
      { space: 'corridor', from: { cell: [0, 9], dir: 3 }, to: { cell: [4, 7], dir: 3 } },
    ],
    anamorph: { room: [6, 7], good: [8, 8, 1], stand: [7, 8] },
    onPath: ['tree', 'crusher', 'tree', 'crumble', 'boulder', 'tree', 'ledge'], pits: 4, dead: ['trap', 'trap', 'trap'], tokens: 9, checkEvery: 7, signs: 4, lies: 0, light: 'Up is a suggestion. Down is a rumor.',
  },
  madness: {
    name: 'Madness', blurb: 'One life. Moving walls. Signs that lie to your face.', theme: 'dusk', seed: 104,
    rows: [...row('AAAAAAAAAAAAAAAA', 5), ...row('BBBBBBBBBBBBBBBB', 4), ...row('CCCCCCCCDDDDDDDD', 6)], braid: 0.3, start: [0, 4, 0], well: [15, 14], hearts: 1,
    rooms: [[14, 13, 2, 2], [8, 9, 3, 3], [7, 2, 2, 2], [6, 6, 2, 2]],
    zones: (x, z) => { const k = (Math.floor(x / 4) * 3 + Math.floor(z / 3) * 5) % 6; return ['ice', 'metal', 'lava', 'cactus', 'water', 'clay'][k]; },
    links: [
      { space: 'stairs', from: { cell: [15, 0], dir: 1 }, to: { cell: [15, 8], dir: 1 } },
      { space: 'gravity', from: { cell: [0, 5], dir: 3 }, to: { cell: [0, 14], dir: 3 }, variant: 1 },
      { space: 'corridor', from: { cell: [7, 9], dir: 0 }, to: { cell: [8, 14], dir: 2 } },
    ],
    anamorph: { room: [8, 9], good: [10, 10, 1], stand: [9, 10] },
    onPath: ['crusher', 'tree', 'crumble', 'boulder', 'vent', 'crusher', 'ledge', 'tree', 'crumble', 'vent', 'boulder', 'crusher', 'crumble', 'tree', 'boulder', 'vent', 'ledge', 'crusher', 'boulder', 'crumble'],
    pits: 9, dead: ['trap', 'trap', 'trap', 'trap'], fakeWells: 3, tokens: 12, checkEvery: 0, signs: 14, lies: 0.5, shifts: 14, light: 'Signs with mustaches lie. Walls move. Good luck in there.',
  },
};
export const ORDER = ['easy', 'medium', 'hard', 'madness'];

export class Maze {
  constructor(def) {
    this.def = def; this.W = def.rows[0].length; this.H = def.rows.length;
    this.v = new Array((this.W + 1) * this.H).fill(null); this.h = new Array(this.W * (this.H + 1)).fill(null);
    this.hazard = new Map(); this.doors = []; this.shift = null;
  }
  region(x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.H ? '.' : this.def.rows[z][x]; }
  id(x, z) { return z * this.W + x; }
  // wall object between a cell and its neighbor in direction d (null when open)
  get(x, z, d) { return d === 0 ? this.h[z * this.W + x] : d === 2 ? this.h[(z + 1) * this.W + x] : d === 1 ? this.v[z * (this.W + 1) + x + 1] : this.v[z * (this.W + 1) + x]; }
  set(x, z, d, w) { if (d === 0) this.h[z * this.W + x] = w; else if (d === 2) this.h[(z + 1) * this.W + x] = w; else if (d === 1) this.v[z * (this.W + 1) + x + 1] = w; else this.v[z * (this.W + 1) + x] = w; }
  open(x, z, d) { return !this.get(x, z, d); }
  exits(x, z) { let n = 0; for (let d = 0; d < 4; d++) if (this.open(x, z, d)) n++; return n; }
  cx(x) { return x * P; }
  inRoom(x, z) { return (this.def.rooms || []).some(r => x >= r[0] && z >= r[1] && x < r[0] + r[2] && z < r[1] + r[3]); }
  haz(x, z) { return this.hazard.get(this.id(x, z)); }
  // breadth-first path through open cells, stepping around the given cells
  path(a, b, blocked) {
    const W = this.W, s = this.id(...a), g = this.id(...b), from = new Map([[s, -1]]), q = [s];
    for (let i = 0; i < q.length; i++) {
      const c = q[i]; if (c === g) { const out = []; for (let k = g; k !== -1; k = from.get(k)) out.unshift([k % W, (k / W) | 0]); return out; }
      const x = c % W, z = (c / W) | 0;
      for (let d = 0; d < 4; d++) if (this.open(x, z, d)) { const nx = x + DIRS[d][0], nz = z + DIRS[d][1], n = this.id(nx, nz); if (this.region(nx, nz) === '.' || from.has(n) || (blocked && blocked(nx, nz))) continue; from.set(n, c); q.push(n); }
    }
    return null;
  }
  flood(a, blocked) { const seen = new Set([this.id(...a)]), q = [a]; while (q.length) { const [x, z] = q.pop(); for (let d = 0; d < 4; d++) if (this.open(x, z, d)) { const nx = x + DIRS[d][0], nz = z + DIRS[d][1], n = this.id(nx, nz); if (this.region(nx, nz) === '.' || seen.has(n) || (blocked && blocked(nx, nz))) continue; seen.add(n); q.push([nx, nz]); } } return seen; }
}

const FATAL = { pit: 1, trap: 1, fakewell: 1 };
export const fatal = m => (x, z) => !!FATAL[m.haz(x, z)?.type];

export function buildMaze(key, seedOverride) {
  const def = LEVELS[key], m = new Maze(def), r = rng(seedOverride ?? def.seed), { W, H } = m;
  m.key = key;
  const wt = (x, z) => ({ t: def.zones(Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, z))) });
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (m.region(x, z) !== '.') for (let d = 0; d < 4; d++) if (!m.get(x, z, d)) m.set(x, z, d, wt(x, z));
  // rooms open first, then a growing tree threads every region
  for (const [rx, rz, rw, rh] of def.rooms || []) for (let z = rz; z < rz + rh; z++) for (let x = rx; x < rx + rw; x++) { if (x < rx + rw - 1) m.set(x, z, 1, null); if (z < rz + rh - 1) m.set(x, z, 2, null); }
  const reserved = new Map(); // wall slots that must stay solid
  const keep = (c, d) => reserved.set(c[0] + ',' + c[1] + ',' + d, 1);
  const kept = (x, z, d) => reserved.has(x + ',' + z + ',' + d) || reserved.has((x + DIRS[d][0]) + ',' + (z + DIRS[d][1]) + ',' + ((d + 2) % 4));
  const an = def.anamorph; let anDoors = [];
  if (an) {
    // three ways out of the plaza, exactly one is right
    const [ax, az] = an.room; anDoors = [[ax + 2, az + 1, 1], [ax + 1, az, 0], [ax + 1, az + 2, 2]].filter(([x, z, d]) => m.region(x + DIRS[d][0], z + DIRS[d][1]) === m.region(x, z));
    for (let i = 0; i < 3; i++) for (const [x, z, d] of [[ax + i, az, 0], [ax + i, az + 2, 2], [ax, az + i, 3], [ax + 2, az + i, 1]]) keep([x, z], d);
    for (const [x, z, d] of anDoors) reserved.delete(x + ',' + z + ',' + d);
  }
  const seen = new Set();
  for (let sz = 0; sz < H; sz++) for (let sx = 0; sx < W; sx++) {
    if (m.region(sx, sz) === '.' || seen.has(m.id(sx, sz))) continue;
    const mark = (x, z) => { const add = [...m.flood([x, z])]; for (const c of add) if (!seen.has(c)) { seen.add(c); stack.push([c % W, (c / W) | 0]); } };
    const stack = []; const first = !([...seen].some(c => m.region(c % W, (c / W) | 0) === m.region(sx, sz)));
    if (!first) continue; mark(sx, sz);
    while (stack.length) {
      const i = r() < 0.72 ? stack.length - 1 : r.int(stack.length), [x, z] = stack[i];
      const opts = []; for (let d = 0; d < 4; d++) { const nx = x + DIRS[d][0], nz = z + DIRS[d][1]; if (m.region(nx, nz) === m.region(x, z) && !seen.has(m.id(nx, nz)) && !kept(x, z, d)) opts.push(d); }
      if (!opts.length) { stack.splice(i, 1); continue; }
      const d = r.pick(opts); m.set(x, z, d, null); mark(x + DIRS[d][0], z + DIRS[d][1]);
    }
  }
  // stops: every region walks from its way in to its way out
  const legs = []; let cur = [def.start[0], def.start[1]];
  const endCell = e => (e.hut ? [e.hut[0], e.hut[1] + 1] : e.cell);
  for (const L of def.links || []) { legs.push([cur, endCell(L.from), L]); cur = endCell(L.to); for (const e of [L.from, L.to]) if (e.cell) { keep(e.cell, e.dir); m.set(e.cell[0], e.cell[1], e.dir, { t: 'door', base: wt(...e.cell).t }); } }
  legs.push([cur, def.well || def.goal, null]); m.legs = legs;
  const special = new Set([m.id(def.start[0], def.start[1]), m.id(...(def.well || def.goal))]);
  for (const [a, b] of legs) { special.add(m.id(...a)); special.add(m.id(...b)); }
  // loosen a few dead ends into loops
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (m.region(x, z) !== '.' && m.exits(x, z) === 1 && !special.has(m.id(x, z)) && r() < def.braid) {
    const o = []; for (let d = 0; d < 4; d++) { const w = m.get(x, z, d); if (w && w.t !== 'door' && !kept(x, z, d) && m.region(x + DIRS[d][0], z + DIRS[d][1]) === m.region(x, z)) o.push(d); }
    if (o.length) m.set(x, z, r.pick(o), null);
  }
  if (an) {
    // wrong plaza exits become short lethal stubs; the right one leads on
    for (const [x, z, d] of anDoors) {
      const good = x === an.good[0] && z === an.good[1] && d === an.good[2], nx = x + DIRS[d][0], nz = z + DIRS[d][1];
      if (good) { m.set(x, z, d, null); continue; }
      m.set(x, z, d, null); for (let k = 0; k < 4; k++) if (k !== (d + 2) % 4 && !m.open(nx, nz, k)) continue; else if (k !== (d + 2) % 4) m.set(nx, nz, k, wt(nx, nz));
      m.hazard.set(m.id(nx, nz), { type: 'trap', stub: true, dir: d });
    }
    m.anDoors = anDoors;
  }
  // heal: closing stubs may have cut someone off, so reopen until each region is whole again
  const isStub = (x, z) => !!m.haz(x, z)?.stub;
  for (let guard = 0; guard < 50; guard++) {
    let fixed = false;
    for (const [a] of legs) {
      const ok = m.flood(a, isStub), reg = m.region(...a);
      for (let z = 0; z < H && !fixed; z++) for (let x = 0; x < W && !fixed; x++) if (m.region(x, z) === reg && !ok.has(m.id(x, z)) && !isStub(x, z)) {
        for (let d = 0; d < 4; d++) { const nx = x + DIRS[d][0], nz = z + DIRS[d][1]; const w = m.get(x, z, d); if (w && w.t !== 'door' && !kept(x, z, d) && m.region(nx, nz) === reg && ok.has(m.id(nx, nz))) { m.set(x, z, d, null); fixed = true; break; } }
      }
      if (fixed) break;
    }
    if (!fixed) break;
  }
  // hazards on the way, spaced so there is always a breather
  m.main = []; const onMain = new Set(); const paths = legs.map(([a, b]) => { const p = m.path(a, b, isStub); if (!p) throw new Error(key + ': region not solvable'); return p; });
  for (const p of paths) for (const c of p) { m.main.push(c); onMain.add(m.id(...c)); }
  const total = paths.reduce((s, p) => s + p.length, 0); m.solution = total;
  const slots = [];
  paths.forEach((p, k) => { for (let i = 2; i < p.length - 2; i++) {
    const [x, z] = p[i], a = p[i - 1], b = p[i + 1], straight = a[0] === b[0] || a[1] === b[1], d = DIRS.findIndex(q => q[0] === x - a[0] && q[1] === z - a[1]);
    const walls = m.exits(x, z) === 2 && !m.open(x, z, (d + 1) % 4) && !m.open(x, z, (d + 3) % 4), solid = [m.get(x, z, (d + 1) % 4), m.get(x, z, (d + 3) % 4)].every(w => w && w.t !== 'door');
    if (m.inRoom(x, z) || special.has(m.id(x, z))) continue; slots.push({ x, z, d, tight: straight && walls && solid, i, k });
  } });
  const want = def.onPath, used = []; let at = 0;
  for (let q = 0; q < want.length; q++) {
    const type = want[q], ideal = ((q + 0.5) / want.length) * slots.length; let best = null, bs = 1e9;
    for (let s = 0; s < slots.length; s++) {
      const c = slots[s]; if (m.haz(c.x, c.z)) continue; if (!c.tight) continue; // never where a player has to stop and think
      if (used.some(u => Math.abs(u.x - c.x) + Math.abs(u.z - c.z) < 2)) continue;
      const sc = Math.abs(s - ideal); if (sc < bs) { bs = sc; best = c; }
    }
    if (best) { used.push(best); m.hazard.set(m.id(best.x, best.z), { type, dir: best.d, phase: (q * 1.37) % 4 }); at++; }
  }
  m.placed = at;
  // wrong turns
  const from = m.flood([def.start[0], def.start[1]]);
  let ends = []; for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) if (m.region(x, z) !== '.' && m.exits(x, z) === 1 && !onMain.has(m.id(x, z)) && !special.has(m.id(x, z)) && !m.haz(x, z) && !m.inRoom(x, z)) ends.push([x, z]);
  r.shuffle(ends); const deadList = [...Array(def.pits).fill('pit'), ...def.dead || [], ...Array(def.fakeWells || 0).fill('fakewell')];
  const farEnds = ends.slice(); m.deadCount = ends.length;
  for (const t of deadList) { const c = farEnds.shift(); if (!c) break; m.hazard.set(m.id(...c), { type: t, dir: [0, 1, 2, 3].find(d => m.open(c[0], c[1], d)) }); }
  // tokens: leftover dead ends first, then side corridors, never past a hole
  m.tokens = []; const safe = new Set(); for (const [a] of legs) for (const c of m.flood(a, fatal(m))) safe.add(c);
  const spots = farEnds.concat(r.shuffle([...safe].map(c => [c % W, (c / W) | 0]).filter(c => !onMain.has(m.id(...c)))), r.shuffle(m.main.slice()));
  for (const c of spots) { if (m.tokens.length >= def.tokens) break; const id = m.id(...c); if (!safe.has(id) || m.haz(...c) || special.has(id) || m.tokens.some(t => t[0] === c[0] && t[1] === c[1]) || (an && c[0] === an.stand[0] && c[1] === an.stand[1]) || (def.links || []).some(L => L.from.hut && c[0] >= L.from.hut[0] && c[0] <= L.from.hut[0] + 1 && c[1] >= L.from.hut[1] && c[1] <= L.from.hut[1] + 1)) continue; m.tokens.push(c); }
  // checkpoints
  m.checks = []; if (def.checkEvery) paths.forEach((p, k) => { for (let i = k ? 1 : def.checkEvery; i < p.length - 1; i++) { const c = p[i]; if ((k && i === 1) || i % def.checkEvery === 0) { let j = i; while (j < p.length - 1 && (m.haz(...p[j]) || special.has(m.id(...p[j])) || m.inRoom(...p[j]))) j++; const q = p[j]; if (j < p.length - 1 && !m.checks.some(t => Math.abs(t[0] - q[0]) + Math.abs(t[1] - q[1]) < 3)) m.checks.push(q); } } });
  // signs at junctions
  m.signs = []; const next = new Map(); for (const p of paths) for (let i = 0; i < p.length - 1; i++) next.set(m.id(...p[i]), [p[i], p[i + 1], p[i - 1]]);
  const junk = [...next.values()].filter(([c, n, pv]) => (m.exits(...c) > 2 || (def.signs > 8 && !def.lies && pv && n[0] - c[0] !== c[0] - pv[0])) && !m.haz(...c) && !m.inRoom(...c) && !m.checks.some(t => t[0] === c[0] && t[1] === c[1]));
  const step = Math.max(1, junk.length / Math.max(1, def.signs));
  for (let q = 0; q < junk.length && m.signs.length < def.signs; q += step) {
    const [c, n, pv] = junk[Math.floor(q)], td = DIRS.findIndex(d => d[0] === n[0] - c[0] && d[1] === n[1] - c[1]);
    const inn = pv ? DIRS.findIndex(d => d[0] === c[0] - pv[0] && d[1] === c[1] - pv[1]) : td; let lie = r() < (def.lies || 0), point = td;
    if (lie) { const o = [0, 1, 2, 3].filter(d => m.open(c[0], c[1], d) && d !== td && d !== (inn + 2) % 4); if (o.length) point = r.pick(o); else lie = false; }
    m.signs.push({ x: c[0], z: c[1], face: inn, point, lie });
  }
  if (def.shifts) planShifts(m, def.shifts, r, onMain, paths, special);
  return m;
}

// Wandering walls: each has two homes. Moving between them can never seal the way out (checked again live).
function planShifts(m, count, r, onMain, paths, special) {
  m.shift = []; const near = (x, z) => m.main.some(c => Math.abs(c[0] - x) + Math.abs(c[1] - z) <= 2);
  const cand = []; for (let z = 0; z < m.H; z++) for (let x = 0; x < m.W; x++) for (const d of [1, 2]) {
    const nx = x + DIRS[d][0], nz = z + DIRS[d][1]; if (m.region(nx, nz) !== m.region(x, z) || m.inRoom(x, z) || m.inRoom(nx, nz) || !near(x, z)) continue;
    if ([[x, z], [nx, nz]].some(c => special.has(m.id(...c)) || m.haz(...c) || m.signs.some(s => s.x === c[0] && s.z === c[1]))) continue; cand.push([x, z, d]);
  }
  r.shuffle(cand); const used = [];
  const far = c => used.every(u => Math.abs(u[0] - c[0]) + Math.abs(u[1] - c[1]) > 1);
  for (const c of cand) {
    if (m.shift.length >= count) break; if (!far(c)) continue; const [x, z, d] = c; const w = m.get(x, z, d); if (w && w.t === 'door') continue;
    if (w) { m.shift.push({ x, z, d, closed: true }); m.set(x, z, d, { t: 'shift', k: m.shift.length - 1 }); used.push(c); }
    else { m.set(x, z, d, { t: 'shift', k: m.shift.length }); if (allLegs(m)) { m.shift.push({ x, z, d, closed: false }); used.push(c); } m.set(x, z, d, null); }
  }
}
export function allLegs(m) { return m.legs.every(([a, b]) => m.path(a, b, fatal(m))); }

// The proof: every leg has a safe route that only crosses hazards you can outlast.
export function solve(m) {
  const out = { cells: 0, ok: true, legs: [] };
  for (const [a, b, L] of m.legs) { const p = m.path(a, b, fatal(m)); if (!p) { out.ok = false; continue; } out.cells += p.length; out.legs.push([p.length, L ? L.space : 'well']); }
  out.meters = Math.round(out.cells * P); return out;
}
