// The gallery: Zach's VR games and sites, hung as lit pictures. Walk onto the pad in front of one to open it.
import * as THREE from 'three';
import { canvas, canvasTexture, letters, letterWidth, wrapLetters } from './textures.js';
import { Builder, rbox, cyl, ball, lump, mat } from './geo.js';
import { P, DIRS, YAW } from './levels.js';
import { TAU } from './util.js';

const INK = '#2A1038';
// wall: [cell x, cell z, side]. Sides: 0 north, 1 east, 2 south, 3 west.
export const ART = [
  { wall: [0, 4, 3], tag: 'VR GAME', name: 'Lap Planet', img: 'lap', blurb: 'A whole living planet that fits in your lap. Poke a volcano, push a tornado, grow a garden.', cta: 'Play Lap Planet', url: 'https://playlapplanet.com/', bg: ['#16245E', '#2F6BFF'] },
  { wall: [0, 3, 3], tag: 'VR FIELD TRIPS', name: 'LookInsideVR', img: 'inside', blurb: 'VR field trips inside a human body, a volcano, a beehive and a hurricane.', cta: 'Ride inside', url: 'https://www.lookinsidevr.com/', bg: ['#5A1238', '#E8502E'] },
  { wall: [0, 2, 3], tag: 'VR GAME', name: 'SeatBreak', img: 'seat', blurb: 'Seated escape rooms, from kid-easy to a timed expert vault.', cta: 'Try to escape', url: 'https://www.seatbreak.com/', bg: ['#2B1458', '#7A5CC4'] },
  { wall: [0, 1, 3], tag: 'VR GAME', name: 'Attack of the AI', img: 'attack', blurb: 'A seated space battle among the real stars. Earth would like your help.', cta: 'Defend Earth', url: 'https://www.attackoftheaivr.com/', bg: ['#0E1030', '#3A2A78'] },
  { wall: [4, 4, 1], tag: 'VR GAME', name: 'CouchCape', img: 'cape', blurb: 'A hero adventure you fly from the couch. Hands only, no controllers.', cta: 'Grab a cape', url: 'https://www.couchcape.com/', bg: ['#123A7A', '#4CC9F0'] },
  { wall: [4, 3, 1], tag: 'VR WORLD', name: 'MyLifeVR', img: 'life', blurb: 'Live ten other lives: firefighter, surgeon, home builder and more.', cta: 'Swap lives', url: 'https://www.mylifevr.com/', bg: ['#6A2A12', '#FF9E5E'] },
  { wall: [4, 2, 1], tag: 'VR WORLD', name: 'World VR Mall', img: 'mall', blurb: 'A free 3D mall with real stores from around the world.', cta: 'Go shopping', url: 'https://worldvrmall.com/', bg: ['#5A1450', '#F27FB0'] },
  { wall: [4, 1, 1], tag: 'FLIGHT SIM', name: 'VR Flying Simulator', img: 'fly', blurb: 'A browser flight simulator with working cockpits.', cta: 'Take off', url: 'https://vrflyingsimulator.com/', bg: ['#0F3A5A', '#9ED8FF'] },
  { wall: [1, 0, 0], tag: 'WEBSITE', name: 'Eye To Ad Media', blurb: 'Websites, SEO and AI search for businesses. Since 2012.', cta: 'Visit eyetoad.com', url: 'https://eyetoad.com/', bg: ['#123A2A', '#8BE04E'] },
  { wall: [2, 0, 0], tag: 'HIRE ZACH', name: 'Need a game built?', blurb: 'VR, web or phone. Tell me what you are picturing.', cta: "Let's talk", url: '/video-game-developer/#talk', bg: ['#7A2A12', '#FFC21A'], big: true },
  { wall: [3, 0, 0], tag: 'WEBSITE', name: 'allofus.one', blurb: 'A social network with a feed, a 3D world and VR.', cta: 'Open allofus.one', url: 'https://allofus.one/?v=makers', bg: ['#1B1450', '#A98BDC'] },
  { wall: [1, 5, 2], tag: 'MORE', name: 'All projects', blurb: 'Everything else I have built, in one list.', cta: 'See the projects', url: '/projects/', bg: ['#3A1E5C', '#F7A8B8'] },
  { wall: [3, 5, 2], tag: 'EXIT', name: 'Back to the maze', blurb: 'Zach is still hiding in there somewhere.', cta: 'Main menu', exit: true, bg: ['#5A2A12', '#E8653F'] },
];

function paint(c, a, img) {
  const g = c.getContext('2d'), W = c.width, H = c.height, gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, a.bg[0]); gr.addColorStop(1, a.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const cx = img ? W * 0.26 : W / 2, halo = g.createRadialGradient(cx, H * 0.44, 10, cx, H * 0.44, img ? 250 : 420); halo.addColorStop(0, 'rgba(255,241,214,.42)'); halo.addColorStop(1, 'rgba(255,241,214,0)'); g.fillStyle = halo; g.fillRect(0, 0, W, H);
  if (img) g.drawImage(img, cx - 195, H * 0.44 - 195, 390, 390);
  const tx = img ? W * 0.5 : 60, tw = img ? W * 0.47 : W - 120, al = img ? 'left' : 'center', ax = img ? tx : W / 2; let y = img ? 70 : 96;
  letters(g, a.tag, ax, y, 25, '#FFE9B8', { align: al, body: true }); y += 56;
  let s = a.big ? 72 : 64; while (s > 26 && wrapLetters(a.name, s, tw).some(l => letterWidth(l, s) > tw)) s -= 2; let lines = wrapLetters(a.name, s, tw); while (lines.length > 2 && s > 26) { s -= 2; lines = wrapLetters(a.name, s, tw); }
  for (const l of lines) { letters(g, l, ax, y, s, '#FFF6E4', { align: al, outline: [INK, s * 0.2] }); y += s * 1.5; } y += 14;
  for (const l of wrapLetters(a.blurb, 30, tw, true)) { letters(g, l, ax, y, 30, '#FFF1D6', { align: al, body: true }); y += 50; }
  // the call to action sits in a squared tab along the bottom
  g.fillStyle = INK; g.fillRect(0, H - 86, W, 86); g.fillStyle = '#8BE04E'; g.fillRect(0, H - 86, W, 7); letters(g, 'STEP ON THE PAD: ' + a.cta.toUpperCase(), W / 2, H - 58, 25, '#8BE04E', { align: 'center' });
}

// Adds the pictures, frames and floor pads to a maze space. Returns the pads for the game to watch.
export function buildGallery(space) {
  const frame = new Builder(), pads = [], S = space.surfaces[0];
  for (const [i, a] of ART.entries()) {
    const [x, z, d] = a.wall, f = DIRS[d], w = 2.5, h = 1.875, wx = x * P + f[0] * 1.27, wz = z * P + f[1] * 1.27, M = (...q) => mat(wx, 1.72, wz, 0, YAW[d], 0).multiply(mat(...q));
    const c = canvas(800, 600); paint(c, a, null); const tex = canvasTexture(c, 8);
    if (a.img) { const im = new Image(); im.onload = () => { paint(c, a, im); tex.needsUpdate = true; }; im.src = '/images/mars/planet-' + a.img + '.webp'; }
    const pg = new THREE.PlaneGeometry(w, h); pg.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(16).fill(255), 4, true)); pg.applyMatrix4(M(0, 0, 0.09));
    const pm = space.mat('art' + i, { kind: 'unlit', map: tex }); pm.uniforms.uTint.value.set(0.9, 0.9, 0.9, 1); space.add(new THREE.Mesh(pg, pm));
    // a chunky frame with a lamp on top
    const col = i % 2 ? '#FFC21A' : '#F2A07A'; for (const s of [-1, 1]) { frame.add(lump(rbox(0.14, h + 0.3, 0.2, 0.05, 3), 0.015, 3, i + s), M(s * (w / 2 + 0.06), 0, 0.03), col, 0.3); frame.add(lump(rbox(w + 0.26, 0.14, 0.2, 0.05, 3), 0.015, 3, i * 3 + s), M(0, s * (h / 2 + 0.06), 0.03), col, 0.3); }
    frame.add(lump(rbox(w + 0.1, h + 0.1, 0.12, 0.05, 3), 0.01, 3, i), M(0, 0, -0.02), '#3A1E5C', 0.06);
    frame.add(lump(cyl(0.05, 0.05, 0.5, 7, 1), 0.01, 4, i), M(0, h / 2 + 0.3, 0.2, Math.PI / 2 - 0.5), '#8A5A68', 0.3); frame.add(ball(0.11, 9, 7), M(0, h / 2 + 0.2, 0.46), '#FFF3DC', 0.95);
    // the pad you stand on
    const px = x * P - f[0] * 0.25, pz = z * P - f[1] * 0.25, pc = a.exit ? '#FFB02E' : '#8BE04E'; frame.add(lump(cyl(0.62, 0.7, 0.07, 22, 1), 0.012, 3, i), mat(px, 0.035, pz), '#3A1E5C', 0.2); frame.add(cyl(0.5, 0.5, 0.03, 22, 1), mat(px, 0.085, pz), pc, 0.86);
    pads.push({ x: px, z: pz, art: a, armed: true });
  }
  // a ring of little lamps marks the middle of the room
  for (let k = 0; k < 10; k++) { const an = (k / 10) * TAU, cx = 2 * P + Math.cos(an) * 1.5, cz = 2.5 * P + Math.sin(an) * 1.5; frame.add(lump(cyl(0.07, 0.11, 0.42, 7, 1), 0.012, 4, k), mat(cx, 0.21, cz), '#7E3140', 0.1); frame.add(ball(0.1, 9, 7), mat(cx, 0.5, cz), k % 2 ? '#7FF5E6' : '#FFC21A', 0.92); S.circles.push([cx, cz, 0.14]); }
  space.mesh(frame, 'clay'); return pads;
}
