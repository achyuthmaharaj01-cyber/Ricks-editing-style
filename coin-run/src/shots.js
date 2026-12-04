// shots.js — "The Coin Run" edit (storyboard v2). Every scene change goes through TRANS; zero hard cuts.
import { E, track, clamp, ramp, pulse, smooth, lerp, noise1 } from './kit.js';
import { poseAt, blinkAt, walkPose, breathe } from './cast.js';

export const DURATION = 74.8;
const FL = .45;
export function camKeys(keys, extra = {}) {
  return (t) => {
    const pos = track(keys.map((k) => [k.t, k.pos, k.e]), t), look = track(keys.map((k) => [k.t, k.look, k.e]), t);
    const fov = track(keys.map((k) => [k.t, k.fov ?? 40, k.e]), t), roll = track(keys.map((k) => [k.t, k.roll ?? 0, k.e]), t), ap = track(keys.map((k) => [k.t, k.ap ?? .5, k.e]), t);
    const d = extra.drift ?? .01; pos[0] += noise1(t * .35, 1) * d; pos[1] += noise1(t * .3, 2) * d; look[0] += noise1(t * .3, 3) * d * .5;
    return { pos, look, fov, roll, ap, ...(extra.fn ? extra.fn(t) : {}) };
  };
}
const blur = (wins) => (t) => { for (const w of wins) if (t >= w[0] && t <= w[1]) { const u = (t - w[0]) / (w[1] - w[0]); return { amt: w[2] * Math.sin(u * Math.PI), dir: w[3] }; } return null; };
const P = (ch, pose, t, seed = 1) => ch.draw({ blink: blinkAt(t, seed), breath: breathe(t, seed), t, ...pose });
const show = (C, keys) => { for (const k in C) C[k].root.visible = keys.includes(k); };
// mouth flaps for quoted lines (syllable-ish oscillation)
const talk = (t, a, b) => (t > a && t < b ? Math.max(0, Math.sin((t - a) * 22) * .5 + .5 * Math.sin((t - a) * 13.7)) : 0);
const walkTo = (ch, from, to, t0, t1, t, e = E.inOut) => { const u = e(ramp(t, t0, t1)); ch.root.position.set(lerp(from[0], to[0], u), lerp(from[1], to[1], u), lerp(from[2], to[2], u)); return t > t0 && t < t1; };

// ================================================================== H1 — hook on the porch
const H1 = {
  id: 'H1', set: 'home', t0: 0, t1: 3.85,
  cam: camKeys([
    { t: 0, pos: [-1.46, 1.56, 1.86], look: [-1.6, 1.38, 1.5], fov: 34, ap: .9 },
    { t: 1.35, pos: [-1.44, 1.6, 1.95], look: [-1.6, 1.38, 1.5], fov: 34, ap: .9, e: E.inOut },
    { t: 2.45, pos: [-1.55, 1.55, 3.95], look: [-2.05, 1.5, 1.5], fov: 44, ap: .45, e: E.inOutS },
    { t: 3.55, pos: [-1.6, 1.55, 3.75], look: [-2.05, 1.52, 1.5], fov: 42, ap: .45, e: E.inOut },
    { t: 3.85, pos: [-1.6, 1.55, 3.75], look: [4, 1.4, 4], fov: 42, ap: .2, e: E.in },
  ]),
  blur: blur([[3.55, 3.85, .22, [1, 0]]]),
  grade: () => ({ exposure: 1.05, bloom: .6, sat: 1.08, contrast: 1.08 }),
  act(t, S) {
    const C = S.chars; show(C, ['hero']); S.van.visible = false; S.car.visible = false; S.porchStack.children.forEach((b) => (b.visible = false)); S.setGarage(0); S.gdoor.position.y = 0; S.heroBox.visible = true; S.flick.visible = false;
    // coin spinning on the box lid, wobbling flat at 1.3
    const sp = S.spin, u = ramp(t, 0, 1.35); sp.visible = true;
    const lean = u < 1 ? (Math.PI / 2) * (1 - E.in(u)) * .92 + .1 : .012 * Math.exp(-(t - 1.35) * 9) * Math.abs(Math.sin(t * 70));
    sp.rotation.set(0, 0, 0); sp.rotateY(t * (18 - u * 12)); sp.rotateX(lean);
    sp.scale.setScalar(1.6); sp.position.set(S.heroBox.position.x, S.heroBox.position.y + .15 + .072 * Math.sin(lean) + .008, S.heroBox.position.z);
    C.hero.root.position.set(-2.35, .3, 1.55);
    const k = [{ t: 0, p: { expr: 'smug', itemR: 'card', handR: [170, 560], handL: [-150, 620], turn: .1 } },
      { t: 2.35, p: { expr: 'smug', itemR: 'receipt', handR: [260, 430], bendR: 1 }, d: .2 },
      { t: 2.9, p: { expr: 'deadpan', look: [.6, 0], tilt: 4 } }, { t: 3.3, p: { expr: 'smug', look: [0, 0], tilt: 0 } }];
    P(C.hero, poseAt(k, t), t, 1);
  },
};

// ================================================================== BA — bank: ramp → doors → teller → shrug → back out
const BA = {
  id: 'BA', set: 'bank', t0: 3.7, t1: 14.65,
  cam: camKeys([
    { t: 3.7, pos: [-6.5, 1.4, 12.5], look: [-9.5, 1.2, 7.0], fov: 42, ap: .3 },
    { t: 3.95, pos: [-6.5, 1.4, 12.2], look: [-8.6, 1.3, 7.0], fov: 42, ap: .3, e: E.outExpo },
    { t: 5.85, pos: [-1.6, 1.6, 11.6], look: [-1.2, 1.6, 6.5], fov: 44, ap: .3, e: E.inOut },
    // rush through the glass doors (speed ramp)
    { t: 6.35, pos: [.3, 2.0, 2.0], look: [.1, 1.9, -4], fov: 46, ap: .3, e: E.inOutS },
    { t: 6.6, pos: [1.35, 2.5, -1.35], look: [-.15, 1.85, -4.9], fov: 44, ap: .45, e: E.out },
    { t: 8.3, pos: [1.25, 2.45, -1.65], look: [-.15, 1.85, -4.9], fov: 42, ap: .45, e: E.inOut },
    // Dana MCU for the quote
    // long-lens push past the hero's right shoulder (never crosses his card)
    { t: 8.7, pos: [1.15, 2.12, -2.15], look: [0, 1.95, -4.9], fov: 25, ap: .6, e: E.inOutS },
    { t: 11.4, pos: [1.05, 2.1, -2.35], look: [0, 1.97, -4.9], fov: 23.5, ap: .6, e: E.linear },
    // reverse on Hero (shrug)
    { t: 11.85, pos: [-.35, 1.95, -4.55], look: [.2, 1.85, -2.9], fov: 40, ap: .55, e: E.inOutS },
    { t: 12.7, pos: [-.3, 1.95, -4.4], look: [.2, 1.85, -2.9], fov: 39, ap: .55, e: E.linear },
    // pan to follow him to the doors, the stuffed hatchback outside
    { t: 14.65, pos: [1.6, 1.95, -3.2], look: [2.6, 1.1, 9.5], fov: 44, ap: .25, e: E.inOut },
  ]),
  blur: blur([[3.7, 3.95, .18, [1, 0]], [5.9, 6.4, .16, [0, 1]], [11.4, 11.85, .1, [-1, 0]]]),
  grade: () => ({ exposure: 1.05, bloom: .55, sat: 1.06, contrast: 1.08 }),
  act(t, S) {
    const C = S.chars; show(C, ['hero', 'dana', 'raj', 'bev']); S.roll.visible = false; S.setFlicker(1); S.setCal(0); S.flip.visible = false; S.fall.visible = false;
    S.convoy.forEach((p) => (p.visible = false));
    S.doors.forEach((d, i) => (d.rotation.y = (i ? -1 : 1) * 1.35 * pulse(t, 5.6, 6.9)));
    S.setTruck(6); const tr = S.truck;
    let hp;
    if (t < 6.15) { // ramp + landing
      const u = ramp(t, 3.7, 5.95), x = lerp(-9.8, -.8, E.inOut(u)); const y = x < -6.9 ? FL * clamp((x + 11.3) / 4.4) : FL; hp = [x, y, 7.05];
      C.hero.root.position.set(...hp); tr.position.set(hp[0] + .65, hp[1], hp[2] + .05); tr.rotation.set(0, -Math.PI / 2, .35);
      P(C.hero, { expr: 'smug', ...walkPose((t - 3.7) * 1.9, 60, 20), handR: [250, 470], handL: [180, 520], lean: 6 }, t, 1);
      tr.userData.wheels.forEach((w) => (w.rotation.x = -t * 9));
    } else if (t < 12.7) { // at the window
      hp = [.3, FL, -2.85]; C.hero.root.position.set(...hp); tr.position.set(-.45, FL, -3.0); tr.rotation.set(0, .2, .0);
      const k = [{ t: 6.1, p: { expr: 'deadpan', handR: [200, 560], handL: [-150, 630], turn: -.1 } }, { t: 9.0, p: { expr: 'neutral', look: [-.4, 0] } }, { t: 11.85, p: { expr: 'smug', handL: [-260, 380], handR: [260, 380], bendL: -1, bendR: 1, sy: 1.05, tilt: 6 }, d: .12 }, { t: 12.35, p: { handL: [-150, 630], handR: [150, 630], sy: 1, tilt: 0 } }];
      P(C.hero, poseAt(k, t), t, 1);
    } else { // walks back out
      const u = ramp(t, 12.7, 14.6); hp = [lerp(.3, .8, u), FL, lerp(-2.85, 5.2, E.inOut(u))]; C.hero.root.position.set(...hp); tr.position.set(-.45, FL, -3.0);
      P(C.hero, { expr: 'smug', ...walkPose((t - 12.7) * 1.8, 60, 20), flip: -1 }, t, 1);
    }
    // Dana: stares at the stack, then the line (8.51-11.40), then dead eyes
    const dk = [{ t: 3.7, p: { expr: 'smile', handL: [-130, 600], handR: [130, 600] } }, { t: 6.6, p: { expr: 'curious', look: [-.7, .6] } }, { t: 7.4, p: { expr: 'deadpan', look: [-.6, .5] } }, { t: 8.45, p: { expr: 'deadpan', look: [0, 0], handR: [150, 430], bendR: 1 } }, { t: 11.45, p: { expr: 'deadpan', handR: [130, 600] } }];
    C.dana.root.position.set(0, FL, -4.9); P(C.dana, { ...poseAt(dk, t), talk: talk(t, 8.55, 11.35) }, t, 2);
    C.raj.root.position.set(-2.6, FL, -4.9); P(C.raj, { expr: 'neutral', look: [.6, 0] }, t, 3); C.bev.root.position.set(2.6, FL, -4.9); P(C.bev, { expr: 'curious', look: [-.6, 0] }, t, 4);
  },
};

// ================================================================== BB — locked-off repeat gag (two states, time dissolve)
const bbCam = camKeys([{ t: 14.4, pos: [-3.6, 2.7, 3.2], look: [.6, 1.95, -6], fov: 44, ap: .2 }, { t: 17.6, pos: [-3.5, 2.7, 3.0], look: [.6, 1.95, -6], fov: 43, ap: .2, e: E.linear }], { drift: 0 });
const bbAct = (n, dExpr) => (t, S) => {
  const C = S.chars; show(C, ['hero', 'dana', 'raj', 'bev']); S.roll.visible = false; S.setFlicker(1); S.convoy.forEach((p) => (p.visible = false)); S.fall.visible = false; S.doors.forEach((d) => (d.rotation.y = 0));
  S.setCal(n === 6 ? 1 : 2); S.flip.visible = false;
  S.setTruck(n); S.truck.position.set(1.05, FL, -2.95); S.truck.rotation.set(0, -.2, 0);
  C.hero.root.position.set(.3, FL, -2.85); P(C.hero, { expr: n === 6 ? 'smug' : 'deadpan', handR: [200, 560] }, t, 1);
  C.dana.root.position.set(0, FL, -4.9);
  const tw = n === 9 && Math.sin(t * 40) > .3 && t > 16.6;
  P(C.dana, { expr: dExpr, tilt: n === 9 ? -6 : 0, blink: tw ? 1 : 0, sweat: n === 9 ? 1 : 0, browAsym: tw }, t, 2);
  C.raj.root.position.set(-2.6, FL, -4.9); P(C.raj, { expr: n === 9 ? 'unsure' : 'neutral', look: [.6, 0] }, t, 3); C.bev.root.position.set(2.6, FL, -4.9); P(C.bev, { expr: n === 9 ? 'worried' : 'curious', look: [-.6, 0] }, t, 4);
};
const BB1 = { id: 'BB1', set: 'bank', t0: 14.4, t1: 16.15, cam: bbCam, grade: () => ({ exposure: 1.05, bloom: .5 }), act: bbAct(6, 'smile') };
const BB2 = { id: 'BB2', set: 'bank', t0: 15.8, t1: 17.6, cam: bbCam, grade: () => ({ exposure: 1.05, bloom: .5 }), act: bbAct(9, 'wince') };

// ================================================================== HB — home: van, garage fills, wife
const HB = {
  id: 'HB', set: 'home', t0: 17.2, t1: 25.95,
  cam: camKeys([
    { t: 17.2, pos: [11.5, 4.6, 14.5], look: [3.0, 1.3, 10], fov: 46, ap: .15 },
    { t: 19.0, pos: [10.0, 3.6, 11.5], look: [3.0, 1.4, 7.5], fov: 46, ap: .15, e: E.inOut },
    { t: 20.9, pos: [7.4, 2.4, 6.8], look: [-1.8, 1.0, 1.6], fov: 46, ap: .25, e: E.inOut },
    { t: 21.4, pos: [3.6, 1.7, 7.4], look: [3.3, 1.4, -2], fov: 44, ap: .25, e: E.inOutS },
    { t: 23.0, pos: [3.4, 1.6, 4.3], look: [3.3, 1.3, -3], fov: 44, ap: .3, e: E.inOut },
    { t: 23.4, pos: [3.35, 1.6, 3.9], look: [3.35, 1.3, -1], fov: 48, ap: .35, e: E.inOutS },
    { t: 25.65, pos: [3.35, 1.6, 3.5], look: [3.35, 1.32, -1], fov: 46, ap: .4, e: E.linear },
    { t: 25.95, pos: [3.3, 1.55, 2.9], look: [-3, 1.4, 2], fov: 42, ap: .2, e: E.in },
  ]),
  blur: blur([[25.65, 25.95, .22, [-1, 0]]]),
  grade: () => ({ exposure: 1.05, bloom: .5, sat: 1.08, contrast: 1.08 }),
  act(t, S) {
    const C = S.chars; show(C, ['hero', 'wife', 'driver']); S.spin.visible = false; S.heroBox.visible = false; S.car.visible = false; S.flick.visible = false;
    // van reverses 17.4-18.8, rear doors open 19.0
    S.van.visible = t < 21.6; const vu = E.out(ramp(t, 17.3, 18.9)); S.van.position.set(3.2, 0, lerp(17, 7.0, vu) + 18 * E.in(ramp(t, 20.85, 21.55))); S.van.userData.doors.forEach((d, i) => (d.rotation.y = (i ? 1 : -1) * 1.9 * E.back(ramp(t, 18.95, 19.4))));
    // driver ferries boxes: porch stack grows 19.3-20.9
    const n = Math.floor(clamp((t - 19.3) / 1.6) * 12); S.porchStack.children.forEach((b, i) => (b.visible = i < n));
    const ph = ((t - 19.2) / .55) % 1; C.driver.root.position.set(lerp(2.2, -1.8, ph < .5 ? ph * 2 : 2 - ph * 2), 0, 2.4);
    C.driver.root.visible = t > 19.1 && t < 21.0; P(C.driver, { expr: 'grin', ...walkPose(t * 2.2, 60, 20), handL: [-120, 470], handR: [120, 470], flip: ph < .5 ? -1 : 1 }, t, 5);
    // garage door up 21.1-21.7, boxes time-lapse 21.3-22.9
    S.gdoor.position.y = 2.45 * E.inOut(ramp(t, 21.05, 21.75)); S.setGarage(Math.floor(E.inOut(ramp(t, 21.3, 22.95)) * S.gBoxes.length));
    // hero + wife in the box canyon
    C.hero.root.position.set(2.75, 0, -.5); C.hero.root.visible = t > 21.2;
    P(C.hero, poseAt([{ t: 21, p: { expr: 'smug', handL: [-150, 620], handR: [150, 620] } }, { t: 23.6, p: { expr: 'unsure', look: [.7, 0] } }, { t: 24.7, p: { expr: 'grin', sweat: 1, handR: [130, 470] } }], t), t, 1);
    walkTo(C.wife, [6.2, 0, -.4], [3.95, 0, -.55], 22.9, 23.5, t); C.wife.root.visible = t > 22.8;
    const wk = [{ t: 22.9, p: { expr: 'deadpan', ...walkPose(t * 2, 50, 15), flip: -1 } }, { t: 23.5, p: { expr: 'refuse', handL: [60, 540], handR: [-60, 560], bendL: 1, bendR: -1, footL: [0, 0], footR: [0, 0], bob: 0, lean: 0 } },
      { t: 23.95, p: { expr: 'refuse', handR: [230, 380], bendR: 1 }, d: .08 }, { t: 24.55, p: { expr: 'deadpan', itemR: 'coin', handR: [200, 330], tilt: -8, browAsym: true }, d: .12 }];
    P(C.wife, poseAt(wk, t), t, 6);
    // flicked coin arc onto the stack (24.0-24.5)
    const fu = ramp(t, 24.0, 24.5); S.flick.visible = fu > 0 && fu < 1; S.flick.position.set(lerp(3.8, 2.4, fu), 1.75 + Math.sin(fu * Math.PI) * .7, lerp(-.5, -1.6, fu)); S.flick.rotation.set(t * 25, 0, t * 9);
  },
};

// ================================================================== BC — tellers scatter, dutch tilt, crane out to the convoy
const BC = {
  id: 'BC', set: 'bank', t0: 25.7, t1: 34.95,
  cam: camKeys([
    { t: 25.7, pos: [6.0, 2.9, 4.5], look: [12, 2.0, 6], fov: 46, ap: .2 },
    { t: 25.95, pos: [.6, 2.75, 5.6], look: [0, 1.65, -4.3], fov: 62, ap: .15, e: E.outExpo },
    { t: 29.5, pos: [.7, 2.75, 4.6], look: [0, 1.7, -4.3], fov: 58, ap: .2, e: E.inOut },
    { t: 29.85, pos: [1.6, 2.0, -.6], look: [.2, 1.8, -3.2], fov: 42, ap: .4, roll: 15, e: E.inOutS },
    { t: 30.9, pos: [1.4, 2.0, -.8], look: [.2, 1.8, -3.2], fov: 40, ap: .4, roll: 16, e: E.linear },
    // out through the front window and up over the lot
    { t: 31.6, pos: [2.9, 3.4, 4.6], look: [3, 2.6, 12], fov: 48, ap: .1, roll: 0, e: E.inOutS },
    { t: 33.2, pos: [3.4, 5.2, 8.2], look: [0, .8, 17], fov: 50, ap: .1, e: E.inOut },
    { t: 34.95, pos: [1.0, 2.0, 13.6], look: [.2, 1.0, 16.0], fov: 44, ap: .4, e: E.in },
  ]),
  blur: blur([[25.7, 25.95, .2, [-1, 0]], [29.5, 29.85, .1, [1, -.5]]]),
  grade: (t) => ({ exposure: 1.05 - pulse(t, 29.75, 30.75) * .25, bloom: .55, sat: 1.06 - pulse(t, 29.75, 30.8) * .2, contrast: 1.08 }),
  act(t, S) {
    const C = S.chars; show(C, ['hero', 'dana', 'raj', 'bev', 'b1', 'b2', 'b3', 'b4']); S.roll.visible = false; S.setCal(3); S.flip.visible = false; S.fall.visible = false; S.doors.forEach((d) => (d.rotation.y = 0));
    const fl = t > 29.75 && t < 30.8 ? (Math.sin(t * 47) > .2 ? .25 : 1) : 1; S.setFlicker(fl);
    S.setPane(1 - ramp(t, 31.3, 32.1)); S.setTruck(12); const walking = walkTo(C.hero, [1.2, FL, 3.2], [.3, FL, -2.85], 25.9, 27.6, t); S.truck.position.set(C.hero.root.position.x - .75, FL, C.hero.root.position.z - .15); S.truck.rotation.set(0, .2, walking ? .25 : 0);
    P(C.hero, walking ? { expr: 'smug', ...walkPose(t * 1.9, 60, 20), handL: [-250, 470], flip: -1 } : poseAt([{ t: 27.6, p: { expr: 'smug', handL: [-150, 620] } }, { t: 29.85, p: { expr: 'curious', look: [-.8, 0], tilt: 8 } }, { t: 30.4, p: { expr: 'curious', look: [.8, 0], tilt: -6 } }], t), t, 1);
    // scatter: Raj ducks 27.0, Bev CLOSED 27.6, Dana speed-walks 28.2
    C.raj.root.position.set(-2.6, FL - 1.25 * E.in(ramp(t, 27.0, 27.25)), -4.9); P(C.raj, { expr: t < 26.6 ? 'neutral' : 'shock', look: [.6, 0], sy: t > 26.6 && t < 27 ? 1.06 : 1 }, t, 3);
    C.bev.root.position.set(2.6, FL, -4.9); P(C.bev, poseAt([{ t: 25.7, p: { expr: 'curious', look: [-.6, 0] } }, { t: 26.6, p: { expr: 'shock' } }, { t: 27.6, p: { expr: 'worried', itemR: 'closed', handR: [40, 400], bendR: -1 }, d: .1 }], t), t, 4);
    const dw = walkTo(C.dana, [0, FL, -4.9], [-7.5, FL, -5.6], 28.2, 29.3, t, E.in);
    P(C.dana, dw ? { expr: 'worried', ...walkPose(t * 3, 90, 30), flip: -1, lean: -10, sweat: 1 } : t < 26.6 ? { expr: 'smile' } : { expr: 'shock', sy: 1.05 }, t, 2);
    C.dana.root.visible = t < 29.3;
    // convoy: pallets pushed toward the bank
    const buyers = [C.b1, C.b2, C.b3, C.b4]; S.convoy.forEach((p, i) => { p.visible = t > 30.6; const z = 26 - (t - 30.6) * 2.2 - i * 2.6, x = -5 + (i % 3) * 5 + (i > 2 ? 2.5 : 0); p.position.set(x, 0, Math.max(10.6, z)); p.rotation.y = 0; if (buyers[i]) { buyers[i].root.position.set(x, 0, Math.max(10.6, z) + 1.0); P(buyers[i], { expr: i % 2 ? 'deadpan' : 'smug', ...walkPose(t * 1.7 + i, 50, 15), handL: [-130, 470], handR: [130, 470] }, t, 20 + i); } });
  },
};

// ================================================================== BD — shrink-wrap macro → hallway → coin mountain → Pruitt
const BD = {
  id: 'BD', set: 'bank', t0: 34.55, t1: 45.45,
  cam: camKeys([
    { t: 34.55, pos: [.2, 1.72, -3.2], look: [0, 1.66, -3.75], fov: 30, ap: 1.0 },
    { t: 37.6, pos: [.35, 1.78, -2.95], look: [0, 1.7, -3.75], fov: 32, ap: .9, e: E.inOut },
    { t: 38.2, pos: [6.6, 2.0, -7.0], look: [16, 1.95, -7.0], fov: 44, ap: .3, e: E.inOutS },
    { t: 40.4, pos: [16.8, 2.0, -7.0], look: [22, 1.9, -8.5], fov: 46, ap: .25, e: E.inOut },
    { t: 41.0, pos: [18.9, 1.75, -3.2], look: [22.5, 2.1, -10], fov: 48, ap: .2, e: E.inOutS },
    { t: 43.3, pos: [19.3, 1.75, -3.6], look: [22.3, 2.0, -9.6], fov: 46, ap: .2, e: E.linear },
    { t: 43.7, pos: [20.95, 1.95, -4.25], look: [20.6, 1.9, -6.2], fov: 40, ap: .55, e: E.inOutS },
    { t: 45.15, pos: [21.0, 1.95, -4.4], look: [20.6, 1.9, -6.2], fov: 39, ap: .55, e: E.linear },
    { t: 45.45, pos: [21.0, 1.95, -4.4], look: [27, 1.9, -3], fov: 39, ap: .2, e: E.in },
  ]),
  blur: blur([[37.6, 38.25, .12, [1, 0]], [45.15, 45.45, .22, [1, 0]]]),
  grade: (t) => ({ exposure: 1.05, bloom: .65, sat: 1.06, contrast: 1.08, gain: t > 40 ? [1.03, 1.0, .95] : [1, 1, 1] }),
  act(t, S) {
    const C = S.chars; show(C, ['dana', 'pruitt']); S.setFlicker(1); S.convoy.forEach((p) => (p.visible = false)); S.setCal(3);
    S.setTruck(0); S.truck.position.set(-50, 0, 0);
    // macro roll lifted by Dana (she is behind, soft)
    S.roll.visible = t < 38.3; S.roll.position.y = 1.17 + .12 * E.back(ramp(t, 34.9, 35.6)); S.roll.rotation.z = Math.sin(t * 1.3) * .08; S.roll.rotation.y = .2 + Math.sin(t * .9) * .05;
    C.dana.root.position.set(0, FL, -4.6); P(C.dana, { expr: 'deadpan', handL: [-90, 440], handR: [90, 440], bendL: 1, bendR: -1 }, t, 2);
    // coins trickle off the mountain
    S.fall.visible = t > 40; S.setFall(t, { origin: [22.5, FL + 3.0, -10], spread: .9, rate: .6, h0: 1.2, g: 4 });
    const pk = [{ t: 38, p: { expr: 'unsure', look: [.5, -.4], handR: [60, 210], bendR: -1, turn: .5 } }, { t: 43.4, p: { expr: 'shock', turn: 0, look: [0, 0], handL: [-240, 380], handR: [240, 380], bendR: 1 }, d: .12 }, { t: 44.2, p: { expr: 'worried' } }];
    C.pruitt.root.position.set(20.6, FL, -6.2); P(C.pruitt, { ...poseAt(pk, t), talk: talk(t, 43.5, 44.8) }, t, 7);
  },
};

// ================================================================== HT — the kitchen-table explainer
const K = (x, y, z) => [40 + x, y, z];
const HT = {
  id: 'HT', set: 'home', t0: 45.2, t1: 59.9,
  cam: camKeys([
    { t: 45.2, pos: K(-.6, 1.3, 1.6), look: K(-3, 1.2, 1.0), fov: 42, ap: .2 },
    { t: 45.5, pos: K(.1, 1.28, 1.25), look: K(0, 1.25, -.7), fov: 40, ap: .45, e: E.outExpo },
    { t: 46.6, pos: K(.05, 1.25, 1.1), look: K(-.1, 1.2, -.7), fov: 38, ap: .45, e: E.inOut },
    { t: 47.4, pos: K(-.55, .98, .36), look: K(-.62, .87, -.15), fov: 40, ap: .7, e: E.inOutS },
    { t: 48.7, pos: K(-.56, .97, .32), look: K(-.62, .87, -.15), fov: 38, ap: .7, e: E.linear },
    { t: 49.2, pos: K(-.1, 1.02, .5), look: K(-.17, .82, -.05), fov: 42, ap: .6, e: E.inOutS },
    { t: 51.8, pos: K(.1, 1.04, .62), look: K(.05, .8, .05), fov: 44, ap: .5, e: E.inOut },
    { t: 52.3, pos: K(.5, 1.02, .7), look: K(.42, .88, -.02), fov: 40, ap: .65, e: E.inOutS },
    { t: 55.1, pos: K(.47, 1.0, .62), look: K(.42, .9, .05), fov: 38, ap: .65, e: E.linear },
    { t: 55.5, pos: K(.0, 1.3, 1.15), look: K(-.05, 1.25, -.7), fov: 40, ap: .45, e: E.inOutS },
    { t: 56.4, pos: K(.0, 1.28, 1.1), look: K(-.05, 1.25, -.7), fov: 39, ap: .45, e: E.linear },
    { t: 56.9, pos: K(-.55, 1.02, .9), look: K(-.62, .8, .38), fov: 40, ap: .7, e: E.inOutS },
    { t: 59.6, pos: K(-.58, 1.0, .85), look: K(-.62, .8, .38), fov: 38, ap: .7, e: E.linear },
    { t: 59.9, pos: K(-.58, 1.0, .85), look: K(-5, 1.0, .0), fov: 38, ap: .2, e: E.in },
  ]),
  blur: blur([[45.2, 45.5, .2, [1, 0]], [59.6, 59.9, .22, [-1, 0]]]),
  grade: () => ({ exposure: 1.08, bloom: .6, sat: 1.08, contrast: 1.06, gain: [1.03, 1, .96] }),
  act(t, S) {
    const C = S.chars; show(C, ['hero']); S.van.visible = false; S.spin.visible = false; S.flick.visible = false; S.noSign.visible = false; S.planes.forEach((p) => (p.visible = false));
    const T = S.TOP; C.hero.root.position.set(40, 0, -.95);
    // swipe 46.0 -> tokens into jar
    const nTok = Math.floor(clamp((t - 46.1) / 2.2) * 18); S.jar.userData.tokens.forEach((p, i) => (p.visible = i < nTok));
    S.tcard.position.set(-0.85, T + .04 + (t > 45.9 && t < 46.3 ? .02 : 0), .12 - .1 * pulse(t, 45.95, 46.25));
    // bill in / coin out at the mini Mint 49.2 and 50.3
    const bu = (a) => ramp(t, a, a + .3), cu = (a) => ramp(t, a + .3, a + .65);
    const cyc = t < 50.3 ? 49.2 : 50.3; S.tbill.visible = bu(cyc) < 1 && t < 51; S.tbill.scale.setScalar(1.8); S.tbill.position.set(-0.18, T + .006, lerp(.16, -.1, E.in(bu(cyc)))); S.tcoin.scale.setScalar(2.4);
    S.tcoin.visible = t > 49.45 && t < 52.6; const ca = cu(cyc); S.tcoin.position.set(lerp(-0.18, -0.1 + (cyc > 50 ? .06 : 0), ca), T + .02 + Math.sin(ca * Math.PI) * .08, lerp(-.06, .05, ca)); S.tcoin.rotation.x = Math.PI / 2 * (1 - ca);
    // coin into the bank 52.3
    if (t > 52.0) { const u = ramp(t, 52.0, 52.5); S.tcoin.position.set(lerp(-0.04, 0.42, u), T + .02 + Math.sin(u * Math.PI) * .1, lerp(.05, -.1, u)); }
    // free truck crosses 51.0-51.8
    S.truckM.position.set(lerp(-0.45, 0.2, E.inOut(ramp(t, 50.9, 51.85))), T, .2);
    // PAID slip from bank to the scale's left pan 53.4, scale levels at 54.4
    const pu = E.inOut(ramp(t, 53.2, 53.7)); S.paidSlip.visible = t > 53.1; S.paidSlip.position.set(lerp(0.42, 0.25, pu), T + .005 + Math.sin(pu * Math.PI) * .06 + (pu >= 1 ? .19 : 0) * 0, lerp(-.05, .22, pu));
    const sc = S.scale.userData; const ang = t < 53.7 ? .22 : .22 * Math.exp(-(t - 53.7) * 3) * Math.cos((t - 53.7) * 9) * (t < 54.6 ? 1 : 0); sc.beam.rotation.z = ang; sc.pans.forEach((p) => (p.rotation.z = -ang));
    sc.dial.material.emissiveIntensity = t > 54.4 ? .9 : .15;
    // punch card stamps 57.0 & 58.6 ; coin returns 56.7-57.3
    const st = (a) => pulse(t, a - .15, a + .2); S.stamp.position.y = T + .25 - .22 * Math.max(st(57.0), st(58.6)); S.pcard.userData.set(t < 57.0 ? 4 : t < 58.6 ? 5 : 6);
    // hero acting
    const hk = [{ t: 45.2, p: { expr: 'smug', itemR: 'card', handR: [200, 500], handL: [-140, 600] } }, { t: 45.9, p: { handR: [60, 560] }, d: .12 }, { t: 46.4, p: { expr: 'proud', handR: [200, 500] } },
      { t: 48.8, p: { itemR: null, expr: 'smug', handR: [160, 600] } }, { t: 55.3, p: { itemR: 'mugC', handR: [120, 330], bendR: -1, expr: 'bliss' }, d: .25 }, { t: 56.4, p: { itemR: 'mugC', handR: [180, 520], expr: 'smug' } }];
    P(C.hero, poseAt(hk, t), t, 1);
  },
};

// ================================================================== BE — Pruitt buried in coins
const BE = {
  id: 'BE', set: 'bank', t0: 59.6, t1: 61.6,
  cam: camKeys([{ t: 59.6, pos: [21.0, 2.4, -4.2], look: [14, 1.8, -6], fov: 40, ap: .2 }, { t: 59.9, pos: [21.4, 1.95, -4.4], look: [21.3, 1.7, -7.5], fov: 44, ap: .45, e: E.outExpo }, { t: 61.3, pos: [21.4, 1.95, -4.7], look: [21.3, 1.7, -7.5], fov: 42, ap: .45, e: E.linear }, { t: 61.6, pos: [21.25, 2.15, -4.9], look: [28, 1.5, -6], fov: 38, ap: .2, e: E.in }]),
  blur: blur([[59.6, 59.9, .22, [-1, 0]], [61.3, 61.6, .22, [1, 0]]]),
  grade: () => ({ exposure: 1.05, bloom: .7, gain: [1.03, 1, .95] }),
  act(t, S) {
    const C = S.chars; show(C, ['pruitt']); S.roll.visible = false; S.setTruck(0);
    C.pruitt.root.position.set(21.3, FL - .55, -7.5); P(C.pruitt, { expr: 'worried', handL: [-220, 300], handR: [220, 300], sweat: 1, tilt: Math.sin(t * 9) * 3 }, t, 7);
    S.fall.visible = true; S.setFall(t, { origin: [21.3, FL + .5, -7.7], spread: 1.4, rate: .8, h0: 2.8 });
  },
};

// ================================================================== HU — Card Co buried in planes, NO CREDIT CARDS
const HU = {
  id: 'HU', set: 'home', t0: 61.3, t1: 66.9,
  cam: camKeys([
    { t: 61.3, pos: K(.9, 1.05, .55), look: K(-4, 1, 0), fov: 40, ap: .2 },
    { t: 61.6, pos: K(1.12, 1.12, .78), look: K(.86, .96, -.16), fov: 42, ap: .5, e: E.outExpo },
    { t: 62.9, pos: K(1.08, 1.1, .72), look: K(.86, .95, -.16), fov: 40, ap: .5, e: E.linear },
    { t: 63.6, pos: K(-.15, 1.02, .62), look: K(-.18, .92, -.18), fov: 40, ap: .6, e: E.inOutS },
    { t: 66.9, pos: K(-.17, 1.0, .5), look: K(-.18, .9, -.18), fov: 36, ap: .65, e: E.inOut },
  ]),
  blur: blur([[61.3, 61.6, .22, [1, 0]]]),
  grade: () => ({ exposure: 1.08, bloom: .6, sat: 1.08, gain: [1.03, 1, .96] }),
  act(t, S) {
    const C = S.chars; show(C, []); const T = S.TOP; S.noSign.visible = t > 63.2;
    S.jar.userData.tokens.forEach((p) => (p.visible = true)); S.pcard.userData.set(6); S.paidSlip.visible = false; S.tbill.visible = false; S.tcoin.visible = false; S.truckM.position.set(0.2, T, .2);
    // planes rain onto Card Co 61.6-62.8
    S.planes.forEach((p, i) => { const a = 61.55 + (i / 70) * 1.2; const u = ramp(t, a, a + .45); p.visible = t > a; const ang = i * 2.399, rr = .05 + (i % 7) * .018; const gx = 0.88 + Math.cos(ang) * rr, gz = -.18 + Math.sin(ang) * rr; p.position.set(gx + (1 - u) * .2, T + .03 + (i % 10) * .012 + (1 - E.in(u)) * .6, gz); p.rotation.set(.3 * (1 - u) + (i % 3) * .3, ang, (i % 5) * .3); });
    // sign slams at 64.8, card bounces off 65.2-65.8
    const su = ramp(t, 64.55, 64.8); S.noSign.position.y = T + .75 - .47 * E.in(su) + (t > 64.8 ? .015 * Math.exp(-(t - 64.8) * 10) * Math.sin((t - 64.8) * 60) : 0);
    const cu = ramp(t, 65.1, 65.5), bu = ramp(t, 65.5, 66.0); S.tcard.position.set(lerp(-0.4, -0.26, cu) - bu * .2, T + .005 + Math.sin(bu * Math.PI) * .06, lerp(.25, .05, cu) + bu * .15); S.tcard.rotation.y = bu * 1.5;
  },
};

// ================================================================== BF — Dana drags boxes into the vault
const BF = {
  id: 'BF', set: 'bank', t0: 66.5, t1: 69.75,
  cam: camKeys([
    { t: 66.5, pos: [-.3, 1.25, -6.3], look: [-2.9, 1.45, -9.1], fov: 48, ap: .3 },
    { t: 68.7, pos: [-2.6, 1.45, -6.6], look: [-4.6, 1.75, -9.5], fov: 46, ap: .3, e: E.inOut },
    { t: 69.75, pos: [-5.6, 2.2, -6.95], look: [-5.6, 2.2, -9.84], fov: 52, ap: .2, e: E.inOutS },
  ]),
  grade: () => ({ exposure: 1.02, bloom: .55, sat: 1.0, gain: [.98, 1, 1.03] }),
  act(t, S) {
    const C = S.chars; show(C, ['dana']); S.roll.visible = false; S.fall.visible = false; S.setFlicker(.85);
    S.vDoor.rotation.y = -1.75; S.setTruck(5);
    const dw = walkTo(C.dana, [-1.6, FL, -8.6], [-4.0, FL, -9.1], 66.6, 69.2, t, E.linear);
    S.truck.position.set(C.dana.root.position.x - .7, FL, C.dana.root.position.z - .1); S.truck.rotation.set(0, Math.PI / 2, .45);
    P(C.dana, { expr: 'wince', sweat: 1, ...walkPose(t * 1.2, 30, 8), handL: [-260, 520], handR: [-230, 540], lean: 14, flip: 1 }, t, 2);
  },
};

// ================================================================== SK — cabin window → exterior over the Aegean
const SKI = {
  id: 'SKI', set: 'sky', t0: 69.4, t1: 73.05,
  cam: camKeys([
    { t: 69.4, pos: [60, 132.15, 40.55], look: [60, 132.15, 39], fov: 46, ap: .2 },
    { t: 70.0, pos: [60.05, 132.1, 40.75], look: [60, 132.1, 39], fov: 46, ap: .2, e: E.inOut },
    { t: 71.3, pos: [59.45, 131.75, 42.6], look: [60.35, 131.2, 40.7], fov: 46, ap: .45, e: E.inOutS },
    { t: 73.05, pos: [59.5, 131.72, 42.35], look: [60.35, 131.2, 40.7], fov: 42, ap: .5, e: E.linear },
  ]),
  grade: () => ({ exposure: 1.1, bloom: .8, sat: 1.1, gain: [1.05, .99, .93] }),
  act(t, S) {
    const C = S.chars; C.hero.root.visible = true; C.hero.root.position.x = .5; S.plane.visible = false;
    const k = [{ t: 69.4, p: { expr: 'smug', hat: 'shadesUp', itemR: 'drink', handR: [190, 460] } }, { t: 70.2, p: { hat: 'shadesDown', expr: 'proud' }, d: .1 }, { t: 72.4, p: { handR: [230, 300], bendR: 1, tilt: -5 }, d: .2 }];
    P(C.hero, poseAt(k, t), t, 1);
  },
};
const SKO = {
  id: 'SKO', set: 'sky', t0: 72.7, t1: 74.8,
  cam: camKeys([{ t: 72.7, pos: [-8, 131.2, 6], look: [0, 130, -8], fov: 44, ap: .0 }, { t: 74.8, pos: [-6.5, 133.5, 12], look: [2, 122, -120], fov: 46, ap: 0, e: E.inOut }], { drift: .05 }),
  fade: (t) => E.in(ramp(t, 74.5, 74.8)),
  grade: () => ({ exposure: 1.0, bloom: .5, sat: 1.15, contrast: 1.12, gain: [1.04, .99, .93] }),
  act(t, S) { S.chars.hero.root.visible = false; S.plane.visible = true; S.plane.position.set(0, 130 + Math.sin(t) * .3, -(t - 72.7) * 8); S.plane.rotation.z = Math.sin(t * .7) * .03; },
};

export const SHOTS = [H1, BA, BB1, BB2, HB, BC, BD, HT, BE, HU, BF, SKI, SKO];
export const TRANS = [
  { a: 'H1', b: 'BA', t0: 3.7, t1: 3.85, kind: 'whip', dir: [1, 0], amt: .2 },
  { a: 'BA', b: 'BB1', t0: 14.4, t1: 14.65, kind: 'dissolve' },
  { a: 'BB1', b: 'BB2', t0: 15.8, t1: 16.15, kind: 'dissolve' },
  { a: 'BB2', b: 'HB', t0: 17.2, t1: 17.6, kind: 'page' },
  { a: 'HB', b: 'BC', t0: 25.7, t1: 25.95, kind: 'whip', dir: [-1, 0], amt: .2 },
  { a: 'BC', b: 'BD', t0: 34.55, t1: 34.95, kind: 'ice', seed: 4 },
  { a: 'BD', b: 'HT', t0: 45.2, t1: 45.45, kind: 'whip', dir: [1, 0], amt: .2 },
  { a: 'HT', b: 'BE', t0: 59.6, t1: 59.9, kind: 'whip', dir: [-1, 0], amt: .2 },
  { a: 'BE', b: 'HU', t0: 61.3, t1: 61.6, kind: 'whip', dir: [1, 0], amt: .2 },
  { a: 'HU', b: 'BF', t0: 66.5, t1: 66.9, kind: 'dissolve' },
  { a: 'BF', b: 'SKI', t0: 69.4, t1: 69.75, kind: 'dissolve' },
  { a: 'SKI', b: 'SKO', t0: 72.7, t1: 73.05, kind: 'wipe', seed: 6 },
];
