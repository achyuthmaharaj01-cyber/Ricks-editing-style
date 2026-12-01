// MARTINIQUE: tropical wharf (ice stack -> melt -> throne), beach bar, colonial waterfront, Mont Pelée in haze
import * as THREE from 'three';
import { TEX, mat, iceMat, add, group, boxUV, roundBox, makeSky, envFromSky, sunLight, hemi, point, motes, contactShadow, ctex, rng, signTex, clamp, lerp } from '../kit.js';
import { wharf, brig, waveFlag, water, bollard, ropeCoil, crate, barrel, palm, colonialBuilding, awning, terrain, iceBlock } from '../props.js';
import { Character, SPECS } from '../cast.js';

export function buildMartinique(engine) {
  const scene = new THREE.Scene();
  const sky = makeSky({ top: '#1f6fd0', hor: '#bfe6f6', low: '#7fc4d8', sun: [.35, .75, .4], sunCol: '#fff6dc', cloud: .38, cloudCol: '#ffffff', cloudShade: '#a9c4e0', sunSize: .9993 });
  scene.add(sky); scene.fog = new THREE.FogExp2('#cfe8f2', .006);
  const VAR = {
    noon: { top: '#1f6fd0', hor: '#bfe6f6', sun: [.35, .75, .4], sunCol: '#fff6dc', key: '#fff2d8', keyI: 4.2, hemiS: '#a8d4ff', hemiG: '#d8c09a', hemiI: 1.1, fog: '#cfe8f2', gain: .42 },
    golden: { top: '#3a6cc0', hor: '#ffd29a', sun: [-.75, .22, .5], sunCol: '#ffc070', key: '#ffbe78', keyI: 4.0, hemiS: '#8fb4e8', hemiG: '#e0a878', hemiI: .9, fog: '#f2d6b8', gain: .44 },
    blaze: { top: '#1a62c8', hor: '#d6f0fa', sun: [.2, .6, .7], sunCol: '#fff4d0', key: '#fff0d0', keyI: 4.4, hemiS: '#b0d8ff', hemiG: '#e0c8a0', hemiI: 1.15, fog: '#d8eef6', gain: .42 },
  };
  const sun = sunLight(scene, { color: '#fff2d8', intensity: 4.2, size: 9, radius: 3 });
  const hl = hemi(scene, '#a8d4ff', '#d8c09a', 1.1);
  const envs = {};
  const S = { name: 'martinique', variant: null };
  S.setVariant = (v) => { const V = VAR[v], u = sky.material.uniforms; u.top.value.set(V.top); u.hor.value.set(V.hor); u.sunDir.value.set(...V.sun).normalize(); u.sunCol.value.set(V.sunCol); sun.color.set(V.key); sun.intensity = V.keyI; hl.color.set(V.hemiS); hl.groundColor.set(V.hemiG); hl.intensity = V.hemiI; scene.fog.color.set(V.fog); if (!envs[v]) envs[v] = envFromSky(engine.renderer, sky); scene.environment = envs[v]; scene.environmentIntensity = 1; for (const k in C) C[k].gain(V.gain, .1); S.variant = v; };

  const sea = water(scene, { color: '#2fb4c4', deep: '#0b5d78', amp: .07, rough: .06 });
  // land: sand beach west + green hills behind
  const sandM = mat('cloth', { map: TEX.sand(), roughness: .95, color: '#ffffff' }); sandM.map.repeat.set(24, 24);
  const height = (x, z) => { const shore = THREE.MathUtils.smoothstep(-z, -4, 10); const beach = x < -9 ? 1 : THREE.MathUtils.smoothstep(-z, 8, 14); return -.6 + Math.max(shore, beach * THREE.MathUtils.smoothstep(-z, -3.5, 4)) * 1.3 + THREE.MathUtils.smoothstep(-z, 22, 70) * (6 + 6 * Math.sin(x * .05)); };
  terrain(scene, { size: 260, seg: 180, height, material: sandM });
  const hillM = mat('cloth', { color: '#3f7a3a', roughness: .95 });
  const hills = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hillM);
  for (const [x, z, sx, sy] of [[-40, -70, 45, 18], [20, -85, 55, 26], [70, -60, 35, 14], [-90, -40, 40, 16]]) { const h = hills.clone(); h.position.set(x, 0, z); h.scale.set(sx, sy, sx * .6); scene.add(h); }
  const pelee = new THREE.Mesh(new THREE.ConeGeometry(70, 48, 32), mat('cloth', { color: '#5f8a6a', roughness: 1 })); pelee.position.set(-30, 0, -170); scene.add(pelee);
  wharf(scene, { x0: -9, x1: 13, z0: -9, z1: 3, plank: '#c8a77c', seed: 57 });
  const ship = brig(scene, [1, 0, 6.2], 0); ship.userData.sails.forEach((s, i) => (s.visible = i % 3 === 0));
  // waterfront buildings
  colonialBuilding(scene, [-3, .9, -14], { w: 10, d: 6, h: 6.5, wall: '#f2c66a', shutter: '#2f8a7a' });
  colonialBuilding(scene, [8.5, .9, -14.5], { w: 8, d: 6, h: 6, wall: '#e8846a', shutter: '#2f5f9a', roof: '#a8483a' });
  colonialBuilding(scene, [-14, 1.0, -15], { w: 8, d: 6, h: 5.5, wall: '#9fd0c4', shutter: '#b8452f', arcade: false });
  colonialBuilding(scene, [18, .9, -13], { w: 7, d: 6, h: 7, wall: '#f6f0e2', shutter: '#3a7a3a', roof: '#c06a42', arcade: false, floors: 3 });
  // palms
  const palms = [[-11, -6, 7.5, .3], [-13.5, -2, 6.5, -.35], [-18, -5, 8, .2], [11.5, -7.5, 7, -.3], [15, -9, 8.5, .25], [-7.5, -11, 6, .2], [-22, 0, 7, .4], [22, -8, 7, -.2], [-26, -6, 9, .3]];
  const palmG = palms.map(([x, z, h, l], i) => palm(scene, x, z, { h, lean: l, seed: i + 3, rot: i * 1.3 }));
  palmG.forEach((p, i) => { p.position.y = height(palms[i][0], palms[i][1]); });
  // dock clutter
  bollard(scene, [-6, .9, 2.4]); bollard(scene, [6, .9, 2.4]); ropeCoil(scene, [7, .9, 1.5]);
  crate(scene, [9, .9, -2], .8, .3); crate(scene, [9.8, .9, -1.4], .7); barrel(scene, [10.5, .9, -3]); barrel(scene, [11.2, .9, -2.4], .9, '#7a4a2c'); barrel(scene, [9.5, .9, -4]);
  // bananas/fruit crates for life
  for (let i = 0; i < 2; i++) { const c = crate(scene, [-7.5 + i * .8, .9, -4.5], .6, i * .4); for (let k = 0; k < 5; k++) add(c, new THREE.SphereGeometry(.09, 8, 6), mat('paint', { color: ['#f2c43a', '#e8562a', '#7ab83a'][k % 3] }), [-.15 + (k % 3) * .15, .64, -.1 + Math.floor(k / 3) * .2]); }

  // ---- ice stack (130 tons) + melt
  const stack = group(scene, [-1.6, .9, -2.2]); const blocks = []; const r = rng(31); const im = iceMat({ opacity: .9, glow: .25 });
  const bgeo = roundBox(.62, .45, .62, .03, 2);
  for (let y = 0; y < 2; y++) for (let z = 0; z < 3; z++) for (let x = 0; x < 4; x++) { if (y === 1 && (x + z) % 3 === 0) continue; const m = add(stack, bgeo, im, [(x - 1.5) * .66, .225 + y * .46, (z - 1) * .66], { rot: [0, (r() - .5) * .08, 0] }); m.userData.y0 = .225 + y * .46; m.userData.k = .6 + r() * .6; blocks.push(m); }
  add(stack, new THREE.PlaneGeometry(.9, .45), new THREE.MeshStandardMaterial({ map: signTex('130 TONS', { w: 420, h: 200, bg: '#22302a', fg: '#f4f0e0', font: 'bold 92px Georgia', border: '#6a4a2c' }) }), [1.1, 1.15, 1.02], { rot: [0, -.3, .05], cast: false });
  const sawdustBed = add(stack, boxUV(2.9, .03, 2.2, 1), mat('cloth', { map: TEX.sawdust() }), [0, .015, 0], { cast: false }); sawdustBed.visible = false;
  const puddleM = new THREE.MeshPhysicalMaterial({ color: '#7fb0c0', roughness: .02, metalness: 0, clearcoat: 1, transparent: true, opacity: .85, envMapIntensity: 2 });
  const puddleTex = ctex('puddle', 512, 512, (c, w, h) => { c.clearRect(0, 0, w, h); const rr = rng(2); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, d = 200 + rr() * 40 + Math.sin(a * 3) * 25; i ? c.lineTo(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d) : c.moveTo(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); } c.fill(); });
  puddleM.alphaMap = puddleTex;
  const puddle = add(scene, new THREE.PlaneGeometry(1, 1), puddleM, [-1.2, .905, -1.5], { rot: [-Math.PI / 2, 0, 0], cast: false });
  const dripTex = ctex('wetplank', 256, 256, (c, w, h) => { c.fillStyle = 'rgba(40,25,10,.35)'; c.fillRect(0, 0, w, h); });

  // ---- ice throne (S13)
  const throne = group(scene, [-1.6, .9, -2.6]); const tm = iceMat({ opacity: .9, glow: .35 });
  const tb = (sx, sy, sz, x, y, z) => add(throne, roundBox(sx, sy, sz, .04, 2), tm, [x, y, z]);
  tb(2.0, .5, 1.2, 0, .25, 0); tb(1.6, .45, 1.0, 0, .72, -.05); tb(1.8, 1.6, .5, 0, 1.75, -.55); tb(.5, .7, 1.1, -.9, 1.3, 0); tb(.5, .7, 1.1, .9, 1.3, 0); tb(.7, .5, .45, 0, 2.8, -.55); tb(.4, .4, .4, -.75, 2.75, -.55); tb(.4, .4, .4, .75, 2.75, -.55);
  for (let i = 0; i < 3; i++) tb(1.0 - i * .2, .2, .6, 0, .1 - .0, .9 + i * .45 - .0).position.y = .1 + 0 * i; // steps
  throne.visible = false;
  const mist = motes(scene, { n: 260, box: [3.5, .6, 3], center: [-1.6, 1.2, -2.2], color: '#e8f8ff', size: .35, seed: 21, drift: [.03, .01, .02], opacity: .0 });
  const glints = motes(scene, { n: 70, box: [2.5, 3, 1.5], center: [-1.6, 2.4, -2.4], color: '#ffffff', size: .06, seed: 23, drift: [0, .02, 0], opacity: .0 });

  // ---- beach bar (S10)
  const bar = group(scene, [-15.5, height(-15.5, -3), -3], [0, .35, 0]);
  add(bar, roundBox(3.4, 1.1, .8, .03), mat('wood', { map: TEX.planks('#a86a3a', 61, 6) }), [0, .55, 0]);
  add(bar, boxUV(3.7, .08, 1.0, 1), mat('wood', { color: '#6a3f22', roughness: .5 }), [0, 1.14, 0]);
  awning(bar, [0, 0, -.7], { w: 4.2, d: 2.4, h: 2.9, a: '#d1352b', b: '#f6efe0' });
  const shelf = add(bar, boxUV(3, .06, .35, 1), mat('wood', { color: '#6a3f22' }), [0, 1.9, -1.4]);
  for (let i = 0; i < 9; i++) add(bar, new THREE.CylinderGeometry(.05, .06, .3 + (i % 3) * .05, 10), mat('glass', { color: ['#3a7a3a', '#8a3a2a', '#c8a03a'][i % 3], opacity: .8, transparent: true }), [-1.3 + i * .32, 2.1, -1.4]);
  add(bar, new THREE.PlaneGeometry(1.8, .5), new THREE.MeshStandardMaterial({ map: signTex('ICE DRINKS · FREE', { w: 700, h: 190, bg: '#f2e6c8', fg: '#1f5f8a', font: 'bold 70px Georgia', border: '#7a4a28' }) }), [0, 2.55, -.15], { rot: [-.2, 0, 0] });
  const glasses = []; const gm = new THREE.MeshPhysicalMaterial({ color: '#e8f8ff', roughness: .05, transparent: true, opacity: .35, clearcoat: 1, envMapIntensity: 2, side: THREE.DoubleSide });
  const lm = new THREE.MeshStandardMaterial({ color: '#e89a2a', roughness: .1, transparent: true, opacity: .85, emissive: '#7a3a00', emissiveIntensity: .25 });
  for (let i = 0; i < 4; i++) { const gl = group(bar, [-1.2 + i * .6, 1.18, .15]); add(gl, new THREE.CylinderGeometry(.075, .062, .2, 16, 1, true), gm, [0, .1, 0], { cast: false }); add(gl, new THREE.CylinderGeometry(.068, .058, .13, 16), lm, [0, .065, 0], { cast: false }); for (let k = 0; k < 3; k++) add(gl, roundBox(.05, .05, .05, .01, 1), iceMat({ glow: .4 }), [(k - 1) * .03, .13 + (k % 2) * .02, (k % 2) * .02], { rot: [k, k * 2, 0], cast: false }); glasses.push(gl); }
  const stools = []; for (let i = 0; i < 3; i++) stools.push(add(bar, new THREE.CylinderGeometry(.22, .18, .7, 12), mat('wood', { color: '#7a4a28' }), [-1 + i, .35, 1.0]));
  const tiki = point(bar, '#ffb060', 0, 6, [0, 2.3, -.4]);

  // atmosphere: gulls? heat shimmer motes
  const motesF = motes(scene, { n: 160, box: [16, 4, 10], center: [-2, 2.5, -2], color: '#fffbe8', size: .03, seed: 33, drift: [.02, .01, 0], opacity: .5 });

  // ---- cast
  const C = {
    tudor: new Character(SPECS.tudor, { res: 1.2 }).place(scene, [0, .9, -.6]),
    l1: new Character(SPECS.local1, { res: .9 }).place(scene, [-3.4, .9, -1]),
    l2: new Character(SPECS.local2, { res: .9 }).place(scene, [-.3, .9, -1.6]),
    l3: new Character(SPECS.local3, { res: .9 }).place(scene, [-4.2, .9, -2.4]),
    l4: new Character(SPECS.local4, { res: .8 }).place(scene, [1.0, .9, -3.0]),
    kid: new Character(SPECS.kid, { res: 1.0 }).place(scene, [-2.6, .9, -.6]),
    x1: new Character({ ...SPECS.local3, body: '#f6d8a0', sash: '#2f6a9a', facial: 'none', hat: 'straw' }, { res: .6 }).place(scene, [3, .9, -4]),
    x2: new Character({ ...SPECS.local2, body: '#d1352b', plaidB: '#f2f0e0', wrapA: '#2f9aa8' }, { res: .6 }).place(scene, [-5.5, .9, -4]),
    x3: new Character({ ...SPECS.local1, body: '#7ab83a', plaidB: '#f2c43a', hat: 'none' }, { res: .6 }).place(scene, [4.2, .9, -2]),
  };
  for (const k in C) contactShadow(C[k].root, .42, .35, [0, .01, 0]);
  Object.assign(S, {
    scene, sky, sun, chars: C, ship, stack, blocks, puddle, sawdustBed, throne, mist, glints, bar, glasses, tiki, height,
    focusShadow(p, size = 9) { const d = sky.material.uniforms.sunDir.value; sun.position.set(p[0] + d.x * 30, p[1] + d.y * 30, p[2] + d.z * 30); sun.target.position.set(...p); const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix(); },
    setMelt(m) { // 0 = fresh stack, 1 = mostly gone
      blocks.forEach((b) => { const k = clamp(m * b.userData.k * 1.25); const s = 1 - k * .82; b.scale.set(s, Math.max(.05, s * (1 - k * .3)), s); b.position.y = b.userData.y0 * (1 - k * .9) - (1 - s) * .2 + .02; b.visible = s > .2; });
      const ps = .3 + m * 4.6; puddle.scale.set(ps * 1.3, ps, 1); puddle.material.opacity = .25 + m * .65;
    },
    update(t) { sky.material.uniforms.time.value = t; sea.userData.u.wt.value = t; waveFlag(ship, t); ship.position.y = Math.sin(t * .7) * .06; ship.rotation.z = Math.sin(t * .5) * .01; motesF.userData.update(t); mist.userData.update(t); glints.userData.update(t); palmG.forEach((p, i) => { p.userData.crown.rotation.z = Math.sin(t * 1.1 + i) * .03; p.userData.crown.rotation.x = Math.sin(t * .8 + i * 2) * .02; }); },
  });
  S.setVariant('noon'); S.setMelt(0);
  return S;
}
