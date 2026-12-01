// WINTER: New England frozen pond at sunrise + ice house (cutaway) + riverside sawmill
import * as THREE from 'three';
import { TEX, mat, iceMat, add, group, boxUV, roundBox, makeSky, envFromSky, sunLight, hemi, point, motes, contactShadow, ctex, rng, signTex, smooth, clamp, noiseOverlay } from '../kit.js';
import { terrain, pines, birches, gableHouse, fence, crate, barrel, iceBlock, iceHouse, wheelbarrow, water, lantern } from '../props.js';
import { Character, SPECS } from '../cast.js';

const POND_R = 12.5;
export const pondEdge = (a) => POND_R + Math.sin(a * 3 + 1) * 1.2 + Math.sin(a * 7) * .5;

export function buildWinter(engine) {
  const scene = new THREE.Scene();
  const sky = makeSky({ top: '#4a6fae', hor: '#f4c6a4', low: '#c9b3b0', sun: [.9, .1, -.45], sunCol: '#ffcf9a', cloud: .45, cloudCol: '#fff0e6', cloudShade: '#a99ab8', sunSize: .9993 });
  scene.add(sky);
  const VAR = {
    sunrise: { top: '#2c5aa8', hor: '#ffc896', low: '#e0c0a8', sun: [.8, .16, .6], sunCol: '#ffc48a', cloudShade: '#9a8ea8', key: '#ffbb78', keyI: 3.8, hemiS: '#a8bce0', hemiG: '#e0b890', hemiI: .7, fog: '#f4d6bc', fogD: .004 },
    day: { top: '#3f78c4', hor: '#d6e6f4', low: '#b8c8d8', sun: [.55, .55, .6], sunCol: '#fff4dc', cloudShade: '#a8b8d0', key: '#fff0d8', keyI: 3.4, hemiS: '#bcd4ff', hemiG: '#b0a8a0', hemiI: 1.0, fog: '#d8e6f2', fogD: .01 },
  };
  scene.fog = new THREE.FogExp2('#e6c6b8', .012);
  const sun = sunLight(scene, { color: '#ffc890', intensity: 3.2, size: 9, map: 2048, radius: 5 });
  const hl = hemi(scene, '#9fb6e8', '#c8a890', .9);
  const envs = {};
  const setVariant = (v) => {
    const V = VAR[v]; const u = sky.material.uniforms; u.top.value.set(V.top); u.hor.value.set(V.hor); u.low.value.set(V.low); u.sunDir.value.set(...V.sun).normalize(); u.sunCol.value.set(V.sunCol); u.cloudShade.value.set(V.cloudShade);
    sun.color.set(V.key); sun.intensity = V.keyI; hl.color.set(V.hemiS); hl.groundColor.set(V.hemiG); hl.intensity = V.hemiI; scene.fog.color.set(V.fog); scene.fog.density = V.fogD;
    if (!envs[v]) envs[v] = envFromSky(engine.renderer, sky); scene.environment = envs[v]; scene.environmentIntensity = .9; S.variant = v;
  };

  // ---- terrain (snow) with pond basin
  const snowM = mat('snow', { map: TEX.snow(), color: '#ffffff', roughness: .82 }); snowM.map.repeat.set(30, 30);
  const height = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x), e = pondEdge(a);
    const bank = THREE.MathUtils.smoothstep(r, e - .5, e + 3) * (.5 + .4 * Math.sin(a * 5));
    const hills = THREE.MathUtils.smoothstep(r, e + 6, e + 40) * (2 + 3 * (Math.sin(x * .06) * Math.cos(z * .05) + 1));
    const flat = (x > 18 && x < 46 && z > -2 && z < 24) ? 0 : 1; // ice house + sawmill yard flattened
    return -.25 + bank * 1 + hills * flat + (Math.sin(x * .9) * Math.cos(z * .7)) * .04;
  };
  terrain(scene, { size: 240, seg: 200, height, material: snowM });

  // ---- pond ice
  const shp = new THREE.Shape(); for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, r = pondEdge(a) + .3; i ? shp.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shp.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const ig = new THREE.ShapeGeometry(shp, 48); ig.rotateX(-Math.PI / 2);
  const uvs = ig.attributes.uv, ps = ig.attributes.position; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, ps.getX(i) / 6, ps.getZ(i) / 6);
  const pondM = new THREE.MeshPhysicalMaterial({ color: '#b9d8ea', map: TEX.ice(), roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.4 });
  pondM.map.repeat.set(1, 1);
  const pond = add(scene, ig, pondM, [0, .02, 0], { cast: false });
  // snow drifts on ice
  const driftTex = ctex('drift', 512, 512, (c, w, h) => { const r = rng(12); for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, rr = 20 + r() * 90; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.6, 'rgba(240,246,255,.5)'); g.addColorStop(1, 'rgba(240,246,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rr * 1.8, rr * .6, r() * 3, 0, 7); c.fill(); } });
  const dr = add(scene, new THREE.CircleGeometry(POND_R + 1, 48), new THREE.MeshStandardMaterial({ map: driftTex, transparent: true, depthWrite: false, roughness: .9, color: '#ffffff' }), [0, .03, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
  driftTex.repeat.set(2.5, 2.5);
  // cut channel (open dark water) + grooves + "1806"
  const cut = group(scene, [0, 0, 0]);
  const chanM = new THREE.MeshPhysicalMaterial({ color: '#0e2a3a', roughness: .03, clearcoat: 1, envMapIntensity: 1.5 });
  add(cut, new THREE.PlaneGeometry(3.2, 1.3), chanM, [1.2, .005, 4.6], { rot: [-Math.PI / 2, 0, 0], cast: false });
  // ice edge walls around channel
  const edgeM = iceMat({ opacity: .95, glow: .35 });
  add(cut, new THREE.BoxGeometry(3.2, .25, .06), edgeM, [1.2, -.09, 3.95]); add(cut, new THREE.BoxGeometry(3.2, .25, .06), edgeM, [1.2, -.09, 5.25]);
  const grooveM = mat('paint', { color: '#8fb8cc', roughness: .3, transparent: true, opacity: .55 });
  for (let i = 0; i < 4; i++) add(cut, new THREE.BoxGeometry(.02, .006, 2.6), grooveM, [.0 + i * .65, .034, 2.2], { cast: false });
  for (let i = 0; i < 4; i++) add(cut, new THREE.BoxGeometry(2.6, .006, .02), grooveM, [1.0, .034, 1.2 + i * .65], { cast: false });
  const etchTex = ctex('etch1806', 1024, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = 'bold 300px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 14; c.strokeText('1806', w / 2, h / 2 + 10); c.strokeStyle = 'rgba(200,235,255,.6)'; c.lineWidth = 4; c.strokeText('1806', w / 2 + 6, h / 2 + 16); const r = rng(5); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(255,255,255,${r() * .8})`; c.fillRect(w * .15 + r() * w * .7, h * .2 + r() * h * .6, 2, 2); } });
  add(scene, new THREE.PlaneGeometry(1.2, .6), new THREE.MeshStandardMaterial({ map: etchTex, transparent: true, depthWrite: false, roughness: .3, emissive: '#bfe6ff', emissiveMap: etchTex, emissiveIntensity: .25 }), [-.9, .04, 4.0], { rot: [-Math.PI / 2, 0, -.15], cast: false });
  // chips + blocks + tools
  const r = rng(8), chipM = iceMat({ opacity: .9, glow: .3 });
  for (let i = 0; i < 40; i++) add(cut, new THREE.BoxGeometry(.03 + r() * .06, .02 + r() * .03, .03 + r() * .06), chipM, [-.2 + r() * 3.2, .04, 3.4 + r() * .45], { rot: [r(), r() * 3, r()], cast: false });
  const stacked = [];
  for (let i = 0; i < 6; i++) stacked.push(iceBlock(scene, [-3.6 + (i % 3) * .7, .02 + Math.floor(i / 3) * .46, 1.2 - (i % 2) * .05], [.62, .45, .62], { rot: [0, (i * .07) - .1, 0] }));
  // the hero block (sawn free in S3)
  const hero = iceBlock(scene, [.9, .0, 3.0], [.62, .45, .62]); hero.userData.base = hero.position.clone();
  // sled + tongs
  const sled = group(scene, [-4.6, .02, 2.6], [0, .4, 0]);
  add(sled, boxUV(1.6, .08, .8, 1), mat('wood', { map: TEX.planks('#8a5a34', 41, 4) }), [0, .3, 0]);
  for (const s of [-1, 1]) { add(sled, new THREE.TorusGeometry(.25, .03, 6, 12, Math.PI / 2), mat('iron'), [.8, .25, s * .35], { rot: [0, 0, -Math.PI / 2] }); add(sled, new THREE.BoxGeometry(1.6, .04, .05), mat('iron'), [0, .02, s * .35]); for (const x of [-.6, .5]) add(sled, new THREE.BoxGeometry(.05, .28, .05), mat('wood', { color: '#6a4a2c' }), [x, .15, s * .35]); }
  const tongs = group(scene, [-2.4, .05, 2.9], [0, 1.1, 0]); for (const s of [-1, 1]) add(tongs, new THREE.TorusGeometry(.25, .025, 6, 14, Math.PI * 1.2), mat('iron'), [s * .1, 0, 0], { rot: [Math.PI / 2, 0, s * .4] });

  // ---- shore: fence, sign, trees, houses
  { const fg = group(scene, [0, height(-14.4, 2), 0]); fence(fg, [-14.2, 0, -6], [-14.6, 0, 10], { n: 12 }); }
  const signG = group(scene, [-13.2, height(-13.2, -1.2), -1.2], [0, Math.PI / 2 + .2, 0]);
  add(signG, new THREE.BoxGeometry(.1, 2, .1), mat('wood', { color: '#5a3a24' }), [0, 1, 0]);
  add(signG, new THREE.PlaneGeometry(1.8, .55), new THREE.MeshStandardMaterial({ map: signTex('FRESH POND', { w: 640, h: 190, bg: '#3a2a1c', fg: '#f2e2b0', font: 'bold 86px Georgia', border: '#20160e' }), roughness: .7 }), [0, 1.7, .06]);
  const P = [];
  for (let i = 0; i < 44; i++) { const a = -Math.PI * .95 + i / 44 * Math.PI * 1.1, rr = 19 + (i * 7 % 11) + (i % 3) * 3; P.push([Math.cos(a) * rr, Math.sin(a) * rr - 4, 1.1 + (i % 4) * .2]); }
  for (let i = 0; i < 18; i++) P.push([-30 - (i % 6) * 5, -10 + Math.floor(i / 6) * 9 + (i % 2) * 3, 1.3]);
  for (let i = 0; i < 14; i++) P.push([52 + (i % 4) * 5, -10 + Math.floor(i / 4) * 8, 1.4]);
  pines(scene, P.map(([x, z, s]) => [x, z, s]).filter(([x, z]) => !(x > 16 && x < 48 && z > -4 && z < 26)), { seed: 3 });
  birches(scene, [[-6, -14.5, 1], [-3.5, -15.5, .9], [4.5, -15, 1.05], [11, -13, .95], [-12, -11, 1], [14, -7, .9], [-15, 2, 1], [-14, 8, .85], [16, 14, 1]], { seed: 4 });
  const houseA = gableHouse(scene, [-14, 1.6, -28], { w: 7, d: 5, h: 3.2, snow: true, rot: .3, roof: '#5a3a2a', wall: TEX.planks('#e8e0cc', 7, 8) });
  const houseB = gableHouse(scene, [9, 2.2, -34], { w: 6, d: 5, h: 3, snow: true, rot: -.2, roof: '#6a2a22', wall: TEX.planks('#b8442e', 8, 8) });
  houseA.userData.win.emissiveIntensity = 1.5; houseB.userData.win.emissiveIntensity = 1.5;
  const smoke = motes(scene, { n: 90, box: [1.5, 8, 1.5], center: [-15.2, 10, -28.4], color: '#e8e2dc', size: .9, seed: 5, drift: [.02, .06, 0], opacity: .25 });
  // carriage tracks / footprints in snow near bank
  const fpTex = ctex('footprints', 256, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(120,140,170,.35)'; c.beginPath(); c.ellipse(w / 2 + (i % 2 ? 30 : -30), i * 56 + 20, 16, 26, 0, 0, 7); c.fill(); } });
  add(scene, new THREE.PlaneGeometry(1, 8), new THREE.MeshStandardMaterial({ map: fpTex, transparent: true, depthWrite: false }), [-1.5, .05, -6], { rot: [-Math.PI / 2, 0, .2], cast: false });

  // ---- ice house (cutaway) + sawmill yard (east)
  const ih = iceHouse(scene, [28, 0, 8], { w: 9, d: 7, h: 5, cut: true });
  // sawmill shed with water wheel, stream
  const mill = group(scene, [40, 0, 6], [0, -.5, 0]);
  add(mill, boxUV(7, 4, 5, 2), mat('wood', { map: TEX.planks('#7a5638', 43, 8) }), [0, 2, 0]);
  for (const s of [-1, 1]) { add(mill, boxUV(4.6, .14, 5.8, 2), mat('wood', { map: TEX.planks('#4a3226', 44, 8) }), [s * 1.8, 4.9, 0], { rot: [0, 0, -s * .62] }); add(mill, boxUV(4.4, .1, 5.6, 2), mat('snow'), [s * 1.78, 5.0, 0], { rot: [0, 0, -s * .62] }); }
  const tri = new THREE.Shape([new THREE.Vector2(-3.5, 0), new THREE.Vector2(3.5, 0), new THREE.Vector2(0, 2.6)]);
  for (const s of [-1, 1]) add(mill, new THREE.ShapeGeometry(tri), mat('wood', { map: TEX.planks('#7a5638', 43, 8), side: THREE.DoubleSide }), [0, 4, s * 2.5]);
  add(mill, new THREE.BoxGeometry(2.4, 2.4, .1), mat('wood', { color: '#1a120c' }), [-1.2, 1.2, 2.52]); // open bay
  const wheel = group(mill, [3.9, 2.2, 0]);
  add(wheel, new THREE.TorusGeometry(2, .12, 8, 32), mat('wood', { color: '#5a3a24' }), [0, 0, .5]); add(wheel, new THREE.TorusGeometry(2, .12, 8, 32), mat('wood', { color: '#5a3a24' }), [0, 0, -.5]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(wheel, new THREE.BoxGeometry(.6, .08, 1.1), mat('wood', { color: '#6a4a2c' }), [Math.cos(a) * 1.85, Math.sin(a) * 1.85, 0], { rot: [0, 0, a] }); if (i % 2 === 0) add(wheel, new THREE.BoxGeometry(3.8, .07, .07), mat('wood', { color: '#4a3020' }), [0, 0, 0], { rot: [0, 0, a] }); }
  wheel.rotation.y = Math.PI / 2;
  const stream = water(scene, { size: 1, color: '#3a6a80', deep: '#0e2a38', amp: .12 }); stream.scale.set(5, 1, 60); stream.position.set(45, -.15, 8); stream.rotation.y = -.5;
  // sawdust mountain
  const pileG = new THREE.ConeGeometry(4.2, 3.6, 48, 12); const pp = pileG.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i); const k = 1 + Math.sin(x * 3 + z * 2) * .04 + Math.sin(y * 5 + x) * .03; pp.setX(i, x * k); pp.setZ(i, z * k); } pileG.computeVertexNormals();
  const sawM = mat('cloth', { map: TEX.sawdust(), roughness: 1, color: '#f6e2bc' }); sawM.map.repeat.set(4, 3);
  const pile = add(scene, pileG, sawM, [36, 1.6, 13]);
  const freeSign = group(scene, [36.9, 0, 15.9], [0, .1, 0]);
  add(freeSign, new THREE.BoxGeometry(.1, 1.6, .1), mat('wood', { color: '#5a3a24' }), [0, .8, 0]);
  add(freeSign, new THREE.PlaneGeometry(1.4, .6), new THREE.MeshStandardMaterial({ map: signTex('FREE', { w: 400, h: 170, bg: '#efe4c8', fg: '#b8302a', font: 'bold 120px Georgia', border: '#5a3a24' }), roughness: .8 }), [0, 1.45, .06], { rot: [0, 0, -.06] });
  const barrow = wheelbarrow(scene, [31.5, 0, 16.2], -.9);
  for (let i = 0; i < 3; i++) barrel(scene, [42.5 + i * .8, 0, 10.5 + (i % 2) * .6], .9);
  crate(scene, [37.5, 0, 9.4], .8, .3); crate(scene, [38.2, 0, 9.6], .6, -.2); crate(scene, [37.8, .8, 9.5], .55, .5);
  const logsG = group(scene, [44, 0, 3]); for (let i = 0; i < 9; i++) add(logsG, new THREE.CylinderGeometry(.3, .3, 4, 12), mat('wood', { map: TEX.bark('#6a4a32', 63) }), [(i % 4) * .62 - 1 + (Math.floor(i / 4) * .3), .3 + Math.floor(i / 4) * .52, 0], { rot: [Math.PI / 2, 0, 0] });
  // flying sawdust (shovel arc) particles
  const dust = motes(scene, { n: 160, box: [.8, 1.2, .8], center: [35, 2.4, 14], color: '#e8c48a', size: .05, seed: 9, opacity: 0 });
  dust.material.blending = THREE.NormalBlending;

  // ---- atmosphere
  const snowfall = motes(scene, { n: 700, box: [26, 12, 26], center: [0, 6, 2], color: '#ffffff', size: .045, seed: 2, drift: [.01, 0, 0], fall: .05, opacity: .0 });
  const sparkle = motes(scene, { n: 400, box: [20, .05, 14], center: [0, .06, 2], color: '#ffffff', size: .025, seed: 7, drift: [0, 0, 0], opacity: .8 });

  // ---- cast
  const C = {
    tudor: new Character(SPECS.tudor, { res: 1.25 }).place(scene, [0, .02, 2.2]),
    m1: new Character(SPECS.merchant1, { res: .8 }).place(scene, [-11.6, height(-11.6, 2.5), 2.5]),
    m2: new Character(SPECS.merchant2, { res: .8 }).place(scene, [-12.0, height(-12.0, 3.25), 3.25]),
    m3: new Character(SPECS.merchant3, { res: .8 }).place(scene, [-11.9, height(-11.9, 4.0), 4.0]),
    m4: new Character(SPECS.merchant4, { res: .8 }).place(scene, [-11.5, height(-11.5, 4.8), 4.8]),
    worker: new Character(SPECS.worker, { res: .8 }).place(scene, [34.2, 0, 14.4]),
  };
  for (const k in C) contactShadow(C[k].root, .45, .35, [0, .01, 0]);
  const S = {
    name: 'winter', height, scene, sky, sun, chars: C, hero, stacked, pond, ih, pile, barrow, wheel, dust, snowfall, sparkle, smoke, setVariant, variant: null,
    focusShadow(p, size = 9) { const d = sky.material.uniforms.sunDir.value; sun.position.set(p[0] + d.x * 30, p[1] + d.y * 30, p[2] + d.z * 30); sun.target.position.set(...p); const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix(); },
    update(t) { sky.material.uniforms.time.value = t; smoke.userData.update(t); snowfall.userData.update(t); sparkle.userData.update(0); wheel.rotation.x = -t * .8; stream.userData.u.wt.value = t * 2; },
  };
  setVariant('sunrise');
  return S;
}
