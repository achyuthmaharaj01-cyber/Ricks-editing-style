// BOSTON: snowy overcast wharf, brig FAVORITE moored, captain refuses
import * as THREE from 'three';
import { TEX, mat, add, group, boxUV, makeSky, envFromSky, sunLight, hemi, motes, contactShadow, ctex, rng } from '../kit.js';
import { wharf, brig, waveFlag, water, bollard, ropeCoil, crate, barrel, gableHouse, lantern } from '../props.js';
import { Character, SPECS } from '../cast.js';

export function buildBoston(engine) {
  const scene = new THREE.Scene();
  const sky = makeSky({ top: '#6f86a8', hor: '#d9dde4', low: '#8a96a6', sun: [-.4, .35, .5], sunCol: '#fff4e6', cloud: .85, cloudCol: '#eef1f6', cloudShade: '#8f9bb0', sunSize: .9999 });
  scene.add(sky); scene.fog = new THREE.FogExp2('#c9d0da', .012);
  const sun = sunLight(scene, { color: '#e8eef8', intensity: 1.9, size: 9, radius: 7 });
  hemi(scene, '#c8d6ee', '#7a7068', 1.25);
  scene.environment = envFromSky(engine.renderer, sky); scene.environmentIntensity = .8;
  const sea = water(scene, { color: '#4a6272', deep: '#1a2a36', amp: .1, rough: .12 });
  wharf(scene, { x0: -14, x1: 10, z0: -10, z1: 3, plank: '#8a7058', snow: true, seed: 52 });
  const ship = brig(scene, [-1, 0, 6.2], 0, { snow: true }); ship.userData.sails.forEach((s) => (s.visible = false));
  // furled sails: bundles on yards
  for (const [mx, mh] of [[-2.8, 13], [2.4, 14]]) for (let k = 0; k < 3; k++) add(ship, new THREE.CylinderGeometry(.18, .18, 6 - k * 1.4, 8), mat('cloth', { color: '#e6dcc4' }), [mx + .15, 2.6 + 3.5 + k * 3.3 + 2.25, 0], { rot: [Math.PI / 2, 0, 0] });
  // dock clutter
  bollard(scene, [-6, .9, 2.4]); bollard(scene, [5, .9, 2.4]); ropeCoil(scene, [-5, .9, 1.6]); ropeCoil(scene, [3.8, .9, 1.9], .3);
  crate(scene, [6.5, .9, -1], .8, .2); crate(scene, [7.3, .9, -.6], .7, -.3); crate(scene, [6.9, 1.7, -.8], .6, .5); barrel(scene, [-7.5, .9, -1.2]); barrel(scene, [-8.2, .9, -.4], .9); barrel(scene, [-7.8, .9, .4], 1, '#6a4a2c');
  for (const [x, z] of [[-6.5, 1.0], [-7.0, 1.6]]) add(scene, new THREE.BoxGeometry(.5, .04, .5), mat('snow'), [x, 1.84, z]);
  const lamp = lantern(scene, [-3, 2.6, -2.4]); add(scene, new THREE.CylinderGeometry(.06, .06, 2.6, 8), mat('iron'), [-3, 1.3 + .9, -2.4]);
  // waterfront warehouses behind (landside) + far shore with steeple
  const bt = TEX.stone('#9a4a36', 91, 6, 10, '#c9b8a8');
  for (let i = 0; i < 4; i++) gableHouse(scene, [-12 + i * 8, .9, -15], { w: 7.5, d: 6, h: 6, wall: bt, roof: '#3a3a40', snow: true, windows: 3, chimney: i % 2 === 0 });
  const far = group(scene, [0, 0, 70]);
  for (let i = 0; i < 16; i++) gableHouse(far, [-60 + i * 8 + (i % 3) * 2, 0, (i % 2) * 6], { w: 6, d: 5, h: 4 + (i % 3) * 2, wall: TEX.plaster(['#c8b8a0', '#a85a44', '#e0dccf'][i % 3], 95 + i), roof: '#4a4a52', snow: true, windows: 2, door: false, rot: Math.PI });
  add(far, new THREE.BoxGeometry(3, 12, 3), mat('paint', { color: '#e8e4dc' }), [8, 6, 4]); add(far, new THREE.ConeGeometry(2, 9, 8), mat('paint', { color: '#e8e4dc' }), [8, 16.5, 4]);
  add(far, new THREE.PlaneGeometry(260, 14), mat('snow', { color: '#d8dee8' }), [0, 0, 18], { rot: [0, Math.PI, 0], cast: false });
  const snowfall = motes(scene, { n: 900, box: [24, 14, 24], center: [0, 6, 0], color: '#ffffff', size: .05, seed: 12, drift: [.01, 0, .01], fall: .07, opacity: .85 });
  snowfall.material.blending = THREE.NormalBlending;
  const C = {
    tudor: new Character(SPECS.tudor, { res: 1.1 }).place(scene, [-.5, .9, .9]),
    captain: new Character(SPECS.captain, { res: 1.1 }).place(scene, [.52, .9, 1.05]),
  };
  for (const k in C) { C[k].gain(.5, .1); contactShadow(C[k].root, .45, .4, [0, .01, 0]); }
  return {
    name: 'boston', scene, sky, sun, chars: C, ship,
    focusShadow(p, size = 9) { const d = sky.material.uniforms.sunDir.value; sun.position.set(p[0] + d.x * 30, p[1] + d.y * 30, p[2] + d.z * 30); sun.target.position.set(...p); const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix(); },
    update(t) { sky.material.uniforms.time.value = t; sea.userData.u.wt.value = t; snowfall.userData.update(t); waveFlag(ship, t); ship.position.y = Math.sin(t * .8) * .05; ship.rotation.z = Math.sin(t * .6) * .008; },
  };
}
