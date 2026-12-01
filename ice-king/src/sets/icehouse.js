// ICEHOUSE (interior, night): the insulation experiment — hay, wool, straw, sawdust
import * as THREE from 'three';
import { TEX, mat, iceMat, add, group, boxUV, roundBox, hemi, point, beam, motes, contactShadow, ctex, signTex, clamp, ramp, E } from '../kit.js';
import { Character, SPECS } from '../cast.js';

export function buildIcehouse(engine) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0806'); scene.fog = new THREE.FogExp2('#140e0a', .05);
  const wallM = mat('wood', { map: TEX.planks('#6a4a32', 111, 9), roughness: .85 }); wallM.map.repeat.set(3, 1);
  add(scene, boxUV(10, .1, 8, 1), mat('wood', { map: TEX.planks('#5a3e2a', 112, 10) }), [0, -.05, 0], { cast: false });
  add(scene, boxUV(10, 4, .2, 2), wallM, [0, 2, -2.2]); add(scene, boxUV(.2, 4, 8, 2), wallM, [-4, 2, 1]);
  // window w/ moonlight
  add(scene, new THREE.PlaneGeometry(1, .8), new THREE.MeshBasicMaterial({ color: '#4a6aa8', fog: false }), [2.6, 2.6, -2.08]);
  for (let i = 0; i < 2; i++) add(scene, new THREE.BoxGeometry(i ? 1 : .05, i ? .05 : .8, .06), mat('wood', { color: '#3a2a1c' }), [2.6, 2.6, -2.04]);
  const moon = new THREE.SpotLight('#8fa8ff', 140, 10, .45, .6, 1.2); moon.position.set(2.8, 3, -3); moon.target.position.set(1, 0, 1); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); scene.add(moon, moon.target);
  beam(scene, { from: [2.6, 2.6, -2.05], to: [1.2, 0, 1.2], r0: .4, r1: .9, color: '#8fb0ff', opacity: .07 });
  hemi(scene, '#6a5a80', '#4a3020', .9);
  // tools on wall: saw, tongs, pick
  const tools = ctex('toolsil', 512, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(30,24,20,.95)'; c.fillRect(40, 60, 200, 26); for (let i = 0; i < 20; i++) { c.beginPath(); c.moveTo(40 + i * 10, 86); c.lineTo(45 + i * 10, 96); c.lineTo(50 + i * 10, 86); c.fill(); } c.lineWidth = 10; c.strokeStyle = 'rgba(30,24,20,.95)'; c.beginPath(); c.arc(360, 120, 60, Math.PI * .1, Math.PI * .95); c.stroke(); c.beginPath(); c.moveTo(450, 20); c.lineTo(450, 230); c.stroke(); });
  add(scene, new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: tools, transparent: true, depthWrite: false, metalness: .6, roughness: .4 }), [-1.6, 2.5, -2.08], { cast: false });
  // workbench
  const bench = group(scene, [0, 0, 0]);
  add(bench, roundBox(4.6, .12, 1.1, .03), mat('wood', { map: TEX.planks('#8a6040', 113, 3), roughness: .6 }), [0, .9, 0]);
  for (const x of [-2.1, 2.1]) for (const z of [-.45, .45]) add(bench, new THREE.BoxGeometry(.1, .9, .1), mat('wood', { color: '#4a3020' }), [x, .45, z]);
  // 4 test crates
  const fills = [['HAY', '#c8a850', 'hay'], ['WOOL', '#d8d0c4', 'wool'], ['STRAW', '#d8b860', 'straw'], ['SAWDUST', '#e0b880', 'saw']];
  const fillTex = { hay: ctex('hayT', 256, 256, (c, w, h) => { c.fillStyle = '#b89840'; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.strokeStyle = `rgba(${200 + (i % 50)},${170 + (i % 40)},80,.8)`; c.lineWidth = 2; c.beginPath(); const x = (i * 37) % w, y = (i * 53) % h; c.moveTo(x, y); c.lineTo(x + Math.cos(i) * 30, y + Math.sin(i) * 30); c.stroke(); } }), wool: ctex('woolT', 256, 256, (c, w, h) => { c.fillStyle = '#d8d0c4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,255,255,${.3 + (i % 5) * .1})`; c.beginPath(); c.arc((i * 41) % w, (i * 67) % h, 6 + i % 9, 0, 7); c.fill(); } }), straw: ctex('strawT', 256, 256, (c, w, h) => { c.fillStyle = '#c8a850'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.strokeStyle = 'rgba(240,210,120,.9)'; c.lineWidth = 3; c.beginPath(); const x = (i * 29) % w, y = (i * 61) % h; c.moveTo(x, y); c.lineTo(x + 40, y + 6); c.stroke(); } }), saw: TEX.sawdust() };
  const crates = [], cubes = [], puddles = [];
  fills.forEach(([label, col, k], i) => {
    const x = -1.65 + i * 1.1, g = group(bench, [x, .96, 0]);
    const cm = mat('wood', { map: TEX.planks('#9a7048', 114 + i, 2) });
    add(g, boxUV(.85, .45, .7, 1), cm, [0, .225, 0]);
    add(g, boxUV(.75, .02, .6, 1), mat('cloth', { map: fillTex[k], roughness: 1 }), [0, .44, 0], { cast: false });
    add(g, new THREE.PlaneGeometry(.7, .22), new THREE.MeshStandardMaterial({ map: signTex(label, { w: 360, h: 110, bg: '#efe4c8', fg: '#3a2414', font: 'bold 62px Georgia', border: '#7a5a3a' }), roughness: .8 }), [0, .24, .356], { cast: false });
    const cube = add(g, roundBox(.24, .24, .24, .025, 2), iceMat({ opacity: .9, glow: .45 }), [0, .57, 0], { rot: [0, .3 + i, 0] });
    cubes.push(cube);
    const pd = add(g, new THREE.CircleGeometry(.3, 24), new THREE.MeshPhysicalMaterial({ color: '#6a8aa0', roughness: .02, clearcoat: 1, transparent: true, opacity: 0 }), [0, .455, 0], { rot: [-Math.PI / 2, 0, 0], cast: false });
    puddles.push(pd); crates.push(g);
  });
  // candle + notebook props on bench
  const cand = group(bench, [.55, .96, -.4]); add(cand, new THREE.CylinderGeometry(.04, .045, .22, 12), mat('paint', { color: '#f2ead8' }), [0, .11, 0]);
  const flame = add(cand, new THREE.SphereGeometry(.025, 10, 8), new THREE.MeshStandardMaterial({ emissive: '#ffb050', emissiveIntensity: 12, color: '#000' }), [0, .26, 0], { cast: false }); flame.scale.set(1, 1.8, 1);
  point(scene, '#ffcf9a', 30, 10, [-1, 2.8, 3.2]);
  const candle = point(scene, '#ffa860', 14, 9, [.55, 1.7, -.6], true);
  add(bench, boxUV(.5, .03, .35, 1), mat('paint', { color: '#ece2c8' }), [-2.0, .975, .2], { rot: [0, .3, 0] });
  // ice blocks stored at back + sawdust heap
  for (let i = 0; i < 5; i++) add(scene, roundBox(.6, .45, .6, .03), iceMat({ opacity: .9, glow: .2 }), [-3 + i * .66, .225, -1.6]);
  const heap = add(scene, new THREE.SphereGeometry(1.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('cloth', { map: TEX.sawdust(), roughness: 1 }), [3.2, 0, -1.2], { scale: [1, .5, 1] });
  const sparkle = new THREE.Group(); scene.add(sparkle);
  const spT = ctex('star4', 128, 128, (c) => { c.clearRect(0, 0, 128, 128); const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(220,245,255,.6)'); g.addColorStop(1, 'rgba(200,240,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(64, 0); c.quadraticCurveTo(70, 58, 128, 64); c.quadraticCurveTo(70, 70, 64, 128); c.quadraticCurveTo(58, 70, 0, 64); c.quadraticCurveTo(58, 58, 64, 0); c.fill(); });
  const spM = new THREE.MeshBasicMaterial({ map: spT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(3, 3.2, 3.5) });
  const sps = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.25, .25), spM); sparkle.add(m); sps.push(m); }
  const dust = motes(scene, { n: 140, box: [5, 2.5, 3], center: [0, 1.6, 0], color: '#ffd8a0', size: .018, seed: 51, drift: [.01, .015, 0], opacity: .5 });
  const es = new THREE.Scene(); es.background = new THREE.Color('#3a3040'); const pm = new THREE.PMREMGenerator(engine.renderer); scene.environment = pm.fromScene(es).texture; scene.environmentIntensity = .5;
  const C = { tudor: new Character(SPECS.tudor, { res: 1.2 }).place(scene, [.2, 0, -.95]) };
  C.tudor.gain(.6, .14);
  return {
    name: 'icehouse', scene, chars: C, cubes, puddles, crates, sps, flame, candle,
    // melt schedule: each cube i melts during [a,b]; sawdust never
    setMelt(t, sched) { cubes.forEach((c, i) => { const m = sched[i] ? E.inOut(ramp(t, sched[i][0], sched[i][1])) : 0; const s = 1 - m * .9; c.scale.set(s, Math.max(.06, s * (1 - m * .4)), s); c.position.y = .57 - (1 - s) * .1; c.visible = s > .12; puddles[i].material.opacity = m * .85; puddles[i].scale.setScalar(.4 + m * .6); }); },
    update(t, cam) { dust.userData.update(t); candle.intensity = 14 + Math.sin(t * 11) * 1.4 + Math.sin(t * 17.3) * .8; flame.scale.set(1 + Math.sin(t * 20) * .1, 1.8 + Math.sin(t * 13) * .2, 1); sps.forEach((m) => m.quaternion.copy(cam.quaternion)); },
  };
}
