// The live sky. home: planets circle the Sun. birth(chart): Earth moves to the centre and the 9 grahas go to their real places in the zodiac.
// Look: our own version of the space references, same galaxy, Sun and gold lines as the Rashi Shastra reels.
import * as T from './vendor/three.js';
const V = (x, y, z) => new T.Vector3(x, y, z), C = h => new T.Color(h), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
let sd = 7; const R = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296, N = () => (R() + R() + R() + R() - 2) / 1.15;
export const COLOR = { Surya: '#ffb02e', Chandra: '#dfe6f5', Mangal: '#ff6a3d', Budh: '#7fd6a4', Guru: '#f0c078', Shukra: '#ffd9ec', Shani: '#9db4ff', Rahu: '#b18cff', Ketu: '#ff9aa8' };
// name: [home orbit, home speed, size, zodiac orbit, dark colour, bands]
const BODY = { Surya: [0, 0, 1.15, 5.4], Chandra: [4.75, .5, .2, 2.3, '#6d7480', 3], Mangal: [6.1, .36, .3, 6.5, '#6e1d0c', 3], Budh: [2.1, 1.1, .2, 3.3, '#2f5f52', 3],
  Guru: [7.7, .2, .62, 7.6, '#8a5a35', 13], Shukra: [3.1, .75, .32, 4.3, '#a86a4a', 2], Shani: [9.5, .13, .5, 8.7, '#5f6a99', 11], Rahu: [0, 0, .3, 9.7], Ketu: [0, 0, .3, 9.7] };
const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){p+=vec3(31.4,47.2,22.9);float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.1;a*=.5;}return s;}`;
const shader = (fs, u) => new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 p,n,w;void main(){p=normalize(position);n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: NOISE + 'varying vec3 p,n,w;' + fs });
const add = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.22, 'rgba(255,255,255,.5)'); g.addColorStop(.55, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
const halo = (c, s, o) => { const m = new T.Sprite(new T.SpriteMaterial({ map: dot, color: c, opacity: o, ...add })); m.scale.setScalar(s); return m; };
const ring = (r, c, o) => new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({ length: 180 }, (_, i) => V(Math.cos(i * Math.PI / 90) * r, 0, Math.sin(i * Math.PI / 90) * r))), new T.LineBasicMaterial({ color: c, opacity: o, ...add }));
function points(n, size, f) {
  const a = new Float32Array(n * 3), c = new Float32Array(n * 3), g = new T.BufferGeometry();
  for (let i = 0; i < n; i++) { const [v, k] = f(); v.toArray(a, i * 3); k.toArray(c, i * 3); }
  g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3));
  return new T.Points(g, new T.PointsMaterial({ size, map: dot, vertexColors: true, ...add }));
}
export function sky(box, SIGN, GRAHA) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 760;
  const gl = new T.WebGLRenderer({ antialias: true }); gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setClearColor('#04030a'); box.prepend(gl.domElement);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 900);
  S.add(points(small ? 2200 : 4200, 2.6, () => [V(N(), N(), N()).normalize().multiplyScalar(300 + R() * 200), C(['#fff', '#cfdcff', '#ffe2b8', '#bcd0ff'][R() * 4 | 0]).multiplyScalar(.2 + R() ** 4 * 1.6)]));
  const far = 40, gal = points(small ? 30000 : 60000, small ? .5 : .42, () => {   // spiral galaxy
    if (R() < .14) return [V(N(), N() * .5, N()).multiplyScalar(far * .09), C('#ffcf8a').multiplyScalar(.35 + R() * .5)];
    const k = .05 + .95 * Math.pow(R(), .62), a = (R() * 2 | 0) * Math.PI + Math.log(k * 9 + 1) * 2.6 + N() * .27, c = C('#ffd9a0').lerp(C(R() < .6 ? '#6f9dff' : '#c9d6ff'), Math.min(1, k * 2));
    if (k > .22 && R() < .07) c.set('#ff5f9d').multiplyScalar(1.8);
    return [V(Math.cos(a) * k * far, N() * .7 * (1.6 - k), Math.sin(a) * k * far), c.multiplyScalar((.4 + R() * .9) * (1.2 - k * .6))];
  });
  gal.rotation.order = 'ZXY'; gal.rotation.set(.95, 0, -.38); const cloud = new T.Group(); cloud.add(gal, halo('#ffb066', 26, .5), halo('#4a6cff', 95, .16));
  // coloured gas clouds: drawn once into a picture, then used as the background
  const rt = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType }), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, uniforms: { a: { value: box.clientWidth / box.clientHeight } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: NOISE + `varying vec2 u;uniform float a;void main(){vec2 p=(u-.5)*vec2(a,1.)*3.4;vec3 q=vec3(p,1.7);vec3 g=vec3(fb(q*1.3),fb(q*1.3+9.),fb(q*1.3+23.))-.47;float f=fb(q*1.5+g*3.4),r=1.-abs(2.*fb(q*2.6+g*4.)-.95)*2.;float m=smoothstep(.40,.74,f);
float t=smoothstep(-.9,1.1,p.x*.5+p.y*.9+g.x*2.);vec3 c=mix(vec3(.50,.10,.16),vec3(.05,.17,.62),t);c=mix(c,vec3(.42,.07,.46),smoothstep(.35,.65,fb(q*.9+40.))*.4);c=c*m*.27+c*pow(max(0.,r),5.)*m*.34+vec3(1.,.42,.16)*pow(m,4.)*(1.-t)*.2;gl_FragColor=vec4(c+vec3(.0012,.001,.004),1.);}` }));
  gl.setRenderTarget(rt); gl.render(q, cam); gl.setRenderTarget(null); S.background = rt.texture;
  S.add(cloud);
  const sunAt = { value: V(0, 0, 0) }, time = { value: 0 }, B = {}, orbits = [];
  for (const [name, [r0, , size, r1, dark, bands]] of Object.entries(BODY)) {
    const g = new T.Group(); S.add(g); B[name] = g;
    if (name === 'Surya') {
      g.add(new T.Mesh(new T.SphereGeometry(size, 64, 48), shader(`uniform float t;void main(){vec3 q=p*3.2;float a=fb(q+vec3(0,t*.12,0)),b=fb(q*2.3+a*2.6-vec3(t*.2)),f=pow(max(0.,b*1.3),2.);vec3 c=mix(vec3(.55,.07,.0),vec3(1.,.36,.03),smoothstep(.08,.36,f));c=mix(c,vec3(1.,.86,.42),smoothstep(.3,.72,f));float e=1.-max(0.,dot(n,normalize(cameraPosition-w)));gl_FragColor=vec4(c*1.12+vec3(.10,.045,.0)+vec3(1.,.62,.22)*pow(e,2.2),1.);}`, { t: time })));
      g.add(halo('#ff7a1c', size * 5.4, .8), halo('#ffb84d', size * 11, .22));
    } else if (dark) {
      g.add(new T.Mesh(new T.SphereGeometry(size, 40, 28), shader(`uniform vec3 c,d,s;void main(){float k=fb(vec3(p.x*2.2,p.y*${bands.toFixed(1)},p.z*2.2)+fb(p*3.)*.8);vec3 o=mix(d,c,smoothstep(.25,.68,k));vec3 l=normalize(s-w),v=normalize(cameraPosition-w);float e=max(0.,dot(n,l));gl_FragColor=vec4(o*(vec3(1.,.93,.80)*e*1.5+.2)+c*pow(1.-max(0.,dot(n,v)),3.)*.35,1.);
#include <colorspace_fragment>
}`, { c: { value: C(COLOR[name]) }, d: { value: C(dark) }, s: sunAt })), halo(COLOR[name], size * 4, .22));
      if (name === 'Shani') { const q = new T.Mesh(new T.RingGeometry(size * 1.35, size * 2.2, 72), new T.MeshBasicMaterial({ color: '#cdbb92', side: T.DoubleSide, transparent: true, opacity: .7 })); q.rotation.set(1.25, .35, 0); g.add(q); }
    } else g.add(halo(COLOR[name], size * 5, .75), new T.Mesh(new T.SphereGeometry(size, 32, 24), new T.MeshBasicMaterial({ color: '#07040d' })));   // Rahu, Ketu: shadow points
    if (name !== 'Ketu') { const o = ring(1, name === 'Surya' ? '#ffb347' : '#ffc94d', .3); orbits.push([o, r0 || 0, r1]); S.add(o); }
  }
  // sunshine: rays drawn once into a picture, then two copies turn slowly in opposite ways. Drawn first, so planets stay clear in front.
  const rayPic = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType });
  q.material = new T.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: NOISE + `varying vec2 u;void main(){float r=length(u);vec2 d=u/max(r,.001);
float ray=smoothstep(.42,.74,fb(vec3(d*2.4,1.)))*.7+smoothstep(.44,.76,fb(vec3(d*7.,4.)))*.35,f=pow(max(0.,1.-r),3.);gl_FragColor=vec4(mix(vec3(1.,.30,.05),vec3(1.,.66,.26),exp(-r*5.))*(ray*f*.34+exp(-r*8.)*.30*step(r,1.)*(1.-r)),1.);}` });
  gl.setRenderTarget(rayPic); gl.render(q, cam); gl.setRenderTarget(null);
  const rays = [0, 1].map(() => { const m = new T.Mesh(new T.PlaneGeometry(27, 27), new T.MeshBasicMaterial({ map: rayPic.texture, blending: T.AdditiveBlending, depthTest: false, depthWrite: false })); m.renderOrder = -1; S.add(m); return m; });
  const earth = new T.Group(); S.add(earth);
  earth.add(new T.Mesh(new T.SphereGeometry(.42, 48, 32), shader(`uniform vec3 s;void main(){float k=fb(p*2.4);vec3 o=mix(vec3(.02,.12,.42),mix(vec3(.08,.30,.10),vec3(.45,.36,.18),smoothstep(.5,.7,k)),smoothstep(.47,.51,k));o=mix(o,vec3(.95),smoothstep(.52,.72,fb(p*4.+7.)));vec3 l=normalize(s-w),v=normalize(cameraPosition-w);gl_FragColor=vec4(o*(max(0.,dot(n,l))*1.3+.12)+vec3(.25,.55,1.)*pow(1.-max(0.,dot(n,v)),2.5)*.8,1.);
#include <colorspace_fragment>
}`, { s: sunAt })), halo('#4d8dff', 2, .35));
  const wheel = new T.Group(); S.add(wheel); wheel.add(ring(10.4, '#ffc94d', .9), ring(12.2, '#ffc94d', .55));
  wheel.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(Array.from({ length: 12 }, (_, i) => [10.4, 12.2].map(r => V(Math.cos(i * Math.PI / 6) * r, 0, -Math.sin(i * Math.PI / 6) * r))).flat()), new T.LineBasicMaterial({ color: '#ffc94d', opacity: .7, ...add })));
  const tags = document.createElement('div'); tags.className = 'tags'; tags.setAttribute('aria-hidden', 'true'); box.append(tags);
  const tag = (t, c, k) => { const e = document.createElement('span'); e.textContent = t; e.className = k; if (c) e.style.color = c; tags.append(e); return e; };
  const signTag = SIGN.map(s => tag(s, '', 'sign')), grahaTag = Object.fromEntries(Object.keys(BODY).map(n => [n, tag(GRAHA[n], COLOR[n], 'graha')])), lagnaTag = tag('Rising', '', 'lagna');
  let W = 1, H = 1, k = 0, goal = 0, chart = null, turn = 0, t = 0, last = 0, on = true;
  const size = () => { W = box.clientWidth; H = box.clientHeight; gl.setSize(W, H); cam.aspect = W / H; draw(); };
  const place = (e, v, dx, o) => { const q = v.clone().project(cam); e.style.transform = `translate(${((q.x + 1) / 2 * W + dx).toFixed(1)}px,${((1 - q.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`; e.style.opacity = o; };
  function draw() {
    const e = ease(k), wide = W > 900, deg = Math.PI / 180, at = (r, a) => V(Math.cos(a) * r, 0, -Math.sin(a) * r);
    // where the picture sits: right half on a computer, upper part on a phone (more room for the wheel after birth())
    const w = wide ? W * .56 : W, h = wide ? H : H * mix(.62, .74, e), cx = wide ? W * .70 : W / 2, cy = wide ? H * mix(.5, .47, e) : h * mix(.56, .5, e) + (wide ? 0 : mix(18, 62, e));
    const reach = mix(wide ? 10.6 : 8.6, wide ? 14.2 : 12.9, e), up = mix(24, 58, e) * deg, f = Math.tan(19 * deg), d = Math.max(reach * H / (w * f), reach * (Math.sin(up) + .12) * H / (h * f));
    cam.position.set(0, Math.sin(up) * d, Math.cos(up) * d); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); cam.updateMatrixWorld();
    const y = (a => a * 138 / H)(cy - (wide ? H * .17 : H * mix(.15, .10, e)));   // galaxy: fixed place in the upper sky
    cloud.position.copy(cam.localToWorld(V(wide ? 28 : 14, y, -200))); cloud.quaternion.copy(cam.quaternion); cloud.scale.setScalar(wide ? 1 : .72); gal.rotation.y = t * .02; time.value = t;
    for (const [name, [r0, sp, , r1]] of Object.entries(BODY)) {
      const home = 1 + BODY[name][2] * 9 + t * sp * .35, to = chart ? Math.PI + (chart.planets[name].lon - chart.lagna) * deg : home;
      let gap = (to - home) % (2 * Math.PI); if (gap < 0) gap += 2 * Math.PI;
      const hidden = !r0 && name !== 'Surya'; B[name].position.copy(at(mix(hidden ? r1 : r0, r1, e), home + gap * e)); B[name].rotation.y = t * .15;
      B[name].scale.setScalar(hidden ? Math.max(.001, e) : mix(1, name === 'Surya' ? .62 : 1.25, e));
      place(grahaTag[name], B[name].position, 0, Math.max(0, e * 3 - 2));
    }
    rays.forEach((m, i) => { m.position.copy(B.Surya.position); m.quaternion.copy(cam.quaternion); m.rotateZ(i ? 2 - t * .016 : t * .022); m.scale.setScalar(mix(1, .6, e)); m.material.color.setScalar(mix(1, .6, e)); });
    sunAt.value.copy(B.Surya.position); earth.position.copy(at(mix(4.3, 0, e), .6 + t * .175)); earth.scale.setScalar(mix(.75, 1.7, e)); earth.rotation.y = t * .3;
    orbits.forEach(([o, a, b]) => o.scale.setScalar(Math.max(.001, mix(a, b, e))));
    wheel.visible = e > .02; wheel.scale.setScalar(mix(1.5, 1, e)); wheel.rotation.y = chart ? Math.PI - chart.lagna * deg : 0; wheel.children.forEach((c, i) => c.material.opacity = [.9, .55, .7][i] * e);
    signTag.forEach((s, i) => place(s, at(11.3 * mix(1.5, 1, e), Math.PI + (i * 30 + 15 - (chart ? chart.lagna : 0)) * deg), 0, Math.max(0, e * 3 - 2)));
    place(lagnaTag, at(12.6, Math.PI), wide ? -16 : 12, chart && chart.unknown ? 0 : Math.max(0, e * 3 - 2));
    gl.render(S, cam);
  }
  function tick(now) {
    const dt = Math.min(.5, (now - last) / 1000 || 0); last = now;   // real time, so a slow phone finishes the move just as fast
    if (on && !document.hidden) { if (!calm) t += dt; if (k !== goal) k = calm ? goal : goal > k ? Math.min(1, k + dt / 3) : Math.max(0, k - dt / 1.6); if (!calm || turn !== k) { turn = k; draw(); } }
    requestAnimationFrame(tick);
  }
  new ResizeObserver(size).observe(box); new IntersectionObserver(([x]) => on = x.isIntersecting).observe(box); size(); requestAnimationFrame(tick);
  return { birth(c) { chart = c; k = 0; turn = -1; goal = 1; }, home() { goal = 0; } };
}
