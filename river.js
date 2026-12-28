// The 3D river behind the page: a golden seed skips over the water, the fruits pop up, and the camera dives under when you scroll.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const C = h => new T.Color(h), R = (a, b) => a + Math.random() * (b - a), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v) };
export async function river(canvas, hero) {
  const load = async n => {                                            // a model: triangles with one flat colour each, one high, foot at 0
    const b = await (await fetch('models/' + n + '.bin')).arrayBuffer(), k = new DataView(b).getUint32(0, true), p = new Int16Array(b.slice(4, 4 + k * 18)), c = new Uint8Array(b, 4 + k * 18), P = new Float32Array(k * 9), K = new Float32Array(k * 9), t = C();
    for (let i = 0; i < p.length; i++) P[i] = p[i] / 16000;
    for (let i = 0; i < k; i++) { t.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, T.SRGBColorSpace); for (let j = 0; j < 3; j++) t.toArray(K, i * 9 + j * 3) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3)); g.computeVertexNormals();
    const m = new Map(), key = i => [0, 1, 2].map(j => Math.round(P[i * 3 + j] * 400)).join(), S = new Float32Array(k * 9), N = g.attributes.normal.array;      // smooth directions for the black edge
    for (let i = 0; i < k * 3; i++) { const q = key(i), v = m.get(q) || [0, 0, 0]; for (let j = 0; j < 3; j++) v[j] += N[i * 3 + j]; m.set(q, v) }
    for (let i = 0; i < k * 3; i++) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; for (let j = 0; j < 3; j++) S[i * 3 + j] = v[j] / l }
    g.setAttribute('sm', new T.BufferAttribute(S, 3)); return g;
  };
  const names = ['pineapple', 'seed', 'apple', 'cherry', 'dragon', 'melon'], G = Object.fromEntries((await Promise.all(names.map(load))).map((g, i) => [names[i], g]));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.classList.contains('still');
  const ren = new T.WebGLRenderer({ canvas, preserveDrawingBuffer: still, antialias: true, powerPreference: 'high-performance' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 420);
  scene.fog = new T.FogExp2(0xbfe6ff, .004);
  const sun = new T.DirectionalLight(0xfff2d8, 2.6), hemi = new T.HemisphereLight(0xdff2ff, 0x8cc8e6, 2.3); sun.position.set(-14, 24, 20); scene.add(sun, hemi);
  const U = { t: { value: 0 }, under: { value: 0 }, rip: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, -99, 0)) } };
  const body = new T.MeshLambertMaterial({ vertexColors: true });
  const edge = w => new T.ShaderMaterial({ side: T.BackSide, uniforms: { w: { value: w } }, vertexShader: 'attribute vec3 sm;uniform float w;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*sm);p.xyz+=n*w*(-p.z)*.001;gl_Position=projectionMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(.035,.035,.06,1.);}' });
  const E = edge(3.4), thing = (n, s) => { const g = new T.Group(), a = new T.Mesh(G[n], body), b = new T.Mesh(G[n], E); g.add(a, b); g.scale.setScalar(s); g.userData.s = s; scene.add(g); return g };
  // sky and deep water around everything
  scene.add(new T.Mesh(new T.SphereGeometry(380, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { u: U.under, d: { value: 0 } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 v;uniform float u,d;vec3 s(vec3 c){return pow(c,vec3(2.2));}void main(){float y=v.y;vec3 a=mix(s(vec3(.80,.94,1.)),s(vec3(.16,.55,.96)),smoothstep(-.02,.55,y));vec3 up=mix(s(vec3(.13,.60,.90)),s(vec3(.05,.33,.66)),d);vec3 dn=mix(s(vec3(.05,.36,.68)),s(vec3(.02,.12,.32)),d);vec3 b=mix(dn,up,smoothstep(-.5,.7,y));gl_FragColor=vec4(mix(a,b,u),1.);\n#include <colorspace_fragment>\n}' })));
  const dome = scene.children[scene.children.length - 1];
  // water: flat blocks of colour, white lines that come and go, rings where the seed lands
  const water = new T.Mesh(new T.PlaneGeometry(560, 420, 90, 70).rotateX(-Math.PI / 2), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, uniforms: U,
    vertexShader: 'uniform float t;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=(sin(p.x*.22+t*1.1)+sin(p.z*.31-t*.9))*.10;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float t,under;uniform vec4 rip[10];varying vec3 w;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      vec3 s(vec3 c){return pow(c,vec3(2.2));}
      void main(){vec2 q=floor(w.xz*3.)/3.;float d=distance(w,cameraPosition);
        float a=n(q*vec2(.16,.34)+vec2(t*.10,t*.06))+.5*n(q*vec2(.4,.8)-vec2(t*.16,0.));
        vec3 c=mix(s(vec3(.08,.60,.95)),s(vec3(.25,.80,1.)),smoothstep(.45,1.05,a));
        float row=floor(w.z*2.2),x=w.x+t*(.5+h(vec2(row,3.)));float cell=floor(x/3.4),l=h(vec2(cell,row));float dash=step(.93,l)*step(abs(fract(x/3.4)-.5),.16+.3*h(vec2(row,cell)))*(.5+.5*sin(t*1.6+l*60.));
        c=mix(c,vec3(1.),dash*.9*smoothstep(150.,20.,d)*smoothstep(9.,19.,d));
        float f=0.;for(int i=0;i<10;i++){float age=t-rip[i].z;if(age>0.&&age<3.4){float r=age*(3.+rip[i].w*1.6),k=distance(q,rip[i].xy);float b=.16+rip[i].w*.10;f=max(f,(step(abs(k-r),b)+step(abs(k-r*.62),b*.7))*(1.-age/3.4));}}
        c=mix(c,vec3(1.),clamp(f,0.,1.));
        c=mix(c,s(vec3(.72,.92,1.)),smoothstep(60.,210.,d)*(1.-under));
        vec3 b=mix(s(vec3(.35,.86,1.)),vec3(1.),smoothstep(.9,1.25,a)*.7);
        float al=mix(1.,.8*smoothstep(130.,10.,d),under);
        gl_FragColor=vec4(mix(c,b,under),al);\n#include <colorspace_fragment>\n}` }));
  scene.add(water);
  // blocks: many boxes of one kind in one go
  const cube = new T.BoxGeometry(1, 1, 1), o = new T.Object3D(), blocks = (l, mat) => { const m = new T.InstancedMesh(cube, mat || new T.MeshLambertMaterial(), l.length); l.forEach(([x, y, z, w, h, d, c], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.set(w, h, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C(c)) }); m.frustumCulled = false; scene.add(m); return m };
  { const l = [], q = 3.2; for (let i = -46; i < 46; i++) { const z = -34 - 2.5 * Math.round(1.2 * Math.sin(i * .35)), up = i % 9 == 0 ? 1.2 : 0; for (let j = 0; j < 2; j++) l.push([i * q, .9 + j * q - 1, z, q, q, 5, (i + j) % 2 ? '#a5632f' : '#8f5227']); l.push([i * q, 5.9 + up * .5, z - 8, q, 1.4 + up, 22, i % 2 ? '#5fdc3a' : '#4fc92e']);
      if (Math.random() < .42) { const x = i * q + R(-1, 1), zz = z - R(2, 15), s = R(.8, 1.7), y = 6.6; l.push([x, y + 1.6 * s, zz, .9 * s, 3.2 * s, .9 * s, '#7a4a24'], [x, y + 4.2 * s, zz, 4 * s, 2.6 * s, 4 * s, '#37b13a'], [x + .3 * s, y + 5.9 * s, zz, 2.9 * s, 1.6 * s, 2.9 * s, '#55cf3f'], [x - .2 * s, y + 7 * s, zz, 1.5 * s, .9 * s, 1.5 * s, '#7be34f']); for (let k = 0; k < 3; k++) l.push([x + R(-1.9, 1.9) * s, y + R(3.4, 5) * s, zz + 2.05 * s, .6 * s, .6 * s, .4 * s, ['#ff5148', '#ffc629', '#ff8ad0'][k]]) }
      else if (Math.random() < .5) l.push([i * q + R(-1, 1), 6.95, z + 1.4, .35, .8, .35, '#2f9e33'], [i * q + R(-1, 1), 7.4, z + 1.4, .8, .6, .8, ['#fff', '#ff8ad0', '#ffe14a', '#ff6a5a'][i & 3]]) }
    for (let i = 0; i < 9; i++) { const x = -150 + i * 38 + R(-6, 6), h = R(9, 20); for (let j = 0; j < 4; j++) l.push([x, 5 + h * (j + .5) / 4, -92 - i % 3 * 8, 46 - j * 10, h / 4 + .1, 24, ['#57c98a', '#63d391', '#72dc9b', '#86e6aa'][j]]) } blocks(l) }
  const clouds = []; for (let i = 0; i < 9; i++) { const l = [], s = R(1.5, 3); for (const [x, y, w, h] of [[0, 0, 9, 1.7], [-1.4, 1.4, 5, 1.8], [2, 1.1, 3.4, 1.2], [-.6, 2.5, 2.6, 1]]) l.push([x * s, y * s, 0, w * s, h * s, 3.2 * s, y ? '#ffffff' : '#dff1ff']); const m = blocks(l, new T.MeshLambertMaterial({ emissive: 0x9fc8e8, emissiveIntensity: .5, fog: false })); m.position.set(-130 + i * 34, R(26, 48), -100 - R(0, 50)); clouds.push(m) }
  // under water: steps of sand, plants, sunk fruits, fish, bubbles, light
  const BED = -46; { const l = []; for (let x = -34; x <= 34; x++) for (let z = -16; z <= 9; z++) { const h = 3 + .9 * Math.round((Math.sin(x * .33 + z * .2) + Math.sin(z * .5 - x * .1)) * 1.4) + (z < -8 ? (-8 - z) * .7 : 0); l.push([x * 2.4, BED - 4 + h / 2, z * 2.4, 2.4, h, 2.4, ['#f4d890', '#ecca7c', '#ffe9ac'][Math.abs(x * 7 + z * 13) % 3]]) } blocks(l) }
  const weeds = []; for (let i = 0; i < 26; i++) { const g = new T.Group(), n = 5 + i % 6, x = (i % 2 ? 1 : -1) * R(5, 36), z = R(-26, 6); let p = g; for (let j = 0; j < n; j++) { const b = new T.Mesh(cube, new T.MeshLambertMaterial({ color: ['#1f9e63', '#2fc27a', '#58e39a', '#ff7fb0', '#ff9fc4'][i % 7 == 0 ? 3 + j % 2 : j % 3] })); const h = new T.Group(); h.position.y = j ? 1.5 : 0; b.scale.set(.75, 1.55, .75); b.position.y = .75; h.add(b); p.add(h); p = h } g.position.set(x, BED - 2, z); scene.add(g); weeds.push(g) }
  const sunk = [['melon', 9, 13, 0, -6, .3], ['pineapple', 11, -15, 1, -10, -.35], ['seed', 4, -5, 0, 3, .4], ['apple', 6, -27, 0, -15, .2], ['cherry', 6, 25, 1, -12, -.2]].map(([n, s, x, y, z, r]) => { const g = thing(n, s); g.position.set(x, BED - 1 + y, z); g.rotation.set(r * .5, r * 3, r); return g });
  const drift = [['apple', 3.4, -1, .20], ['cherry', 4, 1, .30], ['dragon', 4.4, -1, .42], ['melon', 4, 1, .54], ['pineapple', 5, -1, .67], ['seed', 2.6, 1, .78]].map(([n, s, side, at], i) => { const g = thing(n, s); g.userData = { side, at, i, s }; return g });
  const fish = []; { const cols = [['#ff8a2a', '#fff3d1'], ['#ffd23c', '#ff9a2e'], ['#ff6ba8', '#ffd0e6'], ['#5fe0d0', '#eafffb'], ['#a884ff', '#efe6ff']];
    for (let i = 0; i < 26; i++) { const [a, b] = cols[i % 5], g = new T.Group(), M = c => new T.MeshLambertMaterial({ color: c }), add = (c, w, h, d, x, y, z, p = g) => { const m = new T.Mesh(cube, c); m.scale.set(w, h, d); m.position.set(x, y, z); p.add(m); return m }, A = M(a), B = M(b), K = M('#10141f'); add(A, 1.5, .95, .5, 0, 0, 0); add(B, .3, 1, .54, .2, 0, 0); add(A, .5, .6, .4, .9, -.02, 0); add(K, .14, .2, .5, .88, .12, 0); add(A, .6, .35, .16, -.1, .6, 0); const t = new T.Group(); t.position.x = -.75; g.add(t); add(B, .5, .85, .14, -.3, 0, 0, t); const d = i % 2 ? 1 : -1; g.userData = { t, d, v: R(1.6, 3.6), x: R(-30, 30), y: R(BED + 6, -5), z: R(-16, 3), p: R(0, 6), s: R(.7, 1.5) }; g.scale.setScalar(g.userData.s); scene.add(g); fish.push(g) } }
  const NB = 110, bub = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .42, emissive: 0x7fd0ff, emissiveIntensity: .5, depthWrite: false }), NB), bb = Array.from({ length: NB }, () => ({ x: R(-30, 30), y: R(BED, -1), z: R(-16, 8), r: R(.05, .32), v: R(1, 3.4), p: R(0, 6) })); bub.frustumCulled = false; scene.add(bub);
  const rays = new T.Group(); for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.PlaneGeometry(R(3, 8), 52), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: U.t, p: { value: i * 1.7 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t,p;void main(){float a=smoothstep(0.,.4,v.x)*smoothstep(1.,.6,v.x)*pow(v.y,1.6)*(.55+.45*sin(t*.5+p));gl_FragColor=vec4(.55,.88,1.,a*.32);}' })); m.position.set(-24 + i * 8 + R(-2, 2), -26, -12 - i % 3 * 3); m.rotation.z = .32; rays.add(m) } scene.add(rays);
  // the throw
  const seed = thing('seed', 1.9), fr = [3.4, 6, 10.6].map(s => { const g = thing('pineapple', s); g.userData.k = 1; g.userData.v = 0; return g }), glow = [];
  let L, wide = true, W = 1, H = 1;
  const lay = () => { L = wide ? { seed: [-9.6, 5], p: [[-5.6, 4], [-1.0, 0], [8.0, -2]], cam: [0, 4.6, 27], look: [0, 2.7, 0], out: [30, -16] } : { seed: [-2.6, 9], p: [[2.0, 5], [-3.0, -1.5], [2.9, -13]], cam: [0, 6.2, 27], look: [0, 3.3, 0], out: [1, -60] }; fr.forEach((g, i) => { g.position.set(L.p[i][0], 0, L.p[i][1]); g.scale.setScalar(g.userData.s = wide ? [2.5, 6, 10.6][i] : [3, 5, 11.5][i]) }) };
  const NP = 260, part = new T.InstancedMesh(cube, new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8fdcff, emissiveIntensity: .45 }), NP), pp = Array.from({ length: NP }, () => ({ life: 0 })); part.frustumCulled = false; scene.add(part); let pi = 0, ri = 0, shake = 0, fly = null, idle = 0;
  const splash = (x, z, k) => { U.rip.value[ri++ % 10].set(x, z, U.t.value, k); for (let i = 0; i < 14 + k * 26; i++) { const p = pp[pi++ % NP], a = R(0, 6.283), s = R(.6, 1) * (1.6 + k * 2.2); Object.assign(p, { x: x + Math.cos(a) * .5 * k, y: .1, z: z + Math.sin(a) * .5 * k, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: R(4, 8) * (.7 + k * .5), r: R(.12, .3) * (.7 + k * .5), life: 1 }) } };
  const fling = () => { if (fly) return; fr.forEach(g => { g.userData.to = 0 }); fly = { t: -.75, i: 0 } };
  const hops = () => { const l = [[...L.seed], ...L.p.map(([x, z]) => [x, z]), L.out]; return l }, D = [.58, .66, .86, 1.0], up = [2.6, 3.6, 6, 7];
  const size = () => { W = innerWidth; H = innerHeight; wide = W / H > .95; ren.setPixelRatio(Math.min(devicePixelRatio || 1, W < 800 ? 1.5 : 1.6)); ren.setSize(W, H, false); cam.aspect = W / H; cam.fov = wide ? 38 : 44; cam.updateProjectionMatrix(); lay() };
  addEventListener('resize', size); size(); fr.forEach(g => { g.userData.k = 0 });
  let mx = 0, my = 0, sm = scrollY, last = 0, slow = 0, dpr = 1, live = true;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5 }, { passive: true });
  const step = (now, once) => {
    if (!live) return; if (!once) requestAnimationFrame(step); if (document.hidden) { last = now; return }
    const dt = once ? 0 : Math.min(.05, (now - last) / 1000 || .016); last = now; const t = U.t.value += dt; sm += (scrollY - sm) * (once ? 1 : Math.min(1, dt * 7));
    if (!once && t > 3) { slow = slow * .95 + (dt > .034 ? .05 : 0); if (slow > .6 && dpr > .6) { dpr -= .2; ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5) * dpr); ren.setSize(W, H, false); slow = 0 } }      // a slow phone gets a softer picture, not a slow one
    const hh = Math.max(300, hero.offsetHeight), a = sm / hh, end = Math.max(1, document.documentElement.scrollHeight - innerHeight), deep = cl((sm - hh * .8) / Math.max(1, end - hh * .8));
    const e = ss(.12, .82, a), cy = T.MathUtils.lerp(L.cam[1], -5, e) + (BED + 9 + 5) * deep; shake *= .9;
    cam.position.set(L.cam[0] + mx * 2.2 * (1 - e * .4) + R(-1, 1) * shake, cy - my * .9 + R(-1, 1) * shake, L.cam[2] - e * 3); cam.lookAt(L.look[0] + mx * .8, T.MathUtils.lerp(L.look[1], cy + .2 - deep * 2.6, e), L.look[2]);
    const u = U.under.value = ss(.35, -.35, cam.position.y); dome.material.uniforms.d.value = deep; dome.position.copy(cam.position); scene.fog.color.set(0xbfe6ff).lerp(C(0x1579bd).lerp(C(0x062c5c), deep), u); scene.fog.density = .004 + u * .016; hemi.intensity = 2.3 - u * .5 - deep * .35; sun.intensity = 2.6 - u * 1.2; rays.visible = bub.visible = u > .01;
    clouds.forEach((c, i) => { c.position.x += dt * (.5 + i % 3 * .3); if (c.position.x > 175) c.position.x = -175 });
    // seed
    const P = hops(); if (fly) { fly.t += dt; if (fly.t < 0) { const q = cl(1 + fly.t / .75), s = Math.sin(q * Math.PI / 2); seed.position.set(P[0][0] - 1.1 * s, .75 + Math.sin(t * 2) * .08, P[0][1]); seed.rotation.set(0, .5 - s * .9, .35 * s); seed.scale.set(1.9 * (1 + .1 * s), 1.9 * (1 - .14 * s), 1.9) }
      else { const i = fly.i, q = cl(fly.t / D[i]), A = P[i], B = P[i + 1]; seed.scale.setScalar(1.9); seed.position.set(T.MathUtils.lerp(A[0] - (i ? 0 : 1.1), B[0], q), (i ? .1 : .75) * (1 - q) + up[i] * 4 * q * (1 - q), T.MathUtils.lerp(A[1], B[1], q)); seed.rotation.set(0, -.4 + t * 2.2, .3 - q * .7);
        if (q >= 1) { if (i < 3) { splash(B[0], B[1], [.5, .9, 1.7][i]); fr[i].userData.to = 1; fr[i].userData.v = 5; shake = [.02, .05, .16][i]; fly.i++; fly.t = 0 } else { splash(B[0], B[1], .5); fly = null; idle = 0; seed.scale.setScalar(.01) } } } }
    else { idle += dt; const k = Math.min(1, idle * 2.6), b = k < 1 ? k * (1 + .5 * Math.sin(k * Math.PI)) : 1; seed.scale.setScalar(1.9 * b); seed.position.set(P[0][0], .72 + Math.sin(t * 2) * .12, P[0][1]); seed.rotation.set(0, .5 + Math.sin(t * .8) * .35, Math.sin(t * 1.5) * .06); if (idle > 11 && a < .6) fling() }
    fr.forEach((g, i) => { const d = g.userData, to = d.to ?? 0; d.v += ((to - d.k) * 90 - d.v * 9) * dt; d.k = Math.max(0, d.k + d.v * dt); g.visible = d.k > .02; const y = d.k, x = 1 + (1 - d.k) * .35; g.scale.set(d.s * Math.max(.05, Math.min(x, d.k * 3)), d.s * y, d.s * Math.max(.05, Math.min(x, d.k * 3))); g.position.y = -d.s * .07 + Math.sin(t * (1.5 - i * .3) + i) * .09 * (1 + i * .5); g.rotation.set(Math.sin(t * .9 + i) * .02, .55 + i * .5 + Math.sin(t * .25 + i) * .25, Math.cos(t * .8 + i * 2) * .025) });
    if (Math.random() < dt * 1.1 && !fly) { const i = Math.random() * 3 | 0; if (fr[i].userData.k > .5) U.rip.value[ri++ % 10].set(L.p[i][0], L.p[i][1], t, [.1, .35, .8][i]) }
    for (let i = 0; i < NP; i++) { const p = pp[i]; if (p.life > 0) { p.vy -= 19 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < -.2) p.life = 0 } o.position.set(p.x || 0, p.y || 0, p.z || 0); o.rotation.set(p.y || 0, p.x || 0, 0); o.scale.setScalar(p.life > 0 ? p.r : 0); o.updateMatrix(); part.setMatrixAt(i, o.matrix) } part.instanceMatrix.needsUpdate = true;
    if (u > .01) { const half = Math.tan(cam.fov * Math.PI / 360) * 24 * cam.aspect;
      for (let i = 0; i < NB; i++) { const b = bb[i]; b.y += b.v * dt; if (b.y > -.3 || b.y > cy + 20) { b.y = Math.max(BED, cy - 16); b.x = R(-1, 1) * half * 1.2 } if (b.y < cy - 22) b.y = cy + R(-16, 14); o.position.set(b.x + Math.sin(t * 1.4 + b.p) * .35, b.y, b.z); o.rotation.set(0, 0, 0); o.scale.setScalar(b.y > -.4 ? 0 : b.r); o.updateMatrix(); bub.setMatrixAt(i, o.matrix) } bub.instanceMatrix.needsUpdate = true;
      fish.forEach(f => { const d = f.userData; d.x += d.v * d.d * dt; if (d.x * d.d > half + 6) { d.x = -d.d * (half + 6); d.y = cl(cy + R(-9, 8), BED + 4, -3) } f.position.set(d.x, d.y + Math.sin(t * .9 + d.p) * .5, d.z); f.rotation.set(0, d.d > 0 ? 0 : Math.PI, Math.sin(t * .9 + d.p) * .08); d.t.rotation.y = Math.sin(t * 9 + d.p) * .55 });
      weeds.forEach((g, i) => { let p = g; while (p.children.length) { p = p.children.find(c => c.isGroup) || { children: [] }; if (p.rotation) p.rotation.z = Math.sin(t * 1.1 + i + p.position.y) * .07 } });
      drift.forEach(g => { const d = g.userData, y = -8 + (BED + 16) * (d.at - .12); g.position.set(d.side * Math.min(half * .86, 15.5) + Math.sin(t * .4 + d.i) * .5, y + Math.sin(t * .7 + d.i) * .5, -1 - d.i % 2 * 3); g.rotation.set(.25 * Math.sin(t * .5 + d.i), t * .5 + d.i, .2) }) }
    drift.forEach(g => g.visible = u > .01); fish.forEach(g => g.visible = u > .01);
    ren.render(scene, cam);
  };
  canvas.addEventListener('webglcontextlost', () => { live = false; document.documentElement.classList.remove('gl') });
  if (still) { fr.forEach(g => { g.userData.k = g.userData.to = 1 }); const one = () => requestAnimationFrame(t => step(t, true)); one(); setTimeout(one, 400); addEventListener('scroll', one, { passive: true }); addEventListener('resize', one) } else { requestAnimationFrame(step); fling() }
  return { fling };
}
