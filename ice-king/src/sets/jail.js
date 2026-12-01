// JAIL: 1810s stone debtors' cell at night, moonlight through a barred window, puddle on the floor
import * as THREE from 'three';
import { TEX, mat, add, group, boxUV, roundBox, makeSky, sunLight, hemi, point, beam, motes, contactShadow, ctex, rng } from '../kit.js';
import { Character, SPECS } from '../cast.js';

export function buildJail(engine) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05070d'); scene.fog = new THREE.FogExp2('#0a1020', .04);
  const W = 4.2, D = 4.6, H = 3.4;
  const stoneM = mat('stone', { map: TEX.stone('#86827a', 101, 4, 7, '#4a4640'), roughness: .95 }); stoneM.map.repeat.set(2, 1.4);
  const floorM = mat('stone', { map: TEX.stone('#5a5c62', 102, 5, 5, '#2a2c32'), roughness: .9 }); floorM.map.repeat.set(2, 2);
  add(scene, boxUV(W, .1, D, 1), floorM, [0, -.05, 0], { cast: false });
  add(scene, boxUV(W, .1, D, 1), stoneM, [0, H, 0], { cast: false });
  // back wall with window opening (built from 4 pieces)
  const wy = 2.4, ww = .9, wh = .8;
  add(scene, boxUV(W, wy - wh / 2, .4, 1), stoneM, [0, (wy - wh / 2) / 2, -D / 2]);
  add(scene, boxUV(W, H - wy - wh / 2, .4, 1), stoneM, [0, H - (H - wy - wh / 2) / 2, -D / 2]);
  for (const s of [-1, 1]) add(scene, boxUV((W - ww) / 2, wh, .4, 1), stoneM, [s * (ww / 2 + (W - ww) / 4), wy, -D / 2]);
  for (let i = 0; i < 4; i++) add(scene, new THREE.CylinderGeometry(.025, .025, wh, 8), mat('iron'), [-ww / 2 + (i + .5) * ww / 4, wy, -D / 2]);
  add(scene, new THREE.BoxGeometry(ww, .04, .05), mat('iron'), [0, wy, -D / 2]);
  // outside: moonlit snowy night plane
  const night = ctex('nightwin', 512, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1a3a'); g.addColorStop(.62, '#30508a'); g.addColorStop(.63, '#c8d8f0'); g.addColorStop(1, '#8aa0c8'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f2e0'; c.beginPath(); c.arc(w * .68, h * .22, 34, 0, 7); c.fill(); const r = rng(4); for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,255,255,${r()})`; c.fillRect(r() * w, r() * h * .6, 1.5, 1.5); } c.fillStyle = '#18243a'; for (let i = 0; i < 8; i++) { const x = i * 70 + 10; c.beginPath(); c.moveTo(x, h * .63); c.lineTo(x + 30, h * .35 + (i % 3) * 20); c.lineTo(x + 60, h * .63); c.fill(); } });
  add(scene, new THREE.PlaneGeometry(3, 2.2), new THREE.MeshBasicMaterial({ map: night, toneMapped: false, fog: false }), [0, wy, -D / 2 - 1.2], { cast: false });
  // side walls; right side = iron bar door wall
  add(scene, boxUV(.4, H, D, 1), stoneM, [-W / 2, H / 2, 0]);
  const barM = mat('iron', { color: '#2c2e33', roughness: .5 });
  for (let i = 0; i < 12; i++) add(scene, new THREE.CylinderGeometry(.03, .03, H, 8), barM, [W / 2, H / 2, -D / 2 + .3 + i * .36]);
  for (const y of [.4, 1.9, 3.1]) add(scene, new THREE.BoxGeometry(.06, .08, D), barM, [W / 2, y, 0]);
  add(scene, new THREE.BoxGeometry(.5, .5, .1), barM, [W / 2 + .05, 1.15, .5]);
  // corridor beyond bars (dim warm torch)
  add(scene, boxUV(.3, H, D + 4, 1), stoneM, [W / 2 + 2.2, H / 2, 0]); add(scene, boxUV(2.4, .1, D + 4, 1), floorM, [W / 2 + 1.1, -.05, 0]);
  const torch = point(scene, '#ff9a4a', 6, 7, [W / 2 + 1.8, 2.3, 1.4], false);
  point(scene, '#7a90d0', 9, 7, [.9, 1.6, 2.4]);
  add(scene, new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshStandardMaterial({ emissive: '#ffa050', emissiveIntensity: 8, color: '#000' }), [W / 2 + 1.95, 2.3, 1.4]);
  // cot + blanket + bucket + tally marks
  const cot = group(scene, [-1.2, 0, -1.2]);
  add(cot, roundBox(.9, .12, 2.0, .03), mat('wood', { map: TEX.planks('#6a4a30', 105, 3) }), [0, .48, 0]);
  for (const x of [-.38, .38]) for (const z of [-.9, .9]) add(cot, new THREE.BoxGeometry(.08, .48, .08), mat('wood', { color: '#4a3020' }), [x, .24, z]);
  const bl = new THREE.PlaneGeometry(.95, 1.4, 8, 8); const bp = bl.attributes.position; for (let i = 0; i < bp.count; i++) bp.setZ(i, Math.sin(bp.getX(i) * 6) * .03 + Math.cos(bp.getY(i) * 5) * .03); bl.computeVertexNormals();
  add(cot, bl, mat('cloth', { map: TEX.stripes('#5a4a6a', '#6a5a7a', 6, 'bl'), side: THREE.DoubleSide }), [0, .56, .2], { rot: [-Math.PI / 2, 0, 0] });
  const bucket = group(scene, [1.2, 0, -1.6]); add(bucket, new THREE.CylinderGeometry(.2, .17, .35, 14, 1, true), mat('wood', { map: TEX.planks('#7a5a3a', 106, 1), side: THREE.DoubleSide }), [0, .175, 0]);
  const tally = ctex('tally', 256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(235,230,215,.8)'; c.lineWidth = 4; for (let g = 0; g < 4; g++) { for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(20 + g * 56 + i * 9, 30); c.lineTo(22 + g * 56 + i * 9, 95); c.stroke(); } c.beginPath(); c.moveTo(14 + g * 56, 80); c.lineTo(56 + g * 56, 40); c.stroke(); } });
  add(scene, new THREE.PlaneGeometry(.8, .4), new THREE.MeshStandardMaterial({ map: tally, transparent: true, depthWrite: false }), [-W / 2 + .21, 1.6, .2], { rot: [0, Math.PI / 2, 0], cast: false });
  // floor puddle (reflective)
  const pud = ctex('jpud', 256, 256, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.283, d = 95 + Math.sin(a * 3) * 14 + Math.sin(a * 7) * 6; i ? c.lineTo(128 + Math.cos(a) * d, 128 + Math.sin(a) * d) : c.moveTo(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); } c.fill(); });
  add(scene, new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshPhysicalMaterial({ color: '#6f90c8', roughness: .03, clearcoat: 1, alphaMap: pud, transparent: true, envMapIntensity: 3, emissive: '#5a7ab8', emissiveIntensity: .55 }), [1.0, .004, 1.35], { rot: [-Math.PI / 2, 0, 0], cast: false });
  // lights: moon key through window
  const moon = new THREE.SpotLight('#9fb8ff', 120, 14, .38, .5, 1.2); moon.position.set(.4, wy + .3, -D / 2 - 2.2); moon.target.position.set(-.2, 0, .8); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0005; moon.shadow.radius = 3; scene.add(moon, moon.target);
  hemi(scene, '#3a4260', '#2a2018', .5);
  beam(scene, { from: [0, wy, -D / 2 + .1], to: [-.3, 0, 1.0], r0: .35, r1: 1.0, color: '#8fb0ff', opacity: .1 });
  const dust = motes(scene, { n: 180, box: [1.4, 2.6, 2.6], center: [-.1, 1.3, -.4], color: '#c8d8ff', size: .02, seed: 41, drift: [.01, .02, .0], opacity: .6 });
  // env for puddle/iron reflections
  const es = new THREE.Scene(); es.background = new THREE.Color('#203050'); const pm = new THREE.PMREMGenerator(engine.renderer); scene.environment = pm.fromScene(es).texture; scene.environmentIntensity = .4;
  // moth (2D sprite plane)
  const mothTex = ctex('moth', 128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.fillStyle = '#c8b8a0'; c.strokeStyle = '#22130c'; c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(64 + s * 28, 56, 28, 20, s * .4, 0, 7); c.fill(); c.stroke(); } c.fillStyle = '#22130c'; c.beginPath(); c.ellipse(64, 64, 8, 22, 0, 0, 7); c.fill(); });
  const moth = add(scene, new THREE.PlaneGeometry(.16, .16), new THREE.MeshStandardMaterial({ map: mothTex, alphaTest: .5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: mothTex, emissiveIntensity: .3 }), [0, 1, 0], { cast: false });
  const C = { tudor: new Character(SPECS.tudor, { res: 1.2 }).place(scene, [-.15, 0, .2]) };
  C.tudor.gain(.62, .16); contactShadow(C.tudor.root, .45, .5, [0, .01, 0]);
  return {
    name: 'jail', scene, chars: C, moth,
    update(t) { dust.userData.update(t); torch.intensity = 6 + Math.sin(t * 13) * .8 + Math.sin(t * 7.3) * .6; },
  };
}
