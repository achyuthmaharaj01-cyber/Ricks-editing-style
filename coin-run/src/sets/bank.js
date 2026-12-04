// BANK: exterior (ramp, steps, street, parking lot) + marble lobby + teller windows + side-on steel vault + hallway + coin room
import * as THREE from 'three';
import { TEX, mat, add, group, boxUV, roundBox, makeSky, envFromSky, sunLight, hemi, point, beam, motes, contactShadow, ctex, rng, signTex, canvas, clamp, lerp, noiseOverlay } from '../kit.js';
import { Character, SPECS } from '../cast.js';
import { coin, coinHeap, mintBox, boxStack, handTruck, hatchback, pallet, goldMat, BOX } from '../props2.js';

const FL = .45; // interior floor height
export function buildBank(engine) {
  const scene = new THREE.Scene();
  const sky = makeSky({ top: '#2f6fc8', hor: '#cfe4f2', low: '#a8b8c8', sun: [-.35, .62, .7], sunCol: '#fff4dc', cloud: .42, cloudShade: '#9fb2cc' });
  scene.add(sky); scene.fog = new THREE.FogExp2('#d8e6f0', .006);
  const sun = sunLight(scene, { color: '#fff0d8', intensity: 3.6, size: 10, radius: 4 });
  const hl = hemi(scene, '#c8dcf4', '#a89880', .9);
  scene.environment = envFromSky(engine.renderer, sky); scene.environmentIntensity = .8;

  // ---------------- materials
  const marble = ctex('marbleFloor', 1024, 1024, (c, w, h) => { const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? '#e9e2d2' : '#2f4a40'; c.fillRect(i * s, j * s, s, s); } const r = rng(3); for (let k = 0; k < 260; k++) { c.strokeStyle = `rgba(${r() < .5 ? '255,255,255' : '40,30,20'},${.06 + r() * .12})`; c.lineWidth = 1 + r() * 2; c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let q = 0; q < 8; q++) { x += (r() - .5) * 60; y += (r() - .5) * 60; c.lineTo(x, y); } c.stroke(); } c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, h); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); } }, { repeat: [3, 3] });
  const floorM = new THREE.MeshPhysicalMaterial({ map: marble, roughness: .18, clearcoat: .8, clearcoatRoughness: .1 });
  const wallM = mat('paint', { map: TEX.plaster('#e8c89a', 311), roughness: .9 }); wallM.map.repeat.set(3, 2);
  const woodM = mat('wood', { map: TEX.planks('#6a3a22', 312, 6), roughness: .45 });
  const stoneM = mat('stone', { map: TEX.stone('#cfc6b4', 313, 3, 6, '#a8a090'), roughness: .9 }); stoneM.map.repeat.set(4, 2);
  const brass = mat('brass'); const glassM = new THREE.MeshPhysicalMaterial({ color: '#e8f4ff', roughness: .04, transparent: true, opacity: .18, clearcoat: 1, envMapIntensity: 1.5, side: THREE.DoubleSide });

  // ---------------- exterior: street, sidewalk, landing, ramp, steps
  const asphalt = ctex('asphalt', 512, 512, (c, w, h) => { c.fillStyle = '#4a4c50'; c.fillRect(0, 0, w, h); noiseOverlay(c, w, h, .18, 9); }, { repeat: [20, 20] });
  add(scene, new THREE.PlaneGeometry(120, 80), mat('stone', { map: asphalt, roughness: .85 }), [0, -.01, 40], { rot: [-Math.PI / 2, 0, 0], cast: false });
  const lines = ctex('plines', 512, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4f0e0'; for (let i = 0; i < 8; i++) c.fillRect(i * 64, 0, 6, h); }, { repeat: [1, 1] });
  add(scene, new THREE.PlaneGeometry(30, 5), new THREE.MeshStandardMaterial({ map: lines, transparent: true, depthWrite: false }), [0, .005, 13], { rot: [-Math.PI / 2, 0, 0], cast: false });
  add(scene, boxUV(40, .15, 3, 2), mat('stone', { map: TEX.stone('#bdb8ae', 314, 8, 2, '#8a8680'), roughness: .9 }), [0, .075, 9.5], { cast: false });
  add(scene, boxUV(14, FL, 1.8, 2), stoneM, [0, FL / 2, 6.9]); // landing
  for (let i = 0; i < 3; i++) add(scene, boxUV(5, FL / 3, .35, 2), stoneM, [0, (3 - i) * FL / 6, 7.8 + i * .35], { scale: [1, 3 - i, 1] });
  const ramp = add(scene, boxUV(4.4, .12, 1.2, 1), stoneM, [-9.1, FL / 2, 7.1], { rot: [0, 0, -Math.atan2(FL, 4.4)] });
  for (const z of [6.5, 7.7]) add(scene, new THREE.CylinderGeometry(.03, .03, 4.6, 8), brass, [-9.1, FL / 2 + .85, z], { rot: [0, 0, Math.PI / 2 - Math.atan2(FL, 4.4)] });
  // facade (outside face of front wall) with windows + door opening
  const facade = group(scene, [0, 0, 6]);
  const fw = (w, h, x, y) => add(facade, boxUV(w, h, .5, 2), stoneM, [x, y, 0]);
  fw(16, 1.4, 0, .7); fw(16, 2.4, 0, 6.8); for (const x of [-7.5, -4.2, -1.6, 1.6, 4.2, 7.5]) fw(x === -1.6 || x === 1.6 ? .8 : 1.4, 4.2, x, 3.5);
  const facadeTop = add(facade, boxUV(17, .6, 1.2, 2), stoneM, [0, 8.1, .3]);
  add(facade, new THREE.PlaneGeometry(5, .9), new THREE.MeshStandardMaterial({ map: signTex('FIRST CITIZENS BANK', { w: 1200, h: 200, bg: '#e8e0cc', fg: '#2a3a2a', font: 'bold 100px Georgia', border: '#c8bca4', key: 'fb' }), roughness: .7 }), [0, 6.6, .26], { cast: false });
  const paneM = glassM.clone(); // the pane the BC crane flies through gets its own fadeable material
  for (const x of [-5.85, -2.9, 2.9, 5.85]) add(facade, new THREE.PlaneGeometry(1.9, 4.2), x === 2.9 ? paneM : glassM, [x, 3.5, 0], { cast: false });
  for (const x of [-6.2, -2.4, 2.4, 6.2]) { add(scene, new THREE.CylinderGeometry(.32, .36, 6.8, 20), stoneM, [x, FL + 3.4, 7.3]); }
  // glass doors (pivot)
  const doors = []; for (const s of [-1, 1]) { const d = group(facade, [s * 1.2, FL, 0]); add(d, new THREE.BoxGeometry(1.15, 2.9, .05), glassM, [-s * .58, 1.45, 0], { cast: false }); for (const [w, h, x, y] of [[1.2, .08, 0, 2.9], [1.2, .08, 0, .04], [.06, 2.9, -.58, 1.45], [.06, 2.9, .58, 1.45]]) add(d, new THREE.BoxGeometry(w, h, .07), brass, [-s * .58 + x, y, 0]); add(d, new THREE.CylinderGeometry(.02, .02, .6, 8), brass, [-s * .95, 1.3, .07]); doors.push(d); }
  // street dressing: lamp posts, trees, opposite buildings
  for (const x of [-12, 12]) { add(scene, new THREE.CylinderGeometry(.06, .08, 4.5, 10), mat('iron', { color: '#2a2c30' }), [x, 2.25, 10.6]); add(scene, new THREE.SphereGeometry(.22, 16, 10), new THREE.MeshStandardMaterial({ color: '#fff8e0', emissive: '#ffe8b0', emissiveIntensity: .3 }), [x, 4.6, 10.6]); }
  for (const x of [-16, 16]) { add(scene, new THREE.CylinderGeometry(.15, .2, 3, 10), mat('wood', { color: '#5a3a24' }), [x, 1.5, 10.2]); const cr = add(scene, new THREE.IcosahedronGeometry(1.8, 2), mat('cloth', { color: '#4a8a3a', roughness: .9, flatShading: true }), [x, 4.2, 10.2]); }
  const opp = group(scene, [0, 0, 32]); const R = rng(9);
  for (let i = 0; i < 7; i++) { const w = 7 + R() * 3, h = 8 + R() * 10; add(opp, boxUV(w, h, 6, 2), mat('paint', { map: TEX.plaster(['#c8a888', '#a8b8c8', '#d8c8a0', '#b8786a'][i % 4], 320 + i), roughness: .9 }), [-24 + i * 8, h / 2, 0]); const wins = ctex('owin' + i, 256, 512, (c, ww, hh) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, ww, hh); c.fillStyle = '#2a3a4a'; for (let y = 0; y < 8; y++) for (let x = 0; x < 3; x++) c.fillRect(30 + x * 80, 30 + y * 60, 40, 36); }); add(opp, new THREE.PlaneGeometry(w * .9, h * .9), new THREE.MeshStandardMaterial({ map: wins, transparent: true }), [-24 + i * 8, h / 2, -3.01], { rot: [0, Math.PI, 0], cast: false }); }
  const car = hatchback(scene, [4.2, 0, 12.2], -Math.PI / 2, { trunkOpen: 1 });

  // ---------------- lobby interior (raised to FL)
  const L = group(scene, [0, FL, 0]);
  add(L, new THREE.PlaneGeometry(16, 16), floorM, [0, .001, -2], { rot: [-Math.PI / 2, 0, 0], cast: false });
  add(L, boxUV(16, 7, .3, 2), wallM, [0, 3.5, -10]);                     // back wall
  add(L, boxUV(.3, 7, 16, 2), wallM, [-8, 3.5, -2]);                     // left wall
  // right wall with hallway opening at z -8..-6
  add(L, boxUV(.3, 7, 13.7, 2), wallM, [8, 3.5, -.85]); add(L, boxUV(.3, 7, 1.85, 2), wallM, [8, 3.5, -9.1]); add(L, boxUV(.3, 4.3, 2.3, 2), wallM, [8, 4.85, -7]);
  add(L, boxUV(16, .3, 16, 2), mat('paint', { map: TEX.plaster('#f2ead8', 315), roughness: .9 }), [0, 7, -2], { cast: false });
  // wainscot
  add(L, boxUV(15.9, 1.1, .05, 1), woodM, [0, .55, -9.83]); add(L, boxUV(.05, 1.1, 15.9, 1), woodM, [-7.83, .55, -2]);
  // columns inside
  for (const x of [-5.5, 5.5]) for (const z of [-1.5, 3.5]) { add(L, new THREE.CylinderGeometry(.34, .38, 7, 24), mat('stone', { color: '#efe8da', roughness: .5 }), [x, 3.5, z]); add(L, boxUV(.9, .3, .9, 1), mat('stone', { color: '#e0d8c8' }), [x, .15, z]); add(L, boxUV(.9, .3, .9, 1), mat('stone', { color: '#e0d8c8' }), [x, 6.85, z]); }
  // pendant lights
  const pend = []; for (const x of [-3, 3]) for (const z of [-6, 1]) { add(L, new THREE.CylinderGeometry(.01, .01, 1.5, 6), mat('iron'), [x, 6.25, z]); const gl = add(L, new THREE.SphereGeometry(.28, 20, 12), new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffe0a0', emissiveIntensity: 2.2 }), [x, 5.4, z], { cast: false }); pend.push(gl); }
  const warm1 = point(L, '#ffc888', 30, 14, [0, 5, -5]), warm2 = point(L, '#ffc888', 22, 14, [0, 5, 2]);
  // teller counter with 3 windows
  const counter = group(L, [0, 0, -4]);
  add(counter, roundBox(12.4, 1.1, .8, .03, 2), woodM, [0, .55, 0]);
  add(counter, boxUV(12.6, .06, .95, 1), new THREE.MeshPhysicalMaterial({ color: '#f2ece0', roughness: .15, clearcoat: .8, map: marble }), [0, 1.13, 0]);
  for (const x of [-6.2, -3.3, -1.9, -.7, .7, 1.9, 3.3, 6.2]) add(counter, boxUV(.06, 1.2, .06, 1), brass, [x, 1.76, -.2]);
  for (const [x0, x1] of [[-6.2, -3.3], [-1.9, -.7], [.7, 1.9], [3.3, 6.2]]) add(counter, new THREE.BoxGeometry(x1 - x0, 1.2, .02), glassM, [(x0 + x1) / 2, 1.76, -.2], { cast: false });
  for (const x of [-2.6, 0, 2.6]) add(counter, new THREE.BoxGeometry(1.4, .55, .02), glassM, [x, 2.1, -.2], { cast: false });
  add(counter, boxUV(12.4, .08, .1, 1), brass, [0, 2.38, -.2]);
  ['1', '2', '3'].forEach((n, i) => add(counter, new THREE.PlaneGeometry(.7, .26), new THREE.MeshStandardMaterial({ map: signTex('TELLER ' + n, { w: 360, h: 130, bg: '#1d3a2a', fg: '#e8c46a', font: 'bold 64px Georgia', border: '#0d1a12', key: 'tl' + n }) }), [-2.6 + i * 2.6, 2.62, -.18], { cast: false }));
  // stanchions
  for (let i = 0; i < 5; i++) { add(L, new THREE.CylinderGeometry(.03, .03, .95, 10), brass, [-4 + i * 2, .48, -1.6]); add(L, new THREE.CylinderGeometry(.18, .2, .04, 16), brass, [-4 + i * 2, .02, -1.6]); }
  for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(1, .03, 8, 24, Math.PI); const m = add(L, g, mat('cloth', { color: '#8a1f2a', roughness: .6 }), [-3 + i * 2, .92, -1.6], { rot: [Math.PI, 0, 0], scale: [1, .25, 1] }); }
  // calendar + clock on back wall
  const calCv = canvas(512, 640), cg = calCv.getContext('2d'); const calTex = new THREE.CanvasTexture(calCv); calTex.colorSpace = THREE.SRGBColorSpace;
  const drawCal = (week) => { cg.fillStyle = '#fbf8f0'; cg.fillRect(0, 0, 512, 640); cg.fillStyle = '#b8302a'; cg.fillRect(0, 0, 512, 150); cg.fillStyle = '#fff'; cg.font = 'bold 84px sans-serif'; cg.textAlign = 'center'; cg.fillText('MARCH', 256, 110); cg.fillStyle = '#22130c'; cg.font = 'bold 300px sans-serif'; cg.fillText(String(3 + week * 7), 256, 470); cg.font = 'bold 50px sans-serif'; cg.fillStyle = '#7a7a7a'; cg.fillText('FRIDAY', 256, 580); calTex.needsUpdate = true; };
  drawCal(0); let calWeek = 0;
  const cal = add(L, new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshStandardMaterial({ map: calTex, roughness: .8 }), [2.0, 3.4, -9.83], { cast: false });
  const flip = group(L, [2.0, 4.02, -9.8]); const flipPage = add(flip, new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshStandardMaterial({ color: '#fbf8f0', side: THREE.DoubleSide }), [0, -.62, 0], { cast: false }); flip.visible = false;
  const clockTex = ctex('clockface', 256, 256, (c, w, h) => { c.fillStyle = '#fbf8f0'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.strokeStyle = '#22130c'; c.lineWidth = 8; c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.fillStyle = '#22130c'; c.fillRect(128 + Math.cos(a) * 100 - 4, 128 + Math.sin(a) * 100 - 4, 8, 8); } });
  add(L, new THREE.CircleGeometry(.45, 32), new THREE.MeshStandardMaterial({ map: clockTex }), [-1.5, 4.6, -9.83], { cast: false });
  const hands = group(L, [-1.5, 4.6, -9.8]); add(hands, new THREE.BoxGeometry(.03, .3, .01), mat('paint', { color: '#22130c' }), [0, .15, 0]); const hh2 = group(hands, [0, 0, .005]); add(hh2, new THREE.BoxGeometry(.03, .22, .01), mat('paint', { color: '#22130c' }), [0, .11, 0]);
  // vault on back wall (side-on look): recessed steel door with spoked wheel, swing pivot
  const vault = group(L, [-5.6, 0, -9.84]);
  add(vault, new THREE.TorusGeometry(1.35, .18, 16, 48), mat('iron', { color: '#8a9098', metalness: .9, roughness: .35 }), [0, 1.75, .05]);
  add(vault, new THREE.CircleGeometry(1.3, 40), mat('paint', { color: '#1a1c20' }), [0, 1.75, -.01], { cast: false });
  const vInside = group(vault, [0, 0, -1]); for (let i = 0; i < 3; i++) add(vInside, boxUV(2.2, .05, .5, 1), mat('iron', { color: '#6a6e74' }), [0, .8 + i * .6, -.4]);
  for (let i = 0; i < 6; i++) mintBox(vInside, [-.7 + (i % 3) * .5, .85 + Math.floor(i / 3) * .6, -.4], 0);
  const vDoor = group(vault, [-1.35, 1.75, .15]);
  const dg = add(vDoor, new THREE.CylinderGeometry(1.28, 1.28, .36, 48), new THREE.MeshStandardMaterial({ color: '#a8aeb6', metalness: .95, roughness: .28, envMapIntensity: 1.2 }), [1.35, 0, 0], { rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(vDoor, new THREE.CylinderGeometry(.06, .06, .5, 12), mat('iron', { color: '#d0d4d8', metalness: 1, roughness: .2 }), [1.35 + Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0], { rot: [Math.PI / 2, 0, 0] }); }
  const wheel = group(vDoor, [1.35, 0, .3]); add(wheel, new THREE.TorusGeometry(.42, .04, 10, 32), mat('iron', { color: '#d8dce0', metalness: 1, roughness: .2 }), [0, 0, 0]); for (let i = 0; i < 3; i++) add(wheel, new THREE.BoxGeometry(.9, .05, .05), mat('iron', { color: '#d8dce0', metalness: 1, roughness: .2 }), [0, 0, 0], { rot: [0, 0, i * Math.PI / 3] });
  // hallway door frame + hallway + coin room (x 8..26)
  add(L, boxUV(.12, 2.7, .1, 1), woodM, [8.0, 1.35, -5.9]); add(L, boxUV(.12, 2.7, .1, 1), woodM, [8.0, 1.35, -8.1]); add(L, boxUV(.12, .1, 2.3, 1), woodM, [8.0, 2.72, -7]);
  const H = group(L, [0, 0, 0]);
  add(H, new THREE.PlaneGeometry(10, 2.2), new THREE.MeshPhysicalMaterial({ map: marble, roughness: .2, clearcoat: .6 }), [13, .002, -7], { rot: [-Math.PI / 2, 0, 0], cast: false });
  add(H, boxUV(10, 3.2, .2, 2), wallM, [13, 1.6, -8.1]); add(H, boxUV(10, 3.2, .2, 2), wallM, [13, 1.6, -5.9]); add(H, boxUV(10, .2, 2.4, 2), wallM, [13, 3.2, -7]);
  for (let i = 0; i < 3; i++) { add(H, new THREE.BoxGeometry(.8, .06, .25), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#e8f2ff', emissiveIntensity: 1.6 }), [10 + i * 3, 3.08, -7], { cast: false }); }
  const hallLight = point(H, '#e8f0ff', 8, 8, [13, 2.8, -7]);
  // coin room
  const C0 = [22, 0, -9];
  add(H, new THREE.PlaneGeometry(9, 12), mat('stone', { map: TEX.stone('#9a9890', 316, 6, 6, '#6a6862'), roughness: .8 }), [22, .001, -8], { rot: [-Math.PI / 2, 0, 0], cast: false });
  add(H, boxUV(9, 4.5, .2, 2), wallM, [22, 2.25, -14]); add(H, boxUV(.2, 4.5, 12, 2), wallM, [26.5, 2.25, -8]); add(H, boxUV(.2, 4.5, 5, 2), wallM, [17.9, 2.25, -11.5]); add(H, boxUV(.2, 4.5, 3.6, 2), wallM, [17.9, 2.25, -3.9]);
  add(H, boxUV(9, .2, 12, 2), mat('paint', { color: '#d8d4cc' }), [22, 4.5, -8], { cast: false });
  const heap = coinHeap(H, [22.5, 0, -10], { n: 5200, radius: 3.6, height: 3.0, r: .06, seed: 4 });
  for (let i = 0; i < 4; i++) boxStack(H, [19.2 + (i % 2) * 6.4, 0, -13 + Math.floor(i / 2) * .5], 18, 6, 3, 30 + i);
  for (let i = 0; i < 3; i++) add(H, new THREE.BoxGeometry(1.4, .06, .3), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#f0f6ff', emissiveIntensity: 1.8 }), [20 + i * 2.2, 4.38, -8], { cast: false });
  const roomLight = point(H, '#f0f4ff', 30, 14, [22, 4, -7], true); const goldBounce = point(H, '#ffc860', 6, 6, [22, 1, -6]);
  // falling coins (trickle + pour) instanced, closed-form
  const fallN = 260, fall = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .06, .012, 14), goldMat(), fallN); fall.castShadow = true; H.add(fall); fall.frustumCulled = false;
  const fr = rng(77), fseed = Array.from({ length: fallN }, () => [fr(), fr(), fr(), fr()]);
  const setFall = (t, { origin, spread = .6, rate = 1, g = 9.8, h0 = 4.2, active = true }) => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
    for (let i = 0; i < fallN; i++) { const [a, b, c2, d] = fseed[i]; const per = .9; const life = ((t * rate + a * per) % per) / per; const tt = life * Math.sqrt(2 * h0 / g);
      const y = h0 - .5 * g * tt * tt; v.set(origin[0] + (b - .5) * spread, active ? Math.max(origin[1], origin[1] + y) : -50, origin[2] + (c2 - .5) * spread); e.set(t * 7 + d * 6, t * 3 + a * 6, d * 3); q.setFromEuler(e); m.compose(v, q, new THREE.Vector3(1, 1, 1)); fall.setMatrixAt(i, m); }
    fall.instanceMatrix.needsUpdate = true;
  };
  // hero props
  const truck = handTruck(scene, [0, FL, 0], 0); const truckStack = group(truck, [0, .05, .08]); const truckBoxes = []; for (let i = 0; i < 12; i++) { const b = mintBox(truckStack, [0, i * .305, 0], (i % 3 - 1) * .04); truckBoxes.push(b); }
  const setTruck = (n) => truckBoxes.forEach((b, i) => (b.visible = i < n));
  // counter macro: shrink-wrapped coin roll
  const roll = group(L, [0, 1.17, -3.75]); { const rl = add(roll, new THREE.CylinderGeometry(.075, .075, .55, 32), goldMat(), [0, 0, 0], { rot: [0, 0, Math.PI / 2] }); for (let i = 0; i < 18; i++) add(roll, new THREE.TorusGeometry(.076, .004, 6, 32), mat('brass', { color: '#b88a2a' }), [-.26 + i * .03, 0, 0], { rot: [0, Math.PI / 2, 0], cast: false });
    add(roll, new THREE.CylinderGeometry(.085, .085, .6, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#f0faff', roughness: .05, transparent: true, opacity: .3, clearcoat: 1, envMapIntensity: 3, side: THREE.DoubleSide }), [0, 0, 0], { rot: [0, 0, Math.PI / 2], cast: false });
    add(roll, new THREE.PlaneGeometry(.3, .07), new THREE.MeshStandardMaterial({ map: signTex('U.S. MINT · $25', { w: 520, h: 120, bg: '#2a4f8a', fg: '#f4f0e6', font: 'bold 58px sans-serif', border: '#f4f0e6', key: 'roll' }), transparent: true }), [0, .0, .087], { cast: false }); }
  roll.visible = false;
  // parking-lot convoy: pallets on pallet jacks
  const convoy = []; for (let i = 0; i < 6; i++) { const p = pallet(scene, [0, 0, 0], 0, ['$250,000', '$400,000', '$150,000', '$300,000', '$500,000', '$250,000'][i], i); convoy.push(p); }
  // beams through front windows
  const beams = [-5.85, -2.9, 2.9, 5.85].map((x) => beam(L, { from: [x, 4.5, 5.7], to: [x - 1.2, 0, 0.5], r0: .7, r1: 1.4, color: '#fff2d8', opacity: .07 }));
  const dust = motes(L, { n: 260, box: [14, 5, 10], center: [0, 2.6, 1], color: '#fff2d0', size: .02, seed: 81, drift: [.01, .01, 0], opacity: .55 });

  // ---------------- cast
  const C = {
    hero: new Character(SPECS.hero, { res: 1.15 }).place(scene, [0, FL, 0]),
    dana: new Character(SPECS.dana, { res: 1.15 }).place(scene, [0, FL, -5]),
    raj: new Character(SPECS.teller2, { res: .8 }).place(scene, [-2.6, FL, -5]),
    bev: new Character(SPECS.teller3, { res: .8 }).place(scene, [2.6, FL, -5]),
    pruitt: new Character(SPECS.pruitt, { res: 1.1 }).place(scene, [20, FL, -5]),
    b1: new Character(SPECS.buyer1, { res: .6 }).place(scene, [0, 0, 20]),
    b2: new Character(SPECS.buyer2, { res: .6 }).place(scene, [0, 0, 20]),
    b3: new Character({ ...SPECS.buyer1, body: '#6a8a3a', hat: 'none', hair: 'curly' }, { res: .6 }).place(scene, [0, 0, 20]),
    b4: new Character({ ...SPECS.buyer2, body: '#3a6ac8', facial: 'none', hair: 'short' }, { res: .6 }).place(scene, [0, 0, 20]),
  };
  for (const k in C) { C[k].gain(.45, .1); contactShadow(C[k].root, .42, .35, [0, .01, 0]); }
  return {
    name: 'bank', scene, sky, sun, chars: C, FL, truck, setTruck, car, doors, vDoor, wheel, roll, convoy, heap, setFall, fall, pend, hands, hh2, beams,
    setCal(w) { if (w !== calWeek) { drawCal(w); calWeek = w; } }, flip, flipPage,
    setFlicker(k) { pend.forEach((p, i) => (p.material.emissiveIntensity = 2.2 * k * (i % 2 ? 1 : .7 + .3 * k))); warm1.intensity = 22 * k; warm2.intensity = 16 * k; },
    focusShadow(p, size = 9) { const d = sky.material.uniforms.sunDir.value; sun.position.set(p[0] + d.x * 30, p[1] + d.y * 30, p[2] + d.z * 30); sun.target.position.set(...p); const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix(); },
    setPane(k) { paneM.opacity = .18 * k; paneM.clearcoat = k; paneM.visible = k > .01; },
    update(t) { this.setPane(1); sky.material.uniforms.time.value = t; dust.userData.update(t); hands.rotation.z = -t * .05; hh2.rotation.z = -t * .6; },
  };
}
