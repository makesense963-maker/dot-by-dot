// The 3D stage: one set of glossy beads that flies between arrangements.
const Stage = (() => {
  const C = { gold:'#ffab08', wine:'#8c1240', pearl:'#fff3ea', cobalt:'#2440e6', pink:'#f5397c', teal:'#0b8f86', coral:'#ff5a3c', night:'#3454ff' };
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 600;
  const N = small ? 1500 : 2600;
  const canvas = document.getElementById('stage'), labelBox = document.getElementById('labels');
  const api = { C, N, small, still, ok:false, begin(){}, put(){}, done(){}, labels(){}, camera(){}, visible(){}, burst(){}, quality(){}, level:()=> 'Off' };
  if (!window.THREE) return api;
  let R;
  try { R = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, powerPreference:'high-performance' }); } catch { return api; }
  api.ok = true;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .5, 120);

  // Photo-studio reflections: big soft lamps baked into an environment map
  { const room = new THREE.Scene();
    const add = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(i), side:THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color:'#b99a94', side:THREE.BackSide })));
    add('#ffffff', 9, -8, 11, 7, 9, 6); add('#ffe2c8', 6, 12, 5, 4, 4, 12); add('#cfe0ff', 4, -13, 2, -5, 5, 12); add('#ffffff', 3, 0, 14, -8, 14, 4); add('#6b3a44', 1, 0, -12, 0, 40, 40);
    const p = new THREE.PMREMGenerator(R); scene.environment = p.fromScene(room, .015).texture; p.dispose(); }

  const sun = new THREE.DirectionalLight('#fff1e2', 2.2); sun.position.set(-7, 14, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left:-12, right:12, top:13, bottom:-9, near:1, far:42 }); scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ color:'#5a0d2c', opacity:.3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const geo = new THREE.SphereGeometry(1, small ? 18 : 24, small ? 12 : 16);
  const metal = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); geo.setAttribute('aMetal', metal);
  const mat = new THREE.MeshPhysicalMaterial({ roughness:.24, metalness:0, clearcoat:1, clearcoatRoughness:.06, envMapIntensity:.85 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMetal; varying float vMetal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMetal=aMetal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMetal;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMetal;');
  };
  const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); scene.add(mesh);

  const p = new Float32Array(N*3), v = new Float32Array(N*3), t = new Float32Array(N*3), s = new Float32Array(N), ts = new Float32Array(N), c = new Float32Array(N*3), tc = new Float32Array(N*3), k = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = i * 2.39996, r = 9 + Math.random() * 12; p[i*3] = Math.cos(a) * r; p[i*3+1] = 4 + Math.random() * 14; p[i*3+2] = Math.sin(a) * r; k[i] = 16 + Math.random() * 26; c.set([1,.9,.85], i*3); }
  const cache = {}, col = h => cache[h] || (cache[h] = new THREE.Color(h));
  let n = 0, swirl = false, labs = [], showing = true, dirty = true;
  const view = { yaw:0, pitch:.16, dist:17, y:3, mode:'side', w:10 }, cur = { yaw:0, pitch:.3, dist:26, y:3, ox:0, oy:0 };
  let dragYaw = 0, dragPitch = 0, W = 1, H = 1;

  api.begin = (o = {}) => { n = 0; swirl = !!o.swirl; };
  api.put = (x, y, z, r, color, m = 0) => { if (n >= N) return; const j = n * 3, q = col(color); t[j] = x; t[j+1] = y; t[j+2] = z; ts[n] = r; tc[j] = q.r; tc[j+1] = q.g; tc[j+2] = q.b; metal.array[n] = m; n++; };
  api.left = () => N - n;
  api.done = (spill = 0, colors = [C.pearl]) => { const from = n; while (n < N) { const i = n - from, a = i * 2.39996, h = Math.abs(Math.sin(i * 78.233) * 43758.5) % 1, r = 5 + h * 9; if (i < spill) { const q = .07 + (i * .37 % 1) * .1; api.put(Math.cos(a) * r, q, Math.sin(a) * r * .34 - 1, q, colors[i % colors.length]); } else api.put(t[n*3], Math.max(.1, t[n*3+1] * .5), t[n*3+2], 0, C.pearl); } metal.needsUpdate = true; dirty = true; };
  api.labels = list => { labelBox.textContent = ''; labs = list.map(l => { const e = document.createElement('span'); e.append(l.t); if (l.s) { const m = document.createElement('small'); m.textContent = l.s; e.append(m); } labelBox.append(e); return { e, v:new THREE.Vector3(l.x, l.y, l.z || 0) }; }); dirty = true; };
  api.camera = o => { Object.assign(view, { yaw:0, pitch:.16, dist:17, y:3, mode:'side', w:10 }, o); dragYaw = dragPitch = 0; };
  api.visible = b => { showing = b; labelBox.style.visibility = b ? '' : 'hidden'; };
  api.shadow = (color, o) => { floor.material.color.set(color); floor.material.opacity = o; };
  api.burst = () => { if (still) return; for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, u = 5 + Math.random() * 15; v[i*3] += Math.cos(a) * u; v[i*3+1] += 4 + Math.random() * 17; v[i*3+2] += Math.sin(a) * u; } };

  // Graphics quality: starts at the best the device can show, steps down only if frames are slow
  const tiers = [{ n:'Ultra', pr:2, sh:true }, { n:'High', pr:1.4, sh:true }, { n:'Light', pr:1, sh:false }];
  let tier = small ? 1 : 0, auto = true;
  const apply = () => { R.setPixelRatio(Math.min(devicePixelRatio || 1, tiers[tier].pr)); sun.castShadow = tiers[tier].sh; R.setSize(innerWidth, innerHeight, false); dirty = true; api.onquality?.(); };
  api.level = () => tiers[tier].n + (auto ? ' (automatic)' : '');
  api.quality = () => { if (auto) { auto = false; tier = 0; } else if (tier < 2) tier++; else { auto = true; tier = small ? 1 : 0; } apply(); };
  const size = () => { W = innerWidth; H = innerHeight; cam.aspect = W / H; R.setSize(W, H, false); dirty = true; };
  addEventListener('resize', size); apply(); size();

  // Drag to orbit; the pointer also parts the beads
  const ptr = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(); let drag = null, hover = false;
  canvas.addEventListener('pointerdown', e => { drag = { x:e.clientX, y:e.clientY, a:dragYaw, b:dragPitch }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drag) { dragYaw = drag.a - (e.clientX - drag.x) * .006; if (e.pointerType === 'mouse') dragPitch = Math.max(-.12, Math.min(.9, drag.b + (e.clientY - drag.y) * .004)); } });
  for (const x of ['pointerup', 'pointercancel']) canvas.addEventListener(x, () => drag = null);
  addEventListener('pointermove', e => { ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); hover = e.target === canvas && e.pointerType === 'mouse'; });

  const M = mesh.instanceMatrix.array; let last = 0, time = 0, slow = 0, seen = 0;
  function step(dt) {
    const o = ray.ray.origin, d = ray.ray.direction;
    for (let i = 0; i < N; i++) {
      const j = i * 3; let X = t[j], Y = t[j+1], Z = t[j+2];
      if (swirl && !still) { const r = Math.hypot(X, Z), a = time * (.5 / (1 + r * .35)), q = Math.cos(a), w = Math.sin(a), x = X * q - Z * w; Z = X * w + Z * q; X = x; Y += Math.sin(time * .8 + i) * .12; }
      if (still) { p[j] = X; p[j+1] = Y; p[j+2] = Z; s[i] = ts[i]; c[j] = tc[j]; c[j+1] = tc[j+1]; c[j+2] = tc[j+2]; continue; }
      if (hover && !drag) { const a = p[j]-o.x, b = p[j+1]-o.y, e = p[j+2]-o.z, l = a*d.x + b*d.y + e*d.z, x = a-d.x*l, y = b-d.y*l, z = e-d.z*l, q = x*x + y*y + z*z; if (q < .75) { const f = (.75 - q) * 95 * dt / (Math.sqrt(q) + .08); v[j] += x*f; v[j+1] += y*f; v[j+2] += z*f; } }
      const K = k[i], D = 1.55 * Math.sqrt(K);
      v[j] += ((X-p[j])*K - v[j]*D)*dt; v[j+1] += ((Y-p[j+1])*K - v[j+1]*D)*dt; v[j+2] += ((Z-p[j+2])*K - v[j+2]*D)*dt;
      p[j] += v[j]*dt; p[j+1] += v[j+1]*dt; p[j+2] += v[j+2]*dt;
      if (p[j+1] < s[i]) { p[j+1] = s[i]; if (v[j+1] < 0) v[j+1] *= -.4; }
      const e = 1 - Math.exp(-5 * dt); s[i] += (ts[i]-s[i])*e; c[j] += (tc[j]-c[j])*e; c[j+1] += (tc[j+1]-c[j+1])*e; c[j+2] += (tc[j+2]-c[j+2])*e;
    }
  }
  function place(dt) {
    const e = still ? 1 : 1 - Math.exp(-3.2 * dt), up = view.mode === 'up' || W < 900;
    const aw = up ? .9 * W : .54 * W, need = view.w / (2 * Math.tan(cam.fov * Math.PI / 360) * aw / H), dist = Math.max(view.dist, need, W < 900 && view.mode !== 'up' ? 39 : 0);
    cur.yaw += (view.yaw + dragYaw + (still ? 0 : Math.sin(time * .25) * .1) - cur.yaw) * e; cur.pitch += (view.pitch + dragPitch - cur.pitch) * e; cur.dist += (dist - cur.dist) * e; cur.y += (view.y - cur.y) * e;
    cur.ox += ((up ? 0 : -.21) - cur.ox) * e; cur.oy += ((up ? (view.mode === 'up' ? .15 : .21) : 0) - cur.oy) * e;
    const q = Math.cos(cur.pitch) * cur.dist; cam.position.set(Math.sin(cur.yaw) * q, cur.y + Math.sin(cur.pitch) * cur.dist, Math.cos(cur.yaw) * q); cam.lookAt(0, cur.y, 0);
    cam.setViewOffset(W, H, cur.ox * W, cur.oy * H, W, H); cam.updateMatrixWorld(); ray.setFromCamera(ptr, cam);
  }
  const tmp = new THREE.Vector3();
  function draw() {
    for (let i = 0; i < N; i++) { const a = i * 16, j = i * 3; M[a] = M[a+5] = M[a+10] = s[i]; M[a+12] = p[j]; M[a+13] = p[j+1]; M[a+14] = p[j+2]; M[a+15] = 1; }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.array.set(c); mesh.instanceColor.needsUpdate = true;
    for (const l of labs) { tmp.copy(l.v).project(cam); l.e.style.transform = `translate(${(tmp.x + 1) * W / 2}px,${(1 - tmp.y) * H / 2}px) translate(-50%,-100%)`; }
    R.render(scene, cam);
  }
  api.advance = (sec, shot = true) => { for (let x = 0; x < sec; x += 1/60) { time += 1/60; step(1/60); place(1/60); } if (shot) draw(); };
  api.ontick = null;
  function loop(now) {
    if (!api.manual) requestAnimationFrame(loop);
    const raw = (now - last) / 1000; last = now;
    if (!showing || document.hidden) return;
    const dt = Math.min(raw, .05); time += dt;
    if (still && !dirty && !drag) return; dirty = false;
    api.ontick?.(dt);
    const m = Math.max(1, Math.ceil(dt / .017)); for (let x = 0; x < m; x++) step(dt / m); place(dt); draw();
    if (raw < .3) { seen++; slow += raw; if (seen === 70) { if (auto && slow / seen > .027 && tier < 2) { tier++; apply(); } seen = slow = 0; } }
  }
  api.start = () => requestAnimationFrame(x => { last = x; loop(x); });
  return api;
})();
