// STUDY: lamplit map room; a frosted globe on which the ice route Boston -> Cape of Good Hope -> Calcutta draws itself
import * as THREE from 'three';
import { TEX, mat, iceMat, add, group, boxUV, roundBox, hemi, point, motes, ctex, canvas, clamp, lerp, rng } from '../kit.js';
import { brig } from '../props.js';

// rough continents (lon, lat)
const LAND = [
  [[-168, 66], [-140, 70], [-95, 72], [-80, 63], [-62, 58], [-55, 50], [-66, 44], [-70, 41], [-76, 35], [-81, 25], [-82, 30], [-90, 29], [-97, 26], [-97, 20], [-90, 16], [-83, 9], [-79, 8], [-85, 13], [-105, 20], [-115, 31], [-124, 40], [-124, 48], [-135, 58], [-150, 60], [-165, 60]],
  [[-79, 8], [-72, 12], [-60, 10], [-50, 0], [-35, -6], [-39, -15], [-48, -26], [-58, -35], [-65, -42], [-68, -54], [-74, -50], [-72, -30], [-71, -18], [-81, -5], [-78, 2]],
  [[-17, 21], [-10, 30], [-5, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 11], [42, -3], [40, -15], [35, -24], [27, -34], [20, -35], [15, -28], [12, -17], [13, -6], [9, 4], [-8, 5], [-16, 12]],
  [[-10, 36], [-9, 43], [-2, 48], [-5, 54], [5, 58], [10, 54], [12, 56], [20, 60], [25, 66], [30, 70], [45, 68], [60, 70], [80, 73], [110, 76], [140, 72], [170, 66], [160, 60], [140, 54], [135, 43], [122, 40], [121, 31], [110, 20], [106, 10], [100, 14], [98, 8], [93, 20], [88, 22], [80, 15], [77, 8], [73, 18], [67, 25], [57, 25], [50, 30], [48, 28], [56, 24], [58, 21], [52, 16], [44, 13], [38, 21], [35, 30], [28, 36], [26, 40], [20, 40], [15, 38], [12, 44], [3, 43], [-3, 37]],
  [[113, -22], [122, -18], [131, -12], [142, -11], [146, -19], [153, -26], [151, -34], [146, -39], [138, -35], [131, -31], [117, -35], [114, -27]],
  [[-50, 60], [-40, 60], [-22, 70], [-20, 78], [-40, 83], [-60, 80], [-70, 76], [-55, 68]],
  [[-6, 50], [2, 51], [0, 54], [-3, 58], [-6, 56]],
  [[44, -25], [50, -15], [49, -12], [44, -17]],
];
// route Boston -> mid-Atlantic -> Cape of Good Hope -> Indian Ocean -> Calcutta
const ROUTE = [[-71, 42], [-55, 35], [-35, 15], [-28, -5], [-20, -25], [0, -36], [20, -38], [40, -32], [60, -18], [75, -2], [84, 12], [88.3, 22.5]];
const lerpRoute = (u) => { const n = ROUTE.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return [lerp(ROUTE[i][0], ROUTE[i + 1][0], f), lerp(ROUTE[i][1], ROUTE[i + 1][1], f)]; };

export function buildStudy(engine) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#120c08'); scene.fog = new THREE.FogExp2('#1a120c', .03);
  // room
  add(scene, boxUV(12, .1, 10, 1), mat('wood', { map: TEX.planks('#5a3a24', 121, 12) }), [0, -.05, 0], { cast: false });
  const wall = mat('paint', { map: TEX.plaster('#5a6a5a', 122) }); add(scene, boxUV(12, 5, .2, 2), wall, [0, 2.5, -3]);
  // bookshelves
  const books = ctex('books', 512, 512, (c, w, h) => { c.fillStyle = '#2a1a10'; c.fillRect(0, 0, w, h); const r = rng(5); for (let row = 0; row < 4; row++) { let x = 6; while (x < w - 10) { const bw = 10 + r() * 16, bh = 80 + r() * 30; c.fillStyle = ['#7a2a22', '#2a4a3a', '#8a6a2a', '#3a2a4a', '#5a3a22', '#a8843a'][Math.floor(r() * 6)]; c.fillRect(x, row * 128 + 120 - bh, bw, bh); c.fillStyle = 'rgba(255,220,150,.35)'; c.fillRect(x + 2, row * 128 + 120 - bh + 10, bw - 4, 3); x += bw + 1; } c.fillStyle = '#4a3020'; c.fillRect(0, row * 128 + 120, w, 8); } });
  for (const x of [-3.6, 3.6]) add(scene, boxUV(2.4, 3.6, .4, 1), new THREE.MeshStandardMaterial({ map: books, roughness: .8 }), [x, 1.8, -2.75]);
  // framed old chart on wall
  // desk
  add(scene, roundBox(3.4, .12, 1.8, .04), mat('wood', { map: TEX.planks('#6a3a1e', 123, 4), roughness: .45 }), [0, .85, 0]);
  for (const x of [-1.5, 1.5]) for (const z of [-.75, .75]) add(scene, new THREE.CylinderGeometry(.06, .05, .85, 10), mat('wood', { color: '#3a2010' }), [x, .425, z]);
  // map paper on desk
  const paper = ctex('chart', 512, 384, (c, w, h) => { c.fillStyle = '#e8dcbc'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,60,30,.4)'; c.lineWidth = 1; for (let i = 0; i < 20; i++) { c.beginPath(); c.moveTo(i * 26, 0); c.lineTo(i * 26, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 20); c.lineTo(w, i * 20); c.stroke(); } c.fillStyle = 'rgba(120,90,50,.5)'; c.font = 'italic 28px Georgia'; c.fillText('Mare Atlanticum', 120, 200); });
  add(scene, new THREE.PlaneGeometry(1.4, 1.0), mat('paint', { map: paper, roughness: .9 }), [.9, .915, .3], { rot: [-Math.PI / 2, 0, .2], cast: false });
  // globe
  const gc = canvas(2048, 1024), gx = gc.getContext('2d');
  const gTex = new THREE.CanvasTexture(gc); gTex.colorSpace = THREE.SRGBColorSpace; gTex.anisotropy = 8;
  const px = (lon, lat) => [(lon + 180) / 360 * 2048, (90 - lat) / 180 * 1024];
  const base = canvas(2048, 1024), bx = base.getContext('2d');
  { const g = bx.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#9cc8dc'); g.addColorStop(.5, '#3f88a8'); g.addColorStop(1, '#9cc8dc'); bx.fillStyle = g; bx.fillRect(0, 0, 2048, 1024);
    bx.strokeStyle = 'rgba(255,255,255,.18)'; bx.lineWidth = 2; for (let lo = -180; lo <= 180; lo += 30) { const [x] = px(lo, 0); bx.beginPath(); bx.moveTo(x, 0); bx.lineTo(x, 1024); bx.stroke(); } for (let la = -60; la <= 60; la += 30) { const [, y] = px(0, la); bx.beginPath(); bx.moveTo(0, y); bx.lineTo(2048, y); bx.stroke(); }
    for (const poly of LAND) { bx.beginPath(); poly.forEach(([lo, la], i) => { const [x, y] = px(lo, la); i ? bx.lineTo(x, y) : bx.moveTo(x, y); }); bx.closePath(); bx.fillStyle = '#eef6f8'; bx.fill(); bx.strokeStyle = '#2a4a5a'; bx.lineWidth = 5; bx.stroke(); }
    const r = rng(9); for (let i = 0; i < 2600; i++) { bx.fillStyle = `rgba(255,255,255,${r() * .35})`; bx.fillRect(r() * 2048, r() * 1024, 2, 2); }
    bx.fillStyle = '#2a4a5a'; bx.font = 'bold 34px Georgia'; const lab = (t, lo, la) => { const [x, y] = px(lo, la); bx.fillText(t, x, y); }; lab('BOSTON', -88, 47); lab('INDIA', 72, 28); lab('MARTINIQUE', -80, 10); }
  const drawRoute = (u) => {
    gx.drawImage(base, 0, 0); if (u <= 0) { gTex.needsUpdate = true; return; }
    gx.setLineDash([22, 16]); gx.lineWidth = 10; gx.strokeStyle = '#c8302a'; gx.lineCap = 'round'; gx.beginPath();
    const N = 200; for (let i = 0; i <= N * u; i++) { const [lo, la] = lerpRoute(i / N); const [x, y] = px(lo, la); i ? gx.lineTo(x, y) : gx.moveTo(x, y); } gx.stroke(); gx.setLineDash([]);
    for (const [lo, la] of [[-71, 42]]) { const [x, y] = px(lo, la); gx.fillStyle = '#c8302a'; gx.beginPath(); gx.arc(x, y, 14, 0, 7); gx.fill(); }
    if (u >= .999) { const [x, y] = px(88.3, 22.5); gx.fillStyle = '#c8302a'; gx.beginPath(); gx.arc(x, y, 18, 0, 7); gx.fill(); gx.strokeStyle = '#fff'; gx.lineWidth = 5; gx.stroke(); }
    gTex.needsUpdate = true;
  };
  drawRoute(0);
  const globeG = group(scene, [0, .91, 0]);
  add(globeG, new THREE.CylinderGeometry(.35, .5, .12, 24), mat('brass'), [0, .06, 0]); add(globeG, new THREE.CylinderGeometry(.05, .07, .5, 12), mat('brass'), [0, .35, 0]);
  const R = .62, gy = .6 + R + .02;
  const meridian = add(globeG, new THREE.TorusGeometry(R + .05, .022, 8, 64, Math.PI * 1.2), mat('brass'), [0, gy, 0], { rot: [0, 0, -Math.PI * .1 - .4] });
  const tilt = group(globeG, [0, gy, 0], [0, 0, .41]);
  const globe = add(tilt, new THREE.SphereGeometry(R, 96, 48), new THREE.MeshPhysicalMaterial({ map: gTex, roughness: .22, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.2, emissive: '#ffffff', emissiveIntensity: .35, emissiveMap: gTex }), [0, 0, 0]);
  const frost = add(tilt, new THREE.SphereGeometry(R + .006, 64, 32), new THREE.MeshStandardMaterial({ map: TEX.ice(), transparent: true, opacity: .22, roughness: .1, depthWrite: false }), [0, 0, 0], { cast: false });
  // toy ship riding the globe surface
  const ship = brig(scene, [0, 0, 0], 0); ship.scale.setScalar(.008); scene.remove(ship); tilt.add(ship);
  const ll2v = (lo, la, r) => { const phi = (90 - la) * Math.PI / 180, th = (lo + 180) * Math.PI / 180; return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th)); };
  // lamp
  const lampG = group(scene, [-1.25, .91, -.45]); add(lampG, new THREE.CylinderGeometry(.12, .16, .06, 16), mat('brass'), [0, .03, 0]); add(lampG, new THREE.CylinderGeometry(.02, .02, .55, 8), mat('brass'), [0, .3, 0]);
  add(lampG, new THREE.CylinderGeometry(.1, .2, .22, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#2f6a3a', emissive: '#ffcf80', emissiveIntensity: .4, side: THREE.DoubleSide }), [0, .62, 0]);
  const lamp = point(scene, '#ffbe70', 22, 8, [-1.25, 1.45, -.4], true);
  const rim = new THREE.SpotLight('#8fc0ff', 30, 10, .5, .6, 1.3); rim.position.set(2.5, 3, -2); rim.target.position.set(0, 1.9, 0); scene.add(rim, rim.target);
  hemi(scene, '#4a3a30', '#1a120c', .4);
  const es = new THREE.Scene(); es.background = new THREE.Color('#6a5040'); const pm = new THREE.PMREMGenerator(engine.renderer); scene.environment = pm.fromScene(es).texture; scene.environmentIntensity = .6;
  const dust = motes(scene, { n: 150, box: [3, 2.5, 2.5], center: [0, 1.8, 0], color: '#ffd8a0', size: .015, seed: 61, drift: [.01, .01, 0], opacity: .5 });
  return {
    name: 'study', scene, chars: {}, globe, globeCenter: [0, .91 + gy, 0],
    setRoute(u, spin) {
      drawRoute(u); globe.rotation.y = spin; frost.rotation.y = spin;
      const [lo, la] = lerpRoute(u); const p = ll2v(lo, la, R + .004).applyAxisAngle(new THREE.Vector3(0, 1, 0), spin);
      ship.position.copy(p); const n = p.clone().normalize(); const [lo2, la2] = lerpRoute(Math.min(1, u + .01)); const p2 = ll2v(lo2, la2, R).applyAxisAngle(new THREE.Vector3(0, 1, 0), spin);
      ship.up.copy(n); ship.lookAt(p2.clone().add(n.clone().multiplyScalar(.0))); ship.rotateY(-Math.PI / 2); ship.visible = u > .0;
    },
    update(t) { dust.userData.update(t); },
  };
}
