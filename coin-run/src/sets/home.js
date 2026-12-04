// HOME: suburban porch + driveway + roll-up garage (fills with boxes) + kitchen table diorama (explainer)
import * as THREE from 'three';
import { TEX, mat, add, group, boxUV, roundBox, makeSky, envFromSky, sunLight, hemi, point, beam, motes, contactShadow, ctex, rng, signTex, clamp, noiseOverlay } from '../kit.js';
import { Character, SPECS } from '../cast.js';
import { coin, mintBox, boxStack, mintVan, hatchback, miniBuilding, paperPlane, milesJar, balanceScale, punchCard, mug, miniTruck, goldMat, BOX } from '../props2.js';
import { pines } from '../props.js';

export function buildHome(engine) {
  const scene = new THREE.Scene();
  const sky = makeSky({ top: '#3a78d0', hor: '#dcecf6', low: '#b0c4d4', sun: [.55, .55, .62], sunCol: '#fff2d8', cloud: .45, cloudShade: '#a8bcd8' });
  scene.add(sky); scene.fog = new THREE.FogExp2('#dce8f2', .008);
  const sun = sunLight(scene, { color: '#fff0d4', intensity: 3.8, size: 9, radius: 4 });
  hemi(scene, '#c8dcff', '#8a9a6a', 1.0);
  scene.environment = envFromSky(engine.renderer, sky); scene.environmentIntensity = .85;

  // ground: lawn + driveway + sidewalk + street
  const grass = ctex('lawn', 512, 512, (c, w, h) => { c.fillStyle = '#5a9a3a'; c.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < .5 ? '40,90,30' : '140,200,90'},${r() * .5})`; c.fillRect(r() * w, r() * h, 1.5, 4); } }, { repeat: [30, 30] });
  add(scene, new THREE.PlaneGeometry(120, 120), mat('cloth', { map: grass, roughness: .95 }), [0, 0, 20], { rot: [-Math.PI / 2, 0, 0], cast: false });
  const conc = ctex('concrete', 512, 512, (c, w, h) => { c.fillStyle = '#c8c4bc'; c.fillRect(0, 0, w, h); noiseOverlay(c, w, h, .12, 3); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); }, { repeat: [1, 4] });
  add(scene, new THREE.PlaneGeometry(4.2, 16), mat('stone', { map: conc, roughness: .8 }), [3.2, .006, 8], { rot: [-Math.PI / 2, 0, 0], cast: false });
  add(scene, new THREE.PlaneGeometry(60, 1.6), mat('stone', { map: conc, roughness: .8 }), [0, .008, 15], { rot: [-Math.PI / 2, 0, 0], cast: false });
  add(scene, new THREE.PlaneGeometry(80, 10), mat('stone', { color: '#4a4c50', roughness: .85 }), [0, .004, 21], { rot: [-Math.PI / 2, 0, 0], cast: false });
  // tufts of grass blades (instanced) for the reference's grass realism
  const blade = new THREE.PlaneGeometry(.025, .14, 1, 2); blade.translate(0, .07, 0);
  const nB = 7000, bi = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: '#5aa03a', side: THREE.DoubleSide, roughness: .9 }), nB); const R = rng(11), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < nB; i++) { let x = -9 + R() * 18, z = .5 + R() * 13; if (x > .8 && x < 5.6) x = R() < .5 ? x - 5 : x + 5; E.set((R() - .5) * .5, R() * 6, (R() - .5) * .4); Q.setFromEuler(E); const s = .6 + R() * .9; M.compose(new THREE.Vector3(x, 0, z), Q, new THREE.Vector3(s, s, s)); bi.setMatrixAt(i, M); bi.setColorAt(i, new THREE.Color().setHSL(.27 + R() * .05, .5, .3 + R() * .15)); }
  scene.add(bi);
  // house
  const siding = ctex('siding', 512, 512, (c, w, h) => { c.fillStyle = '#e8e2d2'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, y + 28, w, 4); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(0, y, w, 2); } }, { repeat: [5, 3] });
  const sidM = mat('paint', { map: siding, roughness: .8 });
  const H = group(scene, [0, 0, 0]);
  add(H, boxUV(7.2, 3.2, .3, 2), sidM, [-3.6, 1.6, -.15]);                 // left facade
  add(H, boxUV(.3, 3.2, .3, 1), sidM, [1.05, 1.6, -.15]); add(H, boxUV(.6, 3.2, .3, 1), sidM, [5.5, 1.6, -.15]); add(H, boxUV(4.8, .6, .3, 1), sidM, [3.25, 2.9, -.15]);
  add(H, boxUV(13, 3.2, .3, 2), sidM, [-.5, 1.6, -8]); add(H, boxUV(.3, 3.2, 8, 2), sidM, [-7, 1.6, -4]); add(H, boxUV(.3, 3.2, 8, 2), sidM, [5.8, 1.6, -4]);
  const roofM = mat('wood', { map: TEX.planks('#5a4a44', 401, 12), roughness: .8 });
  for (const s of [-1, 1]) add(H, boxUV(13.6, .15, 5.3, 2), roofM, [-.5, 3.2 + 1.2, -4 + s * 2.25], { rot: [s * .5, 0, 0] });
  for (const s of [-1, 1]) add(H, new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-4.1, 0), new THREE.Vector2(4.1, 0), new THREE.Vector2(0, 2.2)])), sidM, [s * 6.45 - .5, 3.2, -4], { rot: [0, Math.PI / 2, 0] });
  add(H, boxUV(13, .3, 8, 2), mat('paint', { color: '#d8d0c0' }), [-.5, 3.25, -4], { cast: false });
  // porch, door, windows
  add(H, boxUV(4, .3, 2.2, 1), mat('stone', { map: TEX.planks('#9a7a5a', 402, 6) }), [-2.6, .15, 1.1]);
  add(H, boxUV(1.1, 2.2, .08, 1), mat('paint', { color: '#2a5a8a', roughness: .4 }), [-2.6, 1.4, .02]); add(H, new THREE.SphereGeometry(.05, 12, 8), mat('brass'), [-2.2, 1.4, .1]);
  const doormat = add(H, new THREE.PlaneGeometry(1.0, .6), mat('cloth', { map: signTex('WELCOME', { w: 400, h: 240, bg: '#8a5a34', fg: '#e8d4a8', font: 'bold 64px Georgia', border: '#5a3a20', key: 'dm' }) }), [-2.6, .305, .75], { rot: [-Math.PI / 2, 0, 0], cast: false });
  for (const x of [-5.5, -.4]) { add(H, new THREE.BoxGeometry(1.2, 1.1, .06), new THREE.MeshPhysicalMaterial({ color: '#203040', roughness: .05, clearcoat: 1 }), [x, 1.7, .02]); add(H, new THREE.BoxGeometry(1.4, 1.3, .04), mat('paint', { color: '#f4f0e6' }), [x, 1.7, .0]); for (const s of [-1, 1]) add(H, new THREE.BoxGeometry(.4, 1.2, .05), mat('paint', { color: '#2a5a8a' }), [x + s * .82, 1.7, .03]); }
  for (const x of [-4.4, -.8]) add(H, new THREE.CylinderGeometry(.08, .08, 2.9, 12), mat('paint', { color: '#f4f0e6' }), [x, 1.6, 2.0]);
  add(H, boxUV(4.4, .12, 2.4, 1), mat('paint', { color: '#f4f0e6' }), [-2.6, 3.05, 1.0]);
  pines(scene, [[-9, -2, 1.1], [8.5, -3, 1.0], [-12, 6, 1.2]], { seed: 4, snow: false });
  // neighbor houses across the street
  for (let i = 0; i < 4; i++) { const g = group(scene, [-14 + i * 10, 0, 30]); add(g, boxUV(8, 3.4, 6, 2), mat('paint', { map: TEX.plaster(['#c8d8e8', '#e8d8b8', '#d8c8d8', '#c8e0c8'][i], 403 + i) }), [0, 1.7, 0]); add(g, new THREE.ConeGeometry(5.5, 2, 4), mat('wood', { color: '#6a4a3a' }), [0, 4.4, 0], { rot: [0, Math.PI / 4, 0], scale: [1, 1, .8] }); }
  // mailbox + picket fence
  add(scene, new THREE.CylinderGeometry(.04, .04, 1.1, 8), mat('wood', { color: '#5a3a24' }), [6.4, .55, 13.8]); add(scene, roundBox(.25, .25, .5, .08), mat('paint', { color: '#2a2a2e', metalness: .5 }), [6.4, 1.2, 13.8]);
  // garage interior + roll-up door
  add(H, new THREE.PlaneGeometry(4.4, 7.6), mat('stone', { map: conc, roughness: .8 }), [3.4, .004, -4], { rot: [-Math.PI / 2, 0, 0], cast: false });
  add(H, boxUV(.2, 3.2, 7.6, 1), mat('paint', { color: '#d8d0c0' }), [1.3, 1.6, -4]);
  const kDoor = add(H, new THREE.BoxGeometry(1.0, 2.1, .05), mat('paint', { color: '#f4f0e6' }), [4.6, 1.05, -7.82]);
  add(H, new THREE.PlaneGeometry(.96, 2.06), new THREE.MeshBasicMaterial({ color: '#ffe0b0' }), [4.6, 1.05, -7.79], { cast: false });
  const gLight = point(H, '#fff0d0', 6, 10, [3.4, 2.8, -4]);
  const gdoor = group(H, [3.25, 0, .02]); const gdTex = ctex('gdoor', 256, 256, (c, w, h) => { c.fillStyle = '#f2eee6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, i * 64 + 60, w, 4); for (let j = 0; j < 4; j++) { c.strokeStyle = 'rgba(0,0,0,.1)'; c.strokeRect(j * 64 + 6, i * 64 + 8, 52, 48); } } });
  const gpanel = add(gdoor, new THREE.BoxGeometry(4.1, 2.6, .06), mat('paint', { map: gdTex, roughness: .5 }), [0, 1.3, 0]);
  // garage boxes (time-lapse fill): columns along back and sides
  const gBoxes = []; { const G = group(H, [0, 0, 0]); let k = 0; for (let row = 0; row < 8; row++) for (let dep = 0; dep < 10; dep++) for (let col = 0; col < 9; col++) { const x = 1.75 + col * .44, z = -7.5 + dep * .34; if (z > -1.2 && col > 1 && col < 7) continue; const b = mintBox(G, [x, row * .305, z], ((k * 37) % 7 - 3) * .01); b.visible = false; b.userData.order = row * 1000 + (10 - dep) * 10 + Math.abs(col - 4); gBoxes.push(b); k++; } gBoxes.sort((a, b) => a.userData.order - b.userData.order); }
  // porch box (H1 hero box) + porch stack (van deliveries)
  const side = group(H, [-1.6, .3, 1.5]); add(side, roundBox(.6, .05, .45, .015), mat('wood', { color: '#7a5a3a', roughness: .5 }), [0, .7, 0]); for (const x of [-.25, .25]) for (const z of [-.18, .18]) add(side, new THREE.CylinderGeometry(.02, .02, .7, 8), mat('wood', { color: '#5a3a24' }), [x, .35, z]);
  const heroBox = mintBox(H, [-1.6, 1.025, 1.5], -.08, 1.0);
  const porchStack = boxStack(H, [-3.7, .3, 1.2], 12, 4, 3, 7); porchStack.children.forEach((b) => (b.visible = false));
  const spin = coin(H, [-2.6, .3 + BOX[1] + .02, 1.15], .045);
  // van + car
  const van = mintVan(scene, [3.2, 0, 16], 0); const vanBoxes = boxStack(van, [0, .7, -1.5], 12, 4, 3, 9);
  const car = hatchback(scene, [3.2, 0, 7.4], 0, { trunkOpen: 0 }); car.userData.cargo.visible = false; car.visible = false;
  // falling coin for the wife flick
  const flick = coin(H, [0, 0, 0], .03); flick.visible = false;

  // ---------------- kitchen table diorama (x≈40)
  const K = group(scene, [40, 0, 0]);
  add(K, new THREE.PlaneGeometry(8, 8), mat('wood', { map: TEX.planks('#a8784a', 410, 10), roughness: .5 }), [0, .002, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
  add(K, boxUV(8, 3, .2, 2), mat('paint', { map: TEX.plaster('#e8d8b8', 411) }), [0, 1.5, -2.5]); add(K, boxUV(.2, 3, 6, 2), mat('paint', { map: TEX.plaster('#e8d8b8', 411) }), [-3, 1.5, 0]);
  const tileT = ctex('backsplash', 256, 256, (c, w, h) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8c4bc'; c.lineWidth = 3; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); } }, { repeat: [6, 2] });
  add(K, new THREE.PlaneGeometry(6, 1), mat('paint', { map: tileT, roughness: .3 }), [0, 1.4, -2.39], { cast: false });
  add(K, boxUV(6, .9, .6, 1), mat('wood', { color: '#4a6a7a' }), [0, .45, -2.1]); add(K, boxUV(6.1, .05, .65, 1), mat('stone', { color: '#e8e4dc', roughness: .2 }), [0, .92, -2.1]);
  add(K, new THREE.PlaneGeometry(1.4, 1), new THREE.MeshBasicMaterial({ color: '#dff0ff' }), [1.6, 2.0, -2.38], { cast: false });
  const wl = new THREE.SpotLight('#fff4e0', 60, 12, .6, .7, 1.2); wl.position.set(1.6, 2.4, -3.2); wl.target.position.set(0, .8, 0); wl.castShadow = true; wl.shadow.mapSize.set(1024, 1024); K.add(wl, wl.target);
  const pendant = point(K, '#ffd8a0', 9, 6, [0, 2.1, 0], true); add(K, new THREE.ConeGeometry(.25, .2, 24, 1, true), mat('paint', { color: '#2a4a3a', side: THREE.DoubleSide }), [0, 2.25, 0]);
  const TOP = .78; add(K, roundBox(2.4, .06, 1.3, .02), mat('wood', { map: TEX.planks('#c89a6a', 412, 5), roughness: .35 }), [0, TOP - .03, 0]);
  for (const x of [-1.1, 1.1]) for (const z of [-.55, .55]) add(K, new THREE.CylinderGeometry(.03, .025, TOP - .06, 10), mat('wood', { color: '#6a4a2c' }), [x, (TOP - .06) / 2, z]);
  // board-game layout: card reader + jar | Mint | Bank + scale | Card Co ; coffee + punch card front-left
  const reader = group(K, [-.85, TOP, .12]); add(reader, roundBox(.09, .03, .13, .01), mat('paint', { color: '#2a2a2e', metalness: .4 }), [0, .015, 0]); add(reader, new THREE.PlaneGeometry(.05, .03), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#5aff8a', emissiveIntensity: .8 }), [0, .031, -.03], { rot: [-Math.PI / 2, 0, 0], cast: false });
  const jar = milesJar(K, [-.62, TOP, -.18]);
  const mMint = miniBuilding(K, [-.18, TOP, -.22], 'mint'); const mBank = miniBuilding(K, [.42, TOP, -.22], 'bank'); const mCard = miniBuilding(K, [.88, TOP, -.18], 'cardco');
  const scale = balanceScale(K, [.42, TOP, .22]); const truckM = miniTruck(K, [-.1, TOP, .2], Math.PI / 2);
  const cup = mug(K, [-.95, TOP, .42]); const pcard = punchCard(K, [-.6, TOP + .003, .4], [0, .15, 0]);
  const stamp = group(K, [-.6, TOP + .25, .4]); add(stamp, new THREE.CylinderGeometry(.025, .025, .06, 16), mat('paint', { color: '#2a2a2e' }), [0, .03, 0]); add(stamp, new THREE.SphereGeometry(.035, 16, 10), mat('wood', { color: '#8a4a2a' }), [0, .085, 0]);
  const tcoin = coin(K, [-.18, TOP + .01, .05], .02, { rot: [0, 0, 0] }); const tbill = add(K, new THREE.PlaneGeometry(.12, .05), new THREE.MeshStandardMaterial({ map: signTex('$1', { w: 240, h: 100, bg: '#a8c898', fg: '#2a4a2a', font: 'bold 70px Georgia', border: '#4a6a4a', key: 'bill' }), side: THREE.DoubleSide }), [-.18, TOP + .005, .1], { rot: [-Math.PI / 2, 0, 0], cast: false });
  const paidSlip = add(K, new THREE.PlaneGeometry(.09, .06), new THREE.MeshStandardMaterial({ map: signTex('PAID', { w: 200, h: 130, bg: '#fbfaf4', fg: '#2a8a3a', font: 'bold 70px sans-serif', border: '#2a8a3a', key: 'paid' }), side: THREE.DoubleSide }), [.42, TOP + .005, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
  const tcard = add(K, roundBox(.085, .004, .054, .004, 1), new THREE.MeshStandardMaterial({ map: ctex('cardtex', 256, 160, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2f6fd0'); g.addColorStop(1, '#183a80'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#e8c45a'; c.fillRect(30, 50, 50, 38); c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.fillText('MILES+', 120, 140); }), roughness: .3, metalness: .3 }), [-.85, TOP + .04, .12]);
  // "NO CREDIT CARDS" sign slam (over the mini Mint)
  const noSign = group(K, [-.18, TOP + .6, -.12]); add(noSign, new THREE.PlaneGeometry(.3, .12), new THREE.MeshStandardMaterial({ map: signTex('NO CREDIT CARDS', { w: 600, h: 240, bg: '#b8302a', fg: '#ffffff', font: 'bold 62px sans-serif', border: '#fff', key: 'nocc' }), side: THREE.DoubleSide }), [0, 0, 0]); for (const s of [-1, 1]) add(noSign, new THREE.CylinderGeometry(.004, .004, .2, 6), mat('iron'), [s * .12, -.1, -.005]);
  // paper planes raining on Card Co
  const planes = []; for (let i = 0; i < 70; i++) { const p = paperPlane(K, [0, 0, 0], .05, [0, 0, 0], ['#f4f4f0', '#5aa0e8', '#f4f4f0'][i % 3]); p.visible = false; planes.push(p); }
  // gold coins piling around mini bank
  const bankCoins = []; for (let i = 0; i < 60; i++) { const c = add(K, new THREE.CylinderGeometry(.012, .012, .003, 12), goldMat(), [0, 0, 0], { cast: false }); c.visible = false; bankCoins.push(c); }
  const kdust = motes(K, { n: 120, box: [3, 1.5, 2], center: [0, 1.3, 0], color: '#fff2d0', size: .01, seed: 91, drift: [.01, .01, 0], opacity: .6 });
  const es = new THREE.Scene(); es.background = new THREE.Color('#d8c8b0');

  // ---------------- cast
  const C = {
    hero: new Character(SPECS.hero, { res: 1.15 }).place(scene, [-2.6, .3, 1.7]),
    wife: new Character(SPECS.wife, { res: 1.0 }).place(scene, [4.6, 0, -7.4]),
    driver: new Character(SPECS.driver, { res: .9 }).place(scene, [2, 0, 6]),
  };
  for (const k in C) { C[k].gain(.45, .1); contactShadow(C[k].root, .42, .35, [0, .01, 0]); }
  return {
    name: 'home', scene, sky, sun, chars: C, heroBox, spin, porchStack, gdoor, gBoxes, van, vanBoxes, car, flick, K, TOP, jar, mMint, mBank, mCard, scale, truckM, cup, pcard, stamp, tcoin, tbill, paidSlip, tcard, noSign, planes, bankCoins, reader,
    setGarage(n) { gBoxes.forEach((b, i) => (b.visible = i < n)); },
    focusShadow(p, size = 9) { const d = sky.material.uniforms.sunDir.value; sun.position.set(p[0] + d.x * 30, p[1] + d.y * 30, p[2] + d.z * 30); sun.target.position.set(...p); const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix(); },
    update(t) { sky.material.uniforms.time.value = t; kdust.userData.update(t); },
  };
}
