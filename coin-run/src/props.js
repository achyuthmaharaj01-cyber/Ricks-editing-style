// props.js — procedural 3D props for this script (built fresh from the visual bible)
import * as THREE from 'three';
import { mergeGeometries } from '../lib/three/utils/BufferGeometryUtils.js';
import { TEX, mat, iceMat, add, group, boxUV, roundBox, rng, ctex, shadeHex, signTex, noiseOverlay, lerp } from './kit.js';

const merge = (geos) => mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)), false);
const tr = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); g.applyMatrix4(m); return g; };

// ---------- terrain: displaced plane, height fn(x,z) ----------
export function terrain(parent, { size = 160, seg = 160, height, material }) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); const m = add(parent, g, material, [0, 0, 0], { cast: false }); return m;
}
export const hnoise = (x, z, seed = 0) => { const s = (a, b) => Math.sin(a * 1.7 + b * .3 + seed) * Math.cos(b * 1.3 - a * .4 + seed * 2); return s(x * .05, z * .05) * 1.0 + s(x * .13, z * .11) * .35 + s(x * .37, z * .41) * .08; };

// ---------- trees ----------
export function pines(parent, spots, { seed = 1, snow = true } = {}) {
  const r = rng(seed), green = [], white = [], trunk = [];
  const jag = (g, amp, rr) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const a = Math.atan2(z, x), d = Math.hypot(x, z); if (d > .05) { const k = 1 + Math.sin(a * 11 + rr) * amp + Math.sin(a * 23 + rr * 3) * amp * .5; p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, y - (d / (rr + 1e-3)) * 0 - Math.max(0, Math.sin(a * 11 + rr)) * amp * .6); } } g.computeVertexNormals(); return g; };
  for (const [x, z, s0] of spots) {
    const s = s0 * (.8 + r() * .5), y = 0, tiers = 6;
    trunk.push(tr(new THREE.CylinderGeometry(.1 * s, .2 * s, 2 * s, 7), x, y + 1 * s, z));
    for (let k = 0; k < tiers; k++) {
      const rr = (1.75 - k * .26) * s, hh = 1.35 * s, yy = y + (1.0 + k * .78) * s, rot = r() * 6;
      green.push(tr(jag(new THREE.ConeGeometry(rr, hh, 22, 2, true), .12, rot), x, yy + hh / 2, z, 0, rot, 0));
      if (snow) white.push(tr(jag(new THREE.ConeGeometry(rr * .82, hh * .5, 22, 1, true), .14, rot + 1), x, yy + hh * .8, z, 0, rot, 0));
    }
    green.push(tr(new THREE.ConeGeometry(.35 * s, 1 * s, 10), x, y + (1 + tiers * .78) * s + .3 * s, z));
  }
  const gm = add(parent, merge(green), mat('cloth', { color: '#2a4636', roughness: .9, side: THREE.DoubleSide }));
  if (snow) add(parent, merge(white), mat('snow', { color: '#f6f9ff', side: THREE.DoubleSide }));
  add(parent, merge(trunk), mat('wood', { color: '#4a3424' }));
  return gm;
}
export function birches(parent, spots, { seed = 2 } = {}) {
  const r = rng(seed), trunks = [], twigs = [];
  const branch = (x, y, z, len, rad, ax, az, depth) => {
    const g = new THREE.CylinderGeometry(rad * .6, rad, len, 5); g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(ax, 0, az)); g.applyQuaternion(q); g.translate(x, y, z);
    (depth === 0 ? trunks : twigs).push(g);
    if (depth < 3) { const tip = new THREE.Vector3(0, len, 0).applyQuaternion(q).add(new THREE.Vector3(x, y, z)); const n = depth === 0 ? 5 : 3;
      for (let i = 0; i < n; i++) { const f = depth === 0 ? .45 + i * .11 : 1; const p = new THREE.Vector3(0, len * f, 0).applyQuaternion(q).add(new THREE.Vector3(x, y, z));
        branch(depth === 0 ? p.x : tip.x, depth === 0 ? p.y : tip.y, depth === 0 ? p.z : tip.z, len * (.45 + r() * .2), rad * .55, ax + (r() - .5) * 1.4, az + (r() - .5) * 1.6 + (i % 2 ? .5 : -.5), depth + 1); } }
  };
  for (const [x, z, s] of spots) branch(x, 0, z, 4.5 * s, .14 * s, (r() - .5) * .1, (r() - .5) * .12, 0);
  add(parent, merge(trunks), mat('wood', { map: TEX.bark('#ece8de'), roughness: .8 }));
  add(parent, merge(twigs), mat('wood', { color: '#3a2c26', roughness: .9 }), [0, 0, 0], { cast: false });
}
export function palm(parent, x, z, { h = 7, lean = .25, seed = 1, rot = 0 } = {}) {
  const r = rng(seed), G = group(parent, [x, 0, z], [0, rot, 0]), segs = [];
  let px = 0, py = 0; const n = 14;
  for (let i = 0; i < n; i++) { const t = i / n, nx = Math.sin(t * 1.3) * lean * h * .5, ny = (i + 1) / n * h; const g = new THREE.CylinderGeometry(.16 - t * .05, .19 - t * .05, h / n * 1.05, 8); g.translate(0, h / n / 2, 0); const a = Math.atan2(nx - px, h / n); g.rotateZ(-a); g.translate(px, py, 0); segs.push(g); px = nx; py = ny; }
  add(G, merge(segs), mat('wood', { map: ctex('palmbark', 128, 256, (c, w, hh) => { c.fillStyle = '#8a6a48'; c.fillRect(0, 0, w, hh); for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(60,40,25,.6)'; c.fillRect(0, i * 16, w, 4); c.fillStyle = 'rgba(200,170,120,.25)'; c.fillRect(0, i * 16 + 5, w, 3); } }, { repeat: [1, 3] }), roughness: .85 }));
  const leafTex = ctex('palmleaf', 256, 512, (c, w, hh) => { c.clearRect(0, 0, w, hh); c.fillStyle = '#3f8a3a'; c.strokeStyle = '#2a6a2c'; for (let i = 0; i < 26; i++) { const y = 20 + i * 18, l = (1 - Math.abs(i - 13) / 15) * 120; c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(w / 2 - l * .6, y + 4, w / 2 - l, y + 26); c.lineTo(w / 2, y + 12); c.fill(); c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(w / 2 + l * .6, y + 4, w / 2 + l, y + 26); c.lineTo(w / 2, y + 12); c.fill(); } c.fillStyle = '#6a5a2a'; c.fillRect(w / 2 - 3, 0, 6, hh); }, { srgb: true });
  const lm = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: .4, side: THREE.DoubleSide, roughness: .7, color: '#ffffff' });
  const crown = group(G, [px, py, 0]);
  for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(1.1, 3.4, 1, 6); g.translate(0, 1.7, 0); const pa = g.attributes.position; for (let k = 0; k < pa.count; k++) { const y = pa.getY(k); pa.setZ(k, -Math.pow(y / 3.4, 2) * 1.6); } g.computeVertexNormals(); g.rotateX(-1.0 - r() * .3); g.rotateY(i / 9 * Math.PI * 2 + r() * .3); const m = add(crown, g, lm); m.userData.sway = r() * 6; }
  for (let i = 0; i < 4; i++) add(crown, new THREE.SphereGeometry(.16, 8, 6), mat('wood', { color: '#6a4a22' }), [Math.cos(i * 1.6) * .22, -.2, Math.sin(i * 1.6) * .22]);
  G.userData.crown = crown; return G;
}

// ---------- buildings ----------
export function gableHouse(parent, pos, { w = 6, d = 5, h = 3, roof = '#6a3a2a', wall = TEX.planks('#c9b28c', 7, 8), snow = false, rot = 0, windows = 2, door = true, chimney = true, wallColor = '#ffffff' } = {}) {
  const G = group(parent, pos, [0, rot, 0]);
  add(G, boxUV(w, h, d, 2), mat('wood', { map: wall, color: wallColor }), [0, h / 2, 0]);
  const rh = h * .55, slope = Math.hypot(w / 2, rh);
  const rm = mat('wood', { map: TEX.planks(roof, 9, 10), roughness: .8 });
  for (const s of [-1, 1]) { const p = add(G, boxUV(slope + .4, .12, d + .5, 2), rm, [s * w / 4, h + rh / 2, 0], { rot: [0, 0, -s * Math.atan2(rh, w / 2)] }); if (snow) add(G, boxUV(slope + .3, .1, d + .45, 2), mat('snow'), [s * w / 4 - s * .02, h + rh / 2 + .1, 0], { rot: [0, 0, -s * Math.atan2(rh, w / 2)] }); }
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)]);
  for (const s of [-1, 1]) add(G, new THREE.ShapeGeometry(tri), mat('wood', { map: wall, side: THREE.DoubleSide, color: wallColor }), [0, h, s * d / 2]);
  const winM = mat('glass', { color: '#ffd9a0', emissive: '#ffb860', emissiveIntensity: .0, transparent: false, opacity: 1, roughness: .2 });
  for (let i = 0; i < windows; i++) { const x = -w / 2 + (i + 1) * w / (windows + 1); add(G, new THREE.BoxGeometry(.8, 1, .08), winM, [x, h * .55, d / 2 + .03]); add(G, new THREE.BoxGeometry(1, 1.2, .06), mat('wood', { color: '#f2ead8' }), [x, h * .55, d / 2 + .01]); }
  if (door) add(G, new THREE.BoxGeometry(1, 2, .1), mat('wood', { map: TEX.planks('#5a3a24', 4, 5) }), [w * .3, 1, d / 2 + .04]);
  if (chimney) add(G, boxUV(.6, 1.6, .6, 1), mat('stone', { map: TEX.stone('#8a5a48', 9, 3, 6, '#5a4038') }), [-w * .25, h + rh * .7, 0]);
  G.userData.win = winM; return G;
}
export function fence(parent, from, to, { n = 10, color = '#6b4c34', h = 1.1 } = {}) {
  const geos = []; const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); geos.push(tr(new THREE.BoxGeometry(.12, h, .12), p.x, h / 2, p.z, 0, 0, (i * 37 % 7 - 3) * .01)); }
  const len = a.distanceTo(b), mid = a.clone().lerp(b, .5), ang = Math.atan2(b.x - a.x, b.z - a.z);
  for (const y of [h * .4, h * .8]) geos.push(tr(new THREE.BoxGeometry(.06, .12, len), mid.x, y, mid.z, 0, ang, 0));
  add(parent, merge(geos), mat('wood', { color, roughness: .85 }));
}

// ---------- small props ----------
export function crate(parent, pos, s = .7, rot = 0, color = '#a87a4a') { const g = group(parent, pos, [0, rot, 0]); add(g, roundBox(s, s, s, .02), mat('wood', { map: TEX.planks(color, 13, 4) }), [0, s / 2, 0]); for (const y of [.08, s - .08]) add(g, boxUV(s + .03, .07, s + .03, 1), mat('wood', { color: shadeHex(color, .7) }), [0, y, 0]); return g; }
export function barrel(parent, pos, s = 1, color = '#8a5a34') {
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2((.32 + Math.sin(t * Math.PI) * .07) * s, t * .95 * s)); }
  const g = group(parent, pos); add(g, new THREE.LatheGeometry(pts, 20), mat('wood', { map: TEX.planks(color, 17, 1), roughness: .7 }), [0, 0, 0]);
  for (const y of [.12, .48, .83]) add(g, new THREE.TorusGeometry((.34 + (y > .3 && y < .6 ? .05 : .02)) * s, .018 * s, 6, 24), mat('iron'), [0, y * s, 0], { rot: [Math.PI / 2, 0, 0] });
  add(g, new THREE.CircleGeometry(.33 * s, 20), mat('wood', { color: shadeHex(color, .8) }), [0, .95 * s, 0], { rot: [-Math.PI / 2, 0, 0] }); return g;
}
export function iceBlock(parent, pos, size = [.6, .45, .6], o = {}) { const m = add(parent, roundBox(size[0], size[1], size[2], .03, 2), o.material || iceMat(o), [pos[0], pos[1] + size[1] / 2, pos[2]], { rot: o.rot }); return m; }
export function bollard(parent, pos) { const g = group(parent, pos); add(g, new THREE.CylinderGeometry(.18, .22, .7, 14), mat('iron', { color: '#2a2a2e' }), [0, .35, 0]); add(g, new THREE.CylinderGeometry(.26, .2, .1, 14), mat('iron', { color: '#2a2a2e' }), [0, .72, 0]); add(g, new THREE.TorusGeometry(.24, .05, 6, 18), mat('wood', { map: TEX.rope() }), [0, .25, 0], { rot: [Math.PI / 2, 0, 0] }); return g; }
export function ropeCoil(parent, pos, r = .35) { const g = group(parent, pos); for (let i = 0; i < 4; i++) add(g, new THREE.TorusGeometry(r - i * .015, .035, 6, 22), mat('cloth', { map: TEX.rope(), color: '#d8b07a' }), [0, .035 + i * .06, 0], { rot: [Math.PI / 2, 0, 0] }); return g; }
export function lantern(parent, pos, on = true) { const g = group(parent, pos); add(g, new THREE.CylinderGeometry(.09, .11, .04, 8), mat('iron'), [0, 0, 0]); const glass = add(g, new THREE.CylinderGeometry(.08, .08, .2, 8), new THREE.MeshStandardMaterial({ color: '#ffe0a0', emissive: '#ffb050', emissiveIntensity: on ? 4 : 0, roughness: .2 }), [0, .12, 0]); add(g, new THREE.ConeGeometry(.11, .1, 8), mat('iron'), [0, .27, 0]); add(g, new THREE.TorusGeometry(.05, .01, 4, 10), mat('iron'), [0, .35, 0]); g.userData.glass = glass; return g; }
export function wheelbarrow(parent, pos, rot = 0, load = '#d8a865') {
  const g = group(parent, pos, [0, rot, 0]); const w = mat('wood', { map: TEX.planks('#8a5a34', 23, 3) });
  const tray = new THREE.CylinderGeometry(.55, .38, .35, 4, 1, true); tray.rotateY(Math.PI / 4); tray.scale(1, 1, 1.4); add(g, tray, mat('wood', { map: TEX.planks('#9a6a3c', 23, 3), side: THREE.DoubleSide }), [0, .55, 0]);
  add(g, new THREE.SphereGeometry(.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('cloth', { map: TEX.sawdust(), color: load }), [0, .6, 0], { scale: [1, .5, 1.3] });
  add(g, new THREE.TorusGeometry(.22, .05, 8, 18), mat('iron', { color: '#3a3a3a' }), [0, .22, .75], { rot: [0, Math.PI / 2, 0] });
  for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(.06, .06, 1.8), w, [s * .3, .45, -.2], { rot: [-.12, 0, 0] }); add(g, new THREE.BoxGeometry(.05, .4, .05), w, [s * .3, .2, -.3]); }
  return g;
}
// cross-section ice house: shell planks, thick sawdust walls, stacked ice blocks inside
export function iceHouse(parent, pos, { w = 9, d = 7, h = 5, cut = true, rot = 0 } = {}) {
  const G = group(parent, pos, [0, rot, 0]); const plank = mat('wood', { map: TEX.planks('#7a5232', 29, 10) }), saw = mat('cloth', { map: TEX.sawdust(), roughness: 1, color: '#f0d9b0' });
  const wt = .7;
  // back + sides (full)
  add(G, boxUV(w, h, .15, 2), plank, [0, h / 2, -d / 2]);
  for (const s of [-1, 1]) add(G, boxUV(.15, h, d, 2), plank, [s * w / 2, h / 2, 0]);
  // sawdust fill walls (inner)
  add(G, boxUV(w - .3, h - .4, wt, 1), saw, [0, h / 2 - .2, -d / 2 + .08 + wt / 2], { cast: false });
  for (const s of [-1, 1]) add(G, boxUV(wt, h - .4, d - .3, 1), saw, [s * (w / 2 - .08 - wt / 2), h / 2 - .2, 0], { cast: false });
  add(G, boxUV(w - .3, .5, d - .3, 1), saw, [0, .25, 0], { cast: false });
  // front wall: cut away window in middle section
  const fw = mat('wood', { map: TEX.planks('#7a5232', 29, 10) });
  if (cut) {
    const cw = w * .55, sideW = (w - cw) / 2;
    for (const s of [-1, 1]) add(G, boxUV(sideW, h, .15, 2), fw, [s * (cw / 2 + sideW / 2), h / 2, d / 2]);
    add(G, boxUV(cw, h * .2, .15, 2), fw, [0, h * .9, d / 2]);
    // jagged cut edges: sawdust cross-section strip
    for (const s of [-1, 1]) add(G, boxUV(.12, h * .8, wt + .15, 1), mat('wood', { color: '#5a3a22' }), [s * cw / 2, h * .4, d / 2 - wt / 2]);
  } else add(G, boxUV(w, h, .15, 2), fw, [0, h / 2, d / 2]);
  // ice blocks stacked with sawdust gaps
  const im = iceMat({ opacity: .92, glow: .3 }); const bs = .62, gap = .12; const blocks = [];
  const nx = Math.floor((w - 2 * wt - .4) / (bs + gap)), nz = Math.floor((d - 2 * wt - .4) / (bs + gap)), ny = Math.floor((h - 1.2) / (bs * .75 + gap));
  const geo = roundBox(bs, bs * .75, bs, .03, 1);
  for (let iy = 0; iy < ny; iy++) for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const x = (ix - (nx - 1) / 2) * (bs + gap), z = (iz - (nz - 1) / 2) * (bs + gap) - .1, y = .55 + iy * (bs * .75 + gap) + bs * .375;
    blocks.push(add(G, geo, im, [x, y, z], { cast: false }));
  }
  // sawdust layers between rows (thin slabs)
  for (let iy = 0; iy <= ny; iy++) add(G, boxUV(w - 2 * wt - .2, .05, d - 2 * wt - .3, 1), saw, [0, .52 + iy * (bs * .75 + gap) - gap / 2 + .02, -.1], { cast: false });
  // roof
  const rh = 2, slope = Math.hypot(w / 2, rh); const rm = mat('wood', { map: TEX.planks('#5a3a2a', 31, 10) });
  for (const s of [-1, 1]) { add(G, boxUV(slope + .5, .14, d + .6, 2), rm, [s * w / 4, h + rh / 2, 0], { rot: [0, 0, -s * Math.atan2(rh, w / 2)] }); add(G, boxUV(slope + .4, .12, d + .5, 2), mat('snow'), [s * w / 4, h + rh / 2 + .12, 0], { rot: [0, 0, -s * Math.atan2(rh, w / 2)] }); }
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rh)]);
  for (const s of [-1, 1]) add(G, new THREE.ShapeGeometry(tri), mat('wood', { map: TEX.planks('#7a5232', 29, 10), side: THREE.DoubleSide }), [0, h, s * d / 2]);
  G.userData.blocks = blocks; return G;
}

// ---------- the brig "FAVORITE" ----------
export function brig(parent, pos, rot = 0, { sails = true, name = 'FAVORITE', snow = false } = {}) {
  const G = group(parent, pos, [0, rot, 0]); const L = 16, B = 4.4, D = 2.6;
  // hull from lathe-ish profile: extrude a deck outline, taper to keel
  const sh = new THREE.Shape(); sh.moveTo(-L / 2, 0); sh.quadraticCurveTo(-L / 2 + .5, B / 2, -L / 4, B / 2); sh.lineTo(L / 4, B / 2); sh.quadraticCurveTo(L / 2 - .5, B / 2.2, L / 2 + .6, 0); sh.quadraticCurveTo(L / 2 - .5, -B / 2.2, L / 4, -B / 2); sh.lineTo(-L / 4, -B / 2); sh.quadraticCurveTo(-L / 2 + .5, -B / 2, -L / 2, 0);
  const hg = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: true, bevelThickness: .4, bevelSize: .3, bevelSegments: 3, curveSegments: 16 });
  hg.rotateX(-Math.PI / 2); // extrude along +y
  const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = THREE.MathUtils.clamp(y / D, 0, 1); const taper = .55 + .45 * Math.pow(k, .6); p.setZ(i, p.getZ(i) * taper); p.setX(i, p.getX(i) * (.85 + .15 * k)); }
  hg.computeVertexNormals(); hg.translate(0, -1.6, 0);
  const hullTex = ctex('hull', 1024, 256, (c, w, h) => { c.fillStyle = '#2a1f1a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#3a2a20' : '#33251c'; c.fillRect(0, i * h / 12, w, h / 12 - 2); } c.fillStyle = '#d8c48a'; c.fillRect(0, h * .2, w, 10); c.fillStyle = '#7a2a22'; c.fillRect(0, h * .26, w, 18); noiseOverlay(c, w, h, .1); }, { repeat: [1, 1] });
  add(G, hg, mat('wood', { map: hullTex, roughness: .6 }));
  // deck
  const dg = new THREE.ShapeGeometry(sh, 16); dg.rotateX(-Math.PI / 2); dg.scale(.97, 1, .97); add(G, dg, mat('wood', { map: TEX.planks('#b08858', 37, 20), roughness: .7 }), [0, D - 1.6 + .41, 0]);
  // rails
  const rail = mat('wood', { color: '#5a3a24' });
  for (const s of [-1, 1]) add(G, new THREE.BoxGeometry(L * .78, .5, .12), rail, [-.3, D - 1.6 + .65, s * (B / 2 - .1)]);
  // name board
  const nb = add(G, new THREE.PlaneGeometry(3.4, .55), new THREE.MeshStandardMaterial({ map: signTex(name, { w: 600, h: 100, bg: '#1d1712', fg: '#e8c46a', font: 'bold 70px Georgia', border: '#0d0a08' }), roughness: .5 }), [-L / 2 + 2.6, D - 1.6 - .3, B / 2 + .02], { rot: [0, -.25, 0] });
  // masts + yards + sails
  const mastM = mat('wood', { color: '#6a4a2c' }); const sailTex = TEX.canvasCloth('#efe6cf', '#d8cba8');
  G.userData.sails = [];
  for (const [mx, mh] of [[-2.8, 13], [2.4, 14]]) {
    add(G, new THREE.CylinderGeometry(.12, .2, mh, 10), mastM, [mx, D - 1.6 + mh / 2, 0]);
    for (let k = 0; k < 3; k++) {
      const yy = D - 1.6 + 3.5 + k * 3.3, ww = 6.5 - k * 1.4;
      add(G, new THREE.CylinderGeometry(.06, .06, ww, 6), mastM, [mx, yy + 2.4, 0], { rot: [Math.PI / 2, 0, 0] });
      if (sails) { const sg = new THREE.PlaneGeometry(ww * .95, 2.6, 8, 4); const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, (1 - Math.pow(x / (ww / 2), 2)) * .55 * (1 - (y + 1.3) / 5.2)); } sg.computeVertexNormals();
        const sm = add(G, sg, new THREE.MeshStandardMaterial({ map: sailTex, side: THREE.DoubleSide, roughness: .9 }), [mx + .25, yy + 1.1, 0], { rot: [0, Math.PI / 2, 0] }); G.userData.sails.push(sm); }
    }
  }
  // bowsprit + rigging lines
  add(G, new THREE.CylinderGeometry(.08, .12, 6, 8), mastM, [L / 2 + 2, D - 1.6 + 1.2, 0], { rot: [0, 0, -Math.PI / 2 + .25] });
  const lines = []; const tops = [[-2.8, D - 1.6 + 13], [2.4, D - 1.6 + 14]];
  for (const [mx, top] of tops) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) lines.push(new THREE.Vector3(mx, top - k * 2.5, 0), new THREE.Vector3(mx - 1.5 + k * .8, D - 1.6 + .7, s * (B / 2)));
  lines.push(new THREE.Vector3(2.4, D - 1.6 + 14, 0), new THREE.Vector3(L / 2 + 4.5, D - 1.6 + 2, 0), new THREE.Vector3(-2.8, D - 1.6 + 13, 0), new THREE.Vector3(2.4, D - 1.6 + 9, 0));
  const lg = new THREE.BufferGeometry().setFromPoints(lines); G.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#2a2018' })));
  if (snow) add(G, dg.clone(), mat('snow', { color: '#eef4ff', roughness: .9 }), [0, D - 1.6 + .44, 0], { scale: [.6, 1, .5] });
  // flag
  const flagTex = ctex('usflag1806', 256, 160, (c, w, h) => { for (let i = 0; i < 15; i++) { c.fillStyle = i % 2 ? '#f4f0e6' : '#b8302a'; c.fillRect(0, i * h / 15, w, h / 15 + 1); } c.fillStyle = '#26326a'; c.fillRect(0, 0, w * .42, h * .53); c.fillStyle = '#fff'; for (let i = 0; i < 15; i++) { c.beginPath(); c.arc(10 + (i % 5) * 20, 12 + Math.floor(i / 5) * 25, 3.5, 0, 7); c.fill(); } });
  const fg = new THREE.PlaneGeometry(1.8, 1.1, 8, 1); const flag = add(G, fg, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: .9 }), [-L / 2 - .2, D - 1.6 + 3.8, 0]); add(G, new THREE.CylinderGeometry(.03, .03, 3, 6), mastM, [-L / 2 + .6, D - 1.6 + 2.4, 0]);
  G.userData.flag = flag; G.userData.flagBase = Float32Array.from(fg.attributes.position.array);
  return G;
}
export function waveFlag(G, t) { const f = G.userData.flag; if (!f) return; const p = f.geometry.attributes.position, b = G.userData.flagBase; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 3 - t * 6) * .12 * (x + .9)); p.setX(i, b[i * 3] - .9 - .0); } p.needsUpdate = true; }

// ---------- water plane with animated waves (shader on standard material) ----------
export function water(parent, { size = 400, color = '#2a6f8a', deep = '#0f3a52', y = 0, rough = .08, amp = .08, foam = 0 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: .0, envMapIntensity: 1.2, normalMap: TEX.water(), normalScale: new THREE.Vector2(.6, .6) });
  m.normalMap.repeat.set(size / 6, size / 6);
  const u = { wt: { value: 0 }, deep: { value: new THREE.Color(deep) }, amp: { value: amp } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW = (modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wt, amp; uniform vec3 deep; varying vec3 vW;')
      .replace('#include <normal_fragment_maps>', `
        vec2 q = vW.xz; float t = wt;
        vec2 gr = vec2(0.);
        gr += vec2(.7,.3)*cos(dot(q, vec2(.7,.3))*1.1 + t*1.3)*1.0;
        gr += vec2(-.4,.9)*cos(dot(q, vec2(-.4,.9))*1.9 + t*1.9)*.6;
        gr += vec2(.9,-.5)*cos(dot(q, vec2(.9,-.5))*3.7 + t*2.7)*.35;
        gr += vec2(.2,.98)*cos(dot(q, vec2(.2,.98))*7.3 + t*3.9)*.2;
        gr += vec2(-.8,-.6)*cos(dot(q, vec2(-.8,-.6))*13.1 + t*5.1)*.1;
        normal = normalize(normal + (viewMatrix*vec4(gr.x*amp, 0., gr.y*amp, 0.)).xyz);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fres = pow(1. - abs(dot(normalize(vViewPosition), vec3(0.,0.,1.))), 3.);
        diffuseColor.rgb = mix(deep, diffuseColor.rgb, .4 + .6*fres);`);
  };
  const mesh = add(parent, g, m, [0, y, 0], { cast: false }); mesh.userData.u = u; return mesh;
}

// ---------- wharf: pier deck on piles, edge beam, bollards ----------
export function wharf(parent, { x0 = -8, x1 = 8, z0 = -6, z1 = 3, top = .9, plank = '#9a7a56', seed = 51, snow = false } = {}) {
  const G = group(parent, [0, 0, 0]); const w = x1 - x0, d = z1 - z0;
  const deckTex = TEX.planks(plank, seed, 8); deckTex.repeat.set(w / 3, d / 3); deckTex.rotation = Math.PI / 2;
  add(G, boxUV(w, .25, d, 3), mat('wood', { map: deckTex, roughness: .75 }), [(x0 + x1) / 2, top - .125, (z0 + z1) / 2]);
  add(G, boxUV(w, .35, .35, 1), mat('wood', { color: shadeHex(plank, .6) }), [(x0 + x1) / 2, top - .3, z1 + .1]);
  const piles = []; for (let x = x0 + .5; x <= x1; x += 2.2) for (const z of [z1 + .1, (z0 + z1) / 2, z0 + .3]) piles.push(tr(new THREE.CylinderGeometry(.2, .22, 4, 9), x, top - 2.2, z));
  add(G, merge(piles), mat('wood', { color: '#4a3424', roughness: .9 }));
  if (snow) { const st = ctex('snowpatch', 512, 512, (c, ww, hh) => { const r = rng(77); for (let i = 0; i < 60; i++) { const x = r() * ww, y = r() * hh, rr = 20 + r() * 80; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.7, 'rgba(240,246,255,.6)'); g.addColorStop(1, 'rgba(240,246,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rr * 1.6, rr * .7, r() * 3, 0, 7); c.fill(); } }); st.repeat.set(w / 6, d / 6);
    add(G, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: st, transparent: true, depthWrite: false, roughness: .9 }), [(x0 + x1) / 2, top + .006, (z0 + z1) / 2], { rot: [-Math.PI / 2, 0, 0], cast: false }); }
  return G;
}
export function colonialBuilding(parent, pos, { w = 8, d = 6, h = 6, wall = '#e8c27a', trim = '#f6efe0', shutter = '#2f8a7a', roof = '#b8583a', rot = 0, arcade = true, floors = 2 } = {}) {
  const G = group(parent, pos, [0, rot, 0]);
  add(G, boxUV(w, h, d, 2), mat('paint', { map: TEX.plaster(wall, 53 + w), roughness: .9 }), [0, h / 2, 0]);
  const rm = mat('paint', { map: ctex('tiles' + roof, 256, 256, (c, ww, hh) => { c.fillStyle = roof; c.fillRect(0, 0, ww, hh); for (let y = 0; y < hh; y += 22) for (let x = (y / 22 % 2) * 16; x < ww; x += 32) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, y + 16, 30, 6); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + 3, y, 8, 16); } }, { repeat: [3, 2] }), roughness: .8 });
  const rh = 1.6; add(G, new THREE.ConeGeometry(Math.hypot(w, d) / 2 * 1.05, rh, 4, 1), rm, [0, h + rh / 2, 0], { rot: [0, Math.PI / 4, 0], scale: [w / Math.hypot(w, d) * 1.42, 1, d / Math.hypot(w, d) * 1.42] });
  const sh = mat('paint', { color: shutter, roughness: .7 }), tm = mat('paint', { color: trim });
  const fh = h / floors;
  for (let f = 0; f < floors; f++) for (let i = 0; i < Math.floor(w / 2); i++) {
    const x = -w / 2 + 1 + i * 2 + (w % 2) / 2, y = f * fh + fh * .5 + .1;
    add(G, new THREE.BoxGeometry(.9, 1.5, .06), mat('paint', { color: '#2a1e18' }), [x, y, d / 2 + .02]);
    add(G, new THREE.BoxGeometry(1.15, 1.75, .04), tm, [x, y, d / 2 + .005]);
    for (const s of [-1, 1]) add(G, new THREE.BoxGeometry(.45, 1.5, .05), sh, [x + s * .72, y, d / 2 + .05], { rot: [0, s * .5, 0] });
  }
  add(G, boxUV(w + .1, .2, d + .1, 1), tm, [0, fh, 0]); add(G, boxUV(w + .2, .25, d + .2, 1), tm, [0, h, 0]);
  if (arcade) { for (let i = 0; i <= Math.floor(w / 2); i++) add(G, new THREE.CylinderGeometry(.12, .14, fh, 10), tm, [-w / 2 + i * (w / Math.floor(w / 2)), fh / 2, d / 2 + 1.2]); add(G, boxUV(w + .3, .18, 1.6, 1), tm, [0, fh, d / 2 + .75]); }
  return G;
}
export function awning(parent, pos, { w = 3, d = 2, h = 2.4, a = '#d1352b', b = '#f6efe0', rot = 0 } = {}) {
  const G = group(parent, pos, [0, rot, 0]); const tex = TEX.stripes(a, b, 10, 'aw');
  const g = new THREE.PlaneGeometry(w, d, 10, 1); g.rotateX(-Math.PI / 2 + .35); add(G, g, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .85 }), [0, h, 0]);
  const val = new THREE.PlaneGeometry(w, .3, 10, 1); const vp = val.attributes.position; for (let i = 0; i < vp.count; i++) if (vp.getY(i) < 0) vp.setY(i, vp.getY(i) - Math.abs(Math.sin(vp.getX(i) * 6)) * .1);
  add(G, val, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide }), [0, h - .45, d / 2 * Math.cos(.35) + .02]);
  for (const s of [-1, 1]) add(G, new THREE.CylinderGeometry(.05, .05, h, 8), mat('wood', { color: '#6a4a2c' }), [s * w / 2, h / 2, d / 2 * .9]);
  return G;
}
