// cast.js — flat 2D cutout characters (ink outline, stick limbs) living as lit cards in the 3D world.
// Construction rules from style-bible A1: big off-white round head (~35% height), bean torso, stick limbs, dot eyes, heavy brows.
import * as THREE from 'three';
import { clamp, lerp, shadeHex, mixHex, rng } from './kit.js';

export const INK = '#22130c';
const SKIN = '#fbf5ea';
const TAU = Math.PI * 2;
const D = Math.PI / 180;

// design space: x in [-450,450], y in [-160,1000]; feet at y=1000, head top ~ y=20
const DW = 900, DY0 = -160, DH = 1160;

// ---------------- drawing helpers ----------------
function P(g) {
  return {
    path(pts, close = true) { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); if (close) p.closePath(); return p; },
    stroke(path, w, c = INK) { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(path); },
    fill(path, c) { g.fillStyle = c; g.fill(path); },
    line(pts, w, c = INK) { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); this.stroke(p, w, c); },
    curve(a, c, b, w, col = INK) { const p = new Path2D(); p.moveTo(a[0], a[1]); p.quadraticCurveTo(c[0], c[1], b[0], b[1]); this.stroke(p, w, col); },
    dot(x, y, r, c = INK) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); },
    ell(x, y, rx, ry, rot = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); return p; },
  };
}
// superellipse blob (bean): wider at bottom with `egg`
function bean(cx, cy, rx, ry, n = 2.4, egg = .1) {
  const p = new Path2D();
  for (let i = 0; i <= 64; i++) {
    const t = i / 64 * TAU, c = Math.cos(t), s = Math.sin(t);
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    x *= 1 + egg * y;
    i ? p.lineTo(cx + x * rx, cy + y * ry) : p.moveTo(cx + x * rx, cy + y * ry);
  }
  p.closePath(); return p;
}
// 2-bone IK in 2D: returns elbow point. bend = +1/-1 picks side
function ik(a, b, l1, l2, bend) {
  const dx = b[0] - a[0], dy = b[1] - a[1]; let d = Math.hypot(dx, dy); const dd = clamp(d, 1, l1 + l2 - .01);
  const ang = Math.atan2(dy, dx), cosA = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1), A = Math.acos(cosA) * bend;
  return [a[0] + Math.cos(ang - A) * l1, a[1] + Math.sin(ang - A) * l1];
}

// ---------------- expressions ----------------
// eyes: dot|lid|happy|shock|star|closed|squint|wince ; mouth: dash|smirk|smile|grin|laugh|O|frown|teeth|wavy|tongue|open ; brow: [innerY, outerY] offsets (+ = down)
export const EXPR = {
  neutral: { eyes: 'dot', mouth: 'dash', brow: [0, 0] },
  deadpan: { eyes: 'lid', mouth: 'dash', brow: [4, 4], lid: .45 },
  smug: { eyes: 'lid', mouth: 'smirk', brow: [6, -6], lid: .5 },
  proud: { eyes: 'lid', mouth: 'smile', brow: [-4, -10], lid: .35 },
  smile: { eyes: 'dot', mouth: 'smile', brow: [-4, -4] },
  grin: { eyes: 'dot', mouth: 'grin', brow: [-8, -6] },
  laugh: { eyes: 'happy', mouth: 'laugh', brow: [-12, -6] },
  shock: { eyes: 'shock', mouth: 'O', brow: [-26, -22] },
  sad: { eyes: 'dot', mouth: 'frown', brow: [-18, 10], look: [0, .5] },
  worried: { eyes: 'dot', mouth: 'wavy', brow: [-20, 8], sweat: 1 },
  angry: { eyes: 'dot', mouth: 'teeth', brow: [18, -8] },
  refuse: { eyes: 'lid', mouth: 'frown', brow: [14, -4], lid: .4 },
  bliss: { eyes: 'closed', mouth: 'smile', brow: [-10, -4], blush: 1 },
  disgust: { eyes: 'squint', mouth: 'tongue', brow: [16, -2] },
  sparkle: { eyes: 'star', mouth: 'grin', brow: [-16, -10] },
  wince: { eyes: 'wince', mouth: 'teeth', brow: [14, 4] },
  curious: { eyes: 'dot', mouth: 'dash', brow: [-14, 0], look: [.3, 0] },
  unsure: { eyes: 'dot', mouth: 'wavy', brow: [-10, 6] },
  cheer: { eyes: 'happy', mouth: 'open', brow: [-14, -8] },
};

// ---------------- the character ----------------
export class Character {
  constructor(spec, { res = 1, height = 1.7 } = {}) {
    this.s = { headR: 175, torsoW: 140, torsoH: 150, torsoY: 495, legLen: 380, armL1: 135, armL2: 125, limbW: 15, hipW: 52, ...spec };
    this.res = res; this.height = height;
    this.cv = document.createElement('canvas'); this.cv.width = Math.round(DW * res); this.cv.height = Math.round(DH * res);
    this.g = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    const w = DW / 1000 * height, h = DH / 1000 * height;
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2 - .012 * height, 0); // plane bottom = design y 1000 (feet) -> world 0 (feet sink 1% for contact)
    this.mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(.42, .42, .42), map: this.tex, alphaTest: .5, roughness: .9, metalness: 0, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: this.tex, emissiveIntensity: spec.glow ?? .1 });
    // bend normals toward camera+up so key light wraps the card like the reference (cards never go black)
    this.mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(0.0, 0.35, 1.0));'); };
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: .5, side: THREE.DoubleSide });
    this.root = new THREE.Group(); this.root.add(this.mesh);
    this.pose = {}; this.flip = 1;
  }
  gain(k, e = .1) { this.mat.color.setScalar(k); this.mat.emissiveIntensity = e; return this; }
  place(parent, pos, scale = 1) { parent.add(this.root); this.root.position.set(...pos); this.root.scale.setScalar(scale); return this; }
  // yaw-billboard toward camera; keep upright. lean = degrees screen roll around feet
  face(camera, extraYaw = 0) {
    const p = this.root.getWorldPosition(new THREE.Vector3()); const c = camera.position;
    this.root.rotation.set(0, Math.atan2(c.x - p.x, c.z - p.z) + extraYaw, 0);
  }
  draw(pose) {
    const g = this.g, s = this.s, r = this.res; pose = { ...DEFAULT_POSE, ...pose };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(r * (pose.flip ?? 1), 0, 0, r, DW / 2 * r, -DY0 * r);
    const pen = P(g);
    // global body transform: squash/stretch around feet, lean around hips, bob
    const sx = pose.sx * (1 / Math.sqrt(pose.sy)), sy = pose.sy;
    g.translate(pose.x, 1000); g.scale(sx, sy); g.translate(0, -1000);
    const hipY = 1000 - s.legLen + pose.bob;
    // legs (drawn first, ink sticks)
    const lw = s.limbW * (s.limbScale || 1);
    const hipL = [-s.hipW, hipY - 10], hipR = [s.hipW, hipY - 10];
    const fL = [pose.footL[0] - s.hipW - 6, 1000 + pose.footL[1]], fR = [pose.footR[0] + s.hipW + 6, 1000 + pose.footR[1]];
    for (const [hp, ft, kb] of [[hipL, fL, pose.kneeL], [hipR, fR, pose.kneeR]]) {
      const len = s.legLen * .52; const kn = ik(hp, ft, len, len, 1);
      const kx = lerp((hp[0] + ft[0]) / 2, kn[0], clamp(Math.abs(kb) + .15)) + kb * 40, ky = lerp((hp[1] + ft[1]) / 2, kn[1], .5);
      pen.curve(hp, [kx, ky], ft, lw, s.limbColor || INK);
      const toe = ft[0] < 0 || pose.flipFeet ? -1 : 1;
      pen.line([[ft[0] - toe * 4, ft[1] - 2], [ft[0] + toe * 30, ft[1] + 1]], lw * 1.25, s.limbColor || INK);
    }
    // lean around hips
    g.translate(0, hipY); g.rotate(pose.lean * D); g.translate(0, -hipY);
    const tY = hipY - s.torsoH * .78 + (pose.breath || 0);
    // back props (e.g. capes) skipped
    // ---- torso
    const torso = bean(0, tY, s.torsoW, s.torsoH, s.torsoN || 2.5, s.egg ?? .12);
    pen.stroke(torso, 22, INK);
    g.save(); g.clip(torso);
    const col = s.body;
    const gr = g.createLinearGradient(-s.torsoW, tY - s.torsoH, s.torsoW, tY + s.torsoH);
    gr.addColorStop(0, shadeHex(col, 1.1)); gr.addColorStop(.55, col); gr.addColorStop(1, shadeHex(col, .78));
    g.fillStyle = gr; g.fillRect(-400, tY - 400, 800, 800);
    (COSTUME[s.costume] || COSTUME.plain)(g, pen, s, tY, pose);
    // hem shade + side core shadow
    g.fillStyle = 'rgba(30,10,0,.16)'; g.fillRect(-400, tY + s.torsoH * .72, 800, 200);
    const cs = g.createLinearGradient(s.torsoW * .35, 0, s.torsoW, 0); cs.addColorStop(0, 'rgba(20,10,30,0)'); cs.addColorStop(1, 'rgba(20,10,30,.22)'); g.fillStyle = cs; g.fillRect(-400, tY - 400, 800, 800);
    g.restore();
    pen.stroke(torso, 9, INK);
    // ---- head
    const hx = pose.headX || 0, hy = tY - s.torsoH - s.headR * .72 + (pose.headY || 0);
    g.save(); g.translate(hx, hy + s.headR); g.rotate(pose.tilt * D); g.translate(-hx, -(hy + s.headR));
    this.drawHead(g, pen, hx, hy, pose);
    g.restore();
    // ---- arms (over torso)
    const shY = tY - s.torsoH * .55;
    const shL = [-s.torsoW * .72, shY], shR = [s.torsoW * .72, shY];
    const handL = [pose.handL[0], pose.handL[1] + pose.bob], handR = [pose.handR[0], pose.handR[1] + pose.bob];
    for (const [sh, hd, bend, item, side] of [[shL, handL, pose.bendL, pose.itemL, -1], [shR, handR, pose.bendR, pose.itemR, 1]]) {
      const el = ik(sh, hd, s.armL1, s.armL2, bend);
      if (item && ITEM[item]?.behind) ITEM[item](g, pen, hd, side, pose, s);
      const p = new Path2D(); p.moveTo(sh[0], sh[1]); p.quadraticCurveTo(el[0] * 1.02, el[1], hd[0], hd[1]);
      pen.stroke(p, lw, s.limbColor || INK);
      pen.dot(hd[0], hd[1], lw * 1.55, s.limbColor || INK);
      if (item && !ITEM[item]?.behind) ITEM[item](g, pen, hd, side, pose, s);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.tex.needsUpdate = true;
  }
  drawHead(g, pen, hx, hy, pose) {
    const s = this.s, R = s.headR, cy = hy, turn = pose.turn || 0;
    const head = pen.ell(hx, cy, R * (s.headW || 1.0), R * (s.headH || .97));
    // back hair (behind head)
    (HAIR_BACK[s.hair] || (() => {}))(g, pen, hx, cy, R, turn, s);
    pen.stroke(head, 24, INK);
    g.save(); g.clip(head);
    const gr = g.createRadialGradient(hx - R * .35, cy - R * .4, R * .1, hx, cy, R * 1.15);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(.6, s.skin || SKIN); gr.addColorStop(1, shadeHex(s.skin || SKIN, .86));
    g.fillStyle = gr; g.fillRect(hx - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4);
    if (pose.blush || EXPR[pose.expr]?.blush) { for (const sx of [-1, 1]) { const bx = hx + sx * R * .55 + turn * R * .3, by = cy + R * .32; const bg = g.createRadialGradient(bx, by, 0, bx, by, R * .22); bg.addColorStop(0, 'rgba(255,120,110,.45)'); bg.addColorStop(1, 'rgba(255,120,110,0)'); g.fillStyle = bg; g.fillRect(bx - R * .3, by - R * .3, R * .6, R * .6); } }
    if (pose.flush) { g.fillStyle = `rgba(255,80,60,${pose.flush * .25})`; g.fillRect(hx - R, cy - R, R * 2, R * 2); }
    if (pose.frost) { g.fillStyle = `rgba(160,210,255,${pose.frost * .35})`; g.fillRect(hx - R, cy - R, R * 2, R * 2); }
    g.restore();
    (HAIR_FRONT[s.hair] || (() => {}))(g, pen, hx, cy, R, turn, s, pose);
    this.drawFace(g, pen, hx + turn * R * .32, cy, R, pose);
    pen.stroke(head, 10, INK);
    (FACIAL[s.facial] || (() => {}))(g, pen, hx + turn * R * .32, cy, R, pose, s);
    if (s.specs) SPECS_DRAW(g, pen, hx + turn * R * .32, cy, R);
    (HATS[pose.hat ?? s.hat] || (() => {}))(g, pen, hx, cy, R, turn, s, pose);
    if (pose.sweat || EXPR[pose.expr]?.sweat) { const sx = hx + R * .78, sy = cy - R * .35 + ((pose.t || 0) * 120 % 40); const p = new Path2D(); p.moveTo(sx, sy - 34); p.quadraticCurveTo(sx + 22, sy + 4, sx, sy + 12); p.quadraticCurveTo(sx - 22, sy + 4, sx, sy - 34); pen.fill(p, '#bfe6ff'); pen.stroke(p, 6, INK); pen.dot(sx - 5, sy, 4, '#ffffff'); }
  }
  drawFace(g, pen, fx, cy, R, pose) {
    const ex = EXPR[pose.expr] || EXPR.neutral; const look = pose.look || ex.look || [0, 0];
    const eyeY = cy - R * .02, eyeDX = R * .33, br = ex.brow;
    const blink = pose.blink || 0;
    // brows
    for (const sd of [-1, 1]) {
      const bx = fx + sd * eyeDX, by = eyeY - R * .38;
      const inner = [bx - sd * R * .17, by + br[0] * (sd === 1 && pose.browAsym ? .2 : 1)], outer = [bx + sd * R * .19, by + br[1]];
      const p = new Path2D(); p.moveTo(inner[0], inner[1] + 6); p.quadraticCurveTo(bx, Math.min(inner[1], outer[1]) - 10, outer[0], outer[1] + 4); p.quadraticCurveTo(bx, Math.min(inner[1], outer[1]) - 2, inner[0], inner[1] + 10);
      pen.stroke(p, 15, INK); pen.fill(p, INK);
    }
    // eyes
    const lx = look[0] * R * .1, ly = look[1] * R * .08;
    for (const sd of [-1, 1]) {
      const x = fx + sd * eyeDX + lx, y = eyeY + ly, kind = blink > .5 ? 'closed' : ex.eyes;
      if (kind === 'dot' || kind === 'lid') {
        const ry = R * .105 * (1 - blink), rx = R * .078;
        pen.fill(pen.ell(x, y, rx, ry), INK); pen.dot(x - rx * .3, y - ry * .45, R * .025, '#ffffff');
        if (kind === 'lid') { const lid = ex.lid ?? .45; g.save(); g.fillStyle = INK; g.fillRect(x - rx * 1.6, y - ry * 1.3, rx * 3.2, ry * 2.6 * lid * .9); g.restore(); pen.line([[x - rx * 1.5, y - ry + ry * 2 * lid], [x + rx * 1.5, y - ry + ry * 2 * lid + sd * 2]], 10);
          // clear above the lid line to skin
          g.save(); g.beginPath(); g.rect(x - rx * 1.7, y - ry * 1.6, rx * 3.4, ry * 2 * lid + ry * .6 - 5); g.clip(); g.fillStyle = this.s.skin || SKIN; g.fillRect(x - rx * 2, y - ry * 2, rx * 4, ry * 4); g.restore();
          pen.line([[x - rx * 1.6, y - ry + ry * 2 * lid], [x + rx * 1.6, y - ry + ry * 2 * lid]], 11); }
      } else if (kind === 'shock') {
        pen.fill(pen.ell(x, y, R * .14, R * .17), '#ffffff'); pen.stroke(pen.ell(x, y, R * .14, R * .17), 9); pen.dot(x + lx * .5, y + ly * .5, R * .045);
      } else if (kind === 'happy' || kind === 'closed') {
        const up = kind === 'happy' ? -1 : 1; pen.curve([x - R * .1, y + up * -R * .02], [x, y + up * R * .09], [x + R * .1, y + up * -R * .02], 12);
      } else if (kind === 'star') {
        const p = new Path2D(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, rr = i % 2 ? R * .045 : R * .14; i ? p.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : p.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } p.closePath();
        pen.fill(pen.ell(x, y, R * .1, R * .12), INK); pen.fill(p, '#ffe27a'); pen.stroke(p, 3, '#fff8d0');
      } else if (kind === 'squint') { pen.line([[x - R * .1, y - sd * 0], [x + R * .1, y + 4]], 12); }
      else if (kind === 'wince') { pen.line([[x - sd * R * .1, y - R * .06], [x + sd * R * .06, y], [x - sd * R * .1, y + R * .06]], 11); }
    }
    // mouth
    const mx = fx + (pose.mouthX || 0) * R, my = cy + R * .42, w = R * .26;
    let m = pose.mouth || ex.mouth; if (pose.talk > .08) { m = 'open'; pose = { ...pose, mouthOpen: .25 + pose.talk * .75 }; }
    if (m === 'dash') pen.line([[mx - w * .55, my], [mx + w * .55, my + 2]], 11);
    else if (m === 'smirk') pen.curve([mx - w * .6, my + 4], [mx + w * .1, my + 8], [mx + w * .7, my - 14], 11);
    else if (m === 'smile') pen.curve([mx - w * .7, my - 6], [mx, my + 26], [mx + w * .7, my - 6], 11);
    else if (m === 'frown') pen.curve([mx - w * .6, my + 12], [mx, my - 14], [mx + w * .6, my + 12], 11);
    else if (m === 'wavy') pen.line([[mx - w * .7, my + 4], [mx - w * .35, my - 6], [mx, my + 4], [mx + w * .35, my - 6], [mx + w * .7, my + 4]], 9);
    else if (m === 'O') { pen.fill(pen.ell(mx, my + 6, w * .32, w * .42), '#3a0f0a'); pen.stroke(pen.ell(mx, my + 6, w * .32, w * .42), 9); }
    else if (m === 'grin' || m === 'laugh' || m === 'open' || m === 'teeth' || m === 'tongue') {
      const open = m === 'laugh' ? 1.25 : m === 'open' ? (pose.mouthOpen ?? 1) : m === 'teeth' ? .55 : m === 'tongue' ? .7 : .8, ww = w * (m === 'laugh' ? 1.05 : .95);
      const p = new Path2D();
      if (m === 'teeth') { p.roundRect(mx - ww, my - 16, ww * 2, 40, 12); }
      else { p.moveTo(mx - ww, my - 10); p.quadraticCurveTo(mx, my - 18, mx + ww, my - 10); p.quadraticCurveTo(mx + ww * .9, my + 60 * open, mx, my + 64 * open); p.quadraticCurveTo(mx - ww * .9, my + 60 * open, mx - ww, my - 10); }
      pen.fill(p, '#5a1810');
      g.save(); g.clip(p);
      g.fillStyle = '#ffffff';
      if (m === 'teeth') { g.fillRect(mx - ww, my - 20, ww * 2, 60); g.strokeStyle = INK; g.lineWidth = 5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(mx + i * ww * .36, my - 20); g.lineTo(mx + i * ww * .36, my + 30); g.stroke(); } g.beginPath(); g.moveTo(mx - ww, my + 4); g.lineTo(mx + ww, my + 4); g.stroke(); }
      else { g.fillRect(mx - ww, my - 22, ww * 2, 26); g.strokeStyle = 'rgba(90,40,30,.5)'; g.lineWidth = 3; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(mx + i * ww * .26, my - 22); g.lineTo(mx + i * ww * .26, my + 4); g.stroke(); }
        if (m !== 'grin') { pen.fill(pen.ell(mx, my + 62 * open, ww * .55, 26 * open), '#e2655a'); }
        if (m === 'tongue') { pen.fill(pen.ell(mx + ww * .2, my + 52, ww * .45, 32), '#e2655a'); } }
      g.restore(); pen.stroke(p, 10);
    }
  }
}

const DEFAULT_POSE = { x: 0, bob: 0, sx: 1, sy: 1, lean: 0, tilt: 0, turn: 0, expr: 'neutral', blink: 0, handL: [-150, 640], handR: [150, 640], bendL: -1, bendR: 1, footL: [0, 0], footR: [0, 0], kneeL: 0, kneeR: 0 };

// ---------------- hair ----------------
const HAIR_BACK = {
  wig: (g, pen, x, y, R) => { for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) { const e = pen.ell(x + sd * R * .98, y + R * (.05 + k * .28), R * .2, R * .15); pen.stroke(e, 18); pen.fill(e, '#ecebe6'); } const q = pen.ell(x, y + R * .9, R * .18, R * .22); },
  bun: (g, pen, x, y, R) => { const e = pen.ell(x, y - R * .95, R * .32, R * .26); pen.stroke(e, 18); pen.fill(e, '#2a1a12'); },
  long: (g, pen, x, y, R, t, s) => { const p = new Path2D(); p.moveTo(x - R * 1.02, y - R * .2); p.quadraticCurveTo(x - R * 1.25, y + R * 1.1, x - R * .6, y + R * 1.25); p.lineTo(x + R * .6, y + R * 1.25); p.quadraticCurveTo(x + R * 1.25, y + R * 1.1, x + R * 1.02, y - R * .2); p.closePath(); pen.stroke(p, 18); pen.fill(p, s.hairColor || '#2a1a12'); },
};
function hairCap(g, pen, x, y, R, turn, col, { front = .05, part = .2, sideburn = 0, fringe = 0, gloss = true } = {}) {
  const p = new Path2D(); const hx = x + turn * R * .15;
  p.moveTo(x - R * 1.0, y + R * .05);
  p.bezierCurveTo(x - R * 1.15, y - R * 1.15, x + R * 1.15, y - R * 1.15, x + R * 1.0, y + R * .05);
  // front hairline with part
  p.lineTo(x + R * .96, y - R * .05);
  p.quadraticCurveTo(x + R * .7, y - R * (.62 - front), hx + R * part, y - R * (.7 - front));
  p.quadraticCurveTo(hx - R * .2, y - R * (.45 - front - fringe), x - R * .7, y - R * (.55 - front - fringe));
  p.quadraticCurveTo(x - R * .9, y - R * .4, x - R * .96, y - R * .05);
  p.closePath();
  g.save(); g.clip(pen.ell(x, y, R * 1.06, R * 1.03)); pen.fill(p, col);
  if (sideburn) for (const sd of [-1, 1]) { const sb = new Path2D(); sb.moveTo(x + sd * R * .98, y - R * .1); sb.lineTo(x + sd * R * .76, y - R * .12); sb.quadraticCurveTo(x + sd * R * .72, y + R * .3 * sideburn, x + sd * R * .8, y + R * .48 * sideburn); sb.lineTo(x + sd * R * 1.0, y + R * .38 * sideburn); sb.closePath(); pen.fill(sb, col); }
  if (gloss) { const gp = new Path2D(); gp.moveTo(x - R * .45, y - R * .82); gp.quadraticCurveTo(x - R * .05, y - R * 1.0, x + R * .38, y - R * .86); pen.stroke(gp, 14, 'rgba(255,255,255,.75)'); }
  g.restore();
  pen.stroke(p, 6, INK);
}
const HAIR_FRONT = {
  tudor: (g, pen, x, y, R, turn, s) => hairCap(g, pen, x, y, R, turn, s.hairColor || '#3b2416', { front: .08, part: .25, sideburn: 1, fringe: .05 }),
  short: (g, pen, x, y, R, turn, s) => hairCap(g, pen, x, y, R, turn, s.hairColor || '#2a1a12', { front: -.02, part: -.1 }),
  curly: (g, pen, x, y, R, turn, s) => { const col = s.hairColor || '#1d120c'; g.save(); g.clip(pen.ell(x, y, R * 1.06, R * 1.03)); for (let i = 0; i < 16; i++) { const a = Math.PI + i / 15 * Math.PI; const cx = x + Math.cos(a) * R * .8, cy = y + Math.sin(a) * R * .72 - R * .12; pen.fill(pen.ell(cx, cy, R * .3, R * .26), col); } pen.fill(pen.ell(x, y - R * .75, R * .95, R * .4), col); g.restore(); pen.stroke(pen.ell(x, y, R * 1.0, R * .97), 0.1); },
  wig: (g, pen, x, y, R, turn) => hairCap(g, pen, x, y, R, turn, '#ecebe6', { front: .02, part: 0, gloss: false }),
  bald: (g, pen, x, y, R, turn, s) => { g.save(); g.clip(pen.ell(x, y, R * 1.06, R * 1.03)); for (const sd of [-1, 1]) { pen.fill(pen.ell(x + sd * R * .98, y - R * .08, R * .2, R * .3), s.hairColor || '#7d6a5a'); } g.restore(); pen.curve([x - R * .3, y - R * .78], [x, y - R * .9], [x + R * .25, y - R * .8], 10, 'rgba(255,255,255,.8)'); },
  kid: (g, pen, x, y, R, turn, s) => { hairCap(g, pen, x, y, R, turn, s.hairColor || '#1d120c', { front: .12, part: .05, fringe: .12 }); const t = new Path2D(); t.moveTo(x - 10, y - R * .98); t.quadraticCurveTo(x + 10, y - R * 1.35, x + 40, y - R * 1.2); pen.stroke(t, 12); },
  bun: (g, pen, x, y, R, turn, s) => hairCap(g, pen, x, y, R, turn, s.hairColor || '#3a2416', { front: .02, part: 0 }),
  long: (g, pen, x, y, R, turn, s) => hairCap(g, pen, x, y, R, turn, s.hairColor || '#2a1a12', { front: .05, part: 0, fringe: .05 }),
  none: () => {},
};
// ---------------- facial hair ----------------
function SPECS_DRAW(g, pen, x, y, R) { for (const sd of [-1, 1]) { const e = pen.ell(x + sd * R * .33, y - R * .02, R * .2, R * .19); pen.fill(e, 'rgba(200,230,255,.18)'); pen.stroke(e, 9); } pen.line([[x - R * .13, y - R * .05], [x + R * .13, y - R * .05]], 8); }
const FACIAL = {
  beard: (g, pen, x, y, R, pose, s) => { const p = new Path2D(); p.moveTo(x - R * .82, y + R * .1); p.quadraticCurveTo(x - R * .8, y + R * 1.05, x, y + R * 1.12); p.quadraticCurveTo(x + R * .8, y + R * 1.05, x + R * .82, y + R * .1); p.quadraticCurveTo(x + R * .5, y + R * .55, x + R * .28, y + R * .42); p.quadraticCurveTo(x, y + R * .3, x - R * .28, y + R * .42); p.quadraticCurveTo(x - R * .5, y + R * .55, x - R * .82, y + R * .1); pen.fill(p, s.beardColor || '#4a2e1c'); pen.stroke(p, 6); },
  mustache: (g, pen, x, y, R, pose, s) => { for (const sd of [-1, 1]) { const p = new Path2D(); p.moveTo(x, y + R * .3); p.quadraticCurveTo(x + sd * R * .2, y + R * .2, x + sd * R * .36, y + R * .36); p.quadraticCurveTo(x + sd * R * .2, y + R * .42, x, y + R * .36); pen.fill(p, s.beardColor || INK); } },
  mutton: () => {},
};
// ---------------- hats ----------------
function brimHat(g, pen, x, y, R, turn, { crown = '#2b2b33', band = '#1a1a1e', brimW = 1.35, crownH = .55, crownW = .78, tilt = 0, brimH = .16 } = {}) {
  const by = y - R * .72;
  const c = new Path2D(); c.moveTo(x - R * crownW, by); c.lineTo(x - R * crownW * .92, by - R * crownH); c.quadraticCurveTo(x, by - R * crownH * 1.18, x + R * crownW * .92, by - R * crownH); c.lineTo(x + R * crownW, by); c.closePath();
  pen.stroke(c, 18); pen.fill(c, crown);
  g.save(); g.clip(c); g.fillStyle = band; g.fillRect(x - R * 2, by - R * .2, R * 4, R * .17); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - R * crownW * .7, by - R * crownH, R * .14, R * crownH); g.restore();
  const b = pen.ell(x, by + 4, R * brimW, R * brimH); pen.stroke(b, 16); pen.fill(b, shadeHex(crown, .85));
  pen.stroke(c, 7);
}
function shades(g, pen, x, y, R, on) {
  const yy = on ? y - R * .02 : y - R * .72;
  for (const sd of [-1, 1]) { const p = new Path2D(); p.moveTo(x + sd * R * .08, yy - R * .1); p.lineTo(x + sd * R * .58, yy - R * .12); p.quadraticCurveTo(x + sd * R * .6, yy + R * .2, x + sd * R * .36, yy + R * .2); p.quadraticCurveTo(x + sd * R * .1, yy + R * .18, x + sd * R * .08, yy - R * .1); const gr = g.createLinearGradient(0, yy - R * .1, 0, yy + R * .2); gr.addColorStop(0, '#3a6a9a'); gr.addColorStop(1, '#1a2230'); pen.fill(p, gr); pen.stroke(p, 9); pen.line([[x + sd * R * .48, yy - R * .05], [x + sd * R * .4, yy + R * .1]], 6, 'rgba(255,255,255,.7)'); }
  pen.line([[x - R * .1, yy - R * .08], [x + R * .1, yy - R * .08]], 9); pen.line([[x - R * .58, yy - R * .1], [x - R * .95, yy - R * .02]], 8); pen.line([[x + R * .58, yy - R * .1], [x + R * .95, yy - R * .02]], 8);
}
const HATS = {
  shadesUp: (g, pen, x, y, R) => shades(g, pen, x, y, R, false),
  shadesDown: (g, pen, x, y, R, t) => shades(g, pen, x + t * R * .32, y, R, true),
  navyCap: (g, pen, x, y, R) => { const by = y - R * .62; const c = new Path2D(); c.moveTo(x - R * .95, by); c.quadraticCurveTo(x - R * .9, by - R * .62, x, by - R * .62); c.quadraticCurveTo(x + R * .9, by - R * .62, x + R * .95, by); c.closePath(); pen.stroke(c, 18); pen.fill(c, '#23355a'); const v = new Path2D(); v.moveTo(x - R * .2, by); v.quadraticCurveTo(x + R * .7, by - R * .05, x + R * 1.25, by + R * .12); v.quadraticCurveTo(x + R * .6, by + R * .2, x - R * .2, by + R * .1); v.closePath(); pen.fill(v, '#1a2742'); pen.stroke(v, 9); pen.stroke(c, 6); },
  round: (g, pen, x, y, R, t) => brimHat(g, pen, x, y, R, t, { crown: '#3a2c22', band: '#1c1410', crownH: .5 }),
  roundGrey: (g, pen, x, y, R, t) => brimHat(g, pen, x, y, R, t, { crown: '#55595e', band: '#24262a', crownH: .46, brimW: 1.25 }),
  bicorne: (g, pen, x, y, R) => { const by = y - R * .7; const p = new Path2D(); p.moveTo(x - R * 1.35, by + R * .05); p.quadraticCurveTo(x - R * .6, by - R * .2, x, by - R * .62); p.quadraticCurveTo(x + R * .6, by - R * .2, x + R * 1.35, by + R * .05); p.quadraticCurveTo(x, by + R * .12, x - R * 1.35, by + R * .05); pen.stroke(p, 18); pen.fill(p, '#1f1f26'); g.save(); g.clip(p); g.fillStyle = '#c9a24a'; g.fillRect(x - R * 2, by - R * .02, R * 4, R * .06); g.restore(); pen.dot(x, by - R * .22, R * .1, '#c8352b'); pen.stroke(p, 6); },
  tricorn: (g, pen, x, y, R) => { const by = y - R * .72; const p = new Path2D(); p.moveTo(x - R * 1.15, by - R * .1); p.quadraticCurveTo(x, by - R * .7, x + R * 1.15, by - R * .1); p.quadraticCurveTo(x, by + R * .18, x - R * 1.15, by - R * .1); pen.stroke(p, 18); pen.fill(p, '#2c241e'); g.save(); g.clip(p); g.strokeStyle = '#c9a24a'; g.lineWidth = 8; g.stroke(new Path2D(`M ${x - R * 1.1} ${by - R * .08} Q ${x} ${by - R * .62} ${x + R * 1.1} ${by - R * .08}`)); g.restore(); pen.stroke(p, 6); },
  captain: (g, pen, x, y, R) => { const by = y - R * .68; const c = new Path2D(); c.moveTo(x - R * .9, by); c.quadraticCurveTo(x - R * 1.05, by - R * .45, x, by - R * .5); c.quadraticCurveTo(x + R * 1.05, by - R * .45, x + R * .9, by); c.closePath(); pen.stroke(c, 18); pen.fill(c, '#1e2a44'); g.save(); g.clip(c); g.fillStyle = '#0f1626'; g.fillRect(x - R, by - R * .14, R * 2, R * .14); g.restore(); const v = new Path2D(); v.moveTo(x - R * .75, by); v.quadraticCurveTo(x, by + R * .3, x + R * .75, by); v.closePath(); pen.stroke(v, 12); pen.fill(v, '#0d0f14'); pen.dot(x, by - R * .25, R * .08, '#d8b24a'); pen.stroke(c, 6); },
  straw: (g, pen, x, y, R, t) => { brimHat(g, pen, x, y, R, t, { crown: '#e2c27a', band: '#b5452f', crownH: .4, brimW: 1.55, brimH: .2 }); g.save(); g.strokeStyle = 'rgba(140,100,40,.45)'; g.lineWidth = 3; for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(x + i * R * .2, y - R * 1.0); g.lineTo(x + i * R * .25, y - R * .72); g.stroke(); } g.restore(); },
  madras: (g, pen, x, y, R, turn, s) => { const by = y - R * .55; const p = new Path2D(); p.moveTo(x - R * 1.0, by + R * .1); p.quadraticCurveTo(x - R * 1.1, by - R * .9, x - R * .1, by - R * .85); p.quadraticCurveTo(x + R * .6, by - R * 1.2, x + R * .9, by - R * .7); p.quadraticCurveTo(x + R * 1.15, by - R * .2, x + R * 1.0, by + R * .1); p.quadraticCurveTo(x, by - R * .25, x - R * 1.0, by + R * .1); pen.stroke(p, 18); g.save(); g.clip(p); plaid(g, x - R * 1.2, by - R * 1.3, R * 2.4, R * 1.6, s.wrapA || '#e8b923', s.wrapB || '#d1352b', 34); g.restore(); const k = new Path2D(); k.moveTo(x + R * .5, by - R * .95); k.quadraticCurveTo(x + R * .95, by - R * 1.35, x + R * .95, by - R * .85); k.closePath(); pen.stroke(k, 12); pen.fill(k, s.wrapA || '#e8b923'); pen.stroke(p, 6); },
  crown: (g, pen, x, y, R, turn, s, pose) => { const by = y - R * .7; const p = new Path2D(); p.moveTo(x - R * .7, by); for (let i = 0; i <= 6; i++) { const px = x - R * .7 + i * R * 1.4 / 6; p.lineTo(px, by - (i % 2 ? R * .25 : R * .62)); } p.lineTo(x + R * .7, by); p.closePath(); pen.stroke(p, 16); const cg = g.createLinearGradient(x - R, by - R * .6, x + R, by); cg.addColorStop(0, '#e9fbff'); cg.addColorStop(.5, '#8fd3f4'); cg.addColorStop(1, '#4aa6d6'); pen.fill(p, cg); g.save(); g.clip(p); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x - R * .6 + i * R * .4, by); g.lineTo(x - R * .4 + i * R * .4, by - R * .6); g.stroke(); } g.restore(); pen.stroke(p, 6); const gl = pose.glint || 0; if (gl > 0) { const sx = x + R * .35, sy = by - R * .6; g.save(); g.globalAlpha = gl; pen.line([[sx - 50 * gl, sy], [sx + 50 * gl, sy]], 7, '#ffffff'); pen.line([[sx, sy - 50 * gl], [sx, sy + 50 * gl]], 7, '#ffffff'); g.restore(); } },
  beanie: (g, pen, x, y, R) => { const by = y - R * .6; const p = new Path2D(); p.moveTo(x - R * .98, by); p.quadraticCurveTo(x - R * 1.0, by - R * .75, x, by - R * .78); p.quadraticCurveTo(x + R * 1.0, by - R * .75, x + R * .98, by); p.closePath(); pen.stroke(p, 18); pen.fill(p, '#6b7b8a'); pen.stroke(p, 6); },
  none: () => {},
};
function plaid(g, x, y, w, h, a, b, step = 40) {
  g.fillStyle = a; g.fillRect(x, y, w, h);
  g.globalAlpha = .55; g.fillStyle = b; for (let i = x; i < x + w; i += step) g.fillRect(i, y, step * .35, h); for (let j = y; j < y + h; j += step) g.fillRect(x, j, w, step * .35);
  g.globalAlpha = .5; g.fillStyle = '#ffffff'; for (let i = x + step * .6; i < x + w; i += step) g.fillRect(i, y, 3, h); for (let j = y + step * .6; j < y + h; j += step) g.fillRect(x, j, w, 3);
  g.globalAlpha = .35; g.fillStyle = '#2a7a3a'; for (let i = x + step * .45; i < x + w; i += step * 2) g.fillRect(i, y, 5, h);
  g.globalAlpha = 1;
}

// ---------------- costumes (painted inside the torso clip) ----------------
const COSTUME = {
  polo: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; for (const sd of [-1, 1]) { const c = new Path2D(); c.moveTo(0, y - H * .78); c.lineTo(sd * W * .42, y - H * 1.04); c.lineTo(sd * W * .3, y - H * .66); c.closePath(); pen.fill(c, shadeHex(s.body, 1.15)); pen.stroke(c, 6); } const pl = new Path2D(); pl.moveTo(-W * .07, y - H * .78); pl.lineTo(W * .07, y - H * .78); pl.lineTo(W * .07, y - H * .3); pl.lineTo(-W * .07, y - H * .3); pl.closePath(); pen.stroke(pl, 5); for (let i = 0; i < 2; i++) pen.dot(0, y - H * .66 + i * H * .2, 8, '#f4f0e6'); g.fillStyle = s.pants || '#c8b48a'; g.fillRect(-W * 1.2, y + H * .62, W * 2.4, H); pen.line([[-W, y + H * .62], [W, y + H * .62]], 7); pen.dot(W * .3, y - H * .25, 16, shadeHex(s.body, .7)); },
  vest: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; g.fillStyle = '#f6f2ea'; g.fillRect(-W * 1.2, y - H * 1.2, W * 2.4, H * 2.4); const v = new Path2D(); v.moveTo(-W * 1.2, y - H * 1.1); v.lineTo(-W * .12, y - H * .2); v.lineTo(-W * .12, y + H * 1.2); v.lineTo(-W * 1.2, y + H * 1.2); v.closePath(); pen.fill(v, s.body); pen.stroke(v, 6); const v2 = new Path2D(); v2.moveTo(W * 1.2, y - H * 1.1); v2.lineTo(W * .12, y - H * .2); v2.lineTo(W * .12, y + H * 1.2); v2.lineTo(W * 1.2, y + H * 1.2); v2.closePath(); pen.fill(v2, s.body); pen.stroke(v2, 6); for (let i = 0; i < 3; i++) pen.dot(-W * .2, y + i * H * .3, 8, '#d8b24a'); const t = new Path2D(); t.roundRect(W * .3, y - H * .55, W * .5, H * .22, 6); pen.fill(t, '#f4f0e6'); pen.stroke(t, 5); g.fillStyle = '#22130c'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText(s.tag || 'DANA', W * .55, y - H * .4); const bt = new Path2D(); bt.moveTo(-W * .12, y - H * .95); bt.lineTo(W * .12, y - H * .95); bt.lineTo(0, y - H * .7); bt.closePath(); pen.fill(bt, s.tie || '#7a1f2a'); },
  suit: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; const sh = new Path2D(); sh.moveTo(-W * .3, y - H * 1.1); sh.lineTo(W * .3, y - H * 1.1); sh.lineTo(0, y - H * .1); sh.closePath(); pen.fill(sh, '#f6f2ea'); pen.stroke(sh, 5); const tie = new Path2D(); tie.moveTo(-W * .07, y - H * .95); tie.lineTo(W * .07, y - H * .95); tie.lineTo(W * .1, y - H * .25); tie.lineTo(0, y - H * .1); tie.lineTo(-W * .1, y - H * .25); tie.closePath(); pen.fill(tie, s.tie || '#b8302a'); pen.stroke(tie, 5); for (const sd of [-1, 1]) { const l = new Path2D(); l.moveTo(sd * W * .3, y - H * 1.1); l.lineTo(sd * W * .55, y - H * .95); l.lineTo(sd * W * .2, y - H * .1); l.closePath(); pen.fill(l, shadeHex(s.body, .8)); pen.stroke(l, 6); } pen.dot(0, y + H * .2, 9, '#2a2a2a'); pen.dot(0, y + H * .5, 9, '#2a2a2a'); },
  cardigan: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; g.fillStyle = '#f2ead8'; g.fillRect(-W * .3, y - H * 1.2, W * .6, H * 2.4); for (const sd of [-1, 1]) pen.line([[sd * W * .3, y - H * 1.1], [sd * W * .3, y + H * 1.2]], 7); for (let i = 0; i < 4; i++) pen.dot(W * .3, y - H * .6 + i * H * .35, 9, '#f2ead8'); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 5; for (let i = -10; i < 10; i++) { g.beginPath(); g.moveTo(i * 30, y - H * 1.2); g.lineTo(i * 30, y + H * 1.2); g.stroke(); } },
  work: (g, pen, s, y) => { COSTUME.shirt(g, pen, s, y); const W = s.torsoW, H = s.torsoH; const p = new Path2D(); p.roundRect(-W * .62, y - H * .5, W * .45, H * .35, 6); pen.stroke(p, 6); const b = new Path2D(); b.roundRect(W * .2, y - H * .55, W * .4, H * .2, 4); pen.fill(b, '#f2c43a'); pen.stroke(b, 5); },
  plain: () => {},
  tailcoat: (g, pen, s, y, pose) => { // Tudor: dark green coat, white cravat, buff waistcoat, brass buttons
    const W = s.torsoW, H = s.torsoH;
    const vest = new Path2D(); vest.moveTo(-W * .38, y - H); vest.lineTo(W * .38, y - H); vest.lineTo(W * .3, y + H * .55); vest.lineTo(0, y + H * .72); vest.lineTo(-W * .3, y + H * .55); vest.closePath(); pen.fill(vest, s.vest || '#e3cf9c'); pen.stroke(vest, 6);
    for (let i = 0; i < 4; i++) pen.dot(0, y - H * .35 + i * H * .25, 9, '#7a5a20');
    for (const sd of [-1, 1]) { const l = new Path2D(); l.moveTo(sd * W * .05, y - H * 1.05); l.lineTo(sd * W * .5, y - H * 1.0); l.lineTo(sd * W * .42, y - H * .1); l.lineTo(sd * W * .3, y - H * .35); l.closePath(); pen.fill(l, shadeHex(s.body, .78)); pen.stroke(l, 6); for (let i = 0; i < 3; i++) pen.dot(sd * W * .52, y - H * .05 + i * H * .28, 11, '#d8b24a'); }
    const cr = new Path2D(); cr.moveTo(-W * .3, y - H * 1.05); cr.quadraticCurveTo(0, y - H * .7, W * .3, y - H * 1.05); cr.lineTo(W * .12, y - H * .55); cr.quadraticCurveTo(0, y - H * .4, -W * .12, y - H * .55); cr.closePath(); pen.fill(cr, '#fbfbf6'); pen.stroke(cr, 6);
  },
  merchant: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; const v = new Path2D(); v.moveTo(-W * .45, y - H); v.lineTo(W * .45, y - H); v.lineTo(W * .4, y + H * .7); v.lineTo(-W * .4, y + H * .7); v.closePath(); pen.fill(v, s.vest || '#8e2f2a'); pen.stroke(v, 6); for (let i = 0; i < 5; i++) pen.dot(0, y - H * .6 + i * H * .28, 8, '#d8b24a'); const jab = new Path2D(); jab.moveTo(-W * .18, y - H); jab.quadraticCurveTo(0, y - H * .4, W * .18, y - H); pen.fill(jab, '#ffffff'); pen.stroke(jab, 5); if (s.watch) { pen.curve([W * .05, y - H * .1], [W * .25, y + H * .1], [W * .38, y - H * .05], 5, '#e8c45a'); } },
  peacoat: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) pen.dot(sd * W * .28, y - H * .45 + i * H * .4, 12, '#cfb46a'); const c = new Path2D(); c.moveTo(-W * .5, y - H); c.lineTo(0, y - H * .45); c.lineTo(W * .5, y - H); pen.stroke(c, 10); const sw = new Path2D(); sw.moveTo(-W * .25, y - H * 1.05); sw.lineTo(0, y - H * .5); sw.lineTo(W * .25, y - H * 1.05); sw.closePath(); pen.fill(sw, '#e6e1d6'); g.strokeStyle = 'rgba(40,40,60,.5)'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-W * .2, y - H * .98 + i * 14); g.lineTo(W * .2, y - H * .98 + i * 14); g.stroke(); } },
  madras: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; plaid(g, -W * 1.2, y - H * 1.2, W * 2.4, H * 2.4, s.body, s.plaidB || '#c8352b', 46); const c = new Path2D(); c.moveTo(-W * .4, y - H * 1.02); c.quadraticCurveTo(0, y - H * .55, W * .4, y - H * 1.02); pen.fill(c, '#fbf7ee'); pen.stroke(c, 6); },
  shirt: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; for (const sd of [-1, 1]) { const c = new Path2D(); c.moveTo(0, y - H * .8); c.lineTo(sd * W * .35, y - H * 1.05); c.lineTo(sd * W * .28, y - H * .7); c.closePath(); pen.fill(c, shadeHex(s.body, 1.15)); pen.stroke(c, 5); } for (let i = 0; i < 3; i++) pen.dot(0, y - H * .55 + i * H * .35, 8, shadeHex(s.body, .6)); if (s.sash) { g.fillStyle = s.sash; g.fillRect(-W * 1.2, y + H * .45, W * 2.4, H * .22); } },
  overalls: (g, pen, s, y) => { const W = s.torsoW, H = s.torsoH; g.fillStyle = s.shirt || '#c74a3a'; g.fillRect(-W * 1.2, y - H * 1.2, W * 2.4, H * .9); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 6; for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(i * 30, y - H * 1.2); g.lineTo(i * 30, y - H * .3); g.stroke(); } const b = new Path2D(); b.roundRect(-W * .55, y - H * .45, W * 1.1, H * 1.6, 20); pen.fill(b, s.body); pen.stroke(b, 6); for (const sd of [-1, 1]) { pen.line([[sd * W * .45, y - H * .4], [sd * W * .5, y - H * 1.1]], 16, shadeHex(s.body, .8)); pen.dot(sd * W * .42, y - H * .35, 10, '#d8b24a'); } },
  apron: (g, pen, s, y) => { COSTUME.shirt(g, pen, s, y); const W = s.torsoW, H = s.torsoH; const a = new Path2D(); a.roundRect(-W * .6, y - H * .2, W * 1.2, H * 1.4, 16); pen.fill(a, '#f4efe2'); pen.stroke(a, 6); },
  dress: (g, pen, s, y) => { COSTUME.madras(g, pen, s, y); },
};

// ---------------- hand items (2D props) ----------------
const ITEM = {
  receipt: (g, pen, h, side) => { const x = h[0] + side * 30, y = h[1] - 230; const p = new Path2D(); p.moveTo(x - 70, y); p.lineTo(x + 70, y); p.lineTo(x + 70, y + 230); for (let i = 0; i < 7; i++) p.lineTo(x + 70 - i * 20 - 10, y + 230 + (i % 2 ? 0 : 14)); p.lineTo(x - 70, y + 230); p.closePath(); pen.fill(p, '#fbfaf4'); pen.stroke(p, 8); g.fillStyle = '#3a3a3a'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillText('U.S. MINT', x, y + 40); g.fillRect(x - 50, y + 60, 100, 3); g.fillText('1,000 x $1', x, y + 100); g.font = 'bold 30px monospace'; g.fillStyle = '#b8302a'; g.fillText('$1,000.00', x, y + 160); g.font = '18px monospace'; g.fillStyle = '#3a3a3a'; g.fillText('VISA ****', x, y + 200); },
  card: (g, pen, h, side) => { g.save(); g.translate(h[0] + side * 20, h[1] - 50); g.rotate(-.25 * side); const c = new Path2D(); c.roundRect(-85, -55, 170, 110, 14); const gr = g.createLinearGradient(-85, -55, 85, 55); gr.addColorStop(0, '#2f6fd0'); gr.addColorStop(1, '#183a80'); pen.fill(c, gr); pen.stroke(c, 8); const ch = new Path2D(); ch.roundRect(-60, -20, 38, 28, 5); pen.fill(ch, '#e8c45a'); g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.fillText('MILES+', 0, 35); g.restore(); },
  coin: (g, pen, h) => { const x = h[0], y = h[1] - 70; const c = pen.ell(x, y, 48, 48); const gr = g.createRadialGradient(x - 15, y - 15, 5, x, y, 50); gr.addColorStop(0, '#fff2a8'); gr.addColorStop(.6, '#e8b84a'); gr.addColorStop(1, '#9a6a18'); pen.fill(c, gr); pen.stroke(c, 8); pen.stroke(pen.ell(x, y, 36, 36), 4, '#9a6a18'); g.fillStyle = '#8a5a10'; g.font = 'bold 34px Georgia'; g.textAlign = 'center'; g.fillText('$1', x, y + 12); },
  closed: (g, pen, h) => { const x = h[0], y = h[1] - 120; const p = new Path2D(); p.roundRect(x - 120, y - 60, 240, 120, 10); pen.fill(p, '#b8302a'); pen.stroke(p, 9); g.fillStyle = '#fff'; g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.fillText('CLOSED', x, y + 18); },
  drink: (g, pen, h, side, pose) => ITEM.glass(g, pen, h, side, { ...pose, drink: '#7ad0e8' }),
  mugC: (g, pen, h, side) => ITEM.mug(g, pen, h, side),
  palmCard: (g, pen, h, side, pose) => { g.save(); g.translate(h[0] + side * 10, h[1] - 120); g.rotate(side * -.08); const c = new Path2D(); c.roundRect(-85, -110, 170, 220, 10); pen.fill(c, '#f6ecd2'); pen.stroke(c, 9); g.save(); g.clip(c);
    const sk = g.createLinearGradient(0, -110, 0, 40); sk.addColorStop(0, '#5ec4e8'); sk.addColorStop(1, '#bfeaf0'); g.fillStyle = sk; g.fillRect(-85, -110, 170, 150); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(40, -60, 22, 0, 7); g.fill(); g.fillStyle = '#2bb3c9'; g.fillRect(-85, 30, 170, 30); g.fillStyle = '#f1d38c'; g.beginPath(); g.ellipse(-10, 70, 110, 34, 0, 0, 7); g.fill();
    pen.curve([-30, 60], [-40, 0], [-15, -45], 9, '#7a4a22'); for (let i = 0; i < 5; i++) { const a = -2.6 + i * .55; pen.curve([-15, -45], [-15 + Math.cos(a) * 30, -60 + Math.sin(a) * 18], [-15 + Math.cos(a) * 58, -45 + Math.sin(a) * 30], 10, '#2f8a3a'); }
    g.restore(); g.fillStyle = INK; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; g.fillText('CARIBBEAN', 0, 100); g.restore(); },
  saw: (g, pen, h, side) => { g.save(); g.translate(h[0], h[1]); g.rotate(side * .25); const b = new Path2D(); b.moveTo(10, -20); b.lineTo(330, -10); b.lineTo(330, 40); b.lineTo(10, 30); b.closePath(); pen.fill(b, '#b9c1c8'); pen.stroke(b, 7); g.fillStyle = INK; for (let i = 20; i < 330; i += 16) { g.beginPath(); g.moveTo(i, 30 + i * .03); g.lineTo(i + 8, 46 + i * .03); g.lineTo(i + 16, 30 + i * .03); g.fill(); } pen.line([[40, 4], [300, 12]], 3, 'rgba(255,255,255,.7)'); const hd = new Path2D(); hd.roundRect(-40, -34, 60, 80, 16); pen.fill(hd, '#8a5a34'); pen.stroke(hd, 7); g.restore(); },
  purse: (g, pen, h) => { const p = new Path2D(); p.moveTo(h[0] - 50, h[1] - 10); p.quadraticCurveTo(h[0] - 70, h[1] + 90, h[0], h[1] + 95); p.quadraticCurveTo(h[0] + 70, h[1] + 90, h[0] + 50, h[1] - 10); p.quadraticCurveTo(h[0], h[1] + 10, h[0] - 50, h[1] - 10); pen.fill(p, '#7a4a28'); pen.stroke(p, 8); pen.line([[h[0] - 30, h[1] - 2], [h[0] + 30, h[1] - 2]], 8, '#d8b24a'); g.fillStyle = '#ffd86a'; g.font = 'bold 54px Georgia'; g.textAlign = 'center'; g.fillText('$', h[0], h[1] + 70); },
  glass: (g, pen, h, side, pose) => { const x = h[0] + side * 5, y = h[1] - 80; const p = new Path2D(); p.moveTo(x - 45, y - 70); p.lineTo(x + 45, y - 70); p.lineTo(x + 36, y + 70); p.lineTo(x - 36, y + 70); p.closePath(); g.save(); g.clip(p); g.fillStyle = 'rgba(210,240,255,.55)'; g.fillRect(x - 60, y - 80, 120, 160); g.fillStyle = pose.drink || '#e8a23a'; g.fillRect(x - 60, y - 30, 120, 110); for (let i = 0; i < 3; i++) { const c = new Path2D(); c.roundRect(x - 34 + i * 22 - (i % 2) * 8, y - 52 + (i % 2) * 18, 30, 30, 6); pen.fill(c, 'rgba(235,250,255,.95)'); pen.stroke(c, 3, 'rgba(120,180,210,.9)'); } g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 9; i++) g.fillRect(x - 40 + (i * 37) % 76, y - 60 + (i * 53) % 120, 4, 7); g.restore(); pen.stroke(p, 8); pen.line([[x - 30, y - 60], [x - 24, y + 55]], 6, 'rgba(255,255,255,.8)'); },
  mug: (g, pen, h, side) => { const x = h[0] + side * 5, y = h[1] - 60; const p = new Path2D(); p.roundRect(x - 42, y - 55, 84, 110, 12); pen.fill(p, '#b36a3c'); pen.stroke(p, 8); pen.curve([x + side * 40, y - 25], [x + side * 85, y], [x + side * 40, y + 30], 12); for (let i = 0; i < 3; i++) pen.curve([x - 20 + i * 20, y - 70], [x - 35 + i * 20, y - 105], [x - 15 + i * 20, y - 135], 6, 'rgba(255,255,255,.6)'); },
  notebook: (g, pen, h) => { const p = new Path2D(); p.roundRect(h[0] - 70, h[1] - 100, 140, 110, 8); pen.fill(p, '#efe6cf'); pen.stroke(p, 8); g.strokeStyle = 'rgba(60,40,30,.6)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(h[0] - 55, h[1] - 80 + i * 18); g.lineTo(h[0] + 50 - (i % 2) * 30, h[1] - 80 + i * 18); g.stroke(); } },
  quill: (g, pen, h) => { pen.curve([h[0], h[1]], [h[0] + 30, h[1] - 80], [h[0] + 70, h[1] - 150], 7); const f = new Path2D(); f.moveTo(h[0] + 20, h[1] - 60); f.quadraticCurveTo(h[0] + 110, h[1] - 140, h[0] + 70, h[1] - 170); f.quadraticCurveTo(h[0] + 20, h[1] - 110, h[0] + 20, h[1] - 60); pen.fill(f, '#f4f4ee'); pen.stroke(f, 5); },
  shovel: (g, pen, h, side) => { g.save(); g.translate(h[0], h[1]); g.rotate(side * -.6); pen.line([[0, -200], [0, 260]], 16, '#8a5a34'); pen.line([[0, -200], [0, 260]], 6, '#a8744a'); const b = new Path2D(); b.moveTo(-55, 250); b.lineTo(55, 250); b.lineTo(45, 380); b.quadraticCurveTo(0, 420, -45, 380); b.closePath(); pen.fill(b, '#7d8288'); pen.stroke(b, 8); g.fillStyle = '#e8c48a'; g.beginPath(); g.ellipse(0, 300, 46, 26, 0, 0, 7); g.fill(); g.restore(); },
  cap: (g, pen, h) => { const c = new Path2D(); c.moveTo(h[0] - 80, h[1]); c.quadraticCurveTo(h[0] - 90, h[1] - 80, h[0], h[1] - 85); c.quadraticCurveTo(h[0] + 90, h[1] - 80, h[0] + 80, h[1]); c.closePath(); pen.fill(c, '#1e2a44'); pen.stroke(c, 8); pen.dot(h[0], h[1] - 45, 12, '#d8b24a'); },
  pocket: (g, pen, h) => { const p = new Path2D(); p.moveTo(h[0] - 30, h[1] - 40); p.quadraticCurveTo(h[0] - 50, h[1] + 30, h[0], h[1] + 40); p.quadraticCurveTo(h[0] + 50, h[1] + 30, h[0] + 30, h[1] - 40); p.closePath(); pen.fill(p, '#efe6d6'); pen.stroke(p, 7); },
  tray: (g, pen, h, side) => { pen.fill(pen.ell(h[0], h[1] - 10, 120, 22), '#c8c8cc'); pen.stroke(pen.ell(h[0], h[1] - 10, 120, 22), 7); },
};

// ---------------- motion helpers ----------------
export const blinkAt = (t, seed) => { const per = 2.6 + (seed * 0.37) % 1.6, ph = (t + seed * .91) % per; return ph < .05 ? .6 : ph < .12 ? 1 : ph < .16 ? .5 : 0; };
export const breathe = (t, seed = 0) => Math.sin(t * 2.4 + seed) * 4;
// bouncy straight-leg walk: returns pose fragment
export function walkPose(phase, stride = 70, lift = 26) {
  const a = Math.sin(phase * TAU), b = Math.cos(phase * TAU);
  return { footL: [a * stride, -Math.max(0, b) * lift], footR: [-a * stride, -Math.max(0, -b) * lift], bob: -Math.abs(Math.sin(phase * TAU * 1)) * 14, handL: [-150 - a * 60, 630 - Math.abs(a) * 20], handR: [150 + a * 60, 630 - Math.abs(a) * 20], lean: 2 };
}
// snap pose blending: pick interpolated poses from keyed list [{t, pose}] with fast ease-out (pose-to-pose with overshoot)
export function poseAt(keys, t, base = {}) {
  let a = keys[0], b = null;
  for (let i = 0; i < keys.length; i++) { if (t >= keys[i].t) { a = keys[i]; b = keys[i + 1] || null; } }
  if (t < keys[0].t) return { ...base, ...keys[0].p };
  const prev = keys[Math.max(0, keys.indexOf(a) - 1)];
  const dur = a.d ?? .18; const u = clamp((t - a.t) / dur);
  const e = u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(u * 4.2) * (1 - u); // snappy with slight overshoot
  const from = { ...base, ...(prev === a ? {} : resolve(keys, keys.indexOf(a) - 1)) }, to = { ...base, ...resolve(keys, keys.indexOf(a)) };
  return blendPose(from, to, e);
}
function resolve(keys, i) { let o = {}; for (let k = 0; k <= i; k++) o = { ...o, ...keys[k].p }; return o; }
export function blendPose(a, b, u) {
  const o = { ...a };
  for (const k in b) {
    const va = a[k], vb = b[k];
    if (typeof vb === 'number' && typeof va === 'number') o[k] = lerp(va, vb, u);
    else if (Array.isArray(vb) && Array.isArray(va)) o[k] = vb.map((v, i) => lerp(va[i], v, u));
    else o[k] = u < .5 && va !== undefined ? va : vb;
  }
  return o;
}

// ---------------- cast specs ----------------
export const SPECS = {
  hero: { body: '#2a9a8a', costume: 'polo', pants: '#c8b48a', hair: 'short', hairColor: '#5a3a24', hat: 'shadesUp', torsoW: 140, torsoH: 155, legLen: 410 },
  dana: { body: '#7a2a32', costume: 'vest', tag: 'DANA', hair: 'bun', hairColor: '#3a2416', specs: 1, torsoW: 128, torsoH: 140, legLen: 380 },
  teller2: { body: '#7a2a32', costume: 'vest', tag: 'RAJ', hair: 'short', hairColor: '#1a120c', torsoW: 135, torsoH: 145, legLen: 395 },
  teller3: { body: '#7a2a32', costume: 'vest', tag: 'BEV', hair: 'curly', hairColor: '#b8863a', torsoW: 130, torsoH: 140, legLen: 370 },
  pruitt: { body: '#6a6e76', costume: 'suit', tie: '#b8302a', hair: 'bald', hairColor: '#8a8a8a', facial: 'mustache', beardColor: '#5a5a5a', torsoW: 160, torsoH: 160, legLen: 360 },
  wife: { body: '#a88ac8', costume: 'cardigan', hair: 'curly', hairColor: '#5a2e1a', torsoW: 130, torsoH: 145, legLen: 380 },
  driver: { body: '#3a5a8a', costume: 'work', hair: 'short', hat: 'navyCap', torsoW: 145, torsoH: 150, legLen: 380 },
  buyer1: { body: '#e8a23a', costume: 'polo', pants: '#3a4a6a', hair: 'short', hat: 'navyCap', torsoW: 150, torsoH: 150, legLen: 380 },
  buyer2: { body: '#c8452f', costume: 'polo', pants: '#5a5a5a', hair: 'bald', facial: 'beard', torsoW: 160, torsoH: 160, legLen: 370 },
  tudor: { body: '#2f5d4a', costume: 'tailcoat', vest: '#e6d3a0', hair: 'tudor', hairColor: '#4a2a18', torsoW: 135, torsoH: 150, legLen: 400 },
  merchant1: { body: '#3b3f6b', costume: 'merchant', vest: '#8e2f2a', hair: 'wig', hat: 'round', torsoW: 165, torsoH: 160, legLen: 360, watch: 1 },
  merchant2: { body: '#5b3a2a', costume: 'merchant', vest: '#d8b25a', hair: 'bald', hat: 'none', torsoW: 150, torsoH: 150, legLen: 380, facial: 'mustache' },
  merchant3: { body: '#2a2a30', costume: 'merchant', vest: '#5a7a8a', hair: 'short', hat: 'bicorne', torsoW: 130, torsoH: 145, legLen: 410 },
  merchant4: { body: '#6b3a5a', costume: 'merchant', vest: '#e8dcc0', hair: 'wig', hat: 'tricorn', torsoW: 145, torsoH: 150, legLen: 370 },
  captain: { body: '#1f2b45', costume: 'peacoat', hair: 'short', hairColor: '#5a3a24', facial: 'beard', beardColor: '#6b4428', hat: 'captain', torsoW: 160, torsoH: 160, legLen: 370 },
  local1: { body: '#e8b923', costume: 'madras', plaidB: '#d1352b', hair: 'curly', hat: 'straw', skin: '#fbf5ea', torsoW: 135, torsoH: 150, legLen: 390 },
  local2: { body: '#2f9aa8', costume: 'madras', plaidB: '#f2c43a', hair: 'long', hat: 'madras', wrapA: '#f2c43a', wrapB: '#d1352b', torsoW: 140, torsoH: 160, legLen: 360 },
  local3: { body: '#f0ede4', costume: 'shirt', sash: '#d1352b', hair: 'curly', hat: 'none', facial: 'mustache', torsoW: 140, torsoH: 150, legLen: 400 },
  kid: { body: '#e66b3a', costume: 'shirt', hair: 'kid', torsoW: 110, torsoH: 110, legLen: 250, headR: 165 },
  local4: { body: '#7a3fa0', costume: 'madras', plaidB: '#f2a23a', hair: 'long', hat: 'madras', wrapA: '#d1352b', wrapB: '#f2c43a', torsoW: 135, torsoH: 150, legLen: 370 },
  worker: { body: '#4a5d7a', costume: 'overalls', shirt: '#b8452f', hair: 'short', hat: 'beanie', facial: 'beard', beardColor: '#8a5a2a', torsoW: 150, torsoH: 150, legLen: 380 },
};
