// main.js — director: picks shots/transitions for time t, poses the world, renders through Engine.
import * as THREE from 'three';
import { Engine, W, H } from './engine.js';
import { clamp, smooth } from './kit.js';
import { buildWinter } from './sets/winter.js';
import { SHOTS, TRANS, DURATION } from './shots.js';

const canvas = document.getElementById('c');
const engine = new Engine(canvas);
import { buildBoston } from './sets/boston.js';
import { buildMartinique } from './sets/martinique.js';
import { buildJail } from './sets/jail.js';
import { buildIcehouse } from './sets/icehouse.js';
import { buildStudy } from './sets/study.js';
const builders = { winter: buildWinter, boston: buildBoston, martinique: buildMartinique, jail: buildJail, icehouse: buildIcehouse, study: buildStudy };
const lazy = {};
export async function loadSets() {
  const need = [...new Set(SHOTS.map((s) => s.set))];
  for (const n of need) {
    if (!builders[n]) { const mod = await import(`./sets/${n}.js`); builders[n] = mod['build' + n[0].toUpperCase() + n.slice(1)]; }
    lazy[n] = builders[n](engine);
  }
}
const cams = [new THREE.PerspectiveCamera(40, W / H, .05, 600), new THREE.PerspectiveCamera(40, W / H, .05, 600)];

function applyCam(cam, c) {
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look);
  if (c.roll) cam.rotateZ(c.roll * Math.PI / 180);
  cam.fov = c.fov || 40; cam.updateProjectionMatrix();
}
function renderShot(i, shot, t) {
  const S = lazy[shot.set]; const lt = t;
  if (shot.variant && S.variant !== (typeof shot.variant === 'function' ? shot.variant(lt) : shot.variant)) S.setVariant(typeof shot.variant === 'function' ? shot.variant(lt) : shot.variant);
  const c = shot.cam(lt); const cam = cams[i]; applyCam(cam, c);
  S.update(lt, cam);
  shot.act(lt, S, cam);
  if (S.focusShadow) S.focusShadow(c.shadowAt || c.look, c.shadowSize || 9);
  for (const k in S.chars) { const ch = S.chars[k]; if (ch.root.visible) ch.face(cam); }
  const focusD = c.focus ?? cam.position.distanceTo(new THREE.Vector3(...c.look));
  return { tex: engine.renderShot(i, S.scene, cam, { focus: focusD, aperture: c.ap ?? .5 }), grade: shot.grade ? shot.grade(lt) : {}, blur: shot.blur ? shot.blur(lt) : null };
}
let lastT = -1;
export function renderAt(t) {
  t = clamp(t, 0, DURATION - 1e-4); lastT = t;
  const active = SHOTS.filter((s) => t >= s.t0 && t < s.t1);
  if (!active.length) active.push(SHOTS[SHOTS.length - 1]);
  const frame = Math.round(t * 30);
  if (active.length === 1) {
    const r = renderShot(0, active[0], t);
    const fade = active[0].fade ? active[0].fade(t) : 0;
    if (r.blur && r.blur.amt > .001) engine.composite({ a: r.tex, b: r.tex, p: 0, kind: 1, dir: r.blur.dir, blurA: r.blur.amt, blurB: r.blur.amt, grade: r.grade, frame, fade });
    else engine.composite({ a: r.tex, grade: r.grade, frame, fade });
  } else {
    const [A, B] = active.sort((x, y) => x.t0 - y.t0);
    const tr = TRANS.find((x) => x.a === A.id && x.b === B.id) || { t0: B.t0, t1: A.t1, kind: 'dissolve' };
    const p = clamp((t - tr.t0) / (tr.t1 - tr.t0));
    const ra = renderShot(0, A, t), rb = renderShot(1, B, t);
    const K = { dissolve: 0, whip: 1, ice: 2, wipe: 3, ripple: 4 }[tr.kind] ?? 0;
    const blurA = tr.kind === 'whip' ? (tr.amt ?? .14) * smooth(p * 1.6) : 0, blurB = tr.kind === 'whip' ? (tr.amt ?? .14) * (1 - smooth(p * 1.6 - .6)) : 0;
    const DEF = { exposure: 1, bloom: .45, vig: .3, sat: 1.06, contrast: 1.1, thr: 1.25, lift: [0, 0, 0], gain: [1, 1, 1] };
    const grade = {}; for (const k of new Set([...Object.keys(ra.grade), ...Object.keys(rb.grade)])) { const x = ra.grade[k] ?? DEF[k], y = rb.grade[k] ?? DEF[k]; grade[k] = Array.isArray(x) ? x.map((v, i) => v * (1 - p) + y[i] * p) : x * (1 - p) + y * p; }
    engine.composite({ a: ra.tex, b: rb.tex, p, kind: K, dir: tr.dir || [1, 0], blurA, blurB, seed: tr.seed || 1, grade, frame });
  }
}

// ---------------- drivers ----------------
window.__ik = { renderAt, DURATION };
window.renderFrame = (f) => renderAt(f / 30);
await loadSets();
window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));
const qt = new URLSearchParams(location.search).get('t');
renderAt(qt ? +qt : (window.__hfThreeTime || 0));
window.ready = true;
