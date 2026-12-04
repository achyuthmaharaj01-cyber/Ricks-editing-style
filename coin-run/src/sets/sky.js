// SKY: airliner cabin window seat (circle-match target) + exterior over the Aegean, Greek island at golden hour
import * as THREE from 'three';
import { TEX, mat, add, group, boxUV, roundBox, makeSky, envFromSky, sunLight, hemi, point, motes, contactShadow, ctex, rng } from '../kit.js';
import { water } from '../props.js';
import { airliner, greekIsland } from '../props2.js';
import { Character, SPECS } from '../cast.js';

export function buildSky(engine) {
  const scene = new THREE.Scene();
  const sky = makeSky({ top: '#2a5ab0', hor: '#ffcf98', low: '#3a6a9a', sun: [-.75, .2, -.6], sunCol: '#ffc07a', cloud: .5, cloudCol: '#fff0e0', cloudShade: '#c890a0', sunSize: .9992 });
  scene.add(sky); scene.fog = new THREE.FogExp2('#f2c8a8', .0006);
  const sun = sunLight(scene, { color: '#ffc488', intensity: 4.2, size: 30, radius: 2 });
  hemi(scene, '#a8c4f0', '#3a6a8a', .8);
  scene.environment = envFromSky(engine.renderer, sky); scene.environmentIntensity = 1;
  const sea = water(scene, { size: 3000, color: '#1f6f9a', deep: '#0a2a4a', amp: .05, rough: .05 }); sea.material.normalMap.repeat.set(300, 300);
  const island = greekIsland(scene, [10, 0, -420], 5);
  greekIsland(scene, [-180, 0, -600], 8).scale.set(1.4, .8, 1);
  // cloud puffs (sprites) at plane altitude
  const cloudT = ctex('cloudpuff', 256, 256, (c, w, h) => { const r = rng(3); for (let i = 0; i < 40; i++) { const x = 60 + r() * 136, y = 90 + r() * 80, rr = 30 + r() * 50; const g = c.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
  const clouds = []; const R = rng(4); for (let i = 0; i < 40; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, color: new THREE.Color('#ffe8d8'), transparent: true, depthWrite: false, opacity: .9 })); m.material.opacity = .55; m.position.set((R() - .5) * 500, 40 + R() * 55, -R() * 600 + 50); m.scale.setScalar(40 + R() * 60); scene.add(m); clouds.push(m); }
  const plane = airliner(scene, [0, 130, 0], [0, 0, 0]);
  // ---- cabin interior (at x = 600 so the exterior never sees it; own sky through window via the same dome)
  const CB = group(scene, [60, 132, 40]);
  const wallT = ctex('cabinwall', 512, 512, (c, w, h) => { c.fillStyle = '#e8e4dc'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 20; i++) c.fillRect(0, i * 26, w, 2); });
  const wshape = new THREE.Shape(); wshape.moveTo(-2, -1.6); wshape.lineTo(2, -1.6); wshape.lineTo(2, 1.6); wshape.lineTo(-2, 1.6); wshape.lineTo(-2, -1.6);
  const hole = new THREE.Path(); hole.absellipse(0, .15, .23, .32, 0, Math.PI * 2, true); wshape.holes.push(hole);
  add(CB, new THREE.ShapeGeometry(wshape, 48), mat('paint', { map: wallT, roughness: .6, side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
  add(CB, new THREE.TorusGeometry(1, .035, 10, 48), mat('paint', { color: '#d8d4cc', roughness: .4 }), [0, .15, .01], { scale: [.25, .34, 1], cast: false });
  const shade = add(CB, new THREE.PlaneGeometry(.5, .4), mat('paint', { color: '#ece8e0' }), [0, .62, .02], { cast: false });
  add(CB, boxUV(4, .2, 3, 1), mat('cloth', { color: '#3a3e4a' }), [0, -1.6, 1.4], { cast: false });
  const seatM = mat('cloth', { color: '#2a4a7a', roughness: .9 });
  add(CB, roundBox(.7, 1.1, .2, .06), seatM, [.15, -.85, .45]); add(CB, roundBox(.7, .2, .6, .06), seatM, [.15, -1.25, .7]); add(CB, roundBox(.75, 1.2, .2, .06), seatM, [.9, -.8, .5]);
  add(CB, boxUV(.8, .03, .35, 1), mat('paint', { color: '#bcb8b0' }), [.15, -.95, 1.35]);
  const glassD = add(CB, new THREE.CylinderGeometry(.035, .03, .1, 16), new THREE.MeshPhysicalMaterial({ color: '#e8f8ff', roughness: .05, transparent: true, opacity: .4, clearcoat: 1 }), [.35, -.88, 1.35]);
  const cabinLight = point(CB, '#fff0d8', 2.5, 4, [.5, .8, 1.5]); const sunIn = point(CB, '#ffbf7a', 3.5, 4, [0, .2, -.6]);
  const C = { hero: new Character(SPECS.hero, { res: 1.15 }).place(CB, [.2, -1.62, .8]) }; C.hero.gain(.5, .12);
  return {
    name: 'sky', scene, sky, sun, chars: C, plane, CB, island, clouds, shade,
    focusShadow(p, size = 30) { const d = sky.material.uniforms.sunDir.value; sun.position.set(p[0] + d.x * 80, p[1] + d.y * 80, p[2] + d.z * 80); sun.target.position.set(...p); const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.far = 200; c.updateProjectionMatrix(); },
    update(t) { sky.material.uniforms.time.value = t; sea.userData.u.wt.value = t * .3; },
  };
}
