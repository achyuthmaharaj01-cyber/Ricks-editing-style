// kit.js — Style DNA in code: math, easing, PRNG, procedural textures, materials, sky, light rigs, helpers.
import * as THREE from 'three';

// ---------------- math / easing ----------------
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const E = {
  linear: (t) => clamp(t),
  inOut: (t) => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },   // ~cubic-bezier(.45,0,.2,1)
  inOutS: (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); },
  out: (t) => 1 - Math.pow(1 - clamp(t), 3),
  outExpo: (t) => { t = clamp(t); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },             // ~cubic-bezier(.16,1,.3,1)
  in: (t) => Math.pow(clamp(t), 3),
  back: (t, s = 1.70158) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; },
  elastic: (t) => { t = clamp(t); return t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1; },
};
// spring settle 0->1 with overshoot
export const spring = (t, f = 2.2, d = 6) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * 2 * Math.PI * t));
// pulse 0->1->0 over [a,b]
export const pulse = (t, a, b) => { const u = ramp(t, a, b); return Math.sin(u * Math.PI); };

export function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const rng = (seed) => mulberry32(seed * 9973 + 17);
// value noise 1D for organic wobble
export const noise1 = (x, seed = 0) => { const i = Math.floor(x), f = x - i; const h = (n) => { const s = Math.sin((n + seed * 131.7) * 127.1) * 43758.5453; return s - Math.floor(s); }; const u = f * f * (3 - 2 * f); return lerp(h(i), h(i + 1), u) * 2 - 1; };

// keyframe track: keys = [[t, value(s)], ...], per-segment easing via 3rd element
export function track(keys, t, ease = E.inOut) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1, e] = keys[i + 1];
    if (t <= t1) {
      const u = (e || ease)((t - t0) / (t1 - t0));
      return Array.isArray(v0) ? v0.map((v, k) => lerp(v, v1[k], u)) : lerp(v0, v1, u);
    }
  }
  return keys[keys.length - 1][1];
}
// Catmull-Rom through points (arrays), u in 0..1
export function spline(pts, u) {
  const n = pts.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
}

// ---------------- color ----------------
export const hex = (c) => new THREE.Color(c);
export function shadeHex(h, k) { const c = new THREE.Color(h); c.r = clamp(c.r * k); c.g = clamp(c.g * k); c.b = clamp(c.b * k); return '#' + c.getHexString(); }
export function mixHex(a, b, t) { const c = new THREE.Color(a).lerp(new THREE.Color(b), t); return '#' + c.getHexString(); }

// ---------------- procedural canvas textures ----------------
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const texCache = new Map();
export function ctex(key, w, h, draw, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  let base = texCache.get(key);
  if (!base) { const c = canvas(w, h); draw(c.getContext('2d'), w, h, c); base = new THREE.CanvasTexture(c); base.wrapS = base.wrapT = THREE.RepeatWrapping; base.anisotropy = aniso; if (srgb) base.colorSpace = THREE.SRGBColorSpace; texCache.set(key, base); }
  const t = base.clone(); t.repeat.set(repeat[0], repeat[1]); t.needsUpdate = true; return t;
}
// tileable fbm noise into an ImageData channel
function fbmField(w, h, seed, oct = 5, base = 4) {
  const r = rng(seed); const grids = [];
  for (let o = 0; o < oct; o++) { const n = base << o; const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); grids.push([n, g]); }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0, amp = .5, tot = 0;
    for (const [n, g] of grids) {
      const fx = x / w * n, fy = y / h * n, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[(iy % n) * n + ix % n], b = g[(iy % n) * n + (ix + 1) % n], c = g[((iy + 1) % n) * n + ix % n], d = g[((iy + 1) % n) * n + (ix + 1) % n];
      v += amp * lerp(lerp(a, b, sx), lerp(c, d, sx), sy); tot += amp; amp *= .5;
    }
    out[y * w + x] = v / tot;
  }
  return out;
}
const fieldCache = new Map();
export function field(w, h, seed, oct, base) { const k = [w, h, seed, oct, base].join(); if (!fieldCache.has(k)) fieldCache.set(k, fbmField(w, h, seed, oct, base)); return fieldCache.get(k); }
// paint noise-modulated color into ctx
export function noiseFill(g, w, h, c0, c1, { seed = 1, oct = 5, base = 4, contrast = 1 } = {}) {
  const f = field(w, h, seed, oct, base), A = new THREE.Color(c0), B = new THREE.Color(c1), id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < w * h; i++) { const v = clamp((f[i] - .5) * contrast + .5); d[i * 4] = lerp(A.r, B.r, v) * 255; d[i * 4 + 1] = lerp(A.g, B.g, v) * 255; d[i * 4 + 2] = lerp(A.b, B.b, v) * 255; d[i * 4 + 3] = 255; }
  g.putImageData(id, 0, 0);
}

export const TEX = {
  planks: (base = '#8a5a34', seed = 3, rows = 6) => ctex('planks' + base + seed + rows, 512, 512, (g, w, h) => {
    const r = rng(seed); noiseFill(g, w, h, shadeHex(base, .82), shadeHex(base, 1.12), { seed, base: 2, oct: 4 });
    const rh = h / rows;
    for (let i = 0; i < rows; i++) {
      const k = .86 + r() * .28; g.fillStyle = shadeHex(base, k); g.globalAlpha = .55; g.fillRect(0, i * rh, w, rh); g.globalAlpha = 1;
      for (let s = 0; s < 34; s++) { const y = i * rh + r() * rh; g.strokeStyle = `rgba(40,22,10,${.08 + r() * .14})`; g.lineWidth = .6 + r() * 1.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * .02 + s) * 2.5 * r()); g.stroke(); }
      g.fillStyle = 'rgba(25,12,5,.75)'; g.fillRect(0, i * rh, w, 3); g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(0, i * rh + 3, w, 2);
      const jx = r() * w; g.fillStyle = 'rgba(25,12,5,.7)'; g.fillRect(jx, i * rh, 3, rh);
      for (let n = 0; n < 2; n++) { g.fillStyle = 'rgba(30,18,10,.85)'; g.beginPath(); g.arc((jx + 14 + n * 10) % w, i * rh + rh * (.3 + n * .4), 2.5, 0, 7); g.fill(); }
      if (r() < .5) { const kx = r() * w, ky = i * rh + rh * .5; const gr = g.createRadialGradient(kx, ky, 1, kx, ky, 14); gr.addColorStop(0, 'rgba(50,25,10,.8)'); gr.addColorStop(1, 'rgba(50,25,10,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(kx, ky, 18, 8, 0, 0, 7); g.fill(); }
    }
  }),
  stone: (base = '#8b8478', seed = 5, cols = 4, rows = 6, mortar = '#5a5248') => ctex('stone' + base + seed + cols + rows, 512, 512, (g, w, h) => {
    const r = rng(seed); g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const rh = h / rows, cw = w / cols;
    for (let i = 0; i < rows; i++) for (let j = -1; j < cols + 1; j++) {
      const x = j * cw + (i % 2) * cw * .5 + 4, y = i * rh + 4, ww = cw - 8, hh = rh - 8;
      const k = .78 + r() * .4; const gr = g.createLinearGradient(x, y, x + ww, y + hh); gr.addColorStop(0, shadeHex(base, k * 1.12)); gr.addColorStop(1, shadeHex(base, k * .8));
      g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, ww, hh, 10); g.fill();
      for (let s = 0; s < 40; s++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .08})`; g.beginPath(); g.arc(x + r() * ww, y + r() * hh, 1 + r() * 5, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, ww, hh, 10); g.stroke();
    }
  }),
  snow: () => ctex('snow', 512, 512, (g, w, h) => {
    noiseFill(g, w, h, '#c9d6ea', '#ffffff', { seed: 11, base: 3, oct: 6, contrast: 1.6 });
    const r = rng(4); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${r() * .9})`; g.fillRect(r() * w, r() * h, 1, 1); }
  }),
  ice: () => ctex('ice', 1024, 1024, (g, w, h) => {
    noiseFill(g, w, h, '#5d8fae', '#a9d3e8', { seed: 21, base: 2, oct: 6, contrast: 1.3 });
    const r = rng(9);
    for (let i = 0; i < 70; i++) { // cracks
      let x = r() * w, y = r() * h, a = r() * 6.28; g.strokeStyle = `rgba(240,250,255,${.25 + r() * .5})`; g.lineWidth = .6 + r() * 1.6; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 14; k++) { a += (r() - .5) * .9; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke();
    }
    for (let i = 0; i < 260; i++) { // frost flowers
      const x = r() * w, y = r() * h, s = 3 + r() * 16; g.strokeStyle = `rgba(255,255,255,${.15 + r() * .35})`; g.lineWidth = 1;
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); g.stroke(); }
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${r() * .5})`; g.beginPath(); g.arc(r() * w, r() * h, r() * 2.2, 0, 7); g.fill(); } // bubbles
  }),
  sand: () => ctex('sand', 512, 512, (g, w, h) => {
    noiseFill(g, w, h, '#d9b981', '#f2dcaa', { seed: 31, base: 4, oct: 6, contrast: 1.4 });
    const r = rng(6); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < .5 ? '120,90,50' : '255,250,235'},${r() * .35})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }),
  sawdust: () => ctex('sawdust', 512, 512, (g, w, h) => {
    noiseFill(g, w, h, '#b07d45', '#e8c48a', { seed: 41, base: 6, oct: 6, contrast: 1.7 });
    const r = rng(7); for (let i = 0; i < 5000; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 6.28); g.fillStyle = `rgba(${r() < .4 ? '110,70,30' : '250,225,180'},${.3 + r() * .5})`; g.fillRect(0, 0, 1 + r() * 5, 1 + r() * 1.5); g.restore(); }
  }),
  plaster: (base = '#e9dcc4', seed = 51) => ctex('plaster' + base + seed, 512, 512, (g, w, h) => {
    noiseFill(g, w, h, shadeHex(base, .88), shadeHex(base, 1.05), { seed, base: 3, oct: 6, contrast: 1.2 });
    const r = rng(seed); for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, rr = 10 + r() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(90,70,40,.10)'); gr.addColorStop(1, 'rgba(90,70,40,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  }),
  bark: (base = '#e8e4da', seed = 61) => ctex('bark' + base + seed, 256, 512, (g, w, h) => { // birch
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(25,20,18,${.5 + r() * .4})`; const y = r() * h, x = r() * w; g.beginPath(); g.ellipse(x, y, 6 + r() * 30, 1.5 + r() * 3, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,110,100,${r() * .2})`; g.fillRect(r() * w, r() * h, 2 + r() * 10, 1); }
  }),
  rope: () => ctex('rope', 128, 128, (g, w, h) => { g.fillStyle = '#b08a55'; g.fillRect(0, 0, w, h); for (let i = -8; i < 16; i++) { g.strokeStyle = 'rgba(70,45,20,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 64, h); g.stroke(); } }),
  canvasCloth: (a = '#e9e0cc', b = '#d8ccb0') => ctex('cloth' + a + b, 256, 256, (g, w, h) => { noiseFill(g, w, h, b, a, { seed: 71, base: 8, oct: 3 }); for (let i = 0; i < w; i += 3) { g.fillStyle = 'rgba(0,0,0,.04)'; g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); } }),
  stripes: (a, b, n = 8, key = '') => ctex('stripe' + a + b + n + key, 256, 256, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / n, 0, w / n + 1, h); } }),
  water: () => ctex('waterN', 512, 512, (g, w, h) => { noiseFill(g, w, h, '#7f7fff', '#8a8aff', { seed: 81, base: 4, oct: 5 }); }, { srgb: false }),
};

// ---------------- materials ----------------
export function mat(kind, o = {}) {
  const P = {
    wood: { color: '#ffffff', roughness: .72, metalness: 0 },
    stone: { color: '#ffffff', roughness: .92, metalness: 0 },
    iron: { color: '#3a3c40', roughness: .42, metalness: .9 },
    brass: { color: '#d8a640', roughness: .3, metalness: 1 },
    gold: { color: '#e8b84a', roughness: .25, metalness: 1, emissive: '#5a3a00', emissiveIntensity: .3 },
    cloth: { color: '#ffffff', roughness: .92, metalness: 0 },
    snow: { color: '#ffffff', roughness: .85, metalness: 0 },
    paint: { color: '#ffffff', roughness: .6, metalness: 0 },
    glass: { color: '#dff3ff', roughness: .05, metalness: 0, transparent: true, opacity: .35 },
  }[kind] || {};
  const m = new THREE.MeshStandardMaterial({ ...P, ...o });
  if (o.color) m.color = new THREE.Color(o.color);
  return m;
}
// ice: physical transmission is too slow on software GL -> fake: env-reflective, translucent, fresnel-bright
export function iceMat(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#cfeefc', roughness: .12, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, map: TEX.ice(), transparent: true, opacity: o.opacity ?? .88, envMapIntensity: 1.6, emissive: '#7fb6d6', emissiveIntensity: o.glow ?? .18, ...o.extra });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5);
      gl_FragColor.rgb += vec3(.55,.8,1.)*fr*.55; gl_FragColor.a = clamp(gl_FragColor.a + fr*.4, 0., 1.);`);
  };
  return m;
}

// ---------------- geometry helpers ----------------
export function boxUV(w, h, d, s = 1) { // world-scaled UVs
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / s, uv.getY(k) * dims[f][1] / s); }
  return g;
}
export function roundBox(w, h, d, r = .02, seg = 2) { // cheap bevelled box (outer size exactly w×h×d)
  w -= r * 1.8; h -= r * 1.8; const shape = new THREE.Shape(); const x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
  shape.moveTo(x, y - r); shape.lineTo(x + ww, y - r); shape.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y); shape.lineTo(x + ww + r, y + hh); shape.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r); shape.lineTo(x, y + hh + r); shape.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh); shape.lineTo(x - r, y); shape.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * .9, bevelSegments: seg, curveSegments: 3 });
  g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return g;
}
export function add(parent, geo, material, pos = [0, 0, 0], o = {}) {
  const m = new THREE.Mesh(geo, material); m.position.set(...pos);
  if (o.rot) m.rotation.set(...o.rot); if (o.scale) (typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(...o.scale));
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; parent.add(m); return m;
}
export function group(parent, pos = [0, 0, 0], rot = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); parent.add(g); return g; }

// ---------------- sky dome with sun + fbm clouds ----------------
export function makeSky(o = {}) {
  const u = {
    top: { value: hex(o.top || '#3d6fb8') }, hor: { value: hex(o.hor || '#cfe2f2') }, low: { value: hex(o.low || '#9fb6c8') },
    sunDir: { value: new THREE.Vector3(...(o.sun || [.3, .4, -1])).normalize() }, sunCol: { value: hex(o.sunCol || '#fff1d0') },
    sunSize: { value: o.sunSize ?? .9994 }, cloud: { value: o.cloud ?? .55 }, cloudCol: { value: hex(o.cloudCol || '#ffffff') }, cloudShade: { value: hex(o.cloudShade || '#9fb0c8') },
    time: { value: 0 }, intensity: { value: o.intensity ?? 1 }, stars: { value: o.stars ?? 0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 top,hor,low,sunDir,sunCol,cloudCol,cloudShade; uniform float sunSize,cloud,time,intensity,stars; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<6;i++){ v+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
      void main(){ vec3 d = normalize(vD); float y = d.y;
        vec3 c = y > 0. ? mix(hor, top, pow(clamp(y,0.,1.), .5)) : mix(hor, low, clamp(-y*4.,0.,1.));
        float sd = dot(d, sunDir); c += sunCol * (pow(max(sd,0.), 8.) * .35 + pow(max(sd,0.), 64.) * .6);
        c = mix(c, sunCol*2.6, smoothstep(sunSize, sunSize + .0004, sd));
        if (y > 0.) { vec2 uv = d.xz / (y + .12) * 1.4 + vec2(time*.012, time*.004);
          float cl = fbm(uv) ; float cov = smoothstep(1. - cloud, 1.15 - cloud*.6, cl);
          float shade = fbm(uv*1.7 + 3.1); vec3 cc = mix(cloudShade, cloudCol, smoothstep(.3,.8,shade)) + sunCol*pow(max(sd,0.),4.)*.4;
          c = mix(c, cc, cov * smoothstep(0., .18, y) * .95);
          float st = step(.9975, h(floor(d.xz/(y+.2)*300.))) * stars * smoothstep(.05,.3,y) * (1.-cov); c += vec3(st);
        }
        gl_FragColor = vec4(c*intensity, 1.); }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), m); mesh.renderOrder = -100; mesh.frustumCulled = false; mesh.userData.sky = true;
  return mesh;
}

// environment map from a sky (for PBR reflections)
export function envFromSky(renderer, sky) {
  const s = new THREE.Scene(); const clone = new THREE.Mesh(sky.geometry, sky.material); s.add(clone);
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(s, 0.02); pm.dispose(); return rt.texture;
}

// ---------------- lights ----------------
export function sunLight(parent, { color = '#ffe2b8', intensity = 3, pos = [8, 12, 6], target = [0, 0, 0], size = 10, map = 2048, bias = -0.0004, radius = 4 } = {}) {
  const l = new THREE.DirectionalLight(color, intensity); l.position.set(...pos); l.target.position.set(...target);
  l.castShadow = true; l.shadow.mapSize.set(map, map); const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = .5; c.far = 80;
  l.shadow.bias = bias; l.shadow.normalBias = .03; l.shadow.radius = radius; parent.add(l, l.target); return l;
}
export function hemi(parent, sky = '#bcd4ff', ground = '#6b5440', i = .8) { const l = new THREE.HemisphereLight(sky, ground, i); parent.add(l); return l; }
export function point(parent, color, i, d, pos, shadow = false) { const l = new THREE.PointLight(color, i, d, 2); l.position.set(...pos); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -.002; l.shadow.radius = 6; } parent.add(l); return l; }

// ---------------- volumetric fake beam ----------------
export function beam(parent, { from = [0, 3, 0], to = [0, 0, 0], r0 = .2, r1 = 1, color = '#ffe7c0', opacity = .18 } = {}) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r0, r1, len, 24, 1, true); g.translate(0, -len / 2, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { col: { value: hex(color) }, op: { value: opacity } },
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 col; uniform float op; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(col * op * e * smoothstep(0.,.35,vY) * (0.4+0.6*vY), 1.); }` });
  const mesh = new THREE.Mesh(g, m); mesh.position.copy(a); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize()); mesh.castShadow = mesh.receiveShadow = false; mesh.renderOrder = 10; parent.add(mesh); return mesh;
}

// ---------------- particles (deterministic, closed-form) ----------------
export function motes(parent, { n = 300, box = [6, 3, 6], center = [0, 1.5, 0], color = '#fff2d0', size = .03, seed = 1, drift = [.05, .02, 0], opacity = .7, fall = 0 } = {}) {
  const r = rng(seed), base = new Float32Array(n * 4); for (let i = 0; i < n; i++) { base[i * 4] = r(); base[i * 4 + 1] = r(); base[i * 4 + 2] = r(); base[i * 4 + 3] = r(); }
  const g = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const tex = ctex('dot', 64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const m = new THREE.PointsMaterial({ color, size, map: tex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; parent.add(pts);
  pts.userData.update = (t) => {
    for (let i = 0; i < n; i++) {
      const b0 = base[i * 4], b1 = base[i * 4 + 1], b2 = base[i * 4 + 2], ph = base[i * 4 + 3] * 6.28;
      let x = (b0 + drift[0] * t + .02 * Math.sin(t * .7 + ph)) % 1, y = (b1 + drift[1] * t - fall * t * (.6 + .4 * b2) + .015 * Math.sin(t * 1.1 + ph * 2)) % 1, z = (b2 + drift[2] * t) % 1;
      if (y < 0) y += 1; if (x < 0) x += 1;
      pos[i * 3] = center[0] + (x - .5) * box[0]; pos[i * 3 + 1] = center[1] + (y - .5) * box[1]; pos[i * 3 + 2] = center[2] + (z - .5) * box[2];
    }
    g.attributes.position.needsUpdate = true;
  };
  return pts;
}

// soft blob contact shadow (multiplicative darkening disc) under props/characters
export function contactShadow(parent, r = .4, opacity = .45, pos = [0, .005, 0]) {
  const tex = ctex('cshadow', 128, 128, (c, w, h) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.5, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, color: '#000000' });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(...pos); mesh.renderOrder = 2; parent.add(mesh); return mesh;
}

// painted sign texture (diegetic text)
export function signTex(text, { w = 512, h = 160, bg = '#2d4a2f', fg = '#f2d27a', font = 'bold 84px Georgia, serif', border = '#1b2a1c', key = '' } = {}) {
  return ctex('sign' + text + bg + fg + key + w + h, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, .12);
    g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  }, { repeat: [1, 1] });
}
export function noiseOverlay(g, w, h, a = .1, seed = 3) { const r = rng(seed); for (let i = 0; i < w * h / 30; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * a})`; g.fillRect(r() * w, r() * h, 2, 2); } }
