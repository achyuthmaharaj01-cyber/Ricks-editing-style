// shots.js — the edit: every shot is a continuous camera; scene changes only through TRANS (no hard cuts).
import { E, track, clamp, ramp, pulse, smooth, lerp, spring, noise1 } from './kit.js';
import { poseAt, blinkAt, walkPose, breathe } from './cast.js';

export const DURATION = 55.53;

// camera key helper: keys [{t, pos, look, fov, e, roll}] -> fn(t)
export function camKeys(keys, extra = {}) {
  return (t) => {
    const pos = track(keys.map((k) => [k.t, k.pos, k.e]), t), look = track(keys.map((k) => [k.t, k.look, k.e]), t);
    const fov = track(keys.map((k) => [k.t, k.fov ?? 40, k.e]), t), roll = track(keys.map((k) => [k.t, k.roll ?? 0, k.e]), t);
    const ap = track(keys.map((k) => [k.t, k.ap ?? .5, k.e]), t);
    // subtle organic drift (not handheld): sub-centimetre float
    const d = extra.drift ?? .012; pos[0] += noise1(t * .35, 1) * d; pos[1] += noise1(t * .3, 2) * d; look[0] += noise1(t * .3, 3) * d * .5;
    return { pos, look, fov, roll, ap, ...(extra.fn ? extra.fn(t) : {}) };
  };
}
const blur = (wins) => (t) => { for (const w of wins) if (t >= w[0] && t <= w[1]) { const u = (t - w[0]) / (w[1] - w[0]); return { amt: w[2] * Math.sin(u * Math.PI), dir: w[3] }; } return null; };
// draw helper: pose a character
const P = (ch, pose, t, seed = 1) => { ch.draw({ blink: blinkAt(t, seed), breath: breathe(t, seed), t, ...pose }); };

// =====================================================================
// W1: S1 hook + S2 laugh + S3 saw (one continuous camera in WINTER)
// =====================================================================
const TUD = [0, .02, 2.2];
const W1 = {
  id: 'W1', set: 'winter', variant: 'sunrise', t0: 0, t1: 14.75,
  cam: camKeys([
    { t: 0, pos: [-.88, 1.0, 4.95], look: [-.9, .04, 4.0], fov: 40, ap: .8 },
    { t: 1.5, pos: [-.8, 1.1, 5.05], look: [-.88, .05, 3.98], fov: 38, ap: .8, e: E.inOut },
    { t: 3.3, pos: [1.25, .9, 4.6], look: [.05, 1.3, 2.2], fov: 46, ap: .5, e: E.inOutS },
    { t: 5.05, pos: [1.05, .88, 4.2], look: [.0, 1.32, 2.2], fov: 44, ap: .5, e: E.inOut },
    // whip-pan left to the west bank (merchants)
    { t: 5.5, pos: [1.2, 1.15, 4.9], look: [-11.8, 1.3, 3.7], fov: 30, ap: .3, e: E.inOutS },
    { t: 6.7, pos: [.6, 1.12, 4.7], look: [-11.8, 1.3, 3.7], fov: 27, ap: .3, e: E.linear },
    // whip back right to Tudor sawing
    { t: 7.15, pos: [1.9, 1.05, 4.8], look: [.45, 1.0, 2.6], fov: 40, ap: .55, e: E.inOutS },
    { t: 9.0, pos: [1.75, .95, 4.45], look: [.5, .95, 2.65], fov: 38, ap: .55, e: E.inOut },
    { t: 11.5, pos: [1.6, .7, 4.95], look: [.7, .55, 2.9], fov: 36, ap: .6, e: E.inOut },
    // block glides at the lens; camera drops to ice level
    { t: 13.2, pos: [1.15, .34, 7.4], look: [.9, .28, 4.0], fov: 34, ap: .8, e: E.inOut },
    { t: 14.75, pos: [1.0, .28, 7.75], look: [.95, .25, 6.0], fov: 32, ap: .9, e: E.in },
  ]),
  blur: blur([[5.05, 5.5, .2, [1, 0]], [6.7, 7.15, .2, [-1, 0]]]),
  grade: () => ({ exposure: 1.05, bloom: .5, sat: 1.08, gain: [1.02, 1, .98] }),
  act(t, S) {
    const C = S.chars, td = C.tudor;
    td.root.position.set(...TUD);
    // Tudor: proud stance, saw on shoulder; palm card at "Caribbean" (3.9); later saws (8.9-11.5), shoves block (11.6)
    const sawing = t > 8.4 && t < 11.6, stroke = Math.sin((t - 8.4) * 2 * Math.PI * 1.7);
    const base = { expr: 'smug', turn: .25, handL: [-150, 640], handR: [170, 600], itemR: null };
    const keys = [
      { t: 0, p: { expr: 'deadpan', handL: [-120, 600], handR: [140, 620], lean: 0, tilt: 0 } },
      { t: 2.8, p: { expr: 'smug', tilt: 4 } },
      { t: 3.85, p: { expr: 'proud', itemR: 'palmCard', handR: [210, 330], bendR: 1, tilt: -6, lean: -3 }, d: .22 },
      { t: 5.6, p: { expr: 'deadpan', itemR: null, handR: [170, 610], tilt: 0, lean: 0 } },
      { t: 7.0, p: { expr: 'smug', itemR: 'saw', handR: [180, 600], handL: [60, 560], lean: 6, turn: .4 } },
      { t: 11.55, p: { expr: 'grin', itemR: null, handR: [300, 520], handL: [250, 540], lean: 14, sx: 1.04, sy: .97 }, d: .12 },
      { t: 12.4, p: { expr: 'proud', handR: [220, 470], handL: [-160, 620], lean: 2, sx: 1, sy: 1, tilt: -4 } },
    ];
    let pz = poseAt(keys, t, base);
    if (sawing) pz = { ...pz, handR: [190 + stroke * 70, 620 + stroke * 18], handL: [70 + stroke * 50, 580], lean: 7 + stroke * 2, bob: Math.abs(stroke) * 6 };
    P(td, pz, t, 1);
    // block: sawn free 11.55, slides +z to the lens
    const hb = S.hero, b = hb.userData.base; const u = E.out(ramp(t, 11.6, 14.6));
    hb.position.set(b.x + u * .1, b.y + (t > 11.4 && t < 11.6 ? Math.sin(t * 90) * .004 : 0), b.z + u * 3.3); hb.rotation.y = u * .35;
    // merchants laughing on the bank
    const ms = [C.m1, C.m2, C.m3, C.m4];
    ms.forEach((m, i) => {
      const lt = t - 5.25 - i * .07; const laugh = lt > 0 && t < 7.4;
      const k = Math.sin(lt * 13 + i) ; const slap = Math.max(0, Math.sin(lt * 6.5 + i * 1.3));
      const pose = laugh ? { expr: 'laugh', bob: -Math.abs(k) * 14, lean: (i % 2 ? -8 : 8) + k * 3, tilt: k * 5, sy: 1 - Math.abs(k) * .04,
        handL: i === 2 ? [-120 + slap * 30, 540 - slap * 60] : [-150, 600 + slap * 40], handR: i === 0 ? [300, 380 - slap * 30] : i === 3 ? [-40, 520] : [140, 690 - slap * 70] } : { expr: t < 5.2 ? 'deadpan' : 'smug', handL: [-140, 640], handR: [140, 640] };
      if (i === 0 && laugh) pose.bendR = -1;
      P(m, pose, t, 3 + i);
    });
    C.worker.root.visible = false;
  },
};


// =====================================================================
// B1: S4 Boston wharf — captain refuses, Tudor buys the ship, crane up the mast
// =====================================================================
const B1 = {
  id: 'B1', set: 'boston', t0: 14.2, t1: 18.95,
  cam: camKeys([
    { t: 14.2, pos: [.2, 1.4, -1.9], look: [.05, 1.75, 1.0], fov: 52, ap: .5 },
    { t: 14.9, pos: [.12, 1.5, -2.75], look: [.05, 1.8, 1.0], fov: 46, ap: .45, e: E.out },
    { t: 16.9, pos: [.1, 1.52, -2.45], look: [.05, 1.82, 1.0], fov: 45, ap: .45, e: E.inOut },
    { t: 17.6, pos: [.4, 3.2, -1.0], look: [.9, 7, 5.5], fov: 50, ap: .2, e: E.in },
    { t: 18.95, pos: [1.0, 15, 3.4], look: [1.5, 40, 9], fov: 55, ap: 0, e: E.linear },
  ]),
  grade: () => ({ exposure: 1.0, bloom: .35, sat: .95, contrast: 1.08, gain: [.97, 1, 1.04] }),
  act(t, S) {
    const C = S.chars;
    const purseAt = 16.55, capAt = 17.05;
    const tk = [
      { t: 14.2, p: { expr: 'smug', turn: .45, handL: [-150, 630], handR: [150, 620], itemR: null } },
      { t: 15.0, p: { expr: 'proud', handR: [230, 520], bendR: 1 } },
      { t: 15.9, p: { expr: 'deadpan', handR: [150, 620] } },
      { t: 16.35, p: { expr: 'smug', itemR: 'purse', handR: [190, 470], lean: 4 }, d: .15 },
      { t: purseAt, p: { itemR: null, handR: [300, 520], lean: 9 }, d: .08 },
      { t: 16.85, p: { lean: 0, handR: [160, 620], expr: 'smug' } },
      { t: 17.25, p: { hat: 'captain', expr: 'proud', tilt: -5 }, d: .12 },
    ];
    P(C.tudor, poseAt(tk, t), t, 2);
    const shake = t > 15.0 && t < 16.2 ? Math.sin((t - 15) * 16) * 7 * (1 - ramp(t, 15.8, 16.2)) : 0;
    const ck = [
      { t: 14.2, p: { expr: 'refuse', turn: -.45, handL: [70, 520], handR: [-60, 540], bendL: 1, bendR: -1 } },
      { t: purseAt, p: { expr: 'shock', itemL: 'purse', handL: [-210, 470], handR: [150, 620], bendL: -1, bendR: 1, sy: 1.05 }, d: .1 },
      { t: 16.9, p: { expr: 'grin', sy: 1 } },
      { t: capAt, p: { hat: 'none', expr: 'shock', sy: .96 }, d: .08 },
      { t: 17.5, p: { expr: 'grin', sy: 1 } },
    ];
    P(C.captain, { ...poseAt(ck, t), tilt: shake }, t, 6);
  },
};

// =====================================================================
// M1: S5 arrive + S6 melt (Martinique noon) — crane down from the sky
// =====================================================================
const STK = [-1.6, .9, -2.2];
const M1 = {
  id: 'M1', set: 'martinique', variant: 'noon', t0: 18.2, t1: 27.9,
  cam: camKeys([
    { t: 18.2, pos: [2.2, 17, 3.6], look: [2.4, 40, 10], fov: 55, ap: 0 },
    { t: 18.95, pos: [2.0, 13, 4.2], look: [1.8, 20, 9], fov: 52, ap: 0, e: E.linear },
    { t: 20.6, pos: [2.9, 2.3, 2.7], look: [-.6, 1.35, -1.5], fov: 50, ap: .3, e: E.out },
    { t: 23.2, pos: [2.5, 2.1, 2.3], look: [-.7, 1.35, -1.4], fov: 46, ap: .35, e: E.inOut },
    // MCU on the kid touching ice
    { t: 23.7, pos: [-1.55, 1.55, 2.4], look: [-2.35, 1.3, -.45], fov: 42, ap: .55, e: E.inOutS },
    { t: 24.8, pos: [-1.6, 1.5, 2.2], look: [-2.35, 1.3, -.45], fov: 40, ap: .55, e: E.linear },
    // time-lapse wide, high
    { t: 25.4, pos: [2.4, 4.6, 2.9], look: [-1.4, .9, -1.7], fov: 46, ap: .2, e: E.inOutS },
    { t: 26.5, pos: [.6, 3.7, 2.4], look: [-1.3, .9, -1.5], fov: 42, ap: .2, e: E.inOut },
    // tilt down into the puddle
    { t: 27.75, pos: [-1.2, 1.25, -.55], look: [-1.25, .9, -.75], fov: 40, ap: .3, e: E.in },
    { t: 27.9, pos: [-1.2, 1.15, -.6], look: [-1.25, .9, -.75], fov: 39, ap: .3, e: E.linear },
  ]),
  grade: (t) => ({ exposure: 1.0, bloom: .5, sat: 1.1, contrast: 1.08 }),
  act(t, S) {
    const C = S.chars;
    // time-lapse: sun swings, melt grows
    const tl = ramp(t, 25.0, 26.6), melt = E.inOut(tl);
    S.setMelt(melt * .95);
    const sd = S.sky.material.uniforms.sunDir.value; const a = lerp(.35, -.6, E.inOut(tl)); sd.set(a, .75 - Math.abs(a) * .2, .4).normalize();
    // Tudor presents his ice
    const tk = [
      { t: 18.2, p: { expr: 'grin', turn: -.1, handL: [-280, 420], handR: [280, 420], bendL: -1, bendR: 1 } },
      { t: 21.65, p: { expr: 'shock', handL: [-200, 520], handR: [200, 520] }, d: .1 },
      { t: 22.4, p: { expr: 'sad', handL: [-140, 650], handR: [140, 650], tilt: -6 } },
      { t: 25.0, p: { expr: 'worried', sweat: 1, flush: .8, handL: [-60, 300], handR: [60, 300], bendL: 1, bendR: -1, tilt: 0 } },
      { t: 26.7, p: { expr: 'sad', handL: [-140, 660], handR: [140, 660], sweat: 1, tilt: -10, flush: 0 } },
    ];
    C.tudor.root.position.set(1.05, .9, -.55);
    P(C.tudor, poseAt(tk, t), t, 2);
    // locals inspect, then turn away at "nobody wanted it" (21.6)
    const away = ramp(t, 21.7, 23.4);
    const L = [[C.l1, [-3.6, .9, -1.0], [-7.5, -1.2], 'curious', 1], [C.l2, [-.7, .9, -.15], [2.5, -7], 'unsure', 2], [C.l3, [-4.1, .9, -2.9], [-7.5, -6], 'deadpan', 3], [C.l4, [2.2, .9, -2.6], [5.5, -3.5], 'curious', 4]];
    for (const [ch, p0, to, ex, sd2] of L) {
      const u = E.inOut(away); ch.root.position.set(lerp(p0[0], to[0], u), .9, lerp(p0[2], to[1], u));
      const walking = t > 21.9 && t < 23.4;
      const pz = t < 21.6 ? { expr: ex, lean: Math.sin(t * 1.3 + sd2) * 3 + 6, handR: [120, 540], handL: [-150, 640], tilt: 6 } : t < 21.95 ? { expr: 'unsure', handL: [-230, 420], handR: [230, 420], sy: 1.03 } : { expr: 'deadpan', ...walkPose((t - 21.9) * 1.6 + sd2 * .3), flip: to[0] < p0[0] ? -1 : 1 };
      P(ch, pz, t, 10 + sd2);
      ch.root.visible = !(t > 24.9 && u >= .999);
    }
    // kid: approaches, pokes ice, recoils (23.6-24.6)
    const kid = C.kid; kid.root.position.set(-2.45, .9, -.45);
    const kk = [
      { t: 18.2, p: { expr: 'curious', handR: [130, 600], handL: [-120, 600], look: [.8, 0] } },
      { t: 23.45, p: { expr: 'curious', handR: [280, 420], bendR: 1, lean: 10, turn: .5 } , d: .3 },
      { t: 23.95, p: { expr: 'wince', handR: [180, 330], lean: -8, sy: 1.06, frost: 1 }, d: .07 },
      { t: 24.6, p: { expr: 'shock', handR: [150, 600], lean: 0, sy: 1, frost: .4 } },
    ];
    let kp = poseAt(kk, t); if (t > 23.95 && t < 24.7) kp = { ...kp, handR: [190 + Math.sin(t * 60) * 40, 330 + Math.cos(t * 55) * 30] };
    P(kid, kp, t, 9); kid.root.visible = t < 25.3;
    for (const x of ['x1', 'x2', 'x3']) { C[x].root.visible = t < 21.6; P(C[x], { expr: 'curious', tilt: Math.sin(t + x.length) * 4 }, t, 20 + x.charCodeAt(1)); }
    S.throne.visible = false; S.stack.visible = true; S.mist.material.opacity = 0; S.glints.material.opacity = 0;
  },
};


// =====================================================================
// J1: S7 debtors' prison — rise from the floor puddle, pockets out, push to the window
// =====================================================================
const J1 = {
  id: 'J1', set: 'jail', t0: 27.2, t1: 31.3,
  cam: camKeys([
    { t: 27.2, pos: [1.0, .5, 1.42], look: [1.0, 0, 1.35], fov: 44, ap: .2 },
    { t: 27.35, pos: [1.0, .55, 1.45], look: [1.0, 0, 1.35], fov: 44, ap: .2 },
    { t: 27.9, pos: [1.05, .75, 1.75], look: [.8, .3, 1.1], fov: 44, ap: .3, e: E.linear },
    { t: 28.9, pos: [.9, 1.25, 2.3], look: [-.15, 1.15, .1], fov: 42, ap: .5, e: E.inOutS },
    { t: 30.2, pos: [.75, 1.4, 1.9], look: [-.1, 1.4, -.2], fov: 40, ap: .5, e: E.inOut },
    { t: 31.3, pos: [.05, 2.3, -1.2], look: [0, 2.4, -2.6], fov: 38, ap: .1, e: E.in },
  ]),
  grade: (t) => ({ exposure: 1.2 + E.in(ramp(t, 30.6, 31.3)) * 1.6, bloom: .6, sat: .95, contrast: 1.1, gain: [.98, .98, 1.02] }),
  act(t, S) {
    const td = S.chars.tudor;
    const k = [
      { t: 27.35, p: { expr: 'sad', handL: [-150, 650], handR: [150, 650], tilt: -8, lean: -2 } },
      { t: 28.15, p: { expr: 'unsure', itemL: 'pocket', itemR: 'pocket', handL: [-190, 690], handR: [190, 690], sy: 1.03, tilt: 0 }, d: .1 },
      { t: 29.6, p: { expr: 'sad', itemL: null, itemR: null, handL: [-60, 330], handR: [60, 330], bendL: 1, bendR: -1, tilt: 10, sy: .95, lean: 4 } },
    ];
    P(td, poseAt(k, t), t, 4);
    // moth flutters out of the pocket
    const u = ramp(t, 28.25, 29.6); const m = S.moth; m.visible = u > 0 && u < 1;
    m.position.set(.05 + u * .5 + Math.sin(t * 9) * .08, .75 + u * 1.3 + Math.sin(t * 23) * .04, .3 + u * .3); m.scale.set(1, .5 + .5 * Math.abs(Math.sin(t * 40)), 1); m.lookAt(.9, 1.3, 2.3);
  },
};

// =====================================================================
// I1: S8 the experiment — lateral slide along crates, punch to sawdust
// =====================================================================
const I1 = {
  id: 'I1', set: 'icehouse', t0: 30.8, t1: 35.55,
  cam: camKeys([
    { t: 30.8, pos: [2.4, 2.6, 2.2], look: [1.6, 1.3, -1.4], fov: 46, ap: .2 },
    { t: 31.6, pos: [-1.7, 2.3, 3.7], look: [-1.55, 1.2, -.1], fov: 50, ap: .35, e: E.out },
    { t: 33.6, pos: [.6, 2.3, 3.6], look: [.6, 1.15, -.1], fov: 50, ap: .35, e: E.inOut },
    // punch to the sawdust crate
    { t: 34.15, pos: [2.35, 1.95, 2.3], look: [2.1, 1.45, -.2], fov: 44, ap: .4, e: E.outExpo },
    { t: 35.0, pos: [2.3, 1.9, 2.1], look: [2.05, 1.45, -.2], fov: 42, ap: .4, e: E.linear },
    { t: 35.55, pos: [1.66, 1.75, .25], look: [1.65, 1.38, 0], fov: 34, ap: .3, e: E.in },
  ]),
  grade: () => ({ exposure: 1.1, bloom: .7, sat: 1.05, contrast: 1.1, gain: [1.05, .99, .94] }),
  act(t, S) {
    S.setMelt(t, [[31.2, 32.4], [31.8, 33.1], [32.5, 33.7], null]);
    const td = S.chars.tudor; const mv = E.inOut(ramp(t, 33.55, 34.1)); td.root.position.set(-1.95 + mv * 4.45, 0, .75 - mv * 1.7);
    const k = [
      { t: 30.8, p: { expr: 'curious', itemL: 'notebook', itemR: 'quill', handL: [-120, 520], handR: [60, 480], bendR: -1, turn: .2 } },
      { t: 32.4, p: { expr: 'unsure', handR: [90, 500] } },
      { t: 33.1, p: { expr: 'worried' } },
      { t: 34.1, p: { expr: 'sparkle', itemL: null, itemR: null, handL: [-230, 330], handR: [230, 330], sy: 1.06, tilt: -4 }, d: .1 },
      { t: 34.7, p: { sy: 1 } },
    ];
    let pz = poseAt(k, t); if (t < 33.9) pz = { ...pz, handR: [70 + Math.sin(t * 14) * 18, 480 + Math.cos(t * 11) * 12], flip: -1 };
    P(td, pz, t, 5);
    // sparkle on the sawdust cube
    const sp = pulse(t, 34.05, 35.3); S.sps.forEach((m, i) => { m.position.set(1.65 + Math.cos(i * 1.3) * .14, 1.55 + Math.sin(i * 2.1) * .1, .05 + i * .01); m.scale.setScalar(sp * (.6 + (i % 3) * .3) * (1 + .3 * Math.sin(t * 20 + i))); m.visible = sp > .01; });
  },
};

// =====================================================================
// W2: S9 cutaway ice house -> sawmill (winter day), dive into the sawdust pile
// =====================================================================
const W2 = {
  id: 'W2', set: 'winter', variant: 'day', t0: 35.0, t1: 41.0,
  cam: camKeys([
    { t: 35.0, pos: [28.2, 2.6, 11.9], look: [28.2, 2.5, 10.4], fov: 36, ap: .3 },
    { t: 36.6, pos: [28.6, 3.0, 15.2], look: [28, 2.4, 8.5], fov: 44, ap: .3, e: E.out },
    { t: 38.1, pos: [27.5, 3.6, 20.5], look: [29, 2.4, 9], fov: 46, ap: .2, e: E.inOut },
    // arc to sawmill
    { t: 39.4, pos: [29.4, 1.9, 22.6], look: [33.2, 1.4, 15.9], fov: 46, ap: .3, e: E.inOutS },
    { t: 40.3, pos: [32.6, 1.9, 18.6], look: [35.5, 1.8, 13.6], fov: 42, ap: .4, e: E.inOut },
    { t: 41.0, pos: [34.8, 2.3, 15.4], look: [36, 2.0, 13.2], fov: 40, ap: .2, e: E.in },
  ]),
  grade: () => ({ exposure: 1.02, bloom: .45, sat: 1.06, contrast: 1.08 }),
  act(t, S) {
    const C = S.chars; for (const k of ['m1', 'm2', 'm3', 'm4']) C[k].root.visible = false;
    C.worker.root.visible = true; C.tudor.root.visible = true;
    // worker shovels sawdust onto the FREE pile; arc of dust
    const ph = ((t - 35) * 1.25) % 1, sw = Math.sin(ph * Math.PI * 2);
    C.worker.root.position.set(34.6, 0, 16.2);
    P(C.worker, { expr: 'grin', itemR: 'shovel', handR: [170 + sw * 60, 560 - sw * 80], handL: [40 + sw * 40, 520], lean: sw * 8, turn: .3 }, t, 8);
    const d = S.dust; d.material.opacity = .9; const pos = d.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) { const u = ((ph * 1.4 + i / pos.count) % 1); pos.setXYZ(i, 34.6 + u * 1.6 + Math.sin(i) * .15, 1.6 + Math.sin(u * Math.PI) * 1.4 - u * .4 + Math.cos(i * 1.7) * .1, 14.8 - u * 1.0 + Math.sin(i * 2.3) * .2); }
    pos.needsUpdate = true;
    // Tudor wheels the barrow away, delighted
    const u = E.inOut(ramp(t, 38.4, 41)); C.tudor.root.position.set(32.4 - u * 1.4, 0, 17.4 + u * 1.6);
    S.barrow.position.set(32.8 - u * 1.4, 0, 16.8 + u * 1.6);
    P(C.tudor, { expr: t > 39.2 ? 'sparkle' : 'grin', handL: [190, 600], handR: [260, 600], lean: 10, ...(t > 38.4 ? walkPose((t - 38.4) * 1.5, 40, 16) : {}), handL2: 0 }, t, 1);
    C.tudor.draw;
  },
};

// =====================================================================
// M2: S10 beach bar at golden hour — free iced drinks, warm-drink spit, push into an ice cube
// =====================================================================
const BAR = [-15.5, 0, -3];
const M2 = {
  id: 'M2', set: 'martinique', variant: 'golden', t0: 40.5, t1: 47.95,
  cam: camKeys([
    { t: 40.5, pos: [-14.6, .5, 1.6], look: [-15.2, .2, .2], fov: 46, ap: .3 },
    { t: 41.6, pos: [-13.4, 1.6, 3.8], look: [-15.6, 1.5, -2.2], fov: 44, ap: .45, e: E.out },
    { t: 44.6, pos: [-13.9, 1.55, 3.0], look: [-15.6, 1.5, -2.3], fov: 40, ap: .5, e: E.inOut },
    { t: 45.4, pos: [-12.6, 1.6, 2.0], look: [-14.0, 1.5, -1.2], fov: 38, ap: .55, e: E.inOutS },
    { t: 47.0, pos: [-12.8, 1.55, 1.7], look: [-14.1, 1.5, -1.2], fov: 37, ap: .55, e: E.linear },
    // macro: push into the ice in the glass on the counter
    { t: 47.95, pos: [-15.62, 1.06 + .45, -2.34], look: [-15.75, 1.0 + .45, -2.95], fov: 30, ap: .9, e: E.in },
  ]),
  grade: () => ({ exposure: 1.0, bloom: .6, sat: 1.12, contrast: 1.08, gain: [1.04, .99, .93] }),
  act(t, S) {
    const C = S.chars, h = S.height;
    S.throne.visible = false; S.stack.visible = false; S.puddle.visible = false;
    S.tiki.intensity = 3;
    for (const k of ['x1', 'x2', 'x3', 'l4']) C[k].root.visible = false;
    const gy = h(-15.5, -3);
    C.tudor.root.position.set(-15.55, gy + .42, -3.75); C.tudor.root.visible = true;
    const tk = [
      { t: 40.5, p: { expr: 'smug', handL: [-150, 620], handR: [150, 620], turn: .2 } },
      { t: 42.6, p: { expr: 'grin', itemR: 'glass', handR: [260, 480], bendR: 1 }, d: .15 },
      { t: 43.4, p: { itemR: null, handR: [300, 520] } },
      { t: 43.8, p: { itemL: 'glass', handL: [-260, 480], bendL: -1 }, d: .15 },
      { t: 44.5, p: { itemL: null, handL: [-150, 620], expr: 'smug' } },
      { t: 46.2, p: { expr: 'proud', tilt: -4 } },
    ];
    P(C.tudor, poseAt(tk, t), t, 2);
    // locals at the counter: sip -> bliss
    const L = [[C.l1, [-14.4, -2.1], 43.0, 3], [C.l2, [-16.6, -2.0], 43.9, 4], [C.kid, [-15.5, -1.6], 44.3, 5]];
    for (const [ch, [x, z], ts, sd] of L) {
      ch.root.position.set(x, h(x, z), z); ch.root.visible = true;
      const k = [{ t: 40.5, p: { expr: 'curious', handR: [150, 620], handL: [-150, 620] } }, { t: ts, p: { expr: 'shock', itemR: 'glass', handR: [140, 470], frost: .3 }, d: .1 }, { t: ts + .45, p: { expr: 'bliss', handR: [70, 330], bendR: -1, tilt: -6, sy: 1.02, frost: .6 } }, { t: ts + 1.3, p: { expr: 'bliss', handR: [140, 470], tilt: 4, sy: 1 } }];
      P(ch, poseAt(k, t), t, sd);
    }
    // the warm-drink local: sips warm mug -> spits (45.3), pushes it away, reaches for ice
    const l3 = C.l3; l3.root.position.set(-13.9, h(-13.9, -1.2), -1.2); l3.root.visible = true;
    const k3 = [{ t: 40.5, p: { expr: 'deadpan', itemR: 'mug', handR: [140, 520] } }, { t: 44.8, p: { expr: 'neutral', handR: [80, 340], bendR: -1 } }, { t: 45.3, p: { expr: 'disgust', handR: [260, 520], sx: 1.05, sy: .95, lean: -8 }, d: .08 }, { t: 46.1, p: { expr: 'disgust', itemR: null, handR: [300, 600], lean: 0, sx: 1, sy: 1 } }, { t: 46.5, p: { expr: 'smile', itemL: 'glass', handL: [-150, 470] } }];
    P(l3, poseAt(k3, t), t, 7);
    // spit spray particles: reuse glints near l3 mouth
    const gl = S.glints; gl.material.opacity = pulse(t, 45.25, 45.9) * .9; if (gl.material.opacity > 0) gl.position.set(-13.9 + 1.6 + .5, .4 + h(-13.9, -1.2) - 1.0, -2.4 + 1.6); else gl.position.set(0, 0, 0);
    // glasses slide along the counter at 42.6/43.8
    S.glasses.forEach((g, i) => { const tt = 42.4 + i * .45; const u = E.outExpo(ramp(t, tt, tt + .5)); g.position.x = -1.2 + i * .6 + (i % 2 ? -1 : 1) * (1 - u) * .0; g.position.z = .15 - (1 - u) * .45; g.rotation.y = (1 - u) * .8; });
  },
};

// =====================================================================
// G1: S11 frosted globe — route Boston -> Calcutta draws as the globe turns
// =====================================================================
export let SPIN0 = -.25, SPIN1 = -2.3; window.__spin = (a, b) => { SPIN0 = a; SPIN1 = b; };
const G1 = {
  id: 'G1', set: 'study', t0: 47.4, t1: 51.3,
  cam: camKeys([
    { t: 47.4, pos: [.15, 2.28, .7], look: [.05, 2.15, 0], fov: 26, ap: .6 },
    { t: 48.4, pos: [.4, 2.15, 1.75], look: [0, 2.12, 0], fov: 36, ap: .5, e: E.out },
    { t: 50.4, pos: [.9, 2.3, 3.0], look: [0, 2.0, 0], fov: 42, ap: .4, e: E.inOut },
    { t: 51.3, pos: [1.1, 2.3, 3.1], look: [-.7, 2.0, -.2], fov: 42, ap: .35, e: E.in },
  ]),
  grade: () => ({ exposure: 1.15, bloom: .7, sat: 1.05, contrast: 1.1, gain: [1.04, 1, .95] }),
  act(t, S) { const u = E.inOut(ramp(t, 48.3, 50.8)); S.setRoute(u, SPIN0 + u * SPIN1); },
};

// =====================================================================
// W3: S12 Boston merchants callback — jaws drop
// =====================================================================
const W3 = {
  id: 'W3', set: 'winter', variant: 'sunrise', t0: 50.95, t1: 53.0,
  cam: camKeys([
    { t: 50.95, pos: [-4.8, 1.1, 5.4], look: [-11.8, 1.25, 1.4], fov: 32, ap: .3 },
    { t: 51.3, pos: [-5.2, 1.15, 4.6], look: [-11.8, 1.3, 3.6], fov: 34, ap: .35, e: E.outExpo },
    { t: 53.0, pos: [-6.0, 1.15, 4.3], look: [-11.8, 1.32, 3.7], fov: 33, ap: .35, e: E.inOut },
  ]),
  grade: () => ({ exposure: 1.05, bloom: .5, sat: 1.08, gain: [1.02, 1, .98] }),
  act(t, S) {
    const C = S.chars; C.worker.root.visible = false; C.tudor.root.visible = false;
    S.snowfall.material.opacity = .0;
    [C.m1, C.m2, C.m3, C.m4].forEach((m, i) => { m.root.visible = true;
      const k = [{ t: 50.9, p: { expr: 'smug', handL: [-150, 640], handR: [150, 640] } }, { t: 51.55 + i * .08, p: { expr: 'shock', sy: 1.07, handL: [-220, 430], handR: [220, 430], hat: i === 0 ? 'none' : undefined }, d: .1 }, { t: 52.2, p: { sy: 1 } }];
      P(m, poseAt(k, t), t, 3 + i); });
  },
};

// =====================================================================
// M3: S13 the Ice King — throne on the same wharf where his ice once melted
// =====================================================================
const M3 = {
  id: 'M3', set: 'martinique', variant: 'blaze', t0: 52.6, t1: 55.6,
  cam: camKeys([
    { t: 52.6, pos: [3.0, 2.5, 2.9], look: [-1.3, 1.9, -2.0], fov: 56, ap: .25 },
    { t: 53.0, pos: [2.6, 2.4, 2.8], look: [-1.4, 1.95, -2.0], fov: 54, ap: .25, e: E.out },
    { t: 55.6, pos: [-.9, 2.55, 1.6], look: [-1.6, 2.55, -1.85], fov: 40, ap: .45, e: E.inOut },
  ]),
  fade: (t) => E.in(ramp(t, 55.3, 55.53)),
  grade: () => ({ exposure: 1.02, bloom: .75, sat: 1.12, contrast: 1.08 }),
  act(t, S) {
    const C = S.chars; S.throne.visible = true; S.stack.visible = false; S.puddle.visible = false;
    S.mist.material.opacity = .22; S.glints.material.opacity = .9; S.glints.position.set(0, 0, 0);
    const td = C.tudor; td.root.position.set(-1.6, .9 + .42, -1.85); td.root.visible = true;
    const k = [{ t: 52.6, p: { expr: 'smug', hat: 'crown', footL: [40, -60], footR: [-40, -60], kneeL: .4, kneeR: -.4, handL: [-220, 560], handR: [210, 470], itemR: 'glass', bendR: 1 } }, { t: 54.0, p: { expr: 'proud', tilt: -5, glint: 1 }, d: .15 }, { t: 54.6, p: { glint: 0 } }];
    P(td, poseAt(k, t), t, 2);
    const crowd = [[C.l1, [-3.3, -1.0]], [C.l2, [.1, -1.1]], [C.l3, [-4.2, -2.4]], [C.l4, [1.0, -2.3]], [C.kid, [-2.5, .4]], [C.x1, [1.7, .2]], [C.x2, [-3.9, .9]], [C.x3, [2.0, .9]]];
    crowd.forEach(([ch, [x, z]], i) => { ch.root.visible = true; ch.root.position.set(x, .9, z); const hop = Math.abs(Math.sin(t * 7 + i * 1.7)); P(ch, { expr: i % 3 === 0 ? 'cheer' : i % 3 === 1 ? 'laugh' : 'grin', bob: -hop * 26, handL: [-220, 260 + hop * 60], handR: i % 2 ? [150, 470] : [220, 260 + hop * 60], itemR: i % 2 ? 'glass' : null, sy: 1 - hop * .03 }, t, 30 + i); });
  },
};

export const SHOTS = [W1, B1, M1, J1, I1, W2, M2, G1, W3, M3];
export const TRANS = [
  { a: 'W1', b: 'B1', t0: 14.2, t1: 14.75, kind: 'ice', seed: 3 },
  { a: 'B1', b: 'M1', t0: 18.2, t1: 18.95, kind: 'dissolve' },
  { a: 'M1', b: 'J1', t0: 27.2, t1: 27.9, kind: 'ripple' },
  { a: 'J1', b: 'I1', t0: 30.8, t1: 31.3, kind: 'dissolve' },
  { a: 'I1', b: 'W2', t0: 35.0, t1: 35.55, kind: 'wipe', seed: 5 },
  { a: 'W2', b: 'M2', t0: 40.5, t1: 41.0, kind: 'wipe', seed: 9 },
  { a: 'M2', b: 'G1', t0: 47.4, t1: 47.95, kind: 'ice', seed: 7 },
  { a: 'G1', b: 'W3', t0: 50.95, t1: 51.3, kind: 'whip', dir: [1, 0], amt: .16 },
  { a: 'W3', b: 'M3', t0: 52.6, t1: 53.0, kind: 'whip', dir: [0, 1], amt: .16 },
];
