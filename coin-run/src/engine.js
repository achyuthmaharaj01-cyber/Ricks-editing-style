// engine.js — render pipeline: per-shot HDR MSAA render -> DOF -> transition mix -> bloom -> filmic grade.
import * as THREE from 'three';

export const W = 1080, H = 1920;

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
function quadPass(frag, uniforms) {
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.frustumCulled = false;
  const scene = new THREE.Scene(); scene.add(mesh); return { m, scene, u: uniforms };
}
const rtOpts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };

export class Engine {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, alpha: false, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setSize(W, H, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const mk = (samples, depth) => { const t = new THREE.WebGLRenderTarget(W, H, { ...rtOpts, depthBuffer: true, samples }); if (depth) { t.depthTexture = new THREE.DepthTexture(W, H); t.depthTexture.type = THREE.FloatType; } return t; };
    this.scn = [mk(4, true), mk(4, true)];
    this.dof = [new THREE.WebGLRenderTarget(W, H, rtOpts), new THREE.WebGLRenderTarget(W, H, rtOpts)];
    this.mix = new THREE.WebGLRenderTarget(W, H, rtOpts);
    this.bl = [2, 4, 8, 16, 32].map((d) => [new THREE.WebGLRenderTarget(W / d, H / d, rtOpts), new THREE.WebGLRenderTarget(W / d, H / d, rtOpts)]);

    this.pDof = quadPass(`varying vec2 vUv; uniform sampler2D tCol, tDep; uniform float focus, aperture, near, far, maxR; uniform vec2 px;
      float lin(float d){ float z = d*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
      float coc(vec2 uv){ float z = lin(texture2D(tDep, uv).x); return clamp(abs(z-focus)/z * aperture, 0., 1.) * sign(z-focus); }
      void main(){ vec4 c0 = texture2D(tCol, vUv); float c = coc(vUv); float r = abs(c)*maxR;
        if (r < .6) { gl_FragColor = c0; return; }
        vec3 acc = c0.rgb; float wsum = 1.;
        for (int i=0;i<32;i++){ float fi=float(i); float a = fi*2.39996; float rr = sqrt((fi+.5)/32.)*r; vec2 o = vec2(cos(a), sin(a))*rr*px;
          float cs = coc(vUv+o); float w = (cs < c - .02 && c > 0.) ? 0.25 : 1.; // limit sharp-foreground bleed into background
          w *= smoothstep(0., 1., abs(cs)*maxR/ max(rr,.001) + .3);
          acc += texture2D(tCol, vUv+o).rgb*w; wsum += w; }
        gl_FragColor = vec4(acc/wsum, 1.); }`,
      { tCol: { value: null }, tDep: { value: null }, focus: { value: 5 }, aperture: { value: .0 }, near: { value: .1 }, far: { value: 600 }, maxR: { value: 14 }, px: { value: new THREE.Vector2(1 / W, 1 / H) } });

    this.pMix = quadPass(`varying vec2 vUv; uniform sampler2D tA, tB; uniform float p, kind, seed; uniform vec2 dir, px; uniform float blurA, blurB;
      float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233)))*43758.5453); }
      float n2(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 q){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*n2(q); q*=2.1; a*=.5; } return v; }
      vec3 dblur(sampler2D t, vec2 uv, vec2 d){ vec3 a=vec3(0.); for(int i=0;i<16;i++){ float k=(float(i)/15.-.5); a+=texture2D(t, uv+d*k).rgb; } return a/16.; }
      void main(){ vec2 uv = vUv; vec3 A, B; float m = p;
        if (kind < .5) { A = texture2D(tA, uv).rgb; B = texture2D(tB, uv).rgb; m = smoothstep(0.,1.,p); }                 // dissolve
        else if (kind < 1.5) { A = dblur(tA, uv, dir*blurA); B = dblur(tB, uv, dir*blurB); m = smoothstep(.35,.65,p); }   // whip: blurred both, quick blend at peak
        else if (kind < 2.5) { // ice refraction pass-through
          vec2 w = vec2(fbm(uv*6.+seed), fbm(uv*6.+seed+7.)) - .5; float s = sin(p*3.14159);
          A = texture2D(tA, uv + w*.09*s).rgb; B = texture2D(tB, uv + w*.09*s).rgb; m = smoothstep(.3,.7,p);
          vec3 frost = vec3(.85,.95,1.); float fm = s*s*.55*smoothstep(.35,.8, fbm(uv*14.+seed)); A = mix(A, frost, fm); B = mix(B, frost, fm); }
        else if (kind < 3.5) { // luma/organic wipe (snow, sawdust) with soft edge
          float nz = fbm(uv*vec2(4.,7.)+seed); float e = smoothstep(p*1.3-.15, p*1.3, nz*.7 + (1.-uv.y)*.3 + .15);
          A = texture2D(tA, uv).rgb; B = texture2D(tB, uv).rgb; m = 1.-e; }
        else if (kind > 4.5) { // page peel: B revealed from the bottom up under a lifting page edge
          float P = p * 1.06; A = texture2D(tA, uv).rgb; B = texture2D(tB, uv).rgb; m = 1. - smoothstep(P - .006, P + .006, uv.y);
          B *= 1. - .45 * smoothstep(.12, 0., P - uv.y) * m; A *= 1. - .25 * smoothstep(.05, 0., uv.y - P); }
        else { // ripple (puddle match)
          vec2 c = uv-.5; float d = length(c*vec2(1.,1.78)); float s = sin(p*3.14159); vec2 off = normalize(c+1e-4)*sin(d*60.-p*18.)*.012*s;
          A = texture2D(tA, uv+off).rgb; B = texture2D(tB, uv+off).rgb; m = smoothstep(.25,.75,p); }
        gl_FragColor = vec4(mix(A, B, m), 1.); }`,
      { tA: { value: null }, tB: { value: null }, p: { value: 0 }, kind: { value: 0 }, seed: { value: 0 }, dir: { value: new THREE.Vector2(1, 0) }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, blurA: { value: 0 }, blurB: { value: 0 } });

    this.pBright = quadPass(`varying vec2 vUv; uniform sampler2D t; uniform float thr; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(thr, thr + .6, l), 1.); }`, { t: { value: null }, thr: { value: .9 } });
    this.pBlur = quadPass(`varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main(){ vec3 a = texture2D(t, vUv).rgb*.227; a += (texture2D(t, vUv+d*1.385).rgb + texture2D(t, vUv-d*1.385).rgb)*.316; a += (texture2D(t, vUv+d*3.23).rgb + texture2D(t, vUv-d*3.23).rgb)*.07; gl_FragColor = vec4(a,1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.pFinal = quadPass(`varying vec2 vUv; uniform sampler2D tC, b0, b1, b2, b3, b4; uniform float exposure, bloom, vig, grain, seed, fade, sat, contrast; uniform vec3 lift, gain;
      vec3 aces(vec3 x){ const float a=2.51, b=.03, c=2.43, d=.59, e=.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0., 1.); }
      float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c = texture2D(tC, vUv).rgb;
        vec3 bl = texture2D(b0, vUv).rgb*.5 + texture2D(b1, vUv).rgb*.6 + texture2D(b2, vUv).rgb*.7 + texture2D(b3, vUv).rgb*.8 + texture2D(b4, vUv).rgb*.9;
        c = c*exposure + bl*bloom;
        c = aces(c);
        c = pow(c, vec3(1./2.2));
        float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, sat); c = (c-.5)*contrast+.5; c = c*gain + lift*(1.-c);
        vec2 q = vUv-.5; q.x *= .75; c *= 1. - vig*smoothstep(.25, .85, length(q)*1.25);
        c += (h(vUv*vec2(1080.,1920.)+seed)-.5)*grain;
        c *= 1.-fade;
        gl_FragColor = vec4(clamp(c,0.,1.), 1.); }`,
      { tC: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, b4: { value: null }, exposure: { value: 1 }, bloom: { value: .5 }, vig: { value: .28 }, grain: { value: .018 }, seed: { value: 0 }, fade: { value: 0 }, sat: { value: 1.06 }, contrast: { value: 1.04 }, lift: { value: new THREE.Vector3(.0, .0, .0) }, gain: { value: new THREE.Vector3(1, 1, 1) } });
  }
  pass(p, target) { this.renderer.setRenderTarget(target); this.renderer.render(p.scene, this.cam); }
  renderShot(i, scene, camera, { focus = 5, aperture = 0 } = {}) {
    const r = this.renderer; r.setRenderTarget(this.scn[i]); r.clear(); r.render(scene, camera);
    const u = this.pDof.u; u.tCol.value = this.scn[i].texture; u.tDep.value = this.scn[i].depthTexture; u.focus.value = focus; u.aperture.value = aperture; u.near.value = camera.near; u.far.value = camera.far;
    this.pass(this.pDof, this.dof[i]); return this.dof[i].texture;
  }
  composite({ a, b = null, p = 0, kind = 0, dir = [1, 0], blurA = 0, blurB = 0, seed = 0, grade = {}, frame = 0, fade = 0 }) {
    let src = a;
    if (b) { const u = this.pMix.u; u.tA.value = a; u.tB.value = b; u.p.value = p; u.kind.value = kind; u.dir.value.set(dir[0], dir[1]); u.blurA.value = blurA; u.blurB.value = blurB; u.seed.value = seed; this.pass(this.pMix, this.mix); src = this.mix.texture; }
    // bloom chain
    this.pBright.u.t.value = src; this.pBright.u.thr.value = grade.thr ?? 1.25; this.pass(this.pBright, this.bl[0][0]);
    let prev = this.bl[0][0].texture;
    for (let i = 0; i < this.bl.length; i++) {
      const [x, y] = this.bl[i]; const w = x.width, h = x.height;
      this.pBlur.u.t.value = prev; this.pBlur.u.d.value.set(1 / w, 0); this.pass(this.pBlur, y);
      this.pBlur.u.t.value = y.texture; this.pBlur.u.d.value.set(0, 1 / h); this.pass(this.pBlur, x);
      prev = x.texture;
    }
    const f = this.pFinal.u; f.tC.value = src; ['b0', 'b1', 'b2', 'b3', 'b4'].forEach((k, i) => (f[k].value = this.bl[i][0].texture));
    f.exposure.value = grade.exposure ?? 1; f.bloom.value = grade.bloom ?? .45; f.vig.value = grade.vig ?? .3; f.sat.value = grade.sat ?? 1.06; f.contrast.value = grade.contrast ?? 1.1;
    f.lift.value.set(...(grade.lift || [0, 0, 0])); f.gain.value.set(...(grade.gain || [1, 1, 1])); f.seed.value = frame % 97; f.fade.value = fade;
    this.renderer.setRenderTarget(null); this.renderer.render(this.pFinal.scene, this.cam);
  }
}
