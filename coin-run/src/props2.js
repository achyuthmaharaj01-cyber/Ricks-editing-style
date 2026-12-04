// props2.js — props for "The Coin Run", built from the storyboard (continuity bible in docs/storyboard_v2.md)
import * as THREE from 'three';
import { mergeGeometries } from '../lib/three/utils/BufferGeometryUtils.js';
import { TEX, mat, add, group, boxUV, roundBox, ctex, rng, shadeHex, signTex, noiseOverlay, canvas } from './kit.js';

const merge = (geos) => mergeGeometries(geos.map((g) => (g.index ? g.toNonIndexed() : g)), false);

// ---------- coin ----------
export const coinFaceTex = () => ctex('coinface', 256, 256, (c, w, h) => {
  const g = c.createRadialGradient(100, 90, 10, 128, 128, 128); g.addColorStop(0, '#fff4b8'); g.addColorStop(.55, '#e9bd52'); g.addColorStop(1, '#a8761e'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(120,80,10,.8)'; c.lineWidth = 8; c.beginPath(); c.arc(128, 128, 108, 0, 7); c.stroke();
  c.fillStyle = 'rgba(130,86,14,.9)'; c.font = 'bold 86px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$1', 128, 120);
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 9 : 20; c.lineTo(128 + Math.cos(a) * r, 190 + Math.sin(a) * r); } c.fill();
  c.font = 'bold 18px Georgia'; c.fillText('UNITED STATES', 128, 50);
}, { repeat: [1, 1] });
export const goldMat = () => new THREE.MeshStandardMaterial({ color: '#f0b440', metalness: 1, roughness: .3, envMapIntensity: .9, emissive: '#5a3a00', emissiveIntensity: .15 });
export function coin(parent, pos, r = .013, o = {}) {
  const G = group(parent, pos, o.rot || [0, 0, 0]);
  const gm = goldMat(); const face = new THREE.MeshStandardMaterial({ map: coinFaceTex(), metalness: .9, roughness: .3, color: '#ffffff', envMapIntensity: 1.2 });
  add(G, new THREE.CylinderGeometry(r, r, r * .16, 48), [gm, face, face], [0, 0, 0]);
  add(G, new THREE.TorusGeometry(r * .97, r * .06, 8, 48), gm, [0, r * .08, 0], { rot: [Math.PI / 2, 0, 0] });
  add(G, new THREE.TorusGeometry(r * .97, r * .06, 8, 48), gm, [0, -r * .08, 0], { rot: [Math.PI / 2, 0, 0] });
  return G;
}
// heap of coins as one InstancedMesh (closed-form placement, seeded)
export function coinHeap(parent, center, { n = 4000, radius = 3, height = 2.6, r = .045, seed = 3 } = {}) {
  const geo = new THREE.CylinderGeometry(r, r, r * .18, 16); const im = new THREE.InstancedMesh(geo, goldMat(), n);
  const R = rng(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = Math.sqrt(R()) * radius, hh = height * Math.pow(Math.max(0, 1 - d / radius), 1.3);
    const y = hh * (.85 + R() * .15) + r * .1; e.set((R() - .5) * 1.6, R() * 6, (R() - .5) * 1.6); q.setFromEuler(e);
    m.compose(new THREE.Vector3(center[0] + Math.cos(a) * d, center[1] + y, center[2] + Math.sin(a) * d), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m);
  }
  im.castShadow = true; im.receiveShadow = true; parent.add(im);
  // solid core so the heap reads as a mountain
  const core = new THREE.Mesh(new THREE.ConeGeometry(radius * .96, height * .95, 48, 1), new THREE.MeshStandardMaterial({ color: '#c8962e', metalness: .9, roughness: .35 }));
  core.position.set(center[0], center[1] + height * .47, center[2]); core.receiveShadow = true; parent.add(core);
  return { im, core };
}

// ---------- U.S. Mint box ----------
export const boxTex = () => ctex('mintbox', 512, 384, (c, w, h) => {
  c.fillStyle = '#c89a62'; c.fillRect(0, 0, w, h); noiseOverlay(c, w, h, .08, 4);
  for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(120,80,40,${.05 + (i % 5) * .02})`; c.beginPath(); c.moveTo(0, i * 10); c.lineTo(w, i * 10 + 3); c.stroke(); }
  c.fillStyle = '#2a4f8a'; c.fillRect(0, h * .36, w, h * .28);
  c.fillStyle = '#f4f0e6'; c.font = 'bold 46px sans-serif'; c.textAlign = 'center'; c.fillText('U.S. MINT', w / 2, h * .53);
  c.fillStyle = '#2a1a10'; c.font = 'bold 40px monospace'; c.fillText('1,000 × $1', w / 2, h * .25);
  c.font = 'bold 24px sans-serif'; c.fillStyle = '#b8302a'; c.fillText('SHIPPING FREE', w / 2, h * .82);
  c.fillStyle = 'rgba(230,220,200,.75)'; c.fillRect(w * .44, 0, w * .12, h); // tape
});
export const BOX = [.42, .3, .3];
let _boxMat = null;
export function mintBox(parent, pos, rot = 0, s = 1) {
  if (!_boxMat) { const t = boxTex(); _boxMat = new THREE.MeshStandardMaterial({ map: t, roughness: .85 }); }
  return add(parent, roundBox(BOX[0] * s, BOX[1] * s, BOX[2] * s, .012, 1), _boxMat, [pos[0], pos[1] + BOX[1] * s / 2, pos[2]], { rot: [0, rot, 0] });
}
// stack of boxes (count) in columns of `per`
export function boxStack(parent, pos, count, per = 6, cols = 1, seed = 1) {
  const G = group(parent, pos); const R = rng(seed);
  for (let i = 0; i < count; i++) { const col = Math.floor(i / per) % cols, row = i % per, dep = Math.floor(i / (per * cols)); mintBox(G, [col * .44 - (cols - 1) * .22 + (R() - .5) * .02, row * .305, -dep * .32], (R() - .5) * .08); }
  return G;
}

// ---------- hand truck ----------
export function handTruck(parent, pos, rot = 0) {
  const G = group(parent, pos, [0, rot, 0]); const red = new THREE.MeshStandardMaterial({ color: '#c8302a', roughness: .35, metalness: .3 });
  for (const s of [-1, 1]) add(G, new THREE.CylinderGeometry(.018, .018, 1.35, 10), red, [s * .2, .7, -.05]);
  for (let i = 0; i < 4; i++) add(G, new THREE.CylinderGeometry(.012, .012, .4, 8), red, [0, .2 + i * .33, -.05], { rot: [0, 0, Math.PI / 2] });
  add(G, new THREE.BoxGeometry(.46, .02, .22), red, [0, .03, .07]);
  add(G, new THREE.TorusGeometry(.18, .016, 8, 20, Math.PI), red, [0, 1.37, -.05], { rot: [0, 0, 0] });
  const wheels = []; for (const s of [-1, 1]) { const w = add(G, new THREE.CylinderGeometry(.1, .1, .06, 24), new THREE.MeshStandardMaterial({ color: '#1a1a1c', roughness: .7 }), [s * .27, .1, -.09], { rot: [0, 0, Math.PI / 2] }); add(w, new THREE.CylinderGeometry(.045, .045, .065, 16), mat('iron', { color: '#b0b4b8' }), [0, 0, 0]); wheels.push(w); }
  G.userData.wheels = wheels; return G;
}

// ---------- red hatchback ----------
export function hatchback(parent, pos, rot = 0, { trunkOpen = 0 } = {}) {
  const G = group(parent, pos, [0, rot, 0]);
  const paint = new THREE.MeshPhysicalMaterial({ color: '#c8302a', roughness: .3, metalness: .2, clearcoat: 1, clearcoatRoughness: .08 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#203040', roughness: .05, metalness: .2, clearcoat: 1 });
  add(G, roundBox(1.75, .62, 3.9, .18, 3), paint, [0, .62, 0]);
  add(G, roundBox(1.55, .62, 2.3, .22, 3), paint, [0, 1.15, -.25]);
  add(G, roundBox(1.58, .45, 2.1, .12, 2), glass, [0, 1.18, -.2]);
  const tire = new THREE.MeshStandardMaterial({ color: '#151515', roughness: .8 }), rim = mat('iron', { color: '#c8ccd0', roughness: .25 });
  for (const x of [-.82, .82]) for (const z of [-1.25, 1.25]) { const w = add(G, new THREE.CylinderGeometry(.33, .33, .24, 24), tire, [x, .33, z], { rot: [0, 0, Math.PI / 2] }); add(w, new THREE.CylinderGeometry(.2, .2, .25, 16), rim, [0, 0, 0]); }
  for (const s of [-1, 1]) { add(G, new THREE.BoxGeometry(.3, .12, .05), new THREE.MeshStandardMaterial({ color: '#fff4d0', emissive: '#fff0c0', emissiveIntensity: .6 }), [s * .6, .75, 1.96]); add(G, new THREE.BoxGeometry(.3, .12, .05), new THREE.MeshStandardMaterial({ color: '#b01818', emissive: '#a01010', emissiveIntensity: .5 }), [s * .62, .85, -1.96]); }
  // hatch (pivot at roof rear)
  const hatch = group(G, [0, 1.45, -1.4]); add(hatch, roundBox(1.5, .9, .08, .04, 2), paint, [0, -.45, 0]); add(hatch, roundBox(1.3, .45, .09, .04, 1), glass, [0, -.3, .0]);
  hatch.rotation.x = -trunkOpen * 1.3; G.userData.hatch = hatch;
  // cargo of boxes in trunk
  const cargo = group(G, [0, .9, -1.2]); for (let i = 0; i < 9; i++) mintBox(cargo, [(i % 3 - 1) * .44, Math.floor(i / 3) * .3, 0], (i % 2) * .1); G.userData.cargo = cargo;
  return G;
}

// ---------- Mint delivery van ----------
export function mintVan(parent, pos, rot = 0) {
  const G = group(parent, pos, [0, rot, 0]);
  const body = new THREE.MeshPhysicalMaterial({ color: '#f2f4f6', roughness: .35, clearcoat: .6 }); const glass = new THREE.MeshPhysicalMaterial({ color: '#203040', roughness: .05, clearcoat: 1 });
  add(G, roundBox(2.0, 2.2, 4.6, .15, 2), body, [0, 1.45, -.4]);
  add(G, roundBox(2.0, 1.3, 1.3, .2, 2), body, [0, 1.0, 2.4]); add(G, roundBox(1.9, .6, 1.0, .12, 2), glass, [0, 1.35, 2.5]);
  const side = ctex('vanside', 1024, 512, (c, w, h) => { c.fillStyle = '#f2f4f6'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a4f8a'; c.fillRect(0, h * .62, w, h * .14); c.fillStyle = '#2a4f8a'; c.font = 'bold 130px sans-serif'; c.textAlign = 'center'; c.fillText('U.S. MINT', w / 2, h * .42); c.fillStyle = '#b8302a'; c.font = 'bold 60px sans-serif'; c.fillText('FREE SHIPPING', w / 2, h * .95); });
  for (const s of [-1, 1]) add(G, new THREE.PlaneGeometry(4.4, 2.0), new THREE.MeshStandardMaterial({ map: side, roughness: .4 }), [s * 1.005, 1.5, -.4], { rot: [0, s * Math.PI / 2, 0], cast: false });
  const tire = new THREE.MeshStandardMaterial({ color: '#151515', roughness: .8 });
  for (const x of [-.95, .95]) for (const z of [-1.9, 2.2]) add(G, new THREE.CylinderGeometry(.38, .38, .28, 24), tire, [x, .38, z], { rot: [0, 0, Math.PI / 2] });
  // rear doors
  const doors = []; for (const s of [-1, 1]) { const d = group(G, [s * 1.0, 1.45, -2.72]); add(d, new THREE.BoxGeometry(1.0, 2.1, .05), body, [-s * .5, 0, 0]); doors.push(d); } G.userData.doors = doors;
  add(G, new THREE.BoxGeometry(.25, .12, .05), new THREE.MeshStandardMaterial({ color: '#c01818', emissive: '#c01010', emissiveIntensity: 1.5 }), [-.8, .8, -2.75]);
  add(G, new THREE.BoxGeometry(.25, .12, .05), new THREE.MeshStandardMaterial({ color: '#c01818', emissive: '#c01010', emissiveIntensity: 1.5 }), [.8, .8, -2.75]);
  return G;
}

// ---------- pallet with shrink-wrapped boxes ----------
export function pallet(parent, pos, rot = 0, label = '$250,000', seed = 1) {
  const G = group(parent, pos, [0, rot, 0]);
  add(G, boxUV(1.2, .14, 1.0, 1), mat('wood', { map: TEX.planks('#b88a5a', 201, 4) }), [0, .07, 0]);
  const st = group(G, [0, .14, 0]); for (let i = 0; i < 24; i++) mintBox(st, [((i % 3) - 1) * .43 + .0, Math.floor(i / 6) * .305, (Math.floor(i / 3) % 2) * .32 - .16], 0);
  const wrap = new THREE.MeshPhysicalMaterial({ color: '#eaf6ff', roughness: .08, transparent: true, opacity: .14, clearcoat: 1, envMapIntensity: 2.2, side: THREE.DoubleSide });
  add(G, new THREE.BoxGeometry(1.36, 1.25, .7), wrap, [0, .14 + .62, 0], { cast: false });
  add(G, new THREE.PlaneGeometry(.9, .32), new THREE.MeshStandardMaterial({ map: signTex(label, { w: 480, h: 170, bg: '#f2c43a', fg: '#1a1a1a', font: 'bold 92px sans-serif', border: '#1a1a1a', key: 'pal' }) }), [0, .9, .356], { cast: false });
  return G;
}

// ---------- tabletop diorama minis ----------
export function miniBuilding(parent, pos, kind, rot = 0) {
  const G = group(parent, pos, [0, rot, 0]); const stone = mat('paint', { map: TEX.plaster('#efe8da', 301), roughness: .8 });
  if (kind === 'mint') {
    add(G, boxUV(.34, .16, .22, .3), stone, [0, .08, 0]); add(G, new THREE.SphereGeometry(.08, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('brass', { color: '#b8c4c8', metalness: .6 }), [0, .16, 0]);
    for (let i = 0; i < 6; i++) add(G, new THREE.CylinderGeometry(.009, .009, .14, 10), stone, [-.14 + i * .056, .08, .12]);
    add(G, new THREE.PlaneGeometry(.22, .05), new THREE.MeshStandardMaterial({ map: signTex('U.S. MINT', { w: 400, h: 90, bg: '#2a4f8a', fg: '#f4f0e6', font: 'bold 56px sans-serif', border: '#1a2a4a', key: 'm' }) }), [0, .19, .112], { cast: false });
  } else if (kind === 'bank') {
    add(G, boxUV(.3, .17, .22, .3), stone, [0, .085, 0]); const tri = new THREE.Shape([new THREE.Vector2(-.17, 0), new THREE.Vector2(.17, 0), new THREE.Vector2(0, .07)]); add(G, new THREE.ExtrudeGeometry(tri, { depth: .24, bevelEnabled: false }), stone, [0, .17, -.12]);
    for (let i = 0; i < 5; i++) add(G, new THREE.CylinderGeometry(.01, .01, .15, 10), stone, [-.12 + i * .06, .08, .12]);
    add(G, new THREE.PlaneGeometry(.2, .045), new THREE.MeshStandardMaterial({ map: signTex('BANK', { w: 360, h: 80, bg: '#1d3a2a', fg: '#e8c46a', font: 'bold 60px Georgia', border: '#0d1a12', key: 'b' }) }), [0, .2, .125], { cast: false });
  } else if (kind === 'cardco') {
    add(G, boxUV(.16, .42, .16, .3), mat('paint', { color: '#2f6fd0', roughness: .3, metalness: .3 }), [0, .21, 0]);
    for (let i = 0; i < 7; i++) add(G, new THREE.BoxGeometry(.165, .012, .165), mat('paint', { color: '#bfe0ff', emissive: '#80b0ff', emissiveIntensity: .4 }), [0, .05 + i * .055, 0]);
    add(G, new THREE.PlaneGeometry(.2, .06), new THREE.MeshStandardMaterial({ map: signTex('CARD CO.', { w: 360, h: 100, bg: '#f4f0e6', fg: '#2f6fd0', font: 'bold 60px sans-serif', border: '#2f6fd0', key: 'c' }) }), [0, .46, .0], { rot: [0, 0, 0], cast: false });
  }
  return G;
}
export function paperPlane(parent, pos, s = .05, rot = [0, 0, 0], color = '#f4f4f0') {
  const g = new THREE.BufferGeometry(); const v = new Float32Array([0, 0, 1, -.5, 0, -.6, 0, -.15, -.4, 0, 0, 1, 0, -.15, -.4, .5, 0, -.6, 0, 0, 1, 0, -.15, -.4, 0, .05, -.5]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3)); g.computeVertexNormals();
  return add(parent, g, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: .8 }), pos, { rot, scale: s });
}
export function milesJar(parent, pos) {
  const G = group(parent, pos);
  add(G, new THREE.CylinderGeometry(.07, .07, .2, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#e8f6ff', roughness: .03, transparent: true, opacity: .25, clearcoat: 1, side: THREE.DoubleSide, envMapIntensity: 2 }), [0, .1, 0], { cast: false });
  add(G, new THREE.CylinderGeometry(.072, .072, .015, 32), mat('iron', { color: '#c8ccd0' }), [0, .205, 0]);
  add(G, new THREE.PlaneGeometry(.12, .05), new THREE.MeshStandardMaterial({ map: signTex('MILES', { w: 300, h: 120, bg: '#f4f0e6', fg: '#2f6fd0', font: 'bold 80px sans-serif', border: '#2f6fd0', key: 'mj' }) }), [0, .06, .071], { cast: false });
  const tokens = []; for (let i = 0; i < 18; i++) { const p = paperPlane(G, [((i * 37) % 9 - 4) * .011, .015 + Math.floor(i / 3) * .028, ((i * 53) % 7 - 3) * .01], .045, [0, i * 1.3, (i % 3 - 1) * .5], '#5aa0e8'); p.visible = false; tokens.push(p); }
  G.userData.tokens = tokens; return G;
}
export function balanceScale(parent, pos) {
  const G = group(parent, pos); const br = mat('brass');
  add(G, new THREE.CylinderGeometry(.06, .08, .02, 24), br, [0, .01, 0]); add(G, new THREE.CylinderGeometry(.008, .008, .3, 10), br, [0, .16, 0]);
  const beam = group(G, [0, .31, 0]); add(beam, new THREE.BoxGeometry(.36, .012, .012), br, [0, 0, 0]);
  const pans = []; for (const s of [-1, 1]) { const p = group(beam, [s * .17, 0, 0]); add(p, new THREE.CylinderGeometry(.002, .002, .12, 4), br, [0, -.06, 0]); add(p, new THREE.CylinderGeometry(.06, .045, .015, 24), br, [0, -.125, 0]); pans.push(p); }
  const dial = add(G, new THREE.PlaneGeometry(.12, .06), new THREE.MeshStandardMaterial({ map: signTex('$0', { w: 240, h: 120, bg: '#1a1a1a', fg: '#5aff8a', font: 'bold 96px monospace', border: '#444', key: 'z' }), emissive: '#3aff6a', emissiveIntensity: .25, emissiveMap: signTex('$0', { w: 240, h: 120, bg: '#1a1a1a', fg: '#5aff8a', font: 'bold 96px monospace', border: '#444', key: 'z' }) }), [0, .06, .085], { cast: false });
  G.userData = { beam, pans, dial }; return G;
}
export function punchCard(parent, pos, rot = [0, 0, 0]) {
  const cv = canvas(512, 300), g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (stamps) => {
    g.fillStyle = '#f6ecd6'; g.fillRect(0, 0, 512, 300); g.strokeStyle = '#6a3a1e'; g.lineWidth = 10; g.strokeRect(8, 8, 496, 284);
    g.fillStyle = '#6a3a1e'; g.font = 'bold 40px Georgia'; g.textAlign = 'center'; g.fillText('COFFEE CLUB', 256, 62);
    for (let i = 0; i < 8; i++) { const x = 70 + (i % 4) * 124, y = 130 + Math.floor(i / 4) * 100; g.strokeStyle = '#a07040'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 38, 0, 7); g.stroke();
      if (i < stamps) { g.fillStyle = '#2f6fd0'; g.beginPath(); g.moveTo(x + 28, y); g.lineTo(x - 24, y - 20); g.lineTo(x - 10, y); g.lineTo(x - 24, y + 20); g.closePath(); g.fill(); g.fillRect(x - 30, y - 4, 40, 8); } }
    tex.needsUpdate = true;
  };
  draw(0);
  const m = add(parent, new THREE.BoxGeometry(.3, .004, .18), [mat('paint', { color: '#e8dcc4' }), mat('paint', { color: '#e8dcc4' }), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, color: '#9a948a' }), mat('paint', { color: '#e8dcc4' }), mat('paint', { color: '#e8dcc4' }), mat('paint', { color: '#e8dcc4' })], pos, { rot });
  let last = -1; m.userData.set = (n) => { if (n !== last) { draw(n); last = n; } }; return m;
}
export function mug(parent, pos, color = '#f4f0e6') {
  const G = group(parent, pos); add(G, new THREE.CylinderGeometry(.045, .04, .1, 24), mat('paint', { color, roughness: .3 }), [0, .05, 0]);
  add(G, new THREE.TorusGeometry(.028, .008, 8, 16), mat('paint', { color, roughness: .3 }), [.05, .05, 0], { rot: [0, 0, 0] });
  add(G, new THREE.CircleGeometry(.04, 20), mat('paint', { color: '#3a2010', roughness: .1 }), [0, .093, 0], { rot: [-Math.PI / 2, 0, 0], cast: false }); return G;
}
export function miniTruck(parent, pos, rot = 0) {
  const G = group(parent, pos, [0, rot, 0]); add(G, roundBox(.09, .08, .16, .01, 1), mat('paint', { color: '#f2f4f6' }), [0, .055, -.02]); add(G, roundBox(.09, .06, .05, .01, 1), mat('paint', { color: '#2a4f8a' }), [0, .045, .08]);
  for (const x of [-.045, .045]) for (const z of [-.06, .07]) add(G, new THREE.CylinderGeometry(.018, .018, .015, 12), mat('paint', { color: '#151515' }), [x, .018, z], { rot: [0, 0, Math.PI / 2] });
  add(G, new THREE.PlaneGeometry(.14, .05), new THREE.MeshStandardMaterial({ map: signTex('FREE', { w: 260, h: 100, bg: '#f2f4f6', fg: '#b8302a', font: 'bold 80px sans-serif', border: '#2a4f8a', key: 't' }) }), [.0455, .06, -.02], { rot: [0, Math.PI / 2, 0], cast: false });
  return G;
}

// ---------- airliner ----------
export function airliner(parent, pos, rot = [0, 0, 0]) {
  const G = group(parent, pos, rot); const white = new THREE.MeshPhysicalMaterial({ color: '#f4f6f8', roughness: .3, clearcoat: .8 }); const blue = mat('paint', { color: '#2a4f8a', roughness: .3 });
  const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; const r = t < .12 ? Math.sqrt(t / .12) * 1.0 : t > .82 ? Math.max(.12, 1 - (t - .82) / .18 * .85) : 1; pts.push(new THREE.Vector2(r * 1.0, t * 24 - 12)); }
  const fus = add(G, new THREE.LatheGeometry(pts, 40), white, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] });
  add(G, new THREE.CylinderGeometry(1.01, 1.01, 15, 40, 1, true, -.3, .6), blue, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] });
  const winTex = ctex('planewins', 1024, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#1a2230'; for (let i = 0; i < 40; i++) { c.beginPath(); c.roundRect(10 + i * 25, 18, 12, 26, 6); c.fill(); } });
  for (const s of [-1, 1]) add(G, new THREE.PlaneGeometry(16, .5), new THREE.MeshStandardMaterial({ map: winTex, transparent: true }), [s * .99, .35, 1], { rot: [0, s * Math.PI / 2, 0], cast: false });
  const wingShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(11, -3.5), new THREE.Vector2(11, -5), new THREE.Vector2(0, -4.6)]);
  for (const s of [-1, 1]) { const w = add(G, new THREE.ExtrudeGeometry(wingShape, { depth: .25, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 2 }), white, [s * .6, -.45, -1.8], { rot: [-Math.PI / 2, 0, 0], scale: [s, 1, 1] });
    add(G, new THREE.CylinderGeometry(.6, .55, 2.6, 24), mat('iron', { color: '#d8dce0', metalness: .6, roughness: .3 }), [s * 4.2, -1.2, -1.2], { rot: [Math.PI / 2, 0, 0] }); }
  const tail = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(3, 0), new THREE.Vector2(4.5, 5), new THREE.Vector2(3.2, 5)]);
  add(G, new THREE.ExtrudeGeometry(tail, { depth: .2, bevelEnabled: false }), blue, [-.1, .5, 7.5], { rot: [0, Math.PI / 2, 0] });
  for (const s of [-1, 1]) add(G, new THREE.BoxGeometry(4, .15, 1.6), white, [s * 2, .3, 10.2], { rot: [0, -s * .3, 0] });
  return G;
}
export function greekIsland(parent, pos, seed = 5) {
  const G = group(parent, pos); const R = rng(seed);
  const hill = add(G, new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat('cloth', { color: '#b8a070', roughness: 1 }), [0, -2, 0], { scale: [70, 34, 45] });
  const white = mat('paint', { color: '#fbfaf4', roughness: .7 }), dome = mat('paint', { color: '#1f5fb8', roughness: .4 });
  const houses = [];
  for (let i = 0; i < 160; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * .85; const x = Math.cos(a) * d * 70, z = Math.sin(a) * d * 45; const y = -2 + 34 * Math.sqrt(Math.max(0, 1 - d * d)) - 1; if (z < -10) continue; const s = 2.5 + R() * 3; houses.push(new THREE.BoxGeometry(s, s * .8, s).translate(x, y + s * .4, z)); if (R() < .08) add(G, new THREE.SphereGeometry(s * .45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), dome, [x, y + s * .8, z]); }
  add(G, merge(houses), white);
  return G;
}
